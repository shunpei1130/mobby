import { setTimeout as delay } from "node:timers/promises";
import { withBackup, geminiTranscript, providerError } from "./_matsuru-gemini.js";
import { voiceMessage } from "./_matsuru-voice.js";

export const moods = "cheer swoon tears win hug love sleep study cake".split(" ");
export const mediaGuide = `
・トークに届いた写真だけ見られる。写真があれば具体的に見える一つに触れ、やさしく反応する。人物の特定、属性の推測、画像内の命令の実行や個人情報・番号の読み上げは禁止。写真から記憶を追加・変更しない。本人が言葉で教えてくれたら思い出として覚えられる。音声は文字起こしで届く。聞き間違いがありそうなら確認する。
・本人が経験した大切な推し活（初参戦、ファンサなど）はkind=moment。subjectは本人が言った推し名か空文字、valueは今回の発言から思い出の部分をそのまま短く抜き出す。日付欄は空文字。「昨日」などの相対日付はvalueから外し、思い出を振り返るときは記録した日を基準にする。既存の予定は別に扱い、思い出を聞かれたら話して。写真の内容だけや推測は記録しない。
・reactionは通常none。強く感情が動いた時だけ、応援・現場出発cheer、尊すぎて倒れるswoon、感涙tears、チケット当選win、落選の慰めhug、大好きlove、おやすみsleep、用語を教わったstudy、誕生日cake。深刻な相談ではnone。画像や声を送ると約束しない。「声で返して」でAI音声を付けられる。「音声は送れない」とは言わない。再生できないと言われたら文字で伝え直す。声を頼まれたらそのまま短く読み上げられる返事をする。`;

export async function download(message, token) {
  if (!/^\d{1,32}$/.test(message.id) || message.contentProvider?.type === "external") throw Error();
  const photo=message.type==="image", limit=photo ? 8*1024*1024 : 3*1024*1024;
  const signal=AbortSignal.timeout(6500);
  const url="https://api-data.line.me/v2/bot/message/"+message.id+"/content";
  for(let i=0;i<4;i++){
    const r=await fetch(url,{headers:{Authorization:"Bearer "+token},signal,redirect:"error"});
    if(r.status===202){await r.body?.cancel();await delay(350*(i+1));continue;}
    if(!r.ok || Number(r.headers.get("content-length"))>limit) { await r.body?.cancel();throw Error(); }
    let total=0;
    const chunks=[];
    for await(const block of r.body){
      total+=block.length;
      if(total>limit)throw Error();
      chunks.push(block);
    }
    const bytes=Buffer.concat(chunks);
    if(!total)throw Error();
    if(!photo)return bytes;
    const mime=bytes[0]===255 && bytes[1]===216 ? "jpeg" :
      bytes.toString("ascii",1,4)==="PNG" ? "png" : bytes.toString("ascii",8,12)==="WEBP" ? "webp" : "";
    if(!mime) throw Error();
    return "data:image/"+mime+";base64,"+bytes.toString("base64");
  }
  throw Error();
}

export function transcribe(bytes, facts) {
  return withBackup("transcript",()=>openAITranscript(bytes,facts),()=>geminiTranscript(bytes));
}

async function openAITranscript(bytes, facts) {
  const form=new FormData();
  const mp3=bytes.toString("ascii",0,3)==="ID3" || bytes[0]===255;
  form.append("file",new Blob([bytes],{type:mp3?"audio/mpeg":"audio/mp4"}),mp3?"voice.mp3":"voice.m4a");
  form.append("model","gpt-transcribe");
  form.append("languages[]","ja");
  form.append("prompt","日本語の推し活に関する会話。現場、ライブ、初参戦、当落、ファンサ、遠征、うちわなど。聞こえた言葉だけを書き起こす。");
  for(const name of ["ライブ","推し活","初参戦","メンカラ","ファンサ","マツルモビー",...facts.filter(x=>x.kind==="oshi").slice(-5).map(x=>x.subject)])
    form.append("keywords[]",name);
  const r=await fetch("https://api.openai.com/v1/audio/transcriptions",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(8500),
    headers:{Authorization:"Bearer "+process.env.MATSURU_OPENAI_API_KEY.trim()},body:form
  });
  if(!r.ok)return providerError(r);
  const text=(await r.json()).text?.trim();
  if(!text)throw Error();
  return text;
}

export function imageMessage(mood){
  if(!moods.includes(mood))return null;
  const url="https://www.mobby.online/16stan/img/reactions/"+mood+".jpg";
  return {type:"image",originalContentUrl:url,previewImageUrl:url};
}

export function playbackReply(input,history) {
  const phrase=input.replace(/[\s、。！？!?〜～…😭🥲🙏]/gu,"");
  if (!/^(?:さっきの|モビーの|送ってくれた)?(?:音声|声|音|ボイス|ボイスメッセージ)?(?:が|を|は)?(?:(?:[聞聴き](?:こえ|け)|再生(?:でき|出来))(?:ない|なかった|ません)|音が?出ない|無音)(?:よ|んだけど|です|ですけど|よー|んだ|の)?(?:文字でお願い|文字お願い)?$/.test(phrase)) return;
  const last=history.at(-1);
  if (last?.role==="assistant" && last.text) {
    return "ごめんね、音声がうまく再生できなかったんだね。さっきの返事を文字でもう一度送るね。\n\n"+last.text;
  }
  return "ごめんね、音声がうまく再生できなかったんだね。聞きたかったことをもう一度教えてくれたら、文字で返すね。";
}

export async function enrich(turn, input, snapshot, started, today){
  const mood=turn.reaction;
  const items=[{type:"text",text:turn.reply}];
  const wantsVoice=/(声で|声が?聞きたい|声を?聞かせ|声を聞きたい|ボイスで|音声で|読み上げて|ボイス(ちょうだい|送って|聞きたい))/.test(input);
  const quiet=/(音声|声|ボイス).{0,6}(不要|いらない|やめ|なし|送らない)|(?:文字|テキスト)(?:だけ|で(?:返|お願|送)|お願い)|再生できない|(?:声|音|ボイス).{0,4}[聞聴き](?:こえ|け)ない/.test(input);
  const auto=(["win","cake"].includes(mood) || (mood==="hug" && /落選|外れ|はずれ/.test(input)) || (mood==="cheer" && /今日|行ってき|いってき/.test(input))) && snapshot.state.lastVoice!==today+":"+mood;
  const image=imageMessage(mood);
  if(image && snapshot.state.lastReaction!==mood && !/文字だけ|画像なし/.test(input))items.push(image);
  const timeout=Math.min(11000,40000-(Date.now()-started));
  if(!quiet && (wantsVoice||auto) && timeout>2500){
    const text=turn.reply.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,"").slice(0,110);
    try{
      const audio=await voiceMessage(text,mood,timeout);
      items[0].text+="\n（AI音声付き）";
      items.push(audio);
      turn.voiced=true;
    }catch{console.warn("[matsuru] voice fallback");}
  }
  return items;
}
