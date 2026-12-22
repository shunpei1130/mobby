import { register, signupText } from '../_town-registration.js';
import { waitUntil } from "@vercel/functions";
import { enqueue, quietEnd } from "../_matsuru-pacing.js";
import { redis } from "../_matsuru-redis.js";
import { greeting, command, configured, prefix, describe, readFacts, writeFacts, mergeFacts } from "./_memory.js";
import { createHash } from "crypto";
import { generateReply, IMAGE_INPUT_UNSUPPORTED_REPLY } from "./_ai.js";
import {
  getLineUserProfile,
  markLineMessageAsRead,
  replyLineMessage,
  readRawBody,
  toLineTextMessage,
  verifyLineSignature
} from "./_line.js";
import { buildRateLimitReply, canReplyGlobally, canReplyWithConversation, recordGlobalReply, recordReply, todayKey } from "./_rate-limit.js";
import { buildSafetyReply, detectSafetyRisk } from "./_safety.js";
import {
  appendConversationMessage,
  loadConversation,
  loadUser,
  saveConversation,
  saveUser
} from "./_storage.js";
import { normalizeLineMessageText } from "./_text.js";

export const config = {
  api: {
    bodyParser: false
  }
};

function userKeyFromLineId(lineUserId) {
  const secret = process.env.MOBBY_LINE_AI_SECRET;
  if (!secret) throw new Error("MOBBY_LINE_AI_SECRET is not configured");
  return createHash("sha256").update(`${lineUserId}:${secret}`).digest("hex");
}

async function reply(event, text) {
  return replyLineMessage(event.replyToken, [toLineTextMessage(text)]);
}

function buildGreetingPrompt() {
  return greeting;
}

function buildUnsupportedMessageStorageText(messageType) {
  if (messageType === "image") return "画像が送信されました";
  return "対応していないメッセージが送信されました";
}

function buildDefaultUser(userKey) {
  return {
    version: 1,
    userKey,
    source: "line",
    sourceLabel: "LINE直接",
    registeredAt: new Date().toISOString(),
    lastMessageAt: "",
    messageCountDate: "",
    messageCountToday: 0
  };
}

function replyCountToday(user) {
  const today = todayKey();
  return user?.messageCountDate === today ? Number(user?.messageCountToday || 0) : 0;
}

function isDuplicateLineMessage(conversation, messageId) {
  if (!messageId) return false;
  return Array.isArray(conversation?.processedLineMessageIds)
    && conversation.processedLineMessageIds.includes(messageId);
}

function rememberLineMessage(conversation, messageId) {
  if (!messageId) return conversation;
  const existing = Array.isArray(conversation?.processedLineMessageIds)
    ? conversation.processedLineMessageIds
    : [];
  return {
    ...conversation,
    processedLineMessageIds: [messageId, ...existing.filter((id) => id !== messageId)].slice(0, 80)
  };
}

function shouldOfferDisplayNameCue(user, text) {
  const provider = String(process.env.AI_PROVIDER || "mock").toLowerCase();
  if (provider !== "gemini") return false;

  const nextReplyCount = replyCountToday(user) + 1;
  if (nextReplyCount < 4) return false;

  const message = String(text || "");
  const supportiveMoment = /ありがとう|助かった|嬉|うれし|不安|つら|辛|しんど|疲れ|相談|迷っ|どうしよう|頑張|がんば/.test(message);
  return nextReplyCount % 6 === 0 || (supportiveMoment && nextReplyCount % 4 === 0);
}

async function buildPromptUser(user, event, text) {
  if (!shouldOfferDisplayNameCue(user, text)) return user;

  const profile = await getLineUserProfile(event?.source?.userId);
  if (!profile?.displayName) return user;

  return {
    ...user,
    lineDisplayName: profile.displayName,
    lineDisplayNameUseAllowed: true
  };
}

async function ensureDefaultUser(userKey) {
  const existing = await loadUser(userKey);
  if (existing) return existing;

  const user = buildDefaultUser(userKey);
  await saveUser(userKey, user);
  await saveConversation(userKey, {
    version: 1,
    userKey,
    messages: [{ role: "assistant", text: buildGreetingPrompt(), at: new Date().toISOString() }],
    summary: "",
    dailyCountDate: "",
    dailyCount: 0
  });
  return user;
}

async function handleLinkedMessage(event, userKey, user, text, pending, ids) {
  const conversation = await loadConversation(userKey) || { version:1, userKey, messages:[] };
  if (ids.some(id=>isDuplicateLineMessage(conversation,id))) return;
  const key = prefix(userKey);
  const safety = detectSafetyRisk(text);
  const action = !safety.hasRisk && command(text);
  const rememberIds = c => ids.reduce(rememberLineMessage,c);
  if (action) {
    let answer;
    try {
      if (!configured()) throw Error();
      if (action==="list") {
        answer = conversation.memoryOff ? "長期記憶はオフだよ。" :
          describe(await readFacts(userKey)) || "まだ覚えていることはないよ。";
      } else {
        const partial = action==="plan" || action==="moment";
        if (action!=="on") await writeFacts(userKey,partial ?
          (await readFacts(userKey)).filter(f=>f.kind!==action) : []);
        await redis("DEL",key+":recent");
        if (action==="off" || action==="on") conversation.memoryOff = action==="off";
        conversation.messages=[];
        conversation.summary="";
        answer = {
          all:"会話と思い出を消したよ。連携した診断結果は残っているよ。",
          off:"長期記憶をオフにして、覚えていた内容を消したよ。直近6往復だけ最長24時間使うよ。",
          on:"長期記憶をオンにしたよ！",plan:"予定を忘れたよ。",moment:"思い出を忘れたよ。"
        }[action];
      }
    } catch {
      answer="今は記憶の操作を確認できないよ。少し待ってもう一度試してね。";
    }
    await saveConversation(userKey,rememberIds(conversation));
    return reply(event,answer);
  }
  let history = conversation.messages || [];
  let facts = null;
  if (conversation.memoryOff) history=[];
  if (configured() && !safety.hasRisk) {
    try {
      if (conversation.memoryOff) {
        history=JSON.parse(await redis("GET",key+":recent") || "[]")
          .filter(m=>Date.parse(m.at)>Date.now()-86400000);
      } else facts=await readFacts(userKey);
    } catch { /* Keep ordinary replies available when Redis is down. */ }
  }
  if (pending && !safety.hasRisk && quietEnd(text,history)) {
    await pending.finish();
    return;
  }
  let nextUser=user, responseText;
  let nextConversation=appendConversationMessage({...conversation,messages:history},"user",text);
  const memory=facts ? {reference:describe(facts), additions:[]} : null;
  if (safety.hasRisk) responseText=buildSafetyReply(safety);
  else {
    const userLimit=canReplyWithConversation(user,conversation);
    if (!userLimit.ok || !canReplyGlobally(conversation).ok) responseText=buildRateLimitReply();
    else {
      const promptUser=await buildPromptUser(user,event,text);
      responseText=await generateReply({user:promptUser,message:text,history,memory});
      nextUser=recordReply(user,new Date(),userLimit.count);
      nextConversation=recordGlobalReply(nextConversation);
    }
  }
  if (pending) {
    try { if (!await pending.finish()) return; }
    catch {
      // A deletion or a newer completed turn must not be overwritten during an outage.
      const latest=await loadConversation(userKey);
      if (latest?.updatedAt!==conversation.updatedAt) return;
      memory?.additions?.splice?.(0);
    }
  }
  nextConversation=appendConversationMessage(nextConversation,"assistant",responseText);
  try {
    if (conversation.memoryOff && configured()) {
      await redis("SET",key+":recent",JSON.stringify(nextConversation.messages),"EX",86400);
    } else if (memory?.additions?.length) {
      await writeFacts(userKey,mergeFacts(facts,memory.additions,text,history.at(-1)?.text===greeting));
    }
  } catch { /* Do not block the reply on optional memory storage. */ }
  if (conversation.memoryOff) nextConversation.messages=[];
  if (nextUser!==user) await saveUser(userKey,nextUser);
  await saveConversation(userKey,rememberIds(nextConversation));
  await reply(event,responseText);
}

async function handleTextEvent(event,workers) {
  const lineUserId=event?.source?.userId;
  const text=normalizeLineMessageText(event?.message);
  if (!lineUserId || !text) return;
  const userKey=userKeyFromLineId(lineUserId);
  const id=event.message.id || event.webhookEventId;
  const key=prefix(userKey);
  const immediate=command(text) || detectSafetyRisk(text).hasRisk ||
    /診断|相性|私の結果|自分の結果|何タイプ|結果を見/.test(text);
  let pending;
  if (configured() && id) {
    try {
      const owner=createHash("sha256").update(String(id)).digest("hex");
      if (await redis("SET",key+":seen:"+owner,"1","NX","EX",86400)!=="OK") return;
      if (immediate) await redis("DEL",key+":pending");
      else pending=await enqueue(key,owner,{type:"text",text,id},event.timestamp || Date.now());
    } catch { /* Immediate response if coordination is unavailable. */ }
  }
  const run=async()=>{
    let batch;
    if (pending) {
      try { batch=await pending.read(); } catch { pending=null; }
      if (pending && !batch) return;
    }
    const user=await ensureDefaultUser(userKey);
    const combined=batch?.caption || text;
    const chars=Array.from(combined);
    const input=chars.length>500 ? chars.slice(0,230).join("")+"…"+chars.slice(-269).join("") : combined;
    await handleLinkedMessage(event,userKey,user,input,pending,batch?.ids || [id]);
  };
  if (pending) workers.push(run().catch(()=>console.error("[LINE AI] delayed reply failed")));
  else await run();
}
async function handleUnsupportedMessageEvent(event, responseText) {
  const lineUserId = event?.source?.userId;
  if (!lineUserId) {
    await reply(event, responseText);
    return;
  }

  const userKey = userKeyFromLineId(lineUserId);
  await ensureDefaultUser(userKey);

  let conversation = await loadConversation(userKey);
  conversation = conversation && typeof conversation === "object" ? conversation : { version: 1, userKey, messages: [] };
  const lineMessageId = String(event?.message?.id || "");
  if (isDuplicateLineMessage(conversation, lineMessageId)) return;

  let nextConversation = appendConversationMessage(
    conversation,
    "user",
    buildUnsupportedMessageStorageText(event?.message?.type)
  );
  nextConversation = appendConversationMessage(nextConversation, "assistant", responseText);
  nextConversation = rememberLineMessage(nextConversation, lineMessageId);
  if (conversation.memoryOff) nextConversation.messages=[];
  await saveConversation(userKey, nextConversation);
  await reply(event, responseText);
}

async function handleEvent(event,workers) {
  if (event.mode==="standby") return;
  if (event?.type === "follow") {
    const lineUserId = event?.source?.userId;
    if (lineUserId) {
      const key=userKeyFromLineId(lineUserId);
      await ensureDefaultUser(key);
      const id=event.webhookEventId || event.replyToken;
      if (id) {
        const tag="follow:"+createHash("sha256").update(id).digest("hex");
        const c=await loadConversation(key) || {messages:[]};
        if (isDuplicateLineMessage(c,tag)) return;
        if (configured()) {
          try { if (await redis("SET",prefix(key)+":"+tag,"1","NX","EX",86400)!=="OK") return; }
          catch { /* Blob deduplication remains available. */ }
        }
        await saveConversation(key,rememberLineMessage(c,tag));
      }
    }
    await reply(event, buildGreetingPrompt());
    return;
  }

  if (event?.type === "message" && event?.message?.type === "text") {
    await markLineMessageAsRead(event.message.markAsReadToken);
    if (event.source?.type === 'user' && event.source.userId && event.message.text?.trim() === signupText) {
      try {
        await register('line', event.source.userId);
      } catch {
        await reply(event, '事前登録を保存できませんでした。少し時間をおいて「モビーの街 事前登録」ともう一度送ってね。');
        return;
      }
      await reply(event, '「モビーの街」の事前登録が完了しました！iOSアプリを公開したら、このトークでお知らせするね。');
      return;
    }
    await handleTextEvent(event,workers);
  }

  if (event?.type === "message" && event?.message?.type === "image") {
    await markLineMessageAsRead(event.message.markAsReadToken);
    await handleUnsupportedMessageEvent(event, IMAGE_INPUT_UNSUPPORTED_REPLY);
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method Not Allowed" });
  }

  const channelSecret = process.env.LINE_CHANNEL_SECRET;
  if (!channelSecret) {
    return res.status(500).json({ ok: false, error: "LINE_CHANNEL_SECRET is not configured" });
  }
  if (!process.env.MOBBY_LINE_AI_SECRET) {
    return res.status(500).json({ ok: false, error: "MOBBY_LINE_AI_SECRET is not configured" });
  }

  const rawBody = await readRawBody(req);
  const signature = req.headers["x-line-signature"];
  if (!verifyLineSignature(rawBody, signature, channelSecret)) {
    return res.status(401).json({ ok: false, error: "Invalid LINE signature" });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody.toString("utf8"));
  } catch {
    return res.status(400).json({ ok: false, error: "Invalid JSON body" });
  }

  try {
    const events = Array.isArray(payload.events) ? payload.events : [];
    const workers=[];
    for (const event of events) {
      await handleEvent(event,workers);
    }
    if (workers.length) waitUntil(Promise.allSettled(workers));
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("[LINE AI WEBHOOK] error:", { message: error?.message });
    return res.status(500).json({ ok: false, error: "Internal Error" });
  }
}
