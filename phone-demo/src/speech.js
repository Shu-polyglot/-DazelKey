/* ===== 声：読み上げ文・意図・間・相槌・再生。voice.js / modern.js の同名の関数を置き換える ===== */
const TENANT="@@TENANT@@", CLIPS=@@CLIPS@@, CLOUD=@@CLOUD@@;
const PROFILE={izakaya:{style:"friendly",rate:1.05},suido:{style:"calm",rate:.98}}[TENANT];
VOICE.rate=PROFILE.rate;
/* ---- 台本：挨拶と最終確認は丁寧に、質問はやわらかく。上から順に当てる（日時・名前などの中身には触れない） ---- */
const SCRIPT=[
  ["お伺いしてもよろしいでしょうか","教えていただけますか"],["承知いたしました","承知しました"],["いただけますでしょうか","いただけますか"],
  ["すみません、うまく聞き取れませんでした。","すみません、ちょっと聞き取れなくて。"],["をもう一度お願いします。","をもう一度いいですか。"],
  ["日にちをもう一度、「何月何日」で教えてください。","日にちをもう一度、何月何日か教えていただけますか。"],
  ["お名前をお願いします。","お名前は、何とおっしゃいますか。"],["お電話番号をお願いします。","お電話番号を教えていただけますか。"],
  ["。合っていますか。","。以上で、お間違いないでしょうか。"],["合っていますか。","お間違いないでしょうか。"],["失礼します。","失礼いたします。"],
  ...{izakaya:[
    ["ご用件をどうぞ。","今日は、どのようなご用件でしょうか。"],["はい、ご予約ですね。ありがとうございます。","はい、ご予約ありがとうございます。"],
    ["ご希望の日はいつですか。","日にちは、いつがいいですか。"],["何時ごろがいいですか。","お時間は、何時ごろがいいですか。"],["何名様ですか。","何名様でしょうか。"],
    ["お席を確認しますね。はい、ご用意できます。","空き状況を確認しますね。はい、お取りできます。"],["お席を確認しますね。","空き状況を確認しますね。"],["お待ちしています。",""]],
  suido:[
    ["はい。それは不安ですよね。大丈夫ですよ。","ああ、それはご不安ですよね。"],["はい。それはお困りですね。","ああ、それはお困りですね。"],
    ["かしこまりました。水が出たままだと","そうでしたか、ご不安ですよね。水が出たままだと"],["先に、水を止めましょう。","先に水を止めたいので、"],
    ["どんな様子ですか。","どんなご様子でしょうか。"],["場所はどちらですか。","場所は、どのあたりでしょうか。"],["ご住所を、お部屋番号までお願いします。","ご住所を、お部屋番号まで教えていただけますか。"],
    ["ありがとうございます。すぐに担当者を","かしこまりました。すぐに担当者を"],["到着の目安は、担当者からお電話します。","到着の目安は、お電話でお知らせします。"]]}[TENANT]];
function script(t){
  t=SCRIPT.reduce((x,[a,b])=>x.split(a).join(b),t);
  if(S.ended&&S.done==="reserve"&&TENANT==="izakaya")t=t.replace("お電話ありがとうございました。","ご来店、お待ちしております。");
  return t.replace(/^(ああ、それは[^。]*。)[^。]*(?:んですね|水漏れですね)。(?=先に水を)/,"$1"); // 急ぎの場面は、共感のあとすぐ止水の案内へ
}
/* ---- クラウド音声へ渡す文：固有名詞と番号だけ読みを固定し、抑揚の手がかりになる漢字は残す ---- */
function cloudText(t){
  for(const [a,b] of WORDS)t=t.split(a).join(b);
  return t.replace(/0\d{1,3}-\d{2,4}-\d{3,4}/g,x=>x.split("-").map(y=>digits(y).replace(/ /g,"")).join("、"))
    .replace(/（([日月火水木金土])）/g,"$1曜日").replace(/(\d+)号室/g,(_,n)=>digits(n).replace(/ /g,"")+"号室").replace(/(\d),(?=\d{3})/g,"$1")
    .replace(/[「」『』【】〈〉*_#|｜<>]/g,"").replace(/か。$/,"か？")
    .replace(TENANT==="izakaya"?/^(お電話ありがとうございます|はい、ご予約ありがとうございます|ご予約ありがとうございます|ご来店、お待ちしております|それは、おめでとうございます)。$/:/$^/,"$1！").trim(); // 居酒屋の挨拶と締めは明るく
}
/* ---- 意図：間の長さと、サーバーへ渡す種別に使う ---- */
const ACKS=/^(はい、ありがとうございます|ありがとうございます|はい|そうなんですね|かしこまりました|承知しました|失礼しました|よかったです)。$/;
function intentOf(p,st=S){
  if(st&&st.greeting)return "greeting";
  if(ACKS.test(p))return "acknowledgement";
  if(/お困り|不安|ご心配|安心ですね|おめでとう/.test(p))return "empathy";
  if(/(ですね|確認しますね)。$|お間違いないでしょうか。$/.test(p))return "confirmation";
  if(st&&st.ended)return "closing";
  return ASK.test(p)?"question":"answer";
}
/* ---- 間（ミリ秒）：種類ごとの幅から選び、直前と近い長さは選び直す。音声の前後の無音は再生時に切るので、これがそのまま聞こえる間になる ---- */
const PAUSE={ack:[100,200],clause:[150,250],question:[200,300],confirm:[250,400],look:[500,900],startAck:[200,400],start:[400,800]}, lastPause={};
function pause(k){
  const [a,b]=PAUSE[k];let v;do v=Math.round(a+Math.random()*(b-a));while(Math.abs(v-lastPause[k])<(b-a)*.12);
  return lastPause[k]=v;
}
function restKind(a,b){
  if(/状況を確認しますね。$/.test(a))return "look"; // 調べる一拍。ここだけ長めに待つ
  if(/お間違いないでしょうか。$/.test(b)||/^確認しますね。$/.test(a)||/^確認しますね。$/.test(b))return "confirm";
  if(["acknowledgement","empathy"].includes(intentOf(a)))return "ack";
  return ASK.test(b)?"question":"clause";
}
const startKind=p=>["acknowledgement","empathy"].includes(intentOf(p))||/^はい、/.test(p)?"startAck":"start";
/* ---- 相づち：お客様の言葉で決める（乱数は使わない）。聞いている／理解した／共感 ---- */
const THINKING=/^(ええ?っ?と|えーっ?と|うー?ん|あのー?|えー+|そうですね|ちょっと待って(ください)?|少々お待ちください)[ー、。…\s]*$/, YESONLY=/^(はい|ええ|うん|いいですよ|お願いします)[。、\s]*$/;
const HEADS=[["yes",/^はい。/],["thanks",/^(はい、)?ありがとうございます。/],["accept",/^かしこまりました。/],["accept2",/^承知しました。/],["understand",/^そうなんですね。/]];
const ACK={yes:"はい。",thanks:"ありがとうございます。",accept:"かしこまりました。",accept2:"承知しました。",understand:"そうなんですね。"};
function kindsOf(said){
  if(/[?？]$|(です|ます|でしょう)か[。]?$|教えて/.test(said))return ["yes"];                               // 質問には、まず返事
  if(/変更|変え|やっぱり|じゃなく|ではなく|ください|お願い|たい(です|のです|んです)?[。が]*$/.test(said))return ["accept","accept2"]; // 依頼：理解した
  if(isNew("name")||isNew("tel")||isNew("addr"))return ["thanks","yes"];                                   // 名前や番号を教えてくれた
  if(TENANT==="suido"&&said.length>=14&&Object.values(S.fresh||{}).filter(Boolean).length<2)return ["understand","yes"];       // 事情を話してくれた
  return ["yes","thanks"];                                                                              // 聞いている
}
function acknowledge(t){
  const said=([...S.lines].reverse().find(l=>l[0]==="me")||[])[1]||"";
  if(/もう一度|聞き取れなくて/.test(t)&&/^すみません/.test(t)){
    if(THINKING.test(said)){S.ack="";return "はい、ゆっくりで大丈夫ですよ。"} // 考えている人を急かさない
    if(YESONLY.test(said)&&["name","tel","addr","date"].includes(S.await)){S.ack="";return "はい、お願いします。"}
  }
  if(TENANT==="izakaya"&&!S.cheered&&/誕生日|記念日|お祝い/.test(said)){S.cheered=true;S.ack="";return "それは、おめでとうございます。"+t.replace(/^(はい|かしこまりました|ありがとうございます)。/,"")}
  const head=HEADS.find(h=>h[1].test(t));
  if(head){
    const rest=t.replace(head[1],"");
    if(head[0]==="accept"&&S.ack==="accept"&&rest){S.ack="accept2";return ACK.accept2+rest}
    if(head[0]===S.ack&&rest&&!S.done&&!S.ended){S.ack="";return rest}
    S.ack=head[0];return t;
  }
  if(OPEN.test(t)||/^(ああ、|それは|そうでしたか|では、|確認しますね)/.test(t)){S.ack="";return t}
  const k=kindsOf(said).find(x=>x!==S.ack);S.ack=k||"";return k?ACK[k]+t:t; // 同じ相づちは続けない。相づちは作り置きの音声なので、すぐ返せる
}
/* ---- 言い直し：直ったところだけを受け止め、最初からは繰り返さない ---- */
const FACTS={izakaya:{date:s=>heardDate(s.date),time:s=>ft(s.time),party:s=>s.party+"名様",name:s=>s.name+"様",tel:s=>s.tel,note:s=>`「${s.note}」`},
  suido:{addr:s=>s.addr,when:()=>whenText(),name:s=>s.name+"様",tel:s=>s.tel,note:s=>`「${s.note}」`}}[TENANT];
const facts=()=>Object.fromEntries(Object.keys(FACTS).map(k=>[k,k==="when"?`${S.slots.now}/${+S.slots.date}/${S.slots.i}`:String(S.slots[k]===undefined?"":+S.slots[k]||S.slots[k])]));
const lineOf=x=>/^お名前は/.test(x)?"name":/^お電話は/.test(x)?"tel":/^ご要望は/.test(x)?"note":/^ご訪問は/.test(x)?"when":"main";
function revise(t){
  if(S.done||S.intent!=="reserve"){S.rb=null;return t}
  const at=t.lastIndexOf("確認しますね。"),end=t.lastIndexOf("以上で、お間違い");if(at<0||end<at||/状況を$/.test(t.slice(0,at)))return t;
  const now=facts(),was=S.rb,missed=S.missed||[];S.rb=now;S.missed=null;if(!was)return t;
  const lines=(t.slice(at+7,end).match(/(?:「[^」]*」|[^。「])+。/g)||[]).filter(x=>missed.includes(lineOf(x))), covered=k=>missed.includes(["date","time","party","addr"].includes(k)?"main":k);
  const diff=Object.keys(FACTS).filter(k=>(now[k]!==was[k]||isNew(k))&&!covered(k)).map(k=>FACTS[k](S.slots));
  return t.slice(0,at)+(diff.length?diff.join("、")+"ですね。":"")+lines.join("")+t.slice(end);
}
/* ---- 「明日香」「今日子」などの名前：日付の言葉と取り違えないよう、読み取る間だけ一文字の印に替え、名前として返すときに戻す ---- */
const DAYNAME=/(明日|今日)(?=(?:見|[香子美花菜奈葉海実里佳華加果夏翔斗真希輝凪葵音羽乃之介輔平郎太朗馬樹]{1,2})(?:さん|様)?(?:です|でござ|で(?:予約|お願い|取|[、。\s]|$)|と(?:申|もうし|言い|いい)|にな|じゃな|では?な|[、。\s]|$))/g;
const veil=t=>t.replace(DAYNAME,x=>x==="明日"?"龖":"龗"), unveil=n=>n&&n.replace(/龖/g,"明日").replace(/龗/g,"今日");
{const p=parse,n=nameIn,m=parseName;
  parse=(t,aw)=>p(veil(t),aw);nameIn=t=>unveil(n(veil(t)));
  parseName=t=>{const x=m(veil(t));return x&&/明日|明後日|今日/.test(x)?null:unveil(x)}} // 「明日です」は日付のまま。名前にしない
/* 「7時じゃなくて8時」は、後ろを新しい希望として聞く */
const FIX=/(?:じゃ|では|で)なくて(?!も)/, CORRECTS=/やっぱり?|じゃなく|ではなく|間違|違って|違う|違い|変更|訂正|変えて/;
function latest(t){const x=t.split(FIX),y=x.length>1?x.pop().replace(/^[、。\s]+/,""):"";return y.length>1?y:t}
/* もう聞き終えた名前・番号・住所・訪問の希望を、途中で言い直されたとき。日時と人数（居酒屋）は元の会話がそのまま受ける */
function amend(raw,t){
  if(S.intent!=="reserve"||["confirm","change","more","purpose","stop"].includes(S.await))return null;
  const x=norm(t),s=S.slots,o={},n=nameIn(x),tel=telIn(x);S.fresh={};S.rel=/今日|本日|今夜|今晩|明日|あした|明後日|あさって/.test(t);
  if(s.name&&n&&n!==s.name)o.name=n;if(s.tel&&tel&&tel!==s.tel)o.tel=tel;
  let r="",ok=false;
  if(TENANT==="izakaya"&&["name","tel"].includes(S.await)&&(/\d/.test(x)||CORRECTS.test(raw))&&!n&&!tel&&!/名前|申し|いいます/.test(x)){const p=parse(x);if(has(p)){keep(pick(p));return flow(CORRECTS.test(raw)?"かしこまりました。":"")}} // 「やっぱり5人です」を名前と取り違えない
  if(!CORRECTS.test(raw))return null;
  if(TENANT==="suido"){
    const a=addrIn(x),w=whenOf(x.replace(a||"\u0000",""));if(s.addr&&a&&a!==s.addr)o.addr=a;
    if((s.now||s.i!==undefined)&&hasW(w)&&S.await!=="when"){r=setWhen(w);ok=true;if(r)S.await="when"}
  }
  if(!ok&&!Object.keys(o).length)return null;
  keep(o);return r?"かしこまりました。"+r:flow("かしこまりました。");
}
const respond=text=>{const t=latest(text);return amend(text,t)||answer(t)};
function polish(t){
  const x=natural(acknowledge(revise(script(t)))).match(/[^。]+。?/g)||[],last=x.reduce((a,y,i)=>ASK.test(y)?i:a,-1);
  return x.filter((y,i)=>i===last||!ASK.test(y)).join("");
}
/* ---- 再生：用意した音声 → /api/tts → ブラウザの音声。止めたら、遅れて届いた音声は捨てる ---- */
let playing=null, era=0, inflight=new Set();
function halt(){const p=playing;playing=null;if(p){try{p.node.stop()}catch(e){}p.done(true)}try{speechSynthesis.cancel()}catch(e){}}
function silence(){era++;inflight.forEach(c=>c.abort());inflight.clear();halt()}
function hush(){ringN.forEach(o=>{try{o.stop()}catch(e){}});ringN=[];silence()}
/* 音声データは通話（S）ごとに持つ。名前や番号を含む音声を、次の通話や端末に残さない */
function load(text,intent,st=S){
  if(!sound||!CLOUD||!AC||!st||st.cloudDown)return null;
  const key=cloudText(text),clips=st.clips=st.clips||new Map();if(clips.has(key))return clips.get(key);
  const c=new AbortController(),mine=era,timer=setTimeout(()=>c.abort(),4000);inflight.add(c);
  const job=(CLIPS[key]?fetch(CLIPS[key],{signal:c.signal}):fetch("/api/tts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:key,tenant:TENANT,intent}),signal:c.signal}))
    .then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>AC.decodeAudioData(b))
    .catch(()=>{clips.delete(key);if(mine===era)st.cloudDown=true;return null}) // 失敗したら、この通話の残りは同じブラウザ音声でそろえる
    .finally(()=>{clearTimeout(timer);inflight.delete(c)});
  clips.set(key,job);return job;
}
/*SHAPE 音声ごとに違う前後の無音を切り、音量をそろえる（作り置きと、その場で作った文のつなぎ目を目立たせない） */
const shapes=new WeakMap();
function shape(buf){
  if(shapes.has(buf))return shapes.get(buf);
  const d=buf.getChannelData(0),w=Math.round(buf.sampleRate*.01),e=[];let peak=0;
  for(let i=0;i+w<=d.length;i+=w){let s=0;for(let k=i;k<i+w;k++){s+=d[k]*d[k];const a=Math.abs(d[k]);if(a>peak)peak=a}e.push(Math.sqrt(s/w))}
  const first=e.findIndex(x=>x>.008);let last=e.length-1;while(last>first&&e[last]<=.008)last--;
  const v=e.filter(x=>x>.02),rms=v.length?Math.sqrt(v.reduce((a,x)=>a+x*x,0)/v.length):.2;
  const from=Math.max(0,first*.01-.02),r={from,len:first<0?buf.duration:Math.min(buf.duration,(last+1)*.01+.06)-from,gain:Math.min(1.8,Math.max(.6,.2/rms),.97/(peak||1))};
  shapes.set(buf,r);return r;
}
function sound1(ctx,buf){ // 切り出した音を、頭と終わりだけなめらかにして鳴らす
  const {from,len,gain}=shape(buf),node=ctx.createBufferSource(),vol=ctx.createGain(),t=ctx.currentTime;
  vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(gain,t+.008);vol.gain.setValueAtTime(gain,t+Math.max(.01,len-.03));vol.gain.linearRampToValueAtTime(0,t+len);
  const duck=ctx.createGain();node.buffer=buf;node.connect(vol).connect(duck).connect(ctx.destination);node.start(0,from,len);return {node,duck,len};
}
/*END*/
async function play(buf){
  if(AC.state!=="running")await Promise.race([AC.resume().catch(()=>{}),sleep(300)]);
  if(AC.state!=="running")return false;
  return new Promise(res=>{
    halt();const me=sound1(AC,buf),t=setTimeout(()=>me.done(true),me.len*1000+1500);
    me.done=v=>{clearTimeout(t);if(playing===me)playing=null;res(v)};playing=me;me.node.onended=()=>me.done(true);
  });
}
/* 会話でよく使う返事を先に読み込み、返事の遅れをなくす */
function warm(){[...Object.values(ACK),...Object.values(ask).flatMap(x=>script(x).match(/[^。]+。/g)||[]),"空き状況を確認しますね。","はい、お取りできます。","確認しますね。","ああ、それはお困りですね。","ああ、それはご不安ですよね。"].forEach(x=>{const u=CLIPS[cloudText(x)];if(u)fetch(u,{priority:"low"}).catch(()=>{})})}
/* 端末にある日本語音声のうち、自然なものを選ぶ */
const rankVoice=v=>(/^ja/i.test(v.lang)?0:-99)+(/natural|online|neural|premium|enhanced|プレミアム|拡張/i.test(v.name)?8:0)+(/google/i.test(v.name)?4:0)+(/nanami|kyoko|o-ren|haruka|ayumi|sayaka/i.test(v.name)?2:0)-(/eloquence|compact|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley/i.test(v.name+v.voiceURI)?6:0);
const bestVoice=()=>window.speechSynthesis&&speechSynthesis.getVoices().filter(v=>/^ja/i.test(v.lang)).sort((a,b)=>rankVoice(b)-rankVoice(a))[0];
const say=(text,voice=bestVoice(),rate=VOICE.rate)=>new Promise(res=>{
  const u=window.__utt=new SpeechSynthesisUtterance(text);u.lang="ja-JP";u.rate=rate;if(voice)u.voice=voice;
  let ok=false,on=false;const t0=performance.now(),fin=()=>{if(!ok){ok=true;res()}},wait=()=>setTimeout(fin,readTime(text));
  u.onstart=()=>on=true;u.onend=()=>!on&&performance.now()-t0<100?wait():fin();u.onerror=e=>/cancel|interrupt/.test(e.error)?fin():wait();
  setTimeout(fin,4000+text.length*280);speechSynthesis.speak(u)});
async function speak(text,gone=()=>false,clip=null){
  if(!sound)return sleep(readTime(text));
  const b=clip&&await clip;if(gone())return;
  if(b&&sound&&await play(b))return;
  if(gone())return;
  if(!sound||!bestVoice())return sleep(readTime(text));
  const x=yomi(text).split("｜");
  for(let i=0;i<x.length;i++){await say(x[i]);if(gone())return;if(i<x.length-1)await sleep(VOICE.gap.beat)}
}
async function reply(raw,me){
  const st=S,text=polish(raw);st.lines.push(["ai",text]);bubble("ai-line","");const line=$("log").lastChild;drawStep();st.busy=!!st.ended;ui();if(st.greeting)warm();
  const turn=st.turn=(st.turn||0)+1,parts=caption(text),gone=()=>me!==token||turn!==st.turn,clips=parts.map(p=>load(p,intentOf(p,st),st));
  const due=st.heardAt?st.heardAt+pause(startKind(parts[0])):0;st.heardAt=0;st.part={i:0,parts};pipe(1);
  const cut=()=>{line.textContent=text};
  for(let i=0;i<parts.length;i++){
    if(clips[i])await clips[i];                                         // 文字だけ先に出さず、声とそろえる
    if(!i)await sleep(Math.max(0,due-performance.now()));
    while(st.hold&&!gone())await st.hold;if(gone())return cut();
    st.part.i=i;if(!$("ai").children[i].classList.contains("on")){$("ai").children[i].classList.add("on");line.textContent+=parts[i];$("log").scrollTop=1e6}
    await speak(parts[i],()=>gone()||!!st.hold,clips[i]);if(gone())return cut();
    if(st.hold){i--;continue}                                           // 物音で止めただけなら、その文から言い直す
    if(i<parts.length-1){await sleep(pause(restKind(parts[i],parts[i+1])));if(gone())return cut()}
  }
  st.part=null;st.missed=null;st.greeting=false;drawStep();
  if(st.ended)return end(me);
  pipe(0,"お客様の発話を待っています");
  if(st.script)auto(me);
}
/* 途中でさえぎられたとき、まだ聞こえていない確認項目を覚えておく（次の確認で、そこだけ言う） */
function leave(st){
  const p=st.part;st.part=null;if(st.hold)st.release();if(!p)return;
  const at=p.parts.indexOf("確認しますね。");if(at>=0)st.missed=[...new Set(p.parts.slice(Math.max(at+1,p.i),-1).map(lineOf))];
}
async function hear(text){
  text=text.trim();if(!text||!S||!S.live||S.busy)return;
  const me=token,st=S,t0=performance.now();st.busy=true;st.greeting=false;leave(st);st.turn=(st.turn||0)+1;silence();
  capN++;$("inp").value="";$("you").textContent=text;$("ai").innerHTML="";st.lines.push(["me",text]);bubble("me",text);ui();pipe(3);
  st.heardAt=t0;await reply(respond(text),me);
}
/* ---- 割り込み：声を検知したら小さくし（duck）、続けば止め（hold）、言葉だと分かれば聞く側へ回る（yieldTurn） ---- */
const talking=()=>!!(S&&S.live&&S.part&&!S.busy&&!S.ended);
function duck(on){if(playing&&playing.duck)playing.duck.gain.setTargetAtTime(on?.25:1,AC.currentTime,.03)}
function hold(ms=1500){
  if(!talking()||S.hold||S.jumpy>=2)return;const st=S; // 物音で2回止まったら、その通話では音量だけで止めない
  st.hold=new Promise(r=>{const t=setTimeout(()=>{st.jumpy=(st.jumpy||0)+1;st.release()},ms);st.release=()=>{clearTimeout(t);st.hold=null;r()}});halt();
}
function yieldTurn(){
  if(!S||!S.live||S.busy||S.ended)return;
  leave(S);S.turn=(S.turn||0)+1;S.greeting=false;silence();drawStep();
}
/* マイクに回り込んだAI自身の声を、いま話している文と照らして取り除く。残りがお客様の言葉 */
function strip(heard,own){
  const n=x=>x.replace(/[、。？！\s「」]/g,""),h=n(heard),o=n(own),hit=[...h].map(()=>false);
  for(let i=0;i<h.length-1;i++)if(o.includes(h.slice(i,i+2)))hit[i]=hit[i+1]=true;
  let end=0,run=0;for(let i=0;i<h.length;i++){run=hit[i]?run+1:0;if(run>=4)end=i+1}
  const rest=h.slice(end),miss=[...rest].filter((_,i)=>!hit[end+i]).length;return miss?rest:rest.length<4&&!end&&!o.includes(rest)?rest:"";
}
const BACKCHANNEL=/^(はい|ええ|うん|そう(です(ね)?)?|なるほど|へえ|ああ?|ふん)+$/;
/* 相づちなら話し続け、中身のある言葉なら止まる。最後の質問への「はい」は答えとして受ける */
function cutsIn(t){
  t=t.replace(/[、。？！\s]/g,"");if(t.length<2||!talking())return false;
  const {i,parts}=S.part;return !BACKCHANNEL.test(t)||i===parts.length-1&&ASK.test(parts[i]);
}
