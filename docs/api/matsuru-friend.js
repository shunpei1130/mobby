import { createHash, randomBytes } from "node:crypto";
import { redis } from "./_matsuru-redis.js";
import { linkResult } from "./_matsuru-memory.js";
import { sanitizeDiagnosisPayload } from "./line-ai/_storage.js";

const hash = value => createHash("sha256").update(value).digest("hex");
const random = () => randomBytes(16).toString("hex");
const valid = value => typeof value === "string" && /^[a-f0-9]{32}$/.test(value);
const channel = "2013158623";

const labels = new Map([
  ["16school","学校モビー診断"], ["16love","メンヘラモビー診断"],
  ["16renai","恋愛モビー診断"], ["16night","夜職モビー診断"]
]);

// Use LINE's verified subject only. Never accept a client-supplied user ID.
async function resultOwner({idToken, accessToken}) {
  if (typeof idToken === "string" && idToken && idToken.length <= 8192) {
    const result = await fetch("https://api.line.me/oauth2/v2.1/verify", {
      method:"POST", body:new URLSearchParams({id_token:idToken, client_id:channel}),
      signal:AbortSignal.timeout(6000), redirect:"error"
    });
    if (!result.ok) return null;
    const claims = await result.json();
    return claims.aud === channel && claims.exp > Date.now()/1000 ? claims.sub : null;
  }
  if (await verifyAccess(accessToken) !== 200) return null;
  const response = await fetch("https://api.line.me/v2/profile", {
    headers:{Authorization:"Bearer " + accessToken}, signal:AbortSignal.timeout(6000), redirect:"error"
  });
  return response.ok ? (await response.json()).userId : null;
}

async function verifyAccess(accessToken) {
  if (!accessToken || typeof accessToken !== "string" || accessToken.length > 4096) return 401;
  const verify = await fetch("https://api.line.me/oauth2/v2.1/verify?access_token=" +
    encodeURIComponent(accessToken), { signal: AbortSignal.timeout(6000), redirect: "error" });
  if (!verify.ok) return [400,401].includes(verify.status) ? 401 : 503;
  const info = await verify.json();
  if (info.client_id !== channel || !(info.expires_in > 0)) return 401;
  return 200;
}

async function friendship(accessToken) {
  const code = await verifyAccess(accessToken);
  if (code !== 200) return code;
  const status = await fetch("https://api.line.me/friendship/v1/status", {
    headers: { Authorization: "Bearer " + accessToken },
    signal: AbortSignal.timeout(6000), redirect: "error"
  });
  if (!status.ok) return status.status === 401 ? 401 : 503;
  const { friendFlag } = await status.json();
  return friendFlag === true ? 200 : friendFlag === false ? 403 : 503;
}

// Keep the original owner on verification. Repeated LINE callbacks never extend TTL.
const confirm = `
local v = redis.call('GET',KEYS[1])
if not v then return 0 end
if string.sub(v,1,2)=='p:' then
  redis.call('SET',KEYS[1],'v:'..string.sub(v,3),'EX',300)
end
return 1`;
const redeem = `
local v = redis.call('GET',KEYS[1])
if v=='p:'..ARGV[1] then return 0 end
if v~='v:'..ARGV[1] then return -1 end
redis.call('DEL',KEYS[1])
return 1`;
const limit = `
local count = redis.call('INCR',KEYS[1])
if count==1 then redis.call('EXPIRE',KEYS[1],60) end
return count`;

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const reply = (code, data = {}) => res.status(code).json({ ok: code === 200, ...data });
  if (req.method !== "POST") return reply(405);
  const h = req.headers;
  if (!/^application\/json\b/i.test(h["content-type"]) || h.origin !== "https://" + h.host) return reply(400);
  const { action, s, accessToken } = req.body || {};
  const preview = process.env.VERCEL_ENV !== "production";
  const liffId = process.env.MATSURU_LIFF_ID;
  // #76 uses the original LIFF endpoint. Never downgrade on Redis/LINE errors.
  if (!liffId || !process.env.MATSURU_REDIS_REST_URL || !process.env.MATSURU_REDIS_REST_TOKEN) {
    if (!preview && (action === "config" || action === "start")) {
      return reply(200, { mode: "line", liffId: "2013158623-aJnEEXHN" });
    }
    return reply(503);
  }
  if (!/^2013158623-[a-zA-Z0-9]+$/.test(liffId) ||
      (preview && liffId === "2013158623-aJnEEXHN") ||
      (!preview && liffId === "2013158623-oPcQAlB4")) return reply(503);
  if (action === "config") return reply(200, { liffId });
  if (!["start","confirm","redeem","start-result","link-result"].includes(action)) return reply(400);
  const ns = "stan:" + hash(h.host) + ":";
  const key = id => ns + hash(id);
  const cookie = id => "__Host-stan-" + id;
  try {
    const ip = h["x-vercel-forwarded-for"] || req.socket?.remoteAddress || "local";
    const count = await redis("EVAL", limit, 1, ns + action + ":" + hash(ip));
    if (count > (action === "redeem" ? 300 : 60)) return reply(429);
    if (action === "start-result" || action === "link-result") {
      if (!process.env.MATSURU_LINE_CHANNEL_SECRET || liffId === "2013158623-aJnEEXHN") return reply(503);
      // Distinct keys keep result tickets out of the stan quiz's friend-verification flow.
      const ticket = id => ns + "result:" + hash(id);
      if (action === "start-result") {
        const data = sanitizeDiagnosisPayload(req.body.diagnosis);
        if (!data || !labels.has(data.source) || !data.resultId) return reply(400);
        const {source,resultId,resultName,resultSummary,traits,detailSections} = data;
        const payload = {source,sourceLabel:labels.get(source),resultId,resultName,resultSummary,traits,
          detailSections:detailSections.slice(0,4).map(({title,body}) => ({title,body:body.slice(0,200)}))};
        const id = random();
        if (await redis("SET", ticket(id), JSON.stringify(payload), "EX", 1800, "NX") !== "OK") return reply(503);
        return reply(200, {liffUrl:"https://liff.line.me/" + liffId + "?r=" + id});
      }
      if (!valid(s)) return reply(400);
      if (!await redis("EXISTS",ticket(s))) return reply(410);
      const owner = await resultOwner(req.body);
      if (typeof owner !== "string" || !/^U[a-f0-9]{32}$/i.test(owner)) return reply(401);
      return reply(await linkResult(ticket(s), owner));
    }
    if (action === "start") {
      const id = random(), secret = random();
      if (await redis("SET", key(id), "p:" + hash(secret), "EX", 900, "NX") !== "OK") return reply(503);
      res.setHeader("Set-Cookie", cookie(id) + "=" + secret + "; Path=/; Max-Age=1200; Secure; HttpOnly; SameSite=Lax");
      return reply(200, { s: id, liffId });
    }
    if (!valid(s)) return reply(400);
    if (action === "confirm") {
      if (!await redis("EXISTS", key(s))) return reply(410);
      const code = await friendship(accessToken);
      if (code !== 200) return reply(code);
      return reply(await redis("EVAL", confirm, 1, key(s)) === 1 ? 200 : 410);
    }
    const secret = req.cookies?.[cookie(s)];
    if (!valid(secret)) return reply(410);
    const result = await redis("EVAL", redeem, 1, key(s), hash(secret));
    if (result === -1) return reply(410);
    if (result === 1) res.setHeader("Set-Cookie", cookie(s) + "=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax");
    return reply(200, { friend: result === 1, preview });
  } catch {
    // Exception messages can contain URLs or credentials.
    return reply(503);
  }
}
