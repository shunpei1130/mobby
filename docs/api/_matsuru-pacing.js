import { randomInt } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { redis } from "./_matsuru-redis.js";
import { truncateText } from "./line-ai/_text.js";

export function waitTime(text){
  const continuing=/(?:あのね|聞いて|きいて|それで|ていうか|だけど|なんか|実は|えっと|あのさ|ちなみに|なんだけど|けどさ|ってさ|、|…|\.{2,})[！!〜ー\s]*$/.test(text);
  return continuing ? randomInt(9000,12001) : randomInt(5000,7001);
}

export function quietEnd(text,history){
  if (/(?:返信不要|返信いらない|返事はいらない|既読だけでいい)[。！!\s]*$/.test(text))return true;
  if(/[?？]/.test(text))return false;
  const short=text.normalize("NFKC").replace(/[\s!。、~ーっ〜\p{Extended_Pictographic}\uFE0F\u200D\p{Emoji_Modifier}]/gu,"");
  if(!short)return true;
  if(/^(?:返信不要|返信いらない|返事はいらない|既読だけでいい)$/.test(short))return true;
  const last=history.at(-1);
  if(last?.role==="assistant" && /[?？]/.test(last.text))return false;
  return /^(?:うんうん|うん|はい|了解です|了解|りょ|おけ|おけい|ok|わかた|なるほど|そか|そうだね|ありがと|ありがとう|どうも|またね|ばいばい|笑|w+)$/i.test(short);
}

// Only the last event's worker can take the batch. Do not persist reply tokens,
// account IDs or media bytes. Keep the batch until generation finishes so a
// continuation during generation can supersede the older worker.
const append = `
local key=KEYS[1]
redis.call("RPUSH",key,ARGV[1])
redis.call("LTRIM",key,-10,-1)
redis.call("EXPIRE",key,65)
return 1`;
const take = `
local tail=redis.call("LINDEX",KEYS[1],-1)
if not tail or cjson.decode(tail).owner~=ARGV[1] then return 0 end
if ARGV[2]=="finish" then return redis.call("DEL",KEYS[1]) end
return redis.call("LRANGE",KEYS[1],0,-1)`;

export async function enqueue(key,owner,msg,time) {
  const pending=key+":pending";
  const row={owner,time,type:msg.type,id:msg.id,text:truncateText(msg.text||"",500),
    duration:msg.duration,contentProvider:{type:msg.contentProvider?.type}};
  await redis("EVAL",append,1,pending,JSON.stringify(row));
  const run=action=>redis("EVAL",take,1,pending,owner,action);
  return {
    async read(delay=waitTime(row.text)) {
      await sleep(delay);
      const rows=await run("read");
      if(!Array.isArray(rows))return null;
      const parts=rows.map(r=>JSON.parse(r)).sort((a,b)=>a.time-b.time);
      const photo=parts.findLast(p=>p.type==="image");
      const audio=parts.findLast(p=>p.type==="audio");
      const caption=parts.map(p=>p.text).filter(Boolean).join("\n");
      return {message:photo || audio || {type:"text",text:caption},caption,photo,audio,
        ids:parts.map(p=>p.id).filter(Boolean)};
    },
    finish:()=>run("finish")
  };
}
