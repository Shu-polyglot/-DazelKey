/* ===== 会話の進行（水道修理）：挨拶→症状→応急案内→住所・日時→名前・番号→復唱→完了。共通部品は voice.js ===== */
let S=null, calls=[], unread=0, inboxTab="chat", token=0, sound=true;
const newState=()=>({intent:null,await:"purpose",slots:{},alts:[],misses:0,lines:[],topics:[],done:null,start:Date.now(),script:null,busy:true,live:false,fresh:{}});
const ask={
  purpose:"どうされましたか。", more:"ほかに何かありますか。",
  trouble:"どんな様子ですか。", place:"場所はどちらですか。",
  stop:"水は止まりましたか。", addr:"ご住所を、お部屋番号までお願いします。",
  when:"お急ぎなら、できるだけ早く伺います。いつがいいですか。",
  name:"お名前をお願いします。", tel:"お電話番号をお願いします。", confirm:"先ほどの内容で、合っていますか。",
  change:"失礼しました。どこを直しましょうか。"
};
function setAsk(k){S.await=k;return ask[k]}
const PLACE=[[/トイレ|便器|便所|お手洗/,"トイレ"],[/キッチン|台所|シンク|流し/,"キッチン"],[/風呂|浴室|浴槽|シャワー/,"お風呂"],[/洗面/,"洗面所"],[/洗濯/,"洗濯機まわり"],[/給湯|ボイラー/,"給湯器"],[/天井/,"天井"],[/庭|屋外|外の|玄関先|駐車場/,"屋外"],[/床下|壁/,"壁・床下"]];
function look(t){
  const r={},p=PLACE.find(x=>x[0].test(t));if(p)r.place=p[1];
  if(/つま|詰ま|流れな|流れませ|流れが悪/.test(t))r.trouble="つまり";
  else if(/止まらな|止まりませ|あふれ|溢れ|噴き|吹き出|破裂/.test(t))r.trouble="水が止まらない";
  else if(/漏れ|もれ|漏って|ポタポタ|ぽたぽた|垂れ|濡れ|水浸し/.test(t))r.trouble="水漏れ";
  else if(/お湯.*(出な|出ませ|ぬる)/.test(t)){r.trouble="お湯が出ない";r.place=r.place||"給湯器"}
  else if(/水.*(出な|出ませ)|断水/.test(t))r.trouble="水が出ない";
  else if(/交換|取り替え|取替|取り付け|新しく/.test(t))r.trouble="交換・取り付け";
  else if(/臭|におい|匂い|異音|音が/.test(t))r.trouble="においや音の異常";
  if(r.trouble==="水が止まらない"||/水浸し|床まで|下の階|天井|大量|びしょ|あふれ|溢れ/.test(t)&&r.trouble)r.urgent=true;
  return r;
}
function whenOf(t){
  const w={};if(/今すぐ|すぐに|すぐ来|至急|急ぎ|急いで|早く|早め|今から|これから|最短/.test(t))return {now:true};
  const p=parse(t);if(p.date)w.date=p.date;if(p.badDate)w.bad=true;
  let h=null;const m=t.match(/(\d{1,2})(?:時|:\d)/);
  if(m){h=+m[1];if(h<8&&!/午前|朝/.test(t)||/午後|夜|夕方/.test(t)&&h<12)h+=12}
  if(h!==null)w.i=WIN.findIndex(x=>h>=x[0]&&h<x[1]),w.i<0&&(delete w.i,w.out=true);
  else if(/午前|朝/.test(t))w.like=[0,1];else if(/昼/.test(t))w.like=[1,2];else if(/午後/.test(t))w.like=[2,1,3];else if(/夕方/.test(t))w.like=[3,2];else if(/夜|晩/.test(t))w.like=[4,3];
  return w;
}
const hasW=w=>w.now||w.date||w.i!==undefined||w.like||w.bad||w.out;
function advice(){
  const s=S.slots,p=s.place;
  if(s.trouble==="つまり")return p==="トイレ"?"あふれるといけないので、レバーは続けて流さずにお待ちくださいね。":"水は流さずに、そのままで大丈夫です。";
  if(s.trouble!=="水漏れ"&&s.trouble!=="水が止まらない"||s.stopped!==undefined)return "";
  S.await="stop";
  S.main=!["トイレ","キッチン","洗面所"].includes(p);
  const how=p==="トイレ"?"タンクの横か床の近くにある止水栓を、時計回りに回してみてください。":p==="キッチン"||p==="洗面所"?"下の扉の中にある止水栓を、時計回りに回してみてください。":"水道メーターの横にある元栓を、時計回りに回してみてください。";
  return `先に、水を止めましょう。${how}コンセントの近くが濡れていたら、触らずに離れてくださいね。水は止まりましたか。`;
}
const wsay=d=>i=>`${d}の${wn(i)}の間`;
const whenText=(f=sayDate)=>{const s=S.slots;return s.now?"できるだけ早く":wsay(f(s.date))(s.i)};
const what=()=>`${S.slots.place}の${/ない$/.test(S.slots.trouble)?S.slots.trouble+"症状":S.slots.trouble}`;
const readback=()=>{const s=S.slots;return `確認しますね。${what()}で、ご住所は${s.addr}。ご訪問は${whenText(fullDate)}。お名前は${s.name}様。お電話は${s.tel}。${s.note?`ご要望は「${s.note}」。`:""}合っていますか。`};
const echo=()=>{const s=S.slots,x=[["addr","ご住所",()=>s.addr],["name","お名前",()=>s.name+"様"],["tel","お電話番号",()=>s.tel],["when","ご訪問の希望",()=>whenText()]].filter(([k])=>k==="when"?isNew(k)&&(s.now||s.i!==undefined):isNew(k));
  // 緊急のときは止水の案内を先にするため短く受け、復唱は最後の確認でまとめて行う
  return !x.length?"":s.urgent&&!S.advisedOnce&&x.length>1?x.map(y=>y[1]).join("と")+"も、うかがいました。":x.map(y=>y[2]()).join("、")+"ですね。"};
/* 訪問の希望を入れる。決まれば空文字、決まらなければ一つだけ質問を返す */
function setWhen(w){
  const s=S.slots;if(w.now){s.now=true;delete s.date;delete s.i;S.fresh.when=true;s.when=1;return ""}
  if(w.bad)return "すみません、日にちをもう一度、「何月何日」で教えてください。";
  if(w.date){if(w.date>add(day0(),SHOP.maxDays))return "すみません、ご予約は30日先までなんです。別の日はいかがですか。";s.date=w.date;delete s.i;s.now=false}
  if(!s.date){if(!hasW(w))return ask.when;s.date=open(day0()).length?day0():nextOpen()}
  ledgerDate=s.date;const f=open(s.date),done=i=>{s.i=i;s.now=false;S.fresh.when=true;s.when=1;return ""};
  if(!f.length){const d=s.date;delete s.date;return `すみません、${sayDate(d)}は埋まっているんです。お急ぎなら、できるだけ早く伺います。いつがいいですか。`}
  if(w.i!==undefined){if(f.includes(w.i))return done(w.i);
    S.alts=f.slice().sort((a,b)=>Math.abs(a-w.i)-Math.abs(b-w.i)).slice(0,2).sort();return `すみません、${sayDate(s.date)}の${wn(w.i)}は埋まっているんです。${S.alts.map(wn).join("か、")}なら伺えますが、いかがですか。`}
  if(w.like){const i=w.like.find(x=>f.includes(x));if(i!==undefined)return done(i)}
  S.alts=f;return `${w.out?"すみません、伺えるのは8時から23時までなんです。":""}${sayDate(s.date)}は、${f.map(wn).join("、")}が空いています。どの時間がいいですか。`;
}
/* 足りない項目を一つだけ聞く。分かっている項目は聞かない */
function flow(pre=""){
  const s=S.slots;S.misses=0;S.intent="reserve";
  if(!s.trouble)return pre+echo()+setAsk("trouble");
  if(!s.place)return pre+echo()+setAsk("place");
  if(!S.advised){S.advised=true;pre+=`${what().replace(/い症状$/,"いんです").replace(/です$/,"")}ですね。`+echo();S.advisedOnce=true;S.fresh={};const a=advice();pre+=a;if(a&&S.await==="stop")return pre}
  if(!s.addr)return pre+echo()+setAsk("addr");
  if(!s.now&&(!s.date||s.i===undefined)){const e=echo();S.await="when";const r=S.held||(s.date?setWhen({}):ask.when);S.held=null;return pre+e+r}
  if(!s.name)return pre+echo()+setAsk("name");
  if(!s.tel)return pre+echo()+setAsk("tel");
  S.await="confirm";return (pre||"ありがとうございます。")+readback();
}
function callback(topic,pre){S.intent="callback";S.topics.push(topic);const s=S.slots;if(!s.name)return pre+setAsk("name");if(!s.tel)return pre+setAsk("tel");return finishCallback(pre)}
function finishCallback(pre=""){S.done="callback";notify("callback");return pre+`${S.slots.name}様、${S.slots.tel}ですね。のちほど担当者からお電話します。`+setAsk("more")}
function finishJob(){
  const s=S.slots;
  if(s.now){ledgerDate=day0();mine={k:"",now:true}}else{const a=booked[key(s.date)]=booked[key(s.date)]||Array(5).fill(0);a[s.i]++;mine={k:key(s.date),i:s.i};ledgerDate=s.date}
  S.done="reserve";notify("job");S.intent=null;
  return `ありがとうございます。${s.now?"すぐに担当者を手配しますね。到着の目安は、担当者からお電話します。":`${whenText()}に伺います。着く前に、担当者からお電話しますね。`}`+setAsk("more");
}
function resume(){return S.await==="purpose"&&!S.topics.length?ask.purpose:S.await==="purpose"||S.await==="more"?(S.await="more",S.topics.length%2?ask.more:"ほかに気になることはありますか。"):ask[S.await]}
const cleanAddr=t=>t.replace(/^(?:(?:えっと|えーと|はい|住所は)[、,\s]*)+/,"").replace(/(です|になります|でお願いします|でございます)?[。\s]*$/,"");
function think(raw){
  const t=norm(raw),a=S.await,s=S.slots,q=/ですか|ますか|でしょうか|[?？]|教えて/.test(t),l=look(t),g={name:!["stop"].includes(a)||/申し|いいます|名前/.test(t)?nameIn(t):null,tel:telIn(t),addr:addrIn(t)};S.ended=false;
  // 名前・番号・住所・訪問の希望は、聞く前に言われても受け取っておく
  const person=()=>{for(const k of["name","tel","addr"])if(g[k]&&!s[k])keep({[k]:g[k]})};
  if(/ガス.*(臭|にお|匂|漏れ)/.test(t)){S.topics.push("ガスのにおい（緊急案内）");return "ガスのにおいがする場合は、火気と電気のスイッチには触れず、窓を開けて外へ出てください。そのうえで、すぐにご契約のガス会社の緊急窓口へお電話ください。"+setAsk("more")}
  if(/AI(です|なん)|人工知能|ロボット|機械です/i.test(t))return "はい、AIがお話ししています。担当者からの折り返しもできますよ。"+resume();
  if(/担当者|スタッフ|代わって|人間|オペレータ/.test(t)&&S.intent!=="callback"){person();return callback("担当者との会話を希望","はい。担当者から折り返しお電話しますね。")}
  if(!["reserve","callback"].includes(S.intent)&&/キャンセル|取り消|まだ来|到着|遅れ|前に.*(修理|来て)|先日/.test(t)){person();return callback(/まだ|到着|遅/.test(t)?"訪問状況の確認":/キャンセル|取り消/.test(t)?"訪問のキャンセル":"以前の修理について","ご心配をおかけしています。担当者が確認して、折り返しお電話しますね。")}
  if(S.intent==="reserve"&&a!=="stop"&&/キャンセル|(依頼|修理).*やめ|やっぱり?(いい|やめ)/.test(t)){S.slots={name:s.name,tel:s.tel,addr:s.addr};S.intent=null;S.advised=false;return "かしこまりました。今回は手配せずにおきますね。"+setAsk("more")}
  let head="";
  if(!["name","tel","addr","confirm"].includes(a)||q){const f=SHOP.faq.find(x=>x[0].test(t));
    if(f&&(q||!l.trouble)){S.topics.push(f[1]);
      if(S.intent==="callback"||a==="confirm"||a==="change")return f[2]+resume();
      if(l.trouble&&["purpose","trouble","place","more"].includes(a))head=f[2];
      else{person();return f[2]+(Object.values(S.fresh).some(Boolean)?echo():"")+resume()}}}
  if(S.intent==="callback"){
    const tel=g.tel||(a==="tel"&&/同じ/.test(t)?SHOP.callerId:null);if(tel)keep({tel});
    if(!s.name){const n=g.name||a==="name"&&!l.trouble&&parseName(t);if(n)keep({name:n});else return a==="name"?miss(AGAIN.name):setAsk("name")}
    if(!s.tel)return a==="tel"?miss(AGAIN.tel):echo()+setAsk("tel");
    if(a!=="more"&&S.done!=="callback")return finishCallback();
  }
  if(a==="more"){
    if((NO.test(t)||/ありがとう|大丈夫/.test(t))&&!l.trouble){S.ended=true;return (S.done==="reserve"&&s.now?"はい。担当者からのお電話を、もう少しだけお待ちください。":"はい。お電話ありがとうございました。")+"失礼します。"}
    if(YES.test(t)&&t.length<8)return setAsk("purpose");
    if(S.done&&l.trouble){S.done=null;S.slots={name:s.name,tel:s.tel,addr:s.addr};S.advised=false;S.intent=null}
  }
  if(a!=="confirm"&&a!=="change")person();
  return head+repair(t,a,l,g,!!head);
}
function repair(t,a,l,g,answered){
  const s=S.slots,first=S.intent!=="reserve",bare=t.replace(s.addr||"\u0000","").replace(/0\d{1,3}-?\d{2,4}-?\d{4}/g,""),w=whenOf(bare);
  // 訪問の希望を聞く前に言われたとき（「昨日から漏れて」などの発生時期は除く）
  const early=()=>{if(!hasW(w)||s.now||s.i!==undefined||!w.now&&(/(今日|昨日|今朝|朝|昼|夜|夕方|\d時)(ごろ|頃)?から(?!で|お願い|来)/.test(bare)||!/来て|来られ|お願い|伺|訪問|希望|見て|直して|修理/.test(bare)))return;const r=setWhen(w);if(r)S.held=r};
  if(a==="stop"){
    if(l.place&&l.place!==s.place)s.place=l.place;
    if(/止まりませ|止まらな|わから|分から|わかりませ|分かりませ|見つか|回らな|固|硬|できな|どこ|無理|まだ|いいえ|いえ/.test(t)){
      if(!S.main){S.main=true;s.urgent=true;return "大丈夫ですよ。では、水道メーターの横にある元栓を、時計回りに回してみてください。難しければ、無理しなくて大丈夫です。水は止まりましたか。"}
      s.urgent=true;s.stopped=false;early();return flow("かしこまりました。水が出たままだと、担当者に伝えますね。")}
    if(/止ま|閉め|閉ま|大丈夫|できました/.test(t)||YES.test(t)){s.stopped=true;early();return flow("よかったです。ひとまず安心ですね。")}
    if(S.misses)return flow("かしこまりました。水の様子は、担当者が伺ったときに確認しますね。");
    return miss("すみません、うまく聞き取れませんでした。水は止まりましたか。");
  }
  if(a==="addr"){
    if(!s.addr){const x=cleanAddr(t);if(x.length<4||!/\d|[市区町村丁番]/.test(x)){early();return Object.values(S.fresh).some(Boolean)?flow():miss(AGAIN.addr)}keep({addr:x.slice(0,60)})}
    early();return flow();
  }
  if(a==="name"){early();if(!s.name){const n=!l.trouble&&parseName(t);if(n)keep({name:n});else if(!Object.values(S.fresh).some(Boolean))return miss(AGAIN.name)}return flow()}
  if(a==="tel"){early();if(!s.tel){if(/同じ/.test(t))keep({tel:SHOP.callerId});else if(g.name&&g.name!==s.name)keep({name:g.name});else if(!Object.values(S.fresh).some(Boolean))return miss(AGAIN.tel)}return flow()}
  if(a==="confirm"||a==="change"){
    if(g.tel&&g.tel!==s.tel){s.tel=g.tel;return flow("かしこまりました。")}
    if(/住所/.test(t)||g.addr&&g.addr!==s.addr){const m=t.match(/住所[はを](.+)/),x=g.addr||m&&!/違|変更|間違/.test(m[1])&&cleanAddr(m[1]);if(x&&/\d/.test(x)){s.addr=x;return flow("失礼しました。")}delete s.addr;return "失礼しました。"+setAsk("addr")}
    if(/名前/.test(t)){const m=t.match(/名前[はを](.+)/),n=m&&!/違|変更|間違/.test(m[1])&&parseName(m[1]);if(n){s.name=n;return flow("失礼しました。")}delete s.name;return "失礼しました。"+setAsk("name")}
    if(/番号/.test(t)){delete s.tel;return "失礼しました。"+setAsk("tel")}
    const nt=/インターホン|チャイム|犬|猫|駐車|留守|オートロック|電話して|鍵/.test(t);
    if(nt){s.note=t.replace(/^(はい|ええ|いえ)[、。\s]*/,"").replace(/^(合っています|大丈夫です|お願いします)[、。\s]*/,"").replace(/。$/,"");return YES.test(t)&&a==="confirm"?finishJob():flow("かしこまりました。")}
    if(YES.test(t)&&a==="confirm"&&!hasW(w))return finishJob();
    if(hasW(w)){const r=setWhen(w);if(r){S.await="when";return r}return flow("かしこまりました。")}
    if(/日時|時間|訪問|日にち/.test(t)){delete s.date;delete s.i;s.now=false;return "かしこまりました。"+setAsk("when")}
    if(NO.test(t))return setAsk("change");
    return miss("すみません、うまく聞き取れませんでした。この内容で、手配していいですか。");
  }
  if(a==="when"){
    if(!hasW(w)&&S.alts.length){if(/早い|前|最初/.test(t))w.i=S.alts[0];else if(/遅い|後/.test(t))w.i=S.alts[S.alts.length-1];else if(YES.test(t)&&S.alts.length===1)w.i=S.alts[0];else if(/いつでも|どちらでも|どれでも/.test(t))w.i=S.alts[0]}
    if(!hasW(w)&&/いつでも/.test(t))w.now=true;
    if(!hasW(w))return Object.values(S.fresh).some(Boolean)?flow():miss("すみません、いつがいいか、もう一度お願いします。");
    const r=setWhen(w);return r?echo()+r:flow();
  }
  if(l.trouble)s.trouble=l.trouble;if(l.place)s.place=l.place;if(l.urgent)s.urgent=true;
  if(/止水栓.*(閉め|回し)|元栓.*(閉め|回し)|水は止め/.test(t))s.stopped=true;
  if(l.trouble||l.place||/修理|来て|見て|直し|お願い|困って|壊れ/.test(t)||Object.values(S.fresh).some(Boolean)){
    early();
    return flow(answered?"":s.trouble&&!S.felt&&(S.felt=true)?s.urgent?"はい。それは不安ですよね。大丈夫ですよ。":s.trouble==="交換・取り付け"?"はい。":"はい。それはお困りですね。":"");
  }
  if(t.length<12&&/もしもし|こんにち|こんばん|おはよう|すみません/.test(t))return "はい、とめ吉です。"+resume();
  return miss("すみません、うまく聞き取れませんでした。"+(ask[a==="more"?"purpose":a]||""));
}
