import { getVercelOidcTokenSync } from "@vercel/oidc";
import { blocked, providerError } from "./_matsuru-gemini.js";
import { truncateText } from "./line-ai/_text.js";
import { replySchema } from "./_matsuru-memory.js";

const model = "gpt-6-luna";
const effort = "low";
// One switch for both chat and transcription. Never send the direct key to Gateway.
export const useGateway = () => process.env.MATSURU_USE_AI_GATEWAY?.trim() === "1";
export const modelLabel = () => (useGateway() ? "AI Gateway " : "") + model + " " + effort;

function connection() {
  if (useGateway()) {
    // Read the short-lived token from the current Vercel invocation, never at import time.
    return { gateway:true, token:getVercelOidcTokenSync() };
  }
  const token = process.env.MATSURU_OPENAI_API_KEY?.trim();
  if (!token) throw new Error("missing Matsuru credential");
  return { gateway:false, token };
}

// Only the shared developer instructions are cacheable. Keep even long-lived
// memories on the user side of the boundary, without LINE IDs or source hashes.
function turnInput(system, history, reference, message, image) {
  return [
    { role: "developer", content: [
      { type: "input_text", text: system, prompt_cache_breakpoint: { mode: "explicit" } }
    ] },
    ...history.slice(-12)
      .filter(item => item?.role === "user" || item?.role === "assistant")
      .map(item => ({ role: item.role, content: truncateText(item.text, 500) }))
      .filter(item => item.content),
    { role: "user", content: [
      { type: "input_text", text: reference + "\n今回の発言は次のパートです。\n" },
      ...(image ? [{type:"input_image", image_url:image, detail:"auto"}] : []),
      { type: "input_text", text: message }
    ] }
  ];
}

export async function generateOpenAITurn({ system, message, history, reference, image },timeout=14000) {
  const { gateway, token } = connection();
  const url = gateway ? "https://ai-gateway.vercel.sh/v1/responses" : "https://api.openai.com/v1/responses";
  const response = await fetch(url, {
    method: "POST", redirect: "error", signal: AbortSignal.timeout(timeout),
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: gateway ? "openai/" + model : model, store: false,
      reasoning: { effort },
      text: {
        verbosity: "low",
        format: { type: "json_schema", name: "matsuru_turn", strict: true, schema: replySchema }
      },
      max_output_tokens: 1600,
      prompt_cache_key: "matsuru-chat-v1",
      prompt_cache_options: { mode: "explicit" },
      input: turnInput(system, history, reference, message, image)
    })
  });
  if (!response.ok) {
    return providerError(response);
  }

  const result = await response.json();
  if (result.incomplete_details?.reason==="content_filter" || result.output?.some(item=>item.content?.some(p=>p.type==="refusal"))) throw blocked();
  if (result.status !== "completed") throw new Error("incomplete turn");
  const final = result.output?.findLast(item => item.type === "message" && item.role === "assistant" &&
    item.status === "completed" && item.phase !== "commentary");
  const parts = final?.content;
  if (parts?.length !== 1 || parts[0].type !== "output_text") throw new Error("missing reply");
  return JSON.parse(parts[0].text);
}

export async function openAITranscript(bytes, facts) {
  const { gateway, token } = connection();
  const mp3=bytes.toString("ascii",0,3)==="ID3" || bytes[0]===255;
  const mediaType=mp3 ? "audio/mpeg" : "audio/mp4";
  const prompt="日本語の推し活に関する会話。現場、ライブ、初参戦、当落、ファンサ、遠征、うちわなど。聞こえた言葉だけを書き起こす。";
  const keywords=["ライブ","推し活","初参戦","メンカラ","ファンサ","マツルモビー",...facts.filter(x=>x.kind==="oshi").slice(-5).map(x=>x.subject)];
  const headers={Authorization:"Bearer "+token};
  let url, body;
  if (gateway) {
    url="https://ai-gateway.vercel.sh/v4/ai/transcription-model";
    Object.assign(headers,{
      "Content-Type":"application/json",
      "ai-gateway-protocol-version":"0.0.1",
      "ai-transcription-model-specification-version":"4",
      "ai-model-id":"openai/gpt-transcribe"
    });
    body=JSON.stringify({
      audio:bytes.toString("base64"), mediaType,
      providerOptions:{openai:{languages:["ja"],prompt,keywords}}
    });
  } else {
    url="https://api.openai.com/v1/audio/transcriptions";
    body=new FormData();
    body.append("file",new Blob([bytes],{type:mediaType}),mp3?"voice.mp3":"voice.m4a");
    body.append("model","gpt-transcribe");
    body.append("languages[]","ja");
    body.append("prompt",prompt);
    for(const name of keywords) body.append("keywords[]",name);
  }
  const response=await fetch(url,{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(8500),headers,body
  });
  if(!response.ok)return providerError(response);
  const text=(await response.json()).text?.trim();
  if(!text)throw Error("empty transcript");
  return text;
}
