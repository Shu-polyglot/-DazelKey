/* ===== 会話の進行（居酒屋）：挨拶→用件→日時・人数→名前・番号→復唱→完了。共通部品は voice.js ===== */
let S=null, calls=[], unread=0, inboxTab="chat", token=0, sound=true;
const newState=()=>({intent:null,await:"purpose",slots:{},alts:[],misses:0,lines:[],topics:[],done:null,start:Date.now(),step:0,script:null,busy:true,live:false,fresh:{}});
const ask={
  date:"ご希望の日はいつですか。", time:"何時ごろがいいですか。", party:"何名様ですか。",
  name:"お名前をお願いします。", tel:"お電話番号をお願いします。",
  more:"ほかに何かありますか。", purpose:"はい、どうぞ。", confirm:"先ほどの内容で、合っていますか。",
  offer:"このままご予約もお取りしましょうか。", change:"失礼しました。どこを直しましょうか。"
};
function setAsk(k){S.await=k;return ask[k]}
const readback=()=>{const s=S.slots;return `確認しますね。${fullDate(s.date)}、${ft(s.time)}から、${s.party}名様。お名前は${s.name}様。お電話は${s.tel}。${s.note?`ご要望は「${s.note}」。`:""}合っていますか。`};
const echo=()=>{const s=S.slots,x=[isNew("date")&&heardDate(s.date),isNew("time")&&ft(s.time),isNew("party")&&s.party+"名様"].filter(Boolean);return (x.length?x.join("、")+"ですね。":"")+echoPerson()};
function dateProblem(d){
  if(isClosed(d))return `すみません、${fullDate(d)}はお休みなんです。`;
  if(d>add(day0(),SHOP.maxDays))return "すみません、ご予約は3か月先までなんです。";
  if(+d===+day0()&&nowMin()>=SHOP.last)return "すみません、今日のご予約はもう締め切ってしまいました。";
}
/* 足りない項目を一つだけ聞く。分かっている項目は聞かない */
function flow(pre=""){
  const s=S.slots;S.misses=0;
  if(!S.opened){S.opened=true;pre=(Object.values(S.fresh).some(Boolean)?"ご予約ありがとうございます。":"はい、ご予約ですね。ありがとうございます。")+pre}
  const drop=(k,q,msg)=>{const d=s[k];delete s[k];S.await=k;const e=echo();return pre+e+msg(d)+q};
  if(s.date){ledgerDate=s.date;const p=dateProblem(s.date);if(p)return drop("date","別の日はいかがですか。",()=>p)}
  if(s.party>SHOP.maxParty)return callback(`${s.party}名様でのご利用`,`ありがとうございます。${s.party}名様ですね。${SHOP.maxParty}名様を超えるときは、担当者がご案内しています。折り返しお電話しますね。`);
  if(s.time!==undefined){
    if(s.time<SHOP.open||s.time>SHOP.last)return drop("time","何時ごろがいいですか。",t=>`すみません、${ft(t)}はお受けできないんです。ご予約は17時から21時30分までです。`);
    if(s.date&&isPast(s.date,s.time))return drop("time","ほかの時間はいかがですか。",()=>"すみません、その時間は過ぎてしまいました。");
  }
  if(s.date&&s.time!==undefined&&s.party&&remain(s.date,slotOf(s.time))<s.party){
    const t=s.time,a=S.alts=near(s.date,s.party,t);S.fresh.date=S.fresh.party=false;
    if(!a.length)return drop("date","別の日はいかがですか。",d=>`すみません、${sayDate(d)}は${s.party}名様のお席が埋まってしまいました。`);
    return drop("time",`${a.map(ft).join("か")}なら空いていますが、いかがですか。`,()=>`すみません、${sayDate(s.date)}の${ft(t)}は、${s.party}名様のお席が埋まっているんです。`);
  }
  const need=["date","time","party","name","tel"].find(k=>s[k]===undefined);
  if(["date","time","party"].includes(need))return pre+echo()+setAsk(need);
  const seat=S.checked?"":"お席を確認しますね。はい、ご用意できます。";S.checked=true;
  if(need)return pre+echo()+seat+setAsk(need);
  S.await="confirm";return (pre||"ありがとうございます。")+seat+readback();
}
function callback(topic,pre){
  S.intent="callback";S.topics.push(topic);const s=S.slots;
  if(!s.name)return pre+setAsk("name");
  if(!s.tel)return pre+setAsk("tel");
  return finishCallback(pre);
}
function finishCallback(pre=""){S.done="callback";S.step=5;notify("callback");return pre+`${S.slots.name}様、${S.slots.tel}ですね。のちほど担当者からお電話します。`+setAsk("more")}
function finishReserve(){
  const s=S.slots;book(s.date,s.time,s.party);mine={k:key(s.date),i:slotOf(s.time)};ledgerDate=s.date;S.done="reserve";S.step=5;notify("reserve");
  const r=`ありがとうございます。${s.note?/アレルギー/.test(s.note)?"アレルギーのこと、お店に伝えておきますね。":"ご要望も、お店に伝えておきますね。":""}${sayDate(s.date)}の${ft(s.time)}、${s.party}名様でお取りしました。お待ちしています。`;
  S.intent=null;return r+setAsk("more");
}
function availability(){
  S.topics.push("空席確認");const s=S.slots;S.intent="reserve";S.opened=true;
  if(!s.date){S.intent="avail";return "はい、空席ですね。"+echo()+setAsk("date")}
  ledgerDate=s.date;const bad=dateProblem(s.date);
  if(bad){delete s.date;S.intent="avail";S.await="date";return bad+"別の日はいかがですか。"}
  if(s.time!==undefined&&s.party){
    const ok=s.time>=SHOP.open&&s.time<=SHOP.last&&!isPast(s.date,s.time)&&s.party<=SHOP.maxParty&&remain(s.date,slotOf(s.time))>=s.party;if(!ok)return flow();
    S.checked=true;return "はい。"+echo()+"お席を確認しますね。はい、ご用意できます。"+setAsk("offer")}
  if(s.time!==undefined){if(s.time<SHOP.open||s.time>SHOP.last||isPast(s.date,s.time))return flow();
    const n=remain(s.date,slotOf(s.time));if(n)return "はい。"+echo()+`お席を確認しますね。いま${n}席空いています。`+setAsk("offer");
    const a=S.alts=near(s.date,1,s.time),t=s.time;delete s.time;return `すみません、${sayDate(s.date)}の${ft(t)}は満席なんです。${a.map(ft).join("と")}なら空いています。`+setAsk("offer")}
  const f=freeSlots(s.date,s.party||1),full=SHOP.seats.map((_,i)=>i).filter(i=>!f.includes(i)&&!isPast(s.date,slotMin(i)));
  if(!f.length){delete s.date;S.intent="avail";S.await="date";return "すみません、その日は満席なんです。別の日はいかがですか。"}
  return "はい。"+echo()+`お席を確認しますね。${full.length?`${full.map(i=>ft(slotMin(i))).join("と")}は満席ですが、ほかの時間なら`:"どの時間も"}空いています。`+setAsk("offer");
}
const pick=p=>{const o={};for(const k of["date","time","party"])if(p[k]!==undefined)o[k]=p[k];return o};
const has=p=>Object.keys(pick(p)).length>0;
function resume(){
  if(S.await==="purpose"||S.await==="more"){S.await="more";return S.topics.length%2?ask.more:"ほかに気になることはありますか。"}
  return ask[S.await];
}
function answerHours(t,p){
  S.topics.push(/定休|休み/.test(t)?"定休日":"営業時間");
  if(p.date)return `はい、${sayDate(p.date)}は${isClosed(p.date)?"お休みです。":`営業しています。時間は${SHOP.hoursText}です。`}`;
  if(/定休|休み/.test(t))return `はい、お休みは、${SHOP.closedText}です。`;
  return `はい、${SHOP.hoursText}です。お休みは、${SHOP.closedText}です。`;
}
function think(raw){
  const t=norm(raw), a=S.await, s=S.slots, inPerson=a==="name"||a==="tel", p=parse(t,a), q=/ですか|ますか|でしょうか|[?？]|教えて/.test(t), g={name:nameIn(t),tel:telIn(t)};
  S.ended=false;
  // 名前と番号は、聞く前に言われても受け取っておく
  const person=()=>{for(const k of["name","tel"])if(g[k]&&!s[k])keep({[k]:g[k]})};
  if(/AI(です|なん)|人工知能|ロボット|機械です/i.test(t))return "はい、AIがお話ししています。担当者からの折り返しもできますよ。"+resume();
  if(/担当|店長|スタッフ|代わって|人間|オペレータ/.test(t)&&S.intent!=="callback"){person();return callback("担当者との会話を希望","はい。いま手が離せないので、担当者から折り返しお電話しますね。")}
  if(S.intent!=="reserve"&&S.intent!=="callback"&&/キャンセル|取り消|予約.*変更|変更.*予約|遅れ|遅刻/.test(t)){
    person();return callback(/遅/.test(t)?"到着が遅れるご連絡":/変更/.test(t)?"ご予約の変更":"ご予約のキャンセル",(/遅/.test(t)?"ご連絡ありがとうございます。":"かしこまりました。")+"担当者が確認して、折り返しお電話しますね。")}
  if(S.intent==="reserve"&&/キャンセル|予約.*(やめ|取り消)|やっぱり?(いい|やめ)/.test(t)){S.slots={name:s.name,tel:s.tel};S.intent=null;S.checked=S.opened=false;return "かしこまりました。今回はお取りせずにおきますね。"+setAsk("more")}
  const want=S.intent==="reserve"||/予約|席.*(取|お願い)|伺いたい|行きたい|飲み会|宴会/.test(t)||!!p.party;
  const hours=/営業時間|何時まで|何時から(?!.*空)|定休|休み|開いて|営業して|やって(い)?ます/.test(t)&&(q||!/予約/.test(t));
  const f=!hours&&SHOP.faq.find(x=>x[0].test(t));
  if((!inPerson||q)&&(hours||f&&(q||!has(p)&&!/予約/.test(t)&&a!=="confirm"))){
    if(f)S.topics.push(f[1]);
    const r=hours?answerHours(t,p):f[2];
    if(S.intent==="callback"||a==="confirm"||a==="change")return r+resume();
    person();
    if(want||p.time!==undefined){if(!(hours&&p.date&&isClosed(p.date)))keep(pick(p));else keep({...pick(p),date:undefined});S.intent="reserve";S.opened=true;return r+flow()}
    if(p.date&&!isClosed(p.date))s.date=p.date;
    return r+resume();
  }
  if(S.intent==="callback"){
    const tel=g.tel||(a==="tel"&&/同じ/.test(t)?SHOP.callerId:null);if(tel)keep({tel});
    if(!s.name){const n=g.name||a==="name"&&parseName(t);if(n)keep({name:n});else return a==="name"?miss(AGAIN.name):setAsk("name")}
    if(!s.tel)return a==="tel"?miss(AGAIN.tel):echo()+setAsk("tel");
    if(a!=="more"&&S.done!=="callback")return finishCallback();
  }
  if(a==="more"){
    if((NO.test(t)||/ありがとう|大丈夫/.test(t))&&!has(p)&&!/予約/.test(t)){S.ended=true;return "はい。お電話ありがとうございました。失礼します。"}
    if(YES.test(t)&&t.length<8)return setAsk("purpose");
    if(S.done){S.done=null;S.slots={name:s.name,tel:s.tel};S.checked=S.opened=false;S.intent=null}
  }
  person();
  if(a==="offer"){
    if(!has(p)&&(NO.test(t)&&!/予約/.test(t)||/また|検討|確認だけ/.test(t))){S.intent=null;return "はい、大丈夫ですよ。"+setAsk("more")}
    if(YES.test(t)||has(p)||/予約|お願い/.test(t)){keep(pick(p));S.intent="reserve";return flow()}
  }
  if(S.intent==="avail"&&has(p)){keep(pick(p));return availability()}
  if((S.intent!=="reserve"||a==="date"&&!has(p))&&/空き|空いて|空席|あいて|入れます|入れる|席.*(ありま|ある)/.test(t)){S.intent=null;keep(pick(p));return availability()}
  if(want||S.intent===null&&has(p))return reserve(t,p,a,g);
  return miss("すみません、うまく聞き取れませんでした。ご予約のお電話ですか。");
}
function reserve(t,p,a,g){
  const s=S.slots,first=S.intent!=="reserve";S.intent="reserve";
  if((a==="name"||a==="tel")&&!first){
    if(has(p))keep(pick(p));
    if(a==="name"&&!s.name){const n=!g.tel&&!has(p)||/です|申し|いいます/.test(t)?parseName(t):null;if(n)keep({name:n});else if(!has(p)&&!g.tel)return miss(AGAIN.name)}
    if(a==="tel"&&!s.tel){if(/同じ/.test(t))keep({tel:SHOP.callerId});else if(g.name&&g.name!==s.name)keep({name:g.name});else if(!has(p))return miss(AGAIN.tel)}
    return flow();
  }
  if(a==="confirm"||a==="change"){
    const nt=/アレルギー|個室|座敷|掘り|カウンター|席が|席で|誕生日|記念|車椅子|車いす|ベビー|子ども|禁煙/.test(t), nm=t.match(/名前[はを]?(.+)/);
    if(nt){s.note=t.replace(/^(はい|ええ|いえ|いいえ)[、。\s]*/,"").replace(/^(合っています|大丈夫です|お願いします|間違いありません)[、。\s]*/,"").replace(/。$/,"");if(YES.test(t))return finishReserve();S.await="confirm";return "かしこまりました。"+readback()}
    if(has(p)){keep(pick(p));return flow("かしこまりました。")}
    if(g.tel&&g.tel!==s.tel){s.tel=g.tel;return flow("かしこまりました。")}
    if(YES.test(t)&&a==="confirm")return finishReserve();
    if(/名前/.test(t)||g.name&&g.name!==s.name){const n=nm&&!/違|変更|間違/.test(nm[1])&&parseName(nm[1])||!/名前/.test(t)&&g.name;if(n){s.name=n;return flow("失礼しました。")}delete s.name;return "失礼しました。"+setAsk("name")}
    if(/番号|電話/.test(t)){delete s.tel;return "失礼しました。"+setAsk("tel")}
    if(/人数|何名/.test(t)){delete s.party;return "かしこまりました。"+setAsk("party")}
    if(/時間/.test(t)){delete s.time;return "かしこまりました。"+setAsk("time")}
    if(/日/.test(t)){delete s.date;return "かしこまりました。"+setAsk("date")}
    if(NO.test(t))return setAsk("change");
    return miss("すみません、うまく聞き取れませんでした。この内容で、お取りしていいですか。");
  }
  if(p.badDate){keep(pick(p));S.await="date";return "すみません、日にちをもう一度、「何月何日」で教えてください。"}
  if(a==="time"&&S.alts.length&&!has(p)){
    if(/早い|前|先/.test(t))p.time=S.alts[0];
    else if(/遅い|後/.test(t))p.time=S.alts[S.alts.length-1];
    else if(YES.test(t)&&S.alts.length===1)p.time=S.alts[0];
    else if(YES.test(t))return `はい。${S.alts.map(ft).join("と")}、どちらがいいですか。`;
  }
  if(has(p)||first||Object.values(S.fresh).some(Boolean)){keep(pick(p));return flow()}
  return miss("すみません、うまく聞き取れませんでした。"+(ask[a]||""));
}
