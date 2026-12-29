/* ===== 会話の共通部品：居酒屋と水道修理で同じものを使う（話速・間・読み方辞書・相槌・質問は一つ・聞き取り） ===== */
const VOICE={rate:.95,gap:{aizuchi:350,line:450,readback:650,question:750,check:1400,beat:380}};
/* ---- 日付の言い方 ---- */
const dayDiff=d=>Math.round((d-day0())/864e5), REL=["今日","明日","明後日"];
const sayDate=d=>REL[dayDiff(d)]||fds(d), fullDate=d=>(REL[dayDiff(d)]?REL[dayDiff(d)]+"、":"")+fds(d);
const heardDate=d=>S.rel?sayDate(d):fullDate(d); // お客様が「明日」と言えば「明日」、日付で言えば日付も添える
/* ---- 時刻の言い方：19時→夜7時、19時30分→夜7時半（お客様の言葉の引用「」は変えない） ---- */
const zone=h=>h%24<5?"深夜":h<11?"朝":h<12?"午前":h<13?"昼":h<16?"午後":h<18?"夕方":"夜";
const clock=(h,m,z=zone(h))=>z+(h>12?h%24%12:h)+"時"+(!+m?"":+m===30?"半":+m+"分");
const ZONE="(?:深夜|早朝|午前|午後|夕方|朝|昼|夜)", HM="(\\d{1,2})時(?!間)(?:(半)|(\\d{1,2})分)?";
function natural(t){
  const min=(a,b)=>a?30:b||0;
  return t.split(/(「[^」]*」)/).map((x,i)=>i%2?x:x
    .replace(new RegExp(`(${ZONE})?${HM}から(${ZONE})?${HM}`,"g"),(_,z1,h1,a1,b1,z2,h2,a2,b2)=>{h1=+h1;h2=+h2;
      const near=(h1<12)===(h2<12)&&h2-h1<=3;return "\u0001"+clock(h1,min(a1,b1),z1||zone(h1))+"から"+clock(h2,min(a2,b2),near?"":z2||zone(h2))+"\u0002"})
    .split(/(\u0001[^\u0002]*\u0002)/).map((y,j)=>j%2?y.slice(1,-1):y.replace(new RegExp(`(${ZONE})?${HM}`,"g"),(_,z,h,a,b)=>clock(+h,min(a,b),z||zone(+h)))).join("")).join("");
}
/* ---- 読み方辞書：音声合成へ渡す直前に、数字と固有名詞をかなへ直す ---- */
const DIGIT=["ゼロ","いち","に","さん","よん","ご","ろく","なな","はち","きゅう"];
const HOUR=["れい","いち","に","さん","よ","ご","ろく","しち","はち","く","じゅう","じゅういち","じゅうに"];
const DAY={1:"ついたち",2:"ふつか",3:"みっか",4:"よっか",5:"いつか",6:"むいか",7:"なのか",8:"ようか",9:"ここのか",10:"とおか",14:"じゅうよっか",17:"じゅうしちにち",19:"じゅうくにち",20:"はつか",24:"にじゅうよっか",27:"にじゅうしちにち",29:"にじゅうくにち"};
const MONTH=["","いち","に","さん","し","ご","ろく","しち","はち","く","じゅう","じゅういち","じゅうに"];
const WORDS=[["とまり凪","とまりなぎ"],["とめ吉","とめきち"],["明後日","あさって"],["明日","あした"],["今日","きょう"],["何名様","なんめいさま"],["止水栓","しすいせん"],["元栓","もとせん"],["AI","エーアイ"],["QRコード","キューアールコード"],["炭火焼き","すみびやき"]];
const ZYOMI={深夜:"しんや",早朝:"そうちょう",午前:"ごぜん",午後:"ごご",夕方:"ゆうがた",朝:"あさ",昼:"ひる",夜:"よる"}, WYOMI={日:"にち",月:"げつ",火:"か",水:"すい",木:"もく",金:"きん",土:"ど"};
function kana(n){n=+n;if(!n)return "ゼロ";let r="";const m=Math.floor(n/1e4),s=Math.floor(n/1e3)%10,h=Math.floor(n/100)%10,j=Math.floor(n/10)%10,i=n%10;
  if(m)r+=kana(m)+"まん";if(s)r+=({1:"せん",3:"さんぜん",8:"はっせん"})[s]||DIGIT[s]+"せん";if(h)r+=({1:"ひゃく",3:"さんびゃく",6:"ろっぴゃく",8:"はっぴゃく"})[h]||DIGIT[h]+"ひゃく";if(j)r+=(j>1?DIGIT[j]:"")+"じゅう";return r+(i?DIGIT[i]:"")}
/* 促音になる助数詞：1、6、8、10 */
const soku=(n,set)=>{n=+n;const i=n%10,base=n-i;if(set.includes(10)&&n&&!i)return kana(n).replace(/じゅう$/,"じゅっ");return i&&set.includes(i)?(base?kana(base):"")+({1:"いっ",6:"ろっ",8:"はっ"})[i]:kana(n)};
const fun=n=>n%10===0||[1,3,4,6,8].includes(n%10)?soku(n,[1,6,8,10])+"ぷん":kana(n)+"ふん";
const day=n=>DAY[n]||kana(n)+"にち", digits=x=>[...x].map(c=>DIGIT[c]).join(" ");
function yomi(t){
  for(const [a,b] of WORDS)t=t.split(a).join(b);
  return t.replace(/0\d{1,3}-\d{2,4}-\d{3,4}/g,x=>x.split("-").map(digits).join("、｜"))
    .replace(new RegExp(`(${ZONE})?(\\d{1,2})時(?!間)(?:(半)|(\\d{1,2})分)?`,"g"),(_,z,h,a,m)=>(z?" "+ZYOMI[z]+" ":"")+(HOUR[h]||kana(h))+"じ"+(a?"はん":m?fun(+m):""))
    .replace(/(\d{1,2})月(\d{1,2})日/g,(_,m,d)=>MONTH[m]+"がつ "+day(d)).replace(/（([日月火水木金土])）/g,(_,w)=>" "+WYOMI[w]+"ようび")
    .replace(/(\d+)時間/g,(_,n)=>(n%10===4?kana(n).replace(/よん$/,"よ"):kana(n))+"じかん").replace(/(\d+)分/g,(_,n)=>fun(+n)).replace(/(\d+)か月/g,(_,n)=>soku(n,[1,6,8,10])+"かげつ").replace(/(\d+)日/g,(_,d)=>day(d))
    .replace(/(\d+)(?:人|名)(?=様)/g,(_,n)=>kana(n)+"めい").replace(/(\d+)人/g,(_,n)=>({1:"ひとり",2:"ふたり",4:"よにん"})[n]||kana(n)+"にん").replace(/(\d+)名/g,(_,n)=>kana(n)+"めい")
    .replace(/(\d+)席/g,(_,n)=>soku(n,[1,8,10])+"せき").replace(/(\d+)丁目/g,(_,n)=>soku(n,[1,8,10])+"ちょうめ ").replace(/(\d+)号室/g,(_,n)=>digits(n)+" ごうしつ")
    .replace(/(\d{1,3}(?:,\d{3})+|\d+)円/g,(_,n)=>kana(n.replace(/,/g,""))+"えん").replace(/\d+/g,n=>n.length>4||n[0]==="0"?digits(n):kana(n))
    .replace(/[「」]/g,"").replace(/か。$/,"か？");
}
/* ---- 相槌と、質問は一回に一つ ---- */
const AIZUCHI=["はい。","かしこまりました。","ありがとうございます。"];
const OPEN=/^(はい|かしこまりました|ありがとう|すみません|わかりました|失礼|よかった|大丈夫|もちろん|お電話|ご連絡|うまく|ご心配|ガス)/, ASK=/(か|お願いします|教えてください|どうぞ)。$/;
function polish(t){
  if(!OPEN.test(t)){S.az=(S.az??-1)+1;t=AIZUCHI[S.az%AIZUCHI.length]+t}
  const x=natural(t).match(/[^。]+。?/g)||[], last=x.reduce((a,y,i)=>ASK.test(y)?i:a,-1);
  return x.filter((y,i)=>i===last||!ASK.test(y)).join("");
}
/* ---- 聞き取り：どの質問の途中でも、言われた名前・番号・住所をすべて拾う ---- */
const NOTNAME=/予約|願|大丈夫|修理|水漏|漏水|断水|故障|交換|台所|風呂|洗面|洗濯|給湯|天井|便所|元栓|急|至|明日|明後|今日|本日|今夜|今晩|昨日|午前|午後|夕方|平日|週末|祝日|曜|個室|座敷|禁煙|喫煙|住所|番号|電話|携帯|駐車|場所|料金|無理|結構|賃貸|記念|誕生|年会|迎会|送別|宴会|満席|空席|全員|同じ|以上|間違|変更|大人|子供|不明|普通|人数|時間|窓際|当日|一階|二階|確認|検討|担当|店長|^(夜|昼|朝|床|壁|庭|外|犬|猫|家|店|私|僕|俺)$/;
function nameIn(t){
  const c=x=>x.replace(/^(?:えっと|えーと|あの|はい|ええ|すみません|私は?|僕は?|わたくし|予約の|名前は|代表の|こちら|[はがでにのをも])+/,"").replace(/(様|さん)$/,"");
  let m=t.match(/(?:名前|予約名|名義|代表者?)[はが]([^\s、。\d]{1,10}?)(?:です|と申|と言|とい|で|になり|[、。\s]|$)/)||t.match(/([^\s、。\d]{1,12}?)と(?:申し|もうし|言い|いい)ます/);
  if(m){const n=c(m[1]);if(n&&n.length<=8&&!/予約|番号|違|変更|間違/.test(n))return n}
  const u=t.replace(/0[\d\-\s]{8,}/g,"、").replace(/\d{1,2}月\d{1,2}日?|\d{1,2}:\d{2}|\d{1,2}時(半|\d{1,2}分)?|\d{1,3}(人|名様?)|明後日|明日|今日/g,"、");
  for(const seg of u.split(/[、。,\s]+/)){m=c(seg).match(/^([一-龠々]{1,4})(?:です|で(?:予約|お願い|取))/);if(m&&!NOTNAME.test(m[1]))return m[1]}
  return null;
}
function addrIn(t){
  const m=t.replace(/0\d{1,3}-?\d{2,4}-?\d{4}/g,"、").replace(/^.*住所は/,"").match(/[一-龠々ぁ-んァ-ヶー]{1,14}?[市区町村][^、。\s]*?\d[^、。\s]*(?:[、\s]+[^、。\s]*?\d+(?:号室?|階))?/);
  if(!m||/\d+(月|時)/.test(m[0]))return null;
  return m[0].replace(/^(?:えっと|はい|場所は|うちは|[はがでにのを])+/,"").replace(/(まで|に|へ)?(来て|お願い|伺|です|でお願い|になり|なんです).*$/,"").replace(/[でにへ]$/,"");
}
const telIn=t=>parseTel(t)||(!/[?？]|ですか/.test(t)&&/この番号|今の番号|この電話|今かけて(い)?る番号/.test(t)?SHOP.callerId:null);
/* 新しく分かった項目だけを S.fresh に残し、返事の中で一度だけ短く復唱する */
function keep(o){const s=S.slots;S.fresh=S.fresh||{};for(const k in o){const v=o[k];if(v===undefined||v===null||+s[k]===+v&&s[k]!==undefined&&typeof v!=="string"||s[k]===v)continue;s[k]=v;S.fresh[k]=true}}
const isNew=k=>S.fresh&&S.fresh[k]&&S.slots[k]!==undefined;
const echoPerson=()=>(isNew("addr")?`${S.slots.addr}ですね。`:"")+(isNew("name")?`${S.slots.name}様ですね。`:"")+(isNew("tel")?`${S.slots.tel}ですね。`:"");
function miss(msg){if(++S.misses>=3&&S.intent!=="callback"){S.misses=0;return callback("AIで対応できなかったご用件","うまくお答えできず、すみません。担当者から折り返しお電話しますね。")}return msg}
const AGAIN={name:"すみません、お名前をもう一度お願いします。",tel:"すみません、番号をもう一度お願いします。",addr:"すみません、ご住所をもう一度お願いします。"};
/* ---- 声と間 ---- */
let utt;
const jaVoice=()=>window.speechSynthesis&&speechSynthesis.getVoices().find(v=>/^ja/i.test(v.lang));
const utter=text=>new Promise(res=>{
  utt=new SpeechSynthesisUtterance(text);utt.lang="ja-JP";utt.rate=VOICE.rate;const v=jaVoice();if(v)utt.voice=v;
  let ok=false,on=false;const t0=performance.now(),fin=()=>{if(!ok){ok=true;res()}},wait=()=>setTimeout(fin,readTime(text)); // 音声が出せないときも、読む速さで進める
  utt.onstart=()=>on=true;utt.onend=()=>!on&&performance.now()-t0<100?wait():fin();utt.onerror=e=>/cancel|interrupt/.test(e.error)?fin():wait();
  setTimeout(fin,4000+text.length*280);speechSynthesis.speak(utt)});
const readTime=t=>Math.min(7000,(420+t.length*70)/VOICE.rate);
async function speak(text,gone=()=>false){
  if(!sound||!jaVoice())return sleep(readTime(text));
  const x=yomi(text).split("｜");
  for(let i=0;i<x.length;i++){await utter(x[i]);if(gone())return;if(i<x.length-1)await sleep(VOICE.gap.beat)}
}
const rest=(a,b)=>{const g=VOICE.gap;return /席を確認しますね。$/.test(a)?g.check:Math.max(a.length<16&&OPEN.test(a)?g.aizuchi:g.line,/(ですね|確認しますね)。$/.test(a)||/ですね。$/.test(b)?g.readback:0,ASK.test(b)?g.question:0)};
async function reply(raw,me){
  const st=S,text=polish(raw);st.lines.push(["ai",text]);bubble("ai-line","");const line=$("log").lastChild;drawStep();st.busy=!!st.ended;ui();
  const turn=st.turn=(st.turn||0)+1,parts=caption(text),gone=()=>me!==token||turn!==st.turn;
  for(let i=0;i<parts.length;i++){
    $("ai").children[i].classList.add("on");line.textContent+=parts[i];$("log").scrollTop=1e6;
    await speak(parts[i],gone);if(gone()){line.textContent=text;return}
    if(i<parts.length-1){await sleep(rest(parts[i],parts[i+1]));if(gone()){line.textContent=text;return}}
  }
  st.greeting=false;drawStep();
  if(st.ended)return end(me);
  pipe(0,"お客様の発話を待っています");
  if(st.script)auto(me);
}
async function auto(me){
  const st=S;let x=st.script.shift();if(!x){st.script=null;return ui()}
  if(typeof x==="function")x=x();
  await sleep(600+Math.random()*500);
  for(let i=1;i<=x.length;i++){if(me!==token||!st.script)return;$("you").textContent=x.slice(0,i);await sleep(/[、。]/.test(x[i-1])?260:42+Math.random()*30)}
  await sleep(300);if(me!==token||!st.script)return;hear(x);
}
const answer=text=>{S.fresh={};S.rel=/今日|本日|今夜|今晩|明日|あした|明後日|あさって/.test(text);return think(text)};
async function hear(text){
  text=text.trim();if(!text||!S||!S.live||S.busy)return;
  const me=token,st=S;st.busy=true;st.greeting=false;st.turn=(st.turn||0)+1;try{speechSynthesis.cancel()}catch(e){}
  capN++;$("inp").value="";$("you").textContent=text;$("ai").innerHTML="";st.lines.push(["me",text]);bubble("me",text);ui();pipe(3);
  await sleep(text.length>14?850:600);if(me!==token)return;
  await reply(answer(text),me);
}
