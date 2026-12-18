import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import handler from "../api/matsuru-voice.js";
import { encodeVoice } from "../api/_matsuru-voice.js";
import { playbackReply, enrich } from "../api/_matsuru-media.js";

const pcm=Buffer.alloc(13*48000);
for(let i=0;i<pcm.length/2;i++) pcm.writeInt16LE(Math.round(9000*Math.sin(i*2*Math.PI*440/24000)),i*2);
const {mp3,duration}=encodeVoice(pcm,false);
assert.equal(duration,13000);
const id="ab".repeat(24);
process.env.MATSURU_REDIS_REST_URL="https://test.invalid";
process.env.MATSURU_REDIS_REST_TOKEN="test";
let outcome=mp3.toString("base64");
globalThis.fetch=async (url,options)=>{
  assert.equal(url,"https://test.invalid");
  assert.deepEqual(JSON.parse(options.body),["GET","matsuru:voice:"+id]);
  if(outcome===false) throw Error();
  return Response.json({result:outcome});
};
async function request(range,code,method="GET",key=id){
  const headers={};
  const res={setHeader(k,v){headers[k]=v},status(n){this.code=n;return this},end(bytes){this.bytes=bytes}};
  await handler({method,query:{id:key},headers:{range}},res);
  assert.equal(res.code,code);
  assert.equal(headers["Cache-Control"],"private, no-store");
  if(code<300){
    assert.equal(headers["Content-Type"],"audio/mpeg");
    assert.equal(headers["Accept-Ranges"],"bytes");
    assert.equal(headers["Content-Length"],method==="HEAD"?mp3.length:res.bytes.length);
  }
  return {headers,bytes:res.bytes};
}
assert.deepEqual((await request(undefined,200)).bytes,mp3);
assert.equal((await request("bytes=0-1",200,"HEAD")).bytes,undefined);
const probe=await request("bytes=0-1",206);
assert.equal(probe.headers["Content-Range"],"bytes 0-1/"+mp3.length);
const stream=Buffer.concat([probe.bytes,(await request("bytes=2-",206)).bytes]);
assert.deepEqual(stream,mp3);
assert.deepEqual((await request("bytes=-20",206)).bytes,mp3.subarray(-20));
assert.deepEqual((await request("bytes=25-999999",206)).bytes,mp3.subarray(25));
assert.equal((await request("bytes="+mp3.length+"-",416)).headers["Content-Range"],"bytes */"+mp3.length);
await request("bytes=-0",416);
await request(undefined,405,"POST");
await request(undefined,404,"GET","bad");
outcome=null;
await request(undefined,404);
outcome=false;
await request(undefined,503);
const history=[{role:"assistant",text:"推しの話を聞きたいな！"}];
for(const text of ["声聞こえない","音声が聞こえない😭","再生できない","ボイスが聴けないよ"]) {
  assert.ok(playbackReply(text,history).endsWith(history[0].text));
}
assert.equal(playbackReply("ライブで推しの声が聞こえない",history),undefined);
assert.equal(playbackReply("声で返して",history),undefined);
assert.equal((await enrich({reply:"おめでとう",reaction:"win"},"文字お願い",{state:{}},Date.now(),"today")).some(m=>m.type==="audio"),false);
if(process.argv.includes("--decode")){
  const result=spawnSync("ffmpeg",["-v","error","-i","pipe:0","-f","s16le","pipe:1"],{input:stream});
  assert.equal(result.status,0);
  assert.ok(Math.abs(result.stdout.length/48000-13)<0.1);
  assert.ok(result.stdout.some(b=>b!==0));
  console.log("Decoded non-silent MP3:",result.stdout.length/48000,"seconds");
}
console.log("Matsuru voice checks passed");
