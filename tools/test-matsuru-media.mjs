import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {download,transcribe,moods,imageMessage,replyMessages} from "../docs/api/_matsuru-media.js";
import {memoryCommand,updateFacts,replySchema} from "../docs/api/_matsuru-memory.js";
import {processEvents} from "../docs/api/matsuru-chat.js";
import {randomUUID} from "node:crypto";
Object.assign(process.env,{MATSURU_OPENAI_API_KEY:randomUUID(),MATSURU_LINE_CHANNEL_SECRET:randomUUID(),
  MATSURU_REDIS_REST_URL:"https://test.invalid", MATSURU_REDIS_REST_TOKEN:randomUUID()});
const sample="初めてのライブで手を振ってもらった";
const today="2026-12-14";
const updates=[{kind:"moment",subject:"",value:sample,quote:sample,date:"",replaces:0}];
assert.equal(memoryCommand("思い出を忘れて"),"moments");
assert.equal(updateFacts([],{updates},sample,today)[0].recorded,today);
for(const bad of ["別の話",sample+" 住所",sample+" 座席1列"])assert.deepEqual(updateFacts([],{updates},bad,today),[]);
assert.deepEqual(replySchema.properties.reaction.enum.slice(1),moods);
for(const mood of moods){
  const url=new URL(imageMessage(mood).originalContentUrl);
  const bytes=readFileSync(new URL("../docs"+url.pathname,import.meta.url));
  assert.ok(bytes.length<1000000 && bytes.readUInt16BE()===0xffd8);
}
assert.equal(imageMessage("../bad"),null);
const mp3=Buffer.from("ID3stub");
const image={type:"image",id:"1111"};
let called=0, reply, saved, transcriptCalls=0;
const outputs=[], unexpected=[];
const received=Buffer.from("test-input-m4a");
global.fetch=async(url,opts)=>{
  if(url===process.env.MATSURU_REDIS_REST_URL){
    const [op,arg,...tail]=JSON.parse(opts.body);
    if(String(arg).startsWith("matsuru:voice:"))unexpected.push("audio storage");
    if(op==="SET")return Response.json({result:"OK"});
    if(arg.includes("LRANGE"))return Response.json({result:[[],JSON.stringify({lastVoice:"old"})]});
    if(arg.includes("LTRIM"))saved=tail;
    return Response.json({result:1});
  }
  if(url.endsWith("/v3/token"))return Response.json({access_token:"stub",expires_in:800});
  if(url.endsWith("/message/reply")){reply=JSON.parse(opts.body).messages;outputs.push(reply);return Response.json({});}
  if(url.endsWith("/1111/content")){
    if(!called++)return new Response(null,{status:202});
    return new Response(Buffer.from([255,216,255,217]));
  }
  if(url.endsWith("/2222/content"))return new Response(received);
  if(url.endsWith("/audio/transcriptions")){
    transcriptCalls++;
    assert.equal(opts.body.get("model"),"gpt-transcribe");
    if(transcriptCalls===1)assert.ok(opts.body.getAll("keywords[]").includes("ミオ"));
    else assert.deepEqual(Buffer.from(await opts.body.get("file").arrayBuffer()),received);
    return Response.json({text:sample});
  }
  if(url.endsWith("/responses")){
    const input=JSON.parse(opts.body).input;
    const parts=input.at(-1).content;
    assert.match(input[0].content[0].text,/自分から音声は送れない/);
    if(!parts.some(p=>p.type==="input_image"))assert.equal(parts.at(-1).text,sample);
    const text=JSON.stringify({reply:"すごい！",reaction:"love",updates,remove:[1]});
    return Response.json({status:"completed",output:[{type:"message",role:"assistant",status:"completed",content:[{type:"output_text",text}]}]});
  }
  unexpected.push(url);
  throw Error("unexpected endpoint");
};
await assert.rejects(download({...image,contentProvider:{type:"external"}},"stub"));
assert.equal(await transcribe(mp3,[{kind:"oshi",subject:"ミオ"}]),sample);
const event=message=>({type:"message",webhookEventId:randomUUID(),source:{type:"user",userId:"test"},replyToken:"mock",message});
await processEvents([event(image)]);
assert.deepEqual(reply.map(m=>m.type),["text","image"]);
assert.equal(called,2);
assert.ok(saved && !JSON.stringify(saved).includes("base64") && !JSON.stringify(saved).includes(sample));
await processEvents([event({type:"audio",duration:60001})]);
assert.match(reply[0].text,/1分/);
assert.equal(outputs.length,2);
await processEvents([event({type:"audio",id:"2222",duration:60000})]);
assert.equal(transcriptCalls,2);
assert.equal(outputs.length,3);
assert.deepEqual(reply.map(m=>m.type),["text","image"]);
assert.equal(reply[0].text,"すごい！");
// The compare-and-set still receives the old raw profile, but writes a clean one.
assert.equal(JSON.parse(saved[3]).lastVoice,"old");
assert.equal(JSON.parse(saved[4]).lastVoice,undefined);
assert.ok(!JSON.stringify(saved).includes(received.toString("base64")));
await processEvents([event({type:"text",text:"声で返して！"})]);
assert.equal(outputs.length,4);
assert.deepEqual(reply.map(m=>m.type),["text"]);
assert.match(reply[0].text,/文字で/);
for(const [reaction,input] of [["win","当選した！"],["hug","落選した"],["cake","誕生日！"],["cheer","今日行ってきます"],["love","声で応援して"]]){
  const turn={reply:"メッセージ",reaction};
  assert.deepEqual(replyMessages(turn,input,{state:{}}),[{type:"text",text:turn.reply},imageMessage(reaction)]);
  for(const quiet of ["文字だけで","画像なし"])assert.equal(replyMessages(turn,quiet,{state:{}}).length,1);
  assert.equal(replyMessages(turn,input,{state:{lastReaction:reaction}}).length,1);
}
assert.deepEqual(unexpected,[]);
assert.ok(outputs.flat().every(m=>m.type==="text" || m.type==="image"));
console.log("PASS photo, reactions, inbound transcription, memory privacy, 60s limit, no outbound audio");
