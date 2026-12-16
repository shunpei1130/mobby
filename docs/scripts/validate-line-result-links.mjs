import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import friend from "../api/matsuru-friend.js";
import { chatKey, readMemory, memoryContext, clearMemory, memoryCommand } from "../api/_matsuru-memory.js";
import sessions from "../api/line-ai/link-sessions.js";
import link from "../api/line-ai/liff-link.js";
import { loadUser } from "../api/line-ai/_storage.js";
import { buildPersonalDiagnosisContext } from "../api/line-ai/_prompts.js";

Object.assign(process.env, {
  VERCEL_ENV:"production", LINE_AI_PERSONAL_RESULT_LINKING:"true", MOBBY_LINE_AI_SECRET:"unit",
  LIFF_ID:"test", LINE_LOGIN_CHANNEL_ID:"123", LINE_LOGIN_CHANNEL_SECRET:"test",
  LINE_CHANNEL_SECRET:"test", LINE_ADD_URL:"https://lin.ee/test",
  MATSURU_LIFF_ID:"2013158623-test", MATSURU_LINE_CHANNEL_SECRET:"unit",
  MATSURU_REDIS_REST_URL:"https://redis.test", MATSURU_REDIS_REST_TOKEN:"unit"
});
delete process.env.BLOB_READ_WRITE_TOKEN;
const user = "U"+"a".repeat(32), other = "U"+"b".repeat(32);
const today = "2026-01-01", key = chatKey(user);
const db = new Map();
function redis([op,k,v,a,b,c,d,e,f]) {
  if (op === "SET") { db.set(k,v); return "OK"; }
  if (op === "GET") return db.get(k) ?? null;
  if (op === "EXISTS") return Number(db.has(k));
  assert.equal(op,"EVAL");
  if (k.includes("INCR")) return 1;
  if (k.includes("LRANGE")) return [[],db.get(b) || ""];
  if (k.includes("local ticket")) {
    if (db.get(a) !== c) return -1;
    if ((db.get(b) || "") !== d) return 0;
    db.set(b,e);
    db.set(a,f);
    return 1;
  }
  if (k.includes("~= ARGV[1]") && !k.includes("RPUSH")) {
    if (db.get(a) !== c) return 0;
    db.set(b,d);
    db.set(a,e);
    return 1;
  }
  assert.ok(k.includes("RPUSH"));
  db.set(b,d);
  return 1;
}
globalThis.fetch = async (url,options) => {
  if (url === "https://redis.test") return Response.json({result:redis(JSON.parse(options.body))});
  const u = new URL(url);
  assert.equal(u.origin,"https://api.line.me");
  if (u.pathname === "/v2/profile") return Response.json({userId:user});
  assert.equal(u.pathname,"/oauth2/v2.1/verify");
  if (u.search) return Response.json({client_id:"2013158623",expires_in:600});
  const params = new URLSearchParams(options.body), token = params.get("id_token");
  return Response.json({aud:token === "wrong" ? "other" : params.get("client_id"),
    sub:token === "other" ? other : user, exp:Date.now()/1000+600});
};
async function post(handler,body,expected=200) {
  const res = {setHeader(){},status(n){this.code=n;return this},json(x){this.data=x}};
  await handler({method:"POST",headers:{host:"www.mobby.online",origin:"https://www.mobby.online",
    "content-type":"application/json"},body},res);
  assert.equal(res.code,expected,JSON.stringify(res.data));
  return res.data;
}
const start = async diagnosis => new URL((await post(friend,{action:"start-result",diagnosis})).liffUrl).searchParams.get("r");
const read = async () => (await readMemory(key,today)).state;
const userKey = createHash("sha256").update(user+":unit").digest("hex");
for (const source of ["16school","16love","16renai","16night"]) {
  const result = process.argv[2] ? JSON.parse(readFileSync(process.argv[2]+"/dual-"+source+"Male.json","utf8")) :
    {source,resultName:"タイプ"+source,resultId:"A",traits:["好奇心"],resultSummary:"テスト"};
  const diagnosis = {...result,email:"private@example.invalid"};
  const {sessionId} = await post(sessions,diagnosis);
  assert.ok((await post(link,{sessionId,idToken:"valid"})).linked);
  await post(link,{sessionId,idToken:"other"},409);
  const prompt = buildPersonalDiagnosisContext(await loadUser(userKey));
  assert.ok(prompt.includes(result.resultName) && prompt.includes(result.traits[0]));
  const s = await start(diagnosis);
  const body = {action:"link-result",s,userId:other};
  await post(friend,{...body,idToken:"wrong"},401);
  await post(friend,{...body,...(source==="16night"?{accessToken:"test"}:{idToken:"valid"})});
  await post(friend,{...body,idToken:"valid"});
  await post(friend,{...body,idToken:"other"},410);
  const context = memoryContext(await read(),today);
  assert.ok(context.includes(result.resultName) && context.includes(result.traits[0]));
  assert.ok(!context.includes(diagnosis.email) && !prompt.includes(diagnosis.email));
  assert.equal((await read()).diagnoses[0].source,source);
}
assert.equal((await read()).diagnoses.length,4);
assert.equal((await readMemory(chatKey(other),today)).state.diagnoses.length,0);
await clearMemory(key,memoryCommand("診断結果を忘れて"),today);
assert.equal((await read()).diagnoses.length,0);
await clearMemory(key,"off",today);
const s = await start({source:"16night",resultName:"test",resultId:"id"});
await post(friend,{action:"link-result",s,idToken:"valid"},409);
assert.equal((await read()).diagnoses.length,0);
console.log("PASS: 4 diagnoses x 2 LINE companions, identity, replay, deletion and opt-out");
