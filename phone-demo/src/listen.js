"use strict";
/* マイクで話す：聞き取って会話へ渡す。AIが話している間も聞き、さえぎられたら止まる */
{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition, form=$("form"), inp=$("inp"), HINT="お客様の発話を待っています";
  // スマホは録音と再生を同時に行うと音が途切れることがあるため、自動の割り込みは実機で確かめるまで ?barge=1 のときだけ
  const touch=/iPhone|iPad|Android/i.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent), AUTO=/[?&]barge=1/.test(location.search)||!touch&&!/[?&]barge=0/.test(location.search);
  const b=document.createElement("button");b.type="button";b.className="mic";b.setAttribute("aria-pressed","false");b.setAttribute("aria-label","マイクで話す");
  b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  form.prepend(b);
  let on=false, rec=null, quiet=0;
  const note=t=>{inp.placeholder=t};
  function stop(){const r=rec;rec=null;if(r){clearTimeout(r.idle);try{r.abort()}catch(e){}}b.classList.remove("live")}
  function set(v,msg){on=v;b.setAttribute("aria-pressed",v);if(!v){stop();ears.close()}else if(AUTO)ears.open();note(msg||(v?"マイクで話せます":"話す内容を入力"))}
  function listen(){
    if(!on||rec||!S||!S.live||S.busy||S.script||S.ended||S.part&&!AUTO)return;
    const r=rec=new SR();r.lang="ja-JP";r.interimResults=true;let text="",skipped="";const own=()=>S&&S.lines.filter(l=>l[0]==="ai").slice(-1).map(l=>l[1]).join("")||"";let over=!!S.part;const began=performance.now(), voiced=since=>!ears.stream||ears.heard>since; // 声の大きさが分かるときは、本当に声がした場合だけ信じる
    r.onstart=()=>{if(rec===r&&S&&!S.part){b.classList.add("live");note("お話しください")}};
    r.onresult=e=>{if(rec!==r)return;const raw=[...e.results].map(x=>x[0].transcript).join("");text=over?strip(raw,own())||(BACKCHANNEL.test(raw)?raw:""):raw;
      if(talking()){if(!text||!voiced(performance.now()-2000))return;if(cutsIn(text)){yieldTurn();b.classList.add("live");note("お話しください")}else{skipped=text;if(S.hold)S.release();return}}
      if(!text||text===skipped)return;
      inp.value=text;quiet=0;clearTimeout(r.idle); // 話し終わりを早めに見切る。番号や住所は、区切りで切らないよう長く待つ
      if(!THINKING.test(text))r.idle=setTimeout(()=>{try{r.stop()}catch(e){}},["tel","addr"].includes(S.await)?1800:1000)};
    r.onerror=e=>{if(rec!==r)return;if(e.error==="not-allowed"||e.error==="service-not-allowed"){set(false,"マイクが使えません。文字で入力");return}if(e.error==="network"||e.error==="audio-capture")set(false,"音声認識が使えません。文字で入力")};
    r.onend=()=>{if(rec!==r)return;rec=null;clearTimeout(r.idle);b.classList.remove("live");
      if(S&&S.part){setTimeout(listen,120);return}
      if(text.trim()&&text!==skipped&&(!over||voiced(began)))return hear(text);
      if(over||++quiet<4)setTimeout(listen,300);else set(false,"マイクを押すと話せます")};
    try{r.start()}catch(e){rec=null}
  }
  /* 声の大きさだけを見る耳。言葉になる前に音量を下げ、0.35秒続けば止める（短い「はい」では止めない） */
  const ears={heard:0,
    async open(){
      if(this.stream||this.wait||touch||!AC||!navigator.mediaDevices)return;this.wait=true;
      try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
        if(!on){s.getTracks().forEach(t=>t.stop());return}
        this.stream=s;this.src=AC.createMediaStreamSource(s);const an=AC.createAnalyser(),d=new Float32Array(an.fftSize=1024);this.src.connect(an);let floor=.01,ms=0,low=0;
        this.timer=setInterval(()=>{
          an.getFloatTimeDomainData(d);const v=Math.sqrt(d.reduce((a,x)=>a+x*x,0)/d.length),loud=v>Math.max(.02,floor*3.5);
          if(!loud)floor+=(v-floor)*.05;
          if(loud){ms+=30;low=0;if(ms>=90)this.heard=performance.now();if(talking()&&!(S.jumpy>=2)){if(ms===90)duck(true);if(ms===360)hold()}}else if(ms&&(low+=30)>=120){ms=0;duck(false)}
        },30);
      }catch(e){}finally{this.wait=false}
    },
    close(){clearInterval(this.timer);if(this.stream)this.stream.getTracks().forEach(t=>t.stop());if(this.src)this.src.disconnect();this.stream=this.src=null}
  };
  if(!SR){b.hidden=true;$("micnote").textContent="このブラウザは音声入力に対応していないため、文字で話します。"}
  b.onclick=()=>{if(on&&talking()&&!AUTO){yieldTurn();quiet=0;listen();return}if(on)return set(false);yieldTurn();set(true);quiet=0;listen()};
  const p0=pipe;window.pipe=function(i,t){p0(i,t);if(i===1){if(AUTO)setTimeout(listen,0);else if(on)note("マイクを押すと、途中で話せます")}else if(i===0&&t===HINT){quiet=0;if(rec){b.classList.add("live");note("お話しください")}else setTimeout(listen,60)}else if(i===0||i===3||i===-1)stop()};
  const u0=ui;window.ui=function(){u0();b.disabled=!S||!S.live||!!S.script};
  const h0=home;window.home=function(){stop();ears.close();h0()};
  const e0=end;window.end=function(me){ears.close();return e0(me)};
  $("free").onclick=()=>{dial();if(SR)set(true)};
  document.querySelectorAll("[data-s]").forEach(x=>x.addEventListener("click",()=>set(false)));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
  ui();
}
