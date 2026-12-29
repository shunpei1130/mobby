// Run with node tools/test-matsuru-gateway.mjs. Synthetic data, no network.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { generateOpenAITurn } from "../docs/api/_matsuru-openai.js";
import { transcribe, mediaGuide } from "../docs/api/_matsuru-media.js";
import handler, { processEvents } from "../docs/api/matsuru-chat.js";

const direct=randomUUID(), oidc=randomUUID(), backup=randomUUID();
Object.assign(process.env,{
  MATSURU_OPENAI_API_KEY:direct, VERCEL_OIDC_TOKEN:oidc,
  MATSURU_LINE_CHANNEL_SECRET:randomUUID(), MATSURU_REDIS_REST_URL:"https://redis.invalid",
  MATSURU_REDIS_REST_TOKEN:randomUUID()
});
delete process.env.MATSURU_USE_AI_GATEWAY;
delete process.env.GEMINI_API_KEY;
const args={system:mediaGuide,history:[{role:"user",text:"聞いて"}],message:"当選した！",
  image:"data:image/jpeg;base64,/9j/2Q==",reference:"test"};
const bytes=Buffer.from("fake m4a");
const facts=[{kind:"oshi",subject:"ソラネ"}];
const result={reply:"よかったね！",updates:[],remove:[],reaction:"win"};
const sent=[],requests=[];
let status=200;
global.fetch=async(url,opts)=>{
  if(url===process.env.MATSURU_REDIS_REST_URL){
    const [op,key]=JSON.parse(opts.body);
    if(op==="SET")return Response.json({result:"OK"});
    if(key.includes("LRANGE"))return Response.json({result:[[],null]});
    return Response.json({result:1});
  }
  if(url.endsWith("/v3/token"))return Response.json({access_token:"stub",expires_in:3600});
  if(url.endsWith("/message/reply")){
    sent.push(JSON.parse(opts.body).messages);
    return Response.json({});
  }
  requests.push({url,...opts});
  if(url.startsWith("https://generativelanguage.googleapis.com/")){
    const body=JSON.parse(opts.body);
    const text=body.generationConfig.responseJsonSchema ? JSON.stringify({...result,reply:"予備の返答"}) : "文字起こし";
    return Response.json({candidates:[{finishReason:"STOP",content:{parts:[{text}]}}]});
  }
  if(status!==200)return Response.json({error:{code:status===400?"content_filter":"unavailable"}},{status});
  if(url.endsWith("/responses"))return Response.json({status:"completed",output:[{
    type:"message",role:"assistant",status:"completed",content:[{type:"output_text",text:JSON.stringify(result)}]
  }]});
  return Response.json({text:"ライブ"});
};
assert.deepEqual(await generateOpenAITurn(args),result);
assert.equal(await transcribe(bytes,facts),"ライブ");
const [chat,stt]=requests.splice(0);
assert.equal(chat.url,"https://api.openai.com/v1/responses");
assert.equal(stt.url,"https://api.openai.com/v1/audio/transcriptions");
assert.ok([chat,stt].every(r=>r.headers.Authorization==="Bearer "+direct));
process.env.MATSURU_USE_AI_GATEWAY="1";
// A stale direct key must not take precedence. Both requests use the Vercel credential.
assert.deepEqual(await generateOpenAITurn(args),result);
assert.equal(await transcribe(bytes,facts),"ライブ");
const [via,transcription]=requests.splice(0);
assert.equal(via.url,"https://ai-gateway.vercel.sh/v1/responses");
assert.equal(transcription.url,"https://ai-gateway.vercel.sh/v4/ai/transcription-model");
for(const request of [via,transcription]){
  assert.equal(request.headers.Authorization,"Bearer "+oidc);
  assert.equal(request.redirect,"error");
  assert.ok(!JSON.stringify(request).includes(direct));
}
assert.deepEqual(JSON.parse(via.body),{...JSON.parse(chat.body),model:"openai/gpt-6-luna"});
assert.equal(transcription.headers["ai-model-id"],"openai/gpt-transcribe");
const {audio,mediaType,providerOptions}=JSON.parse(transcription.body);
assert.equal(mediaType,"audio/mp4");
assert.deepEqual(Buffer.from(audio,"base64"),bytes);
assert.deepEqual(providerOptions.openai,{languages:stt.body.getAll("languages[]"),
  prompt:stt.body.get("prompt"), keywords:stt.body.getAll("keywords[]")});
delete process.env.MATSURU_OPENAI_API_KEY;
const res={setHeader(){},status(code){this.code=code;return this},end(){}};
await handler({method:"POST",body:Buffer.from("{}"),headers:{}},res);
assert.equal(res.code,401);
const event=(text,type="message")=>({type,source:{type:"user",userId:"example"},replyToken:randomUUID(),
  webhookEventId:randomUUID(),message:{type:"text",text}});
process.env.VERCEL_OIDC_TOKEN=randomUUID();
await processEvents([event("","follow"),event("今日はライブだよ")]);
assert.match(sent[0][0].text,/Vercel AI Gateway/);
assert.equal(sent[1][0].text,result.reply);
assert.equal(requests.length,1);
assert.equal(requests[0].headers.Authorization,"Bearer "+process.env.VERCEL_OIDC_TOKEN);
process.env.GEMINI_API_KEY=backup;
for(status of [402,403,429,503]){
  requests.length=0;
  await processEvents([event("音声でお祝いして")]);
  assert.equal(sent.at(-1)[0].text,"予備の返答");
  assert.equal(await transcribe(bytes,facts),"文字起こし");
  assert.equal(requests.length,4);
  for(const i of [0,2]){
    assert.equal(requests[i].url,i===0?via.url:transcription.url);
    const failover=requests[i+1];
    assert.equal(new URL(failover.url).hostname,"generativelanguage.googleapis.com");
    assert.equal(failover.headers["x-goog-api-key"],backup);
    assert.ok(!JSON.stringify(failover).includes(process.env.VERCEL_OIDC_TOKEN));
  }
}
status=400;
requests.length=0;
await processEvents([event("検証用")]);
assert.equal(requests.length,1);
assert.match(sent.at(-1)[0].text,/もう一度/);
delete process.env.VERCEL_OIDC_TOKEN;
process.env.MATSURU_OPENAI_API_KEY=direct;
requests.length=0;
await processEvents([event("接続障害")]);
assert.equal(requests.length,1);
assert.equal(new URL(requests[0].url).hostname,"generativelanguage.googleapis.com");
assert.equal(sent.at(-1)[0].text,"予備の返答");
assert.ok(sent.flat().every(m=>["text","image"].includes(m.type)));
console.log("PASS Gateway parity, OIDC rotation and isolation, no direct calls, Gemini backup, safety, no audio replies");
