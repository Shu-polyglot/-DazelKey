/* ===== 声：読み上げ文・意図・間・相槌・再生。voice.js / modern.js の同名の関数を置き換える ===== */
const TENANT="@@TENANT@@", CLIPS=@@CLIPS@@, CLOUD=@@CLOUD@@;
const PROFILE={izakaya:{style:"friendly",rate:1},suido:{style:"calm",rate:.96}}[TENANT];
VOICE.rate=PROFILE.rate;
/* ---- 言い回し：硬い敬語だけを電話の話し言葉へ（日時・名前などの中身には触れない） ---- */
const SOFT=[["お伺いしてもよろしいでしょうか","教えていただけますか"],["承知いたしました","承知しました"],["いただけますでしょうか","いただけますか"],["よろしいでしょうか","いいですか"],["それはお困りですね。","それはお困りですよね。"]];
const soften=t=>SOFT.reduce((x,[a,b])=>x.split(a).join(b),t);
/* ---- クラウド音声へ渡す文：固有名詞と番号だけ読みを固定し、抑揚の手がかりになる漢字は残す ---- */
function cloudText(t){
  for(const [a,b] of WORDS)t=t.split(a).join(b);
  return t.replace(/0\d{1,3}-\d{2,4}-\d{3,4}/g,x=>x.split("-").map(y=>digits(y).replace(/ /g,"")).join("、"))
    .replace(/（([日月火水木金土])）/g,"$1曜日").replace(/(\d+)号室/g,(_,n)=>digits(n).replace(/ /g,"")+"号室").replace(/(\d),(?=\d{3})/g,"$1")
    .replace(/[「」『』【】〈〉*_#|｜<>]/g,"").replace(/か。$/,"か？").trim();
}
/* ---- 意図：間の長さと、サーバーへ渡す種別に使う ---- */
const ACKS=/^(はい、ありがとうございます|ありがとうございます|はい|なるほど|かしこまりました|承知しました|失礼しました|よかったです)。$/;
function intentOf(p,st=S){
  if(st&&st.greeting)return "greeting";
  if(ACKS.test(p))return "acknowledgement";
  if(/お困り|不安|ご心配|安心ですね/.test(p))return "empathy";
  if(/(ですね|確認しますね)。$|合っていますか。$/.test(p))return "confirmation";
  if(st&&st.ended)return "closing";
  return ASK.test(p)?"question":"answer";
}
/* ---- 間：一律にしない（ミリ秒の幅から毎回選ぶ） ---- */
const PAUSE={ack:[150,350],question:[250,450],confirm:[300,500],complex:[400,800]};
const pause=k=>{const [a,b]=PAUSE[k];return Math.round(a+Math.random()*(b-a))};
function restKind(a,b){
  if(/席を確認しますね。$/.test(a)||a.length>34)return "complex";
  const x=intentOf(a),y=intentOf(b);
  if(x==="acknowledgement"||x==="empathy")return "ack";
  return x==="confirmation"||y==="confirmation"?"confirm":"question";
}
const hearKind=(t,st)=>/confirm|change/.test(st.await)?"confirm":t.length>14?"complex":"question";
/* ---- 相槌：受領・理解・確認・共感を使い分け、同じものを続けない ---- */
const HEADS=[["receive",/^(はい、)?ありがとうございます。/],["yes",/^はい。/],["accept",/^(かしこまりました|承知しました)。/],["understand",/^なるほど。/]];
function acknowledge(t){
  const said=([...S.lines].reverse().find(l=>l[0]==="me")||[])[1]||"";
  let head=HEADS.find(h=>h[1].test(t));
  if(head){
    const rest=t.replace(head[1],"");
    if(head[0]===S.ack&&rest&&!S.done&&!S.ended){t=rest;head=null;S.ack=""}
    else S.ack=head[0];
    return t;
  }
  if(OPEN.test(t)){S.ack="";return t}
  if(/^[^。]*ですね。/.test(t)){const hai=S.ack!=="yes";S.ack=hai?"yes":"confirm";return (hai?"はい、":"")+t} // 復唱そのものが相槌になる。「はい、」は一回おき
  const asked=/か[。?？]?$|[?？]$|教えて/.test(said),pick=[asked?["yes","はい。"]:null,said.length>=12&&TENANT==="suido"&&!S.slots.addr?["understand","なるほど。"]:null,["receive","はい、ありがとうございます。"],["yes","はい。"]].find(x=>x&&x[0]!==S.ack);
  S.ack=pick[0];return pick[1]+t;
}
function polish(t){
  const x=natural(soften(acknowledge(soften(t)))).match(/[^。]+。?/g)||[],last=x.reduce((a,y,i)=>ASK.test(y)?i:a,-1);
  return x.filter((y,i)=>i===last||!ASK.test(y)).join("");
}
/* ---- 再生：用意した音声 → /api/tts → ブラウザの音声。止めたら、遅れて届いた音声は捨てる ---- */
let playing=null, era=0, inflight=new Set();
function silence(){
  era++;inflight.forEach(c=>c.abort());inflight.clear();
  const p=playing;playing=null;if(p){try{p.node.stop()}catch(e){}p.done(true)}
  try{speechSynthesis.cancel()}catch(e){}
}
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
async function play(buf){
  if(AC.state!=="running")await Promise.race([AC.resume().catch(()=>{}),sleep(300)]);
  if(AC.state!=="running")return false;
  return new Promise(res=>{
    const node=AC.createBufferSource(),me={node,done:v=>{clearTimeout(t);if(playing===me)playing=null;res(v)}},t=setTimeout(()=>me.done(true),buf.duration*1000+1500);
    if(playing){try{playing.node.stop()}catch(e){}playing.done(true)}
    try{speechSynthesis.cancel()}catch(e){}
    playing=me;node.buffer=buf;node.connect(AC.destination);node.onended=()=>me.done(true);node.start();
  });
}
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
  const st=S,text=polish(raw);st.lines.push(["ai",text]);bubble("ai-line","");const line=$("log").lastChild;drawStep();st.busy=!!st.ended;ui();
  const turn=st.turn=(st.turn||0)+1,parts=caption(text),gone=()=>me!==token||turn!==st.turn,clips=parts.map(p=>load(p,intentOf(p,st),st));
  for(let i=0;i<parts.length;i++){
    if(clips[i]){await clips[i];if(gone()){line.textContent=text;return}} // 文字だけ先に出さず、声とそろえる
    $("ai").children[i].classList.add("on");line.textContent+=parts[i];$("log").scrollTop=1e6;
    await speak(parts[i],gone,clips[i]);if(gone()){line.textContent=text;return}
    if(i<parts.length-1){await sleep(pause(restKind(parts[i],parts[i+1])));if(gone()){line.textContent=text;return}}
  }
  st.greeting=false;drawStep();
  if(st.ended)return end(me);
  pipe(0,"お客様の発話を待っています");
  if(st.script)auto(me);
}
async function hear(text){
  text=text.trim();if(!text||!S||!S.live||S.busy)return;
  const me=token,st=S;st.busy=true;st.greeting=false;st.turn=(st.turn||0)+1;silence();
  capN++;$("inp").value="";$("you").textContent=text;$("ai").innerHTML="";st.lines.push(["me",text]);bubble("me",text);ui();pipe(3);
  await sleep(pause(hearKind(text,st)));if(me!==token)return;
  await reply(answer(text),me);
}
/* AIが話している途中でマイクが押されたとき：残りの発話を止めて聞く側へ回る。
   割り込み（barge-in）を足すときも、発話の開始を検知してここを呼ぶ */
function yieldTurn(){
  if(!S||!S.live||S.busy||S.ended)return;
  S.turn=(S.turn||0)+1;S.greeting=false;silence();drawStep();
}
