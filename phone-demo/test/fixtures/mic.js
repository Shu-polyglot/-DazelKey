"use strict";
/* マイクで話す：AIが話し終わると自動で聞き取り、文字にして会話へ渡す */
{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition, form=$("form"), inp=$("inp"), HINT="お客様の発話を待っています";
  const b=document.createElement("button");b.type="button";b.className="mic";b.setAttribute("aria-pressed","false");b.setAttribute("aria-label","マイクで話す");
  b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  form.prepend(b);
  let on=false, rec=null, quiet=0;
  const note=t=>{inp.placeholder=t};
  function stop(){const r=rec;rec=null;if(r)try{r.abort()}catch(e){}b.classList.remove("live")}
  function set(v,msg){on=v;b.setAttribute("aria-pressed",v);if(!v)stop();note(msg||(v?"マイクで話せます":"話す内容を入力"))}
  function listen(){
    if(!on||rec||!S||!S.live||S.busy||S.script||S.ended)return;
    const r=rec=new SR();r.lang="ja-JP";r.interimResults=true;let text="";
    r.onstart=()=>{if(rec===r){b.classList.add("live");note("お話しください")}};
    r.onresult=e=>{if(rec!==r)return;text=[...e.results].map(x=>x[0].transcript).join("");inp.value=text;quiet=0};
    r.onerror=e=>{if(rec!==r)return;if(e.error==="not-allowed"||e.error==="service-not-allowed"){set(false,"マイクが使えません。文字で入力");return}if(e.error==="network"||e.error==="audio-capture")set(false,"音声認識が使えません。文字で入力")};
    r.onend=()=>{if(rec!==r)return;rec=null;b.classList.remove("live");
      if(text.trim())return hear(text);
      if(++quiet<4)setTimeout(listen,300);else set(false,"マイクを押すと話せます")};
    try{r.start()}catch(e){rec=null}
  }
  if(!SR){b.hidden=true;$("micnote").textContent="このブラウザは音声入力に対応していないため、文字で話します。"}
  b.onclick=()=>{if(on)return set(false);try{speechSynthesis.cancel()}catch(e){}set(true);quiet=0;listen()};
  const p0=pipe;window.pipe=function(i,t){p0(i,t);if(i===0&&t===HINT){quiet=0;setTimeout(listen,150)}else if(i===0||i===3||i===-1)stop()};
  const u0=ui;window.ui=function(){u0();b.disabled=!S||!S.live||!!S.script};
  const h0=home;window.home=function(){stop();h0()};
  $("free").onclick=()=>{if(SR)set(true);dial()};
  document.querySelectorAll("[data-s]").forEach(x=>x.addEventListener("click",()=>set(false)));
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop()});
  ui();
}
