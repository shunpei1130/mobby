import assert from "node:assert/strict";
import { processEvents } from "../api/matsuru-chat.js";

process.env.MATSURU_LINE_CHANNEL_SECRET="test";
process.env.MATSURU_REDIS_REST_URL="https://redis.invalid";
process.env.MATSURU_REDIS_REST_TOKEN="test";
const seen=new Set(), reads=[], replies=[];
globalThis.fetch=async (url,options)=>{
  if(url==="https://api.line.me/oauth2/v3/token")
    return Response.json({access_token:"matsuru-test",expires_in:3600});
  const body=JSON.parse(options.body);
  if(url==="https://redis.invalid"){
    const [command,key]=body;
    if(command==="SET"){
      if(seen.has(key)) return Response.json({result:null});
      seen.add(key); return Response.json({result:"OK"});
    }
    if(command==="EVAL" && body[2]===2 && body[4]?.endsWith(":profile")) return Response.json({result:[[],null]});
    return Response.json({result:command==="EVAL"?0:1});
  }
  assert.equal(options.headers.Authorization,"Bearer matsuru-test");
  assert.equal(options.method,"POST");
  if(url==="https://api.line.me/v2/bot/chat/markAsRead"){
    reads.push(body.markAsReadToken);
    return Response.json({},{status:body.markAsReadToken==="fail"?500:200});
  }
  if(url==="https://api.line.me/v2/bot/message/reply") replies.push(body.replyToken);
  return Response.json({});
};
const event=(id,type,token)=>({type:"message",source:{type:"user",userId:"test"},
  replyToken:id,webhookEventId:id,message:{id,type,markAsReadToken:token,text:"声聞こえない"}});
const sticker=event("1","sticker","sticker");
await processEvents([sticker,sticker,event("2","sticker",""),{...event("3","sticker","skip"),mode:"standby"}],true);
assert.deepEqual(reads,["sticker"]);
assert.deepEqual(replies,[]);
await processEvents([event("4","text","fail")],false);
assert.deepEqual(replies,["4"]);
await processEvents([event("5","image","image"),event("6","audio","audio")],false);
assert.deepEqual(reads,["sticker","fail","image","audio"]);
console.log("PASS receipts, deduplication, standby, missing token and reply after LINE 500");
