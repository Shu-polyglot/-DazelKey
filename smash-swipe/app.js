const $=s=>document.querySelector(s),N=BURGERS.length,stage=$("#stage"),root=document.documentElement;
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches,mod=n=>((n%N)+N)%N,clamp=gsap.utils.clamp,yen=n=>"¥"+n.toLocaleString("ja-JP");
/* 材料の置き場所：x,y=画面比 s=大きさ z=奥行き（大きいほど手前で速く動く） */
const SLOTS=[
  [.13,.15,.20,.7],[.86,.13,.17,.6],[.06,.40,.23,1.2],[.95,.35,.24,1.3],[.13,.70,.20,1.1],
  [.86,.68,.19,1],[.52,.09,.13,.5],[.31,.33,.12,.55],[-.03,.58,.36,1.9],[1.04,.55,.34,2],
];
$("#slides").innerHTML=BURGERS.map((b,i)=>`<article class="slide" style="color:${b.ink}">
<div class="word" lang="en" aria-hidden="true">${[...b.word].map(c=>`<span>${c}</span>`).join("")}</div>
<div class="burger"><button tabindex="-1"><img src="/img/${b.img}.webp" alt="" width="${b.w}" height="${b.h}" draggable="false"></button></div>
${SLOTS.map((s,j)=>{const k=b.ing[j%b.ing.length];return`<div class="ing${s[3]>1.5?" f":""}"><div><img src="/img/${k}.webp" alt="" draggable="false"${s[3]>1.5?' style="filter:blur(5px)"':""}></div></div>`}).join("")}
<div class="info"><div><small>${i+1} / ${N}</small><h2></h2><p></p></div><span class="price">${yen(b.price)}</span></div></article>`).join("");
$("#dots").innerHTML=BURGERS.map((b,i)=>`<button data-go="${i}"><i></i></button>`).join("");
const S=[...document.querySelectorAll(".slide")].map((el,i)=>({el,b:BURGERS[i],word:el.querySelector(".word"),ch:[...el.querySelectorAll(".word span")],burger:el.querySelector(".burger"),btn:el.querySelector(".burger button"),info:el.querySelector(".info"),
  ing:[...el.querySelectorAll(".ing")].map((e,j)=>({e,in:e.firstElementChild,s:SLOTS[j],r:(j*67+i*41)%360-180,a:Math.atan2(SLOTS[j][1]-.5,SLOTS[j][0]-.5)}))}));
/* 日英の切り替え。URLの ?lang= → 前回の選択 → ブラウザの言語、の順に決める */
let lang="ja",target=0;const nm=b=>lang==="en"?b.nameEn:b.name,say=()=>{const b=BURGERS[mod(target)];$("#live").textContent=COPY[lang].say(nm(b),yen(b.price))};
function setLang(l,save){lang=l==="en"?"en":"ja";const t=COPY[lang];root.lang=lang;document.title=t.title;$("meta[name=description]").content=t.desc;stage.setAttribute("aria-label",t.stage);stage.setAttribute("aria-roledescription",lang==="en"?"carousel":"カルーセル");
  document.querySelectorAll("[data-t]").forEach(e=>e.textContent=t[e.dataset.t]);$("#prev").setAttribute("aria-label",t.prev);$("#next").setAttribute("aria-label",t.next);
  S.forEach((s,i)=>{const n=nm(s.b);s.el.setAttribute("aria-label",n);s.btn.setAttribute("aria-label",t.bounce(n));s.btn.firstElementChild.alt=t.photo(n);s.info.querySelector("h2").textContent=n;s.info.querySelector("p").textContent=lang==="en"?s.b.lineEn:s.b.line;$(`#dots [data-go="${i}"]`).setAttribute("aria-label",t.show(n))});
  document.querySelectorAll("[data-lang]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.lang===lang));say();
  if(save){try{localStorage.setItem("lang",lang)}catch{}const u=new URL(location);u.searchParams.set("lang",lang);history.replaceState(null,"",u);
    if(!calm)gsap.fromTo(S[mod(target)].info.querySelectorAll("h2,p"),{y:14,opacity:0},{y:0,opacity:1,duration:.45,stagger:.05,ease:"power3.out",clearProps:"all"})}}
let W,H,tall;
const st={pos:0,burst:0,mx:0,my:0,g:0,b:1,w:1};
function size(){W=innerWidth;H=innerHeight;tall=W<=760||W/H<=.8;const safe=parseFloat(getComputedStyle(root).getPropertyValue("--safe"))||0;
  S.forEach(s=>{s.word.style.fontSize="100px";let w=0;s.ch.forEach(c=>w+=c.offsetWidth);s.word.style.fontSize=Math.min(100*(W*.95)/w,160)+"px";
    const r=s.b.h/s.b.w,bw=Math.min(tall?W*.86:W*.44,(H-safe)*(tall?.44:.6)/r)*(s.b.k||1);s.btn.style.width=bw+"px";s.btn.style.left=-bw/2+"px";s.btn.style.top=-bw*r/2+"px";
    s.cy=(tall?.51:.545)*(H-safe*.6);
    s.ing.forEach(g=>{g.w=g.s[2]*Math.min(tall?W*1.02:W*.5,H*.8);g.e.style.width=g.w+"px";g.e.style.marginLeft=g.e.style.marginTop=-g.w/2+"px"})});
  render()}
/* pos ひとつで、色・文字・バーガー・材料をまとめて動かす。指で途中まで動かしても同じ */
function render(){
  const a=Math.floor(st.pos),t=st.pos-a,A=BURGERS[mod(a)],B=BURGERS[mod(a+1)],p=t*100;
  root.style.setProperty("--bg",t<.001?A.bg:`color-mix(in oklch,${B.bg} ${p}%,${A.bg})`);root.style.setProperty("--ink",t<.5?A.ink:B.ink);
  S.forEach((s,i)=>{let d=mod(i-st.pos);if(d>N/2)d-=N;const q=Math.abs(d),on=q<.999;s.el.style.visibility=on?"visible":"hidden";if(!on)return;
    s.ch.forEach((c,j)=>{const o=(d>0?j:s.ch.length-1-j)*.055,e=clamp(0,1,(q*1.75-o)/.72),m=clamp(0,1,(1-st.w)*1.5-j*.07);c.style.transform=`translateY(${(Math.sign(d)*e*e*(3-2*e)+m)*118}%)`});
    s.burger.style.transform=`translate3d(${d*W*(tall?1.02:.78)-st.mx*10}px,${s.cy+q*q*H*.05-st.my*8}px,0) rotate(${d*38}deg) scale(${(1-q*.28)*st.b})`;
    s.info.style.opacity=clamp(0,1,1-q*3);
    s.ing.forEach((g,j)=>{const[x,y,,z]=g.s,B=st.burst*(.12+.1*z),G=st.g,far=z>1.5;
      g.e.style.transform=`translate3d(${x*W+(W/2-x*W)*G+d*W*(.55+z*.75)+Math.cos(g.a)*B*W-st.mx*z*26}px,${y*H+(s.cy+(j-4)*H*.012-y*H)*G+d*Math.sin(g.a*3)*H*.16+Math.sin(g.a)*B*H-st.my*z*20}px,0) rotate(${g.r+d*150*z+st.burst*50}deg) scale(${(1-q*.25+st.burst*.12)*(1-G*(far?1:.5))})`})});
}
function settle(){const c=mod(target);S.forEach((s,i)=>s.el.inert=i!==c);document.querySelectorAll("#dots button").forEach((b,i)=>b.setAttribute("aria-current",i===c));$("meta[name=theme-color]").content=BURGERS[c].bg;say()}
/* 切り替えは750ms・power3.inOut。指で動かした分は、同じ曲線の途中から続ける */
const EASE=gsap.parseEase("power3.inOut"),TIME=.75;
function goTo(n){const from=st.pos,step=n-target,base=step?target:from;target=n;settle();gsap.killTweensOf(st,"pos");
  const done=()=>{if(n===target&&(n<0||n>=N)){target=mod(n);st.pos=target;render()}};
  if(calm){st.pos=n;render();return done()}
  const tw=gsap.fromTo(st,{pos:base},{pos:n,duration:TIME,ease:"power3.inOut",onUpdate:render,onComplete:done,immediateRender:false});
  const f=step?(from-base)/(n-base):0;if(f>0&&f<1){let a=0,b=1;for(let i=0;i<20;i++){const m=(a+b)/2;EASE(m)<f?a=m:b=m}tw.progress(a)}
  else if(f<0||f>=1){tw.kill();gsap.to(st,{pos:n,duration:TIME,ease:"power3.inOut",onUpdate:render,onComplete:done})}}
/* 浮遊：上下に12〜24px、奥行きが手前ほど大きく */
if(!calm)S.forEach(s=>{s.ing.forEach((g,j)=>{const h=(12+12*clamp(0,1,(g.s[3]-.5)/1.5))/2;
    gsap.fromTo(g.in,{y:-h},{y:h,duration:1.7+((j*37)%13)/10,ease:"sine.inOut",yoyo:true,repeat:-1}).progress(((j*29)%100)/100);
    gsap.fromTo(g.in,{rotation:-7},{rotation:8,duration:2.6+((j*53)%19)/10,ease:"sine.inOut",yoyo:true,repeat:-1}).progress(((j*61)%100)/100)});
  gsap.fromTo(s.btn,{y:-6},{y:6,duration:2.2,ease:"sine.inOut",yoyo:true,repeat:-1})});
/* バーガーを押すと弾んで、材料が散る */
function smash(){const b=S[mod(target)].btn;if(calm)return;gsap.timeline().to(b,{scaleY:.74,scaleX:1.12,transformOrigin:"50% 100%",duration:.1,ease:"power2.in"}).to(b,{scaleY:1,scaleX:1,duration:.9,ease:"elastic.out(1.1,.35)"});
  gsap.timeline({onUpdate:render}).to(st,{burst:1,duration:.32,ease:"expo.out",delay:.08}).to(st,{burst:0,duration:1.1,ease:"power3.inOut"})}
$("#prev").onclick=()=>goTo(target-1);$("#next").onclick=()=>goTo(target+1);
$("#dots").onclick=e=>{const b=e.target.closest("[data-go]");if(!b)return;let d=mod(+b.dataset.go-target);if(d>N/2)d-=N;goTo(target+d)};
addEventListener("keydown",e=>{if($("#dlg").open)return;if(e.key==="ArrowLeft")goTo(target-1);if(e.key==="ArrowRight")goTo(target+1)});
let wheel=0;stage.addEventListener("wheel",e=>{const v=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY,n=e.timeStamp;if(Math.abs(v)<12||n<wheel)return;wheel=n+900;goTo(target+Math.sign(v))},{passive:true});
let g=null;
stage.addEventListener("pointerdown",e=>{if(e.button||e.target.closest(".arrow,.dots,.tools"))return;g={id:e.pointerId,x:e.clientX,p:st.pos,lx:e.clientX,lt:e.timeStamp,v:0,on:false,hit:e.target.closest(".burger button")}});
addEventListener("pointermove",e=>{
  if(e.pointerType==="mouse"&&!calm)gsap.to(st,{mx:e.clientX/W-.5,my:e.clientY/H-.5,duration:.8,ease:"power2.out",onUpdate:render});
  if(!g||e.pointerId!==g.id)return;
  if(!g.on){if(Math.abs(e.clientX-g.x)<7)return;g.on=true;g.x=e.clientX;g.p=st.pos;gsap.killTweensOf(st,"pos");stage.setPointerCapture(e.pointerId);stage.classList.add("drag")}
  const dt=e.timeStamp-g.lt;if(dt>0)g.v=.5*g.v+.5*(e.clientX-g.lx)/dt;g.lx=e.clientX;g.lt=e.timeStamp;st.pos=g.p-clamp(-1,1,(e.clientX-g.x)/(W*.92));render()});
function drop(e){if(!g||e.pointerId!==g.id)return;const h=g;g=null;stage.classList.remove("drag");if(!h.on){if(h.hit&&e.type==="pointerup")smash();return}
  const v=e.timeStamp-h.lt>90?0:h.v,o=st.pos-target;
  goTo(Math.abs(v)>.3?(v<0?Math.floor(st.pos)+1:Math.ceil(st.pos)-1):Math.abs(o)>.22?target+Math.sign(o)*Math.max(1,Math.round(Math.abs(o))):target)}
addEventListener("pointerup",drop);addEventListener("pointercancel",drop);stage.addEventListener("dragstart",e=>e.preventDefault());
const dlg=$("#dlg");$("#about").onclick=()=>dlg.showModal();$("#close").onclick=()=>dlg.close();dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
document.querySelector(".lang").onclick=e=>{const b=e.target.closest("[data-lang]");if(b)setLang(b.dataset.lang,true)};
let first=new URLSearchParams(location.search).get("lang");try{first??=localStorage.getItem("lang")}catch{}setLang(first??((navigator.language||"ja").startsWith("ja")?"ja":"en"));
addEventListener("resize",size);settle();size();document.fonts.ready.then(size);
/* 開いた瞬間：散らばった材料が集まって、バーガーになる */
function intro(){gsap.timeline({onUpdate:render}).to(st,{g:1,duration:.5,ease:"power3.in"}).to(st,{b:1,duration:.55,ease:"back.out(2)"},.46).to(st,{g:0,duration:.6,ease:"expo.out"},.52).to(st,{w:1,duration:.5,ease:"power2.out"},.5)}
if(!calm){st.b=0;st.w=0;render();if(!window.HOLD)Promise.race([Promise.all([...S[0].el.querySelectorAll("img")].map(i=>i.decode().catch(()=>{}))),new Promise(r=>setTimeout(r,3000))]).then(()=>gsap.delayedCall(.25,intro))}
