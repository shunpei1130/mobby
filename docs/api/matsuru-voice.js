import { redis } from "./_matsuru-redis.js";

// LINE fetches the short-lived synthesized reply over HTTPS. No uploaded media here.
export default async function handler(req,res) {
  res.setHeader("Cache-Control","private, no-store");
  if (!["GET","HEAD"].includes(req.method)) {
    res.setHeader("Allow","GET, HEAD");
    return res.status(405).end();
  }
  const id=req.query?.id;
  if (typeof id !== "string" || !/^[a-f0-9]{48}$/.test(id)) return res.status(404).end();
  let data;
  try {
    data=await redis("GET","matsuru:voice:"+id);
  } catch {
    res.setHeader("Retry-After","2");
    return res.status(503).end();
  }
  if (!data) return res.status(404).end();
  const bytes=Buffer.from(data,"base64");
  const size=bytes.length;
  res.setHeader("Content-Type","audio/mpeg");
  res.setHeader("Accept-Ranges","bytes");
  // Media players can probe the first two bytes before requesting the stream.
  // Ignore unsupported multi-range requests and Range on HEAD.
  const match=req.method==="GET" && /^bytes=(\d*)-(\d*)$/i.exec(req.headers?.range?.trim());
  if (match && (match[1] || match[2])) {
    const start=match[1] ? Number(match[1]) : Math.max(0,size-Number(match[2]));
    const end=match[1] && match[2] ? Math.min(size-1,Number(match[2])) : size-1;
    if (start>end) {
      res.setHeader("Content-Range","bytes */"+size);
      return res.status(416).end();
    }
    res.setHeader("Content-Range",`bytes ${start}-${end}/${size}`);
    res.setHeader("Content-Length",end-start+1);
    return res.status(206).end(bytes.subarray(start,end+1));
  }
  res.setHeader("Content-Length",size);
  res.status(200).end(req.method==="HEAD" ? undefined : bytes);
}
