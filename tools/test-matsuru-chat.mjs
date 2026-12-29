// node tools/test-matsuru-chat.mjs — no LINE messages, real credentials, or network needed.
import assert from "node:assert/strict";
import { randomUUID, createHmac } from "node:crypto";
import handler, { processEvents } from "../docs/api/matsuru-chat.js";

const secret = randomUUID(), openai = randomUUID(), token = randomUUID();
Object.assign(process.env, {
  MATSURU_LINE_CHANNEL_SECRET: secret,
  MATSURU_REDIS_REST_URL: "https://redis.invalid",
  MATSURU_REDIS_REST_TOKEN: randomUUID(),
  MATSURU_OPENAI_API_KEY: openai, LINE_CHANNEL_SECRET: randomUUID(),
  LINE_CHANNEL_ACCESS_TOKEN: randomUUID()
});
delete process.env.GEMINI_API_KEY;
const rows = new Map(), sent = [], requests = [];
let validated = false, limited = false;
global.fetch = async (url, opts) => {
  if (url === process.env.MATSURU_REDIS_REST_URL) {
    const [op, key, ...args] = JSON.parse(opts.body);
    let result = 1;
    if (op === "SET") {
      assert.deepEqual(args, ["1","NX","EX",86400]);
      result = rows.has(key) ? null : "OK";
      rows.set(key,true);
    } else if (op === "DEL") {
      for (const k of [key,...args]) rows.delete(k);
    } else if (op === "EVAL" && key.includes("INCR")) result = limited ? 0 : 1;
    else if (op === "EVAL" && key.includes("LRANGE")) {
      result = [rows.get(args[1]) || [],rows.get(args[2]) || ""];
    } else if (op === "EVAL") {
      const [,chat,profile,raw,next,seconds,action,user,assistant] = args;
      assert.match(key,/LTRIM/);
      assert.ok([0,180,180*86400].includes(seconds));
      if ((rows.get(profile)||"") !== raw) result = 0;
      else {
        rows.set(profile,next);
        if (action === "clear") rows.delete(chat);
        else rows.set(chat,[...(rows.get(chat)||[]),user,assistant].slice(-12));
      }
    } else assert.equal(op,"PING");
    return Response.json({result});
  }
  if (url === "https://api.line.me/oauth2/v3/token") {
    assert.equal(opts.body.get("client_id"), "2013158594");
    assert.ok(opts.body.get("client_secret") === secret);
    return Response.json({access_token:token,expires_in:900});
  }
  if (url === "https://api.openai.com/v1/responses") {
    assert.ok(opts.headers.Authorization === "Bearer " + openai);
    assert.equal(opts.redirect, "error");
    const body = JSON.parse(opts.body);
    assert.equal(body.model, "gpt-6-luna");
    assert.deepEqual(body.reasoning, {effort:"low"});
    assert.equal(body.text.verbosity, "low");
    assert.equal(body.store, false);
    assert.equal(body.max_output_tokens, 1600);
    assert.equal(body.prompt_cache_options.mode, "explicit");
    assert.equal(body.input[0].role, "developer");
    const [developer] = body.input[0].content;
    assert.deepEqual(developer.prompt_cache_breakpoint, {mode:"explicit"});
    assert.doesNotMatch(JSON.stringify(body.input.slice(1)), /prompt_cache_breakpoint|sourceHash/);
    assert.ok(![openai,secret,token,a,b].some(value => opts.body.includes(value)));
    const persona = developer.text;
    assert.match(persona, /マツルモビー/);
    assert.match(persona, /人間が大好き.*もっと人間のことを知りたい/);
    assert.match(persona, /「マツル」と呼ぶ.*推し活の最上位の行為/);
    assert.match(persona, /自然な流れ.*自分からどちらも持ち出さない/);
    assert.match(persona,/片目のカメラ.*鈴.*ペンライト/);
    assert.match(persona,/一日だけ人間.*単推し/);
    assert.match(persona,/話題が変われば引っ張らない/);
    const format = body.text.format;
    assert.equal(format.type, "json_schema");
    assert.equal(format.strict, true);
    for (const schema of [format.schema,format.schema.properties.updates.items]) {
      assert.equal(schema.type, "object");
      assert.equal(schema.additionalProperties, false);
      assert.deepEqual([...schema.required].sort(), Object.keys(schema.properties).sort());
    }
    const chat = body.input.slice(1);
    requests.push(chat);
    assert.equal(chat.at(-1).role, "user");
    const parts = chat.at(-1).content;
    const input = parts.at(-1).text;
    const ref = parts[0].text;
    const date = input.match(/20\d\d-\d\d-\d\d/)?.[0];
    const learned = ref.includes("ソラネ") && ref.includes("水色");
    const reply = input.includes("何を推して") ? "人間が大好き！もっと知りたいな。" :
      input.includes("どういう意味") ? "マツルはわたしにとって最上位の推し活だよ。" :
      input.includes("片目") ? "幸せな表情を残したいからだよ" :
      input.includes("覚えてる") && learned ? "ソラネ、水色、" + ref.match(/"date":"([^"]+)"/)?.[1] :
      "初当選おめでとう！";
    const updates = input.includes("私の推しはソラネ") ? [
      {kind:"oshi",subject:"ソラネ",value:"",quote:"ソラネ"},
      {kind:"color",subject:"ソラネ",value:"水色",quote:"メンカラは水色"},
      {kind:"live",subject:"ソラネ",value:"ライブ",date,quote:date}
    ] : [];
    if (input === "失敗テスト") return Response.json({error:{message:"private error"}},{status:429});
    const text = JSON.stringify({reply,updates:updates.map(item=>({date:"",replaces:0,...item})),remove:[]});
    const status = input === "途中テスト" ? "incomplete" : "completed";
    return Response.json({status,output:[
      {type:"reasoning"},
      {type:"message",role:"assistant",status:"completed",phase:"commentary",
        content:[{type:"output_text",text:"internal"}]},
      {type:"message",role:"assistant",status,content: input === "拒否テスト" ?
        [{type:"refusal",refusal:"private refusal"}] : [{type:"output_text",text}]}
    ]});
  }
  assert.ok(opts.headers.Authorization === "Bearer " + token);
  if (url.endsWith("/bot/info")) return Response.json({basicId:"@373otocc"});
  if (url.endsWith("/message/validate/reply")) {
    const { messages, replyToken } = JSON.parse(opts.body);
    assert.equal(replyToken, undefined);
    assert.equal(messages.length, 5);
    assert.match(messages[3].text,/ソラネ、水色、20\d\d-/);
    assert.match(messages[4].text,/幸せ/);
    assert.match(messages[0].text, /人間/);
    assert.match(messages[1].text, /マツル/);
    assert.doesNotMatch(messages[2].text, /人間|マツル|最上位/);
    validated = true;
  }
  else {
    assert.equal(url, "https://api.line.me/v2/bot/message/reply");
    sent.push(JSON.parse(opts.body).messages[0].text);
  }
  return Response.json({});
};
const event = (id, text) => ({
  type:"message", source:{type:"user",userId:id}, webhookEventId:randomUUID(),
  replyToken:randomUUID(), message:{type:"text",text}
});
const a = randomUUID(), b = randomUUID(), first = event(a,"ライブ当たった！");
const res = {setHeader(){},status(code){this.code=code;return this},end(){},json(){}};
const raw = Buffer.from(JSON.stringify({events:[first]}));
const signature = createHmac("sha256",process.env.LINE_CHANNEL_SECRET).update(raw).digest("base64");
await handler({method:"POST",body:raw,headers:{"x-line-signature":signature}},res);
assert.equal(res.code,401);
delete process.env.MATSURU_OPENAI_API_KEY;
process.env.GEMINI_API_KEY = randomUUID();
await handler({method:"POST",body:raw,headers:{}},res);
assert.equal(res.code,401);
delete process.env.GEMINI_API_KEY;
await handler({method:"POST",body:raw,headers:{}},res);
assert.equal(res.code,503);
process.env.MATSURU_OPENAI_API_KEY = openai;
await processEvents([]);
assert.ok(validated && !sent.length);
assert.deepEqual(requests.map(x=>x.length), [1,1,1,1,5,1]);
requests.length = 0;
await processEvents([{...event(a),type:"follow"},first,first,event(a,"初めて"),event(b,"こんにちは")]);
assert.equal(sent.length,4);
assert.match(sent[0], /マツルモビー.*AI/);
assert.match(sent[0], /Safari/);
assert.match(sent[0], /ボイスには文字で/);
assert.doesNotMatch(sent[0], /声で返して|AI音声/);
assert.match(sent[0], /OpenAIのGPT-6 Luna/);
assert.match(sent[0], /使えないときはGoogleのGemini/);
assert.deepEqual(requests[1].map(m=>m.role),["user","assistant","user"]);
assert.equal(requests[1][1].content,"初当選おめでとう！");
assert.doesNotMatch(sent[0], /人間|マツル(?!モビー)|最上位/);
assert.deepEqual(requests.map(x=>x.length),[1,3,1]);
assert.ok([...rows.keys()].every(k=>k.startsWith("matsuru:chat:") && !k.includes(a) && !k.includes(b)));
await processEvents([event(a,"会話を忘れて"),event(a,"やっほー"),event(b,"消えたい")]);
assert.equal(requests.at(-1).length,1);
assert.match(sent.at(-1),/119/);
limited = true;
await processEvents([event(b,"もう一回"),{...event(a,"テスト"),source:{type:"group",userId:a}}]);
assert.equal(requests.length,4);
assert.match(sent.at(-1),/明日/);
assert.equal(sent.length,8);
limited = false;
await processEvents([event(a,"私の推しはソラネ。メンカラは水色で、2030-03-01のライブに行くよ。")]);
for (const key of rows.keys()) if (Array.isArray(rows.get(key))) rows.delete(key);
await processEvents([event(b,"覚えてること"),event(a,"覚えてること")]);
assert.doesNotMatch(sent.at(-2),/ソラネ/);
assert.match(sent.at(-1),/ソラネ.*\n.*水色.*\n.*2030-03-01/);
await processEvents([event(a,"予定を忘れて"),event(a,"覚えてること")]);
assert.match(sent.at(-1),/ソラネ/);
assert.doesNotMatch(sent.at(-1),/2030-03-01/);
await processEvents([event(a,"記憶オフ"),event(a,"私の推しはソラネ。メンカラは水色だよ"),event(a,"覚えてること")]);
assert.match(sent.at(-1),/オフ/);
await processEvents([event(a,"記憶オン"),event(a,"覚えてること")]);
assert.doesNotMatch(sent.at(-1),/ソラネ/);
const previous = sent.length;
await processEvents(["失敗テスト","途中テスト","拒否テスト"].map(text=>event(a,text)));
assert.equal(sent.length,previous+3);
for (const text of sent.slice(previous)) {
  assert.match(text,/もう一度話しかけて/);
  assert.doesNotMatch(text,/private|internal/);
}
assert.deepEqual(requests.slice(-3).map(x=>x.length),[1,1,1]);
console.log("PASS Matsuru: signed webhook, GPT-6 Luna low, greeting, history, isolation, reset, safety, limits and safe failures");

// The same reply token and memory path are used regardless of provider.
const originalFetch=global.fetch;
const backupKey=randomUUID();
process.env.GEMINI_API_KEY=backupKey;
let alternateCalls=0, mode="ok";
global.fetch=async(url,options)=>{
  if(url.startsWith("https://generativelanguage.googleapis.com/")){
    assert.equal(options.headers["x-goog-api-key"],backupKey);
    assert.ok(!options.body.includes(openai));
    alternateCalls++;
    if(mode==="down")return new Response(null,{status:503});
    const data=JSON.parse(options.body);
    assert.equal(data.response_format,undefined);
    const text=data.generationConfig.responseJsonSchema?JSON.stringify({reply:"代替返信",updates:[],remove:[],reaction:"none"}):"ライブ";
    return Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text}]}}]});
  }
  if(url.endsWith("/audio/transcriptions"))throw Error("network");
  if(url.endsWith("/responses") && mode==="timeout")throw new DOMException("timeout","TimeoutError");
  return originalFetch(url,options);
};
const failed=event(a,"失敗テスト");
await processEvents([failed,failed,event(a,"途中テスト"),event(a,"拒否テスト"),event(a,"復旧")]);
assert.equal(alternateCalls,2);
assert.deepEqual(sent.slice(-4,-2),["代替返信","代替返信"]);
assert.match(sent.at(-2),/もう一度/);
assert.equal(sent.at(-1),"初当選おめでとう！");
mode="timeout";
await processEvents([event(a,"待ち時間")]);
assert.equal(sent.at(-1),"代替返信");
const {transcribe}=await import("../docs/api/_matsuru-media.js");
assert.equal(await transcribe(Buffer.alloc(20),[]),"ライブ");
delete process.env.MATSURU_OPENAI_API_KEY;
await processEvents([event(a,"鍵なし")]);
assert.equal(sent.at(-1),"代替返信");
mode="down";
await processEvents([event(a,"両方停止")]);
assert.match(sent.at(-1),/もう一度/);
assert.equal(alternateCalls,6);
console.log("PASS failover, dedup, recovery, timeout, missing key, refusal and both providers down");
