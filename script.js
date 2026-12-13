/* L'art du prompt – aucune dépendance, aucune donnée envoyée */
(()=>{
"use strict";
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

/* Pictogrammes décoratifs masqués pour les lecteurs d'écran */
const EMO=/^([\p{Extended_Pictographic}\uFE0F\u200d]+)(\s*)/u;
$$(".mlinks a,.tablist button,.note h2,.retenir h2").forEach(el=>{
  const n=el.firstChild;if(!n||n.nodeType!==3)return;const m=n.nodeValue.match(EMO);if(!m)return;
  const s=document.createElement("span");s.setAttribute("aria-hidden","true");s.textContent=m[1]+" ";n.nodeValue=n.nodeValue.slice(m[0].length);el.insertBefore(s,n);
});
$$(".ico").forEach(e=>e.setAttribute("aria-hidden","true"));

/* ---------- Audio : voix du navigateur (gratuite, sans API) ---------- */
const syn=window.speechSynthesis,audioOK=!!syn&&"SpeechSynthesisUtterance" in window;
const aMsg=$("#aMsg"),bMain=$("#aMain"),bStop=$("#aStop"),rate=$("#aRate");
let queue=[],idx=0,sid=0,state="idle",cur=null,voice=null;
const say=t=>{aMsg.textContent=t};
const label=()=>{bMain.innerHTML=state==="playing"?'<span aria-hidden="true">⏸</span> Pause':state==="paused"?'<span aria-hidden="true">▶</span> Reprendre':'<span aria-hidden="true">🔊</span> Écouter';bStop.disabled=state==="idle"};
const clean=t=>t.replace(/[\p{Extended_Pictographic}\uFE0F]/gu,"").replace(/[✔✖▶◀↺]/g," ").replace(/\s+/g," ").trim();
function collect(){
  const out=[];
  $$("h1,h2,h3,p,li,td,th,figcaption,.opts button,svg[role=img] desc",$(".page.on")).forEach(e=>{
    if(e.closest("[hidden],.tablist,.pager,.tool,[role=status]:empty"))return;
    const isD=e.tagName.toLowerCase()==="desc";
    const t=(isD?"Schéma : ":"")+clean(e.textContent);if(t.length>1)out.push({t,el:isD?e.closest("figure"):e});
  });
  return out;
}
function mark(el){if(cur)cur.classList.remove("reading");cur=el||null;if(cur){cur.classList.add("reading");cur.scrollIntoView({block:"nearest"})}}
function speak(my){
  if(my!==sid)return;
  if(idx>=queue.length){state="idle";label();mark();say("Lecture terminée.");return}
  const it=queue[idx];mark(it.el);say("Passage "+(idx+1)+" sur "+queue.length);
  const u=new SpeechSynthesisUtterance(it.t);u.lang=voice?voice.lang:window.VL();if(voice)u.voice=voice;u.rate=parseFloat(rate.value)||.9;
  u.onend=()=>{if(my===sid){idx++;speak(my)}};
  u.onerror=e=>{if(my===sid&&!/canceled|interrupted/.test(e.error)){state="idle";label();say("Lecture impossible sur cet appareil.")}};
  syn.speak(u);
}
function stopAudio(m){if(!audioOK)return;sid++;syn.cancel();state="idle";mark();label();say(m||"")}
if(!audioOK){[bMain,bStop,rate].forEach(b=>b.disabled=true);say("Audio non disponible sur ce navigateur.")}
else{
  const pick=()=>{const v=syn.getVoices().filter(x=>new RegExp("^"+window.LANG,"i").test(x.lang));
    const sc=x=>(/natural|neural|online|premium|enhanced/i.test(x.name)?3:0)+(x.localService?1:0)+(new RegExp("^"+window.VL(),"i").test(x.lang)?1:0);
    voice=v.sort((a,b)=>sc(b)-sc(a))[0]||null};window.__pickVoice=pick;
  pick();syn.addEventListener("voiceschanged",pick);
  const r=store.get("rate");if(r&&rate.querySelector('[value="'+r+'"]'))rate.value=r;
  rate.onchange=()=>store.set("rate",rate.value);
  bMain.onclick=()=>{
    if(state==="idle"){ /* découpe en phrases pour éviter les coupures */
      queue=collect().flatMap(it=>{const m=it.t.match(/[^.!?…]+[.!?…]*\s*/g)||[it.t];return m.map(t=>({t:t.trim(),el:it.el}))});
      if(!queue.length){say("Rien à lire ici.");return}
      idx=0;state="playing";label();speak(++sid);
    }else if(state==="playing"){syn.pause();state="paused";label();say("En pause.")}
    else{syn.resume();state="playing";label();say("Lecture reprise.")}
  };
  bStop.onclick=()=>stopAudio("Lecture arrêtée.");
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&state!=="idle")stopAudio("Lecture arrêtée.")});
  addEventListener("pagehide",()=>syn.cancel());
}
label();

/* ---------- Navigation : une page à la fois (#p1 à #p8) ---------- */
const pages=$$(".page"),links=$$(".mlinks a"),dlg=$("#menuDlg");
const closeMenu=()=>typeof dlg.close==="function"?dlg.close():dlg.removeAttribute("open");
$("#menuBtn").onclick=()=>typeof dlg.showModal==="function"?dlg.showModal():dlg.setAttribute("open","");
$("#menuClose").onclick=closeMenu;
dlg.addEventListener("click",e=>{if(e.target===dlg)closeMenu()});
links.forEach(a=>a.addEventListener("click",closeMenu));
let pid=null;
function show(){
  let id=(location.hash||"#p1").slice(1);
  if(id==="contenu"&&pid){ /* lien d'évitement : on reste sur la page, le focus va au contenu */
    $("#contenu").focus();history.replaceState(null,"","#"+pid);return}
  if(!/^p[1-8]$/.test(id))id=pid||"p1";
  pid=id;stopAudio();
  pages.forEach(p=>p.classList.toggle("on",p.id===id));
  links.forEach(a=>a.getAttribute("href")==="#"+id?a.setAttribute("aria-current","page"):a.removeAttribute("aria-current"));
  scrollTo(0,0);const h=$("#"+id+" h1");h.focus({preventScroll:true});document.title=id==="p1"?"Accueil – L’art du prompt":h.textContent+" – L’art du prompt";
}
addEventListener("hashchange",show);show();

/* ---------- Onglets accessibles (flèches du clavier) ---------- */
$$("[data-tabs]").forEach(box=>{
  const tl=$(".tablist",box),bs=$$("button",tl),ps=$$(".panel",box);
  tl.setAttribute("role","tablist");
  ps.forEach(p=>{p.setAttribute("role","tabpanel");p.setAttribute("aria-labelledby","tab-"+p.id);p.tabIndex=0});
  const pick=(k,focus)=>{
    bs.forEach((b,j)=>{b.setAttribute("aria-selected",j===k);b.tabIndex=j===k?0:-1});
    ps.forEach(p=>p.hidden=p.id!==bs[k].dataset.t);if(focus)bs[k].focus();stopAudio();
  };
  bs.forEach((b,k)=>{
    b.id="tab-"+b.dataset.t;b.setAttribute("role","tab");b.setAttribute("aria-controls",b.dataset.t);b.onclick=()=>pick(k);
    b.onkeydown=e=>{
      const n=e.key==="ArrowRight"||e.key==="ArrowDown"?(k+1)%bs.length:e.key==="ArrowLeft"||e.key==="ArrowUp"?(k-1+bs.length)%bs.length:e.key==="Home"?0:e.key==="End"?bs.length-1:-1;
      if(n>=0){e.preventDefault();pick(n,true)}
    };
  });
  pick(0);
});

/* ---------- Réglages (mémorisés sur l'appareil) ---------- */
const root=document.documentElement,ruler=$("#ruler"),MIN=100,MAX=200;let size=130;
const C={theme:$("#sTheme"),font:$("#sFont"),sp:$("#sSp"),ruler:$("#sRuler"),halo:$("#sHalo"),hs:$("#sHaloSz")};const halo=$("#halo");
const HS={1:"4rem",2:"5.5rem",3:"7rem",4:"9rem"};
const SP={1:["1.9","0.02em"],2:["2.2","0.06em"],3:["2.5","0.1em"]};
function applyAll(){
  const[l,s]=SP[C.sp.value];
  root.dataset.theme=C.theme.value;root.style.setProperty("--fs",size+"%");root.style.setProperty("--ff",C.font.value);
  root.style.setProperty("--lh",l);root.style.setProperty("--ls",s);ruler.hidden=!C.ruler.checked;halo.hidden=!C.halo.checked;root.style.setProperty("--halo",HS[C.hs.value]);
  store.set("prefs",JSON.stringify({s:size,t:C.theme.value,f:C.font.value,p:C.sp.value,r:C.ruler.checked,h:C.halo.checked,z:C.hs.value}));
  if(hx||hy)moveHalo(hx,hy);
}
try{const P=JSON.parse(store.get("prefs")||"null");if(P){if(P.s>=MIN&&P.s<=MAX)size=P.s;
  [["theme",P.t],["font",P.f],["sp",P.p],["hs",P.z]].forEach(([k,v])=>{if(v&&C[k].querySelector('[value="'+v+'"]'))C[k].value=v});C.ruler.checked=!!P.r;C.halo.checked=!!P.h}
  else if(matchMedia("(prefers-contrast: more)").matches)C.theme.value="noir";
  else if(matchMedia("(prefers-color-scheme: dark)").matches)C.theme.value="nuit"}catch(e){}
$("#plus").onclick=()=>{size=Math.min(MAX,size+10);applyAll()};
$("#moins").onclick=()=>{size=Math.max(MIN,size-10);applyAll()};
$("#reset").onclick=()=>{size=130;["theme","font","sp"].forEach(k=>C[k].selectedIndex=0);C.hs.value="3";C.ruler.checked=false;C.halo.checked=false;applyAll()};
Object.values(C).forEach(c=>c.onchange=applyAll);
const move=y=>{if(!ruler.hidden)ruler.style.transform="translateY("+Math.max(0,y-26)+"px)"};
let hraf=0,hx=0,hy=0;
const moveHalo=(x,y)=>{if(halo.hidden)return;halo.classList.remove("off");hx=x;hy=y;if(!hraf)hraf=requestAnimationFrame(()=>{hraf=0;const r=halo.offsetWidth/2;halo.style.transform="translate("+(hx-r)+"px,"+(hy-r)+"px)"})};
addEventListener("pointermove",e=>{move(e.clientY);moveHalo(e.clientX,e.clientY)});
document.documentElement.addEventListener("pointerleave",()=>halo.classList.add("off"));
C.ruler.addEventListener("change",()=>{if(C.ruler.checked){C.halo.checked=false;applyAll()}});
C.halo.addEventListener("change",()=>{if(C.halo.checked){C.ruler.checked=false;applyAll()}});
addEventListener("focusin",e=>{const r=e.target.getBoundingClientRect();move(r.top+r.height/2);moveHalo(r.left+r.width/2,r.top+r.height/2)});
applyAll();

/* Police OpenDyslexic : prévient si le fichier est absent */
const fontNote=$("#fontNote"),miss="OpenDyslexic introuvable : ajoute le fichier dans le dossier fonts (voir le fichier LISEZ-MOI).";
function checkFont(){fontNote.textContent="";if(/OpenDyslexic/.test(C.font.value)&&document.fonts)document.fonts.load('1em OpenDyslexic').then(f=>{if(!f.length)fontNote.textContent=miss}).catch(()=>{fontNote.textContent=miss})}
C.font.addEventListener("change",checkFont);checkFont();

/* ---------- Copie et outil de prompt ---------- */
const msg=$("#msgCopie");
function copy(text,btn,st){
  st=st||msg;
  const ok=()=>{const o=btn.textContent;btn.textContent="✔ Copié !";if(st)st.textContent="Texte copié.";setTimeout(()=>{btn.textContent=o;if(st)st.textContent=""},2500)};
  const fb=()=>{const t=document.createElement("textarea");t.value=text;document.body.appendChild(t);t.select();
    try{document.execCommand("copy");ok()}catch(e){if(st)st.textContent="Copie impossible : sélectionne le texte puis copie-le."}t.remove()};
  navigator.clipboard&&isSecureContext?navigator.clipboard.writeText(text).then(ok,fb):fb();
}
$("#copModele").onclick=function(){const T=window.TPL();copy(T[0]+T[4]+".\n\n"+T[1]+T[5]+".\n\n"+T[2]+T[6]+".\n\n"+T[3]+T[7]+".",this,$("#msgModele"))};
const f=[1,2,3,4].map(i=>$("#in"+i)),out=$("#out");
function build(){const v=f.map(e=>e.value.trim()),T=window.TPL();out.value=T[0]+(v[0]||T[4])+".\n\n"+T[1]+(v[1]||T[5])+".\n\n"+T[2]+(v[2]||T[6])+".\n\n"+T[3]+(v[3]||T[7])+"."}
f.forEach(e=>e.addEventListener("input",build));build();
$("#copOut").onclick=function(){copy(out.value,this)};
$("#vide").onclick=()=>{f.forEach(e=>e.value="");build();msg.textContent="Champs effacés."};

/* ---------- Quiz (réponses mélangées, correction immédiate) ---------- */
const Q=[
{q:"Que fait un grand modèle de langage (LLM) ?",o:["Il comprend comme un humain","Il prédit la suite du texte","Il recopie une réponse déjà écrite"],a:1,r:"p2",e:"Il prédit la suite du texte. Il ne comprend pas comme un humain."},
{q:"Une réponse bien écrite par l’IA est…",o:["Toujours exacte","Toujours fausse","Parfois fausse"],a:2,r:"p2",e:"Une réponse bien écrite peut être fausse. Il faut vérifier."},
{q:"Qu’est-ce qu’un prompt ?",o:["Une consigne écrite à l’IA","Un mot de passe","Une réponse de l’IA"],a:0,r:"p3",e:"Un prompt est la consigne que tu écris à l’IA."},
{q:"Quels sont les 4 éléments d’un bon prompt ?",o:["Titre, date, auteur, lien","Rôle, tâche, contexte, format","Question, réponse, source, note"],a:1,r:"p3",e:"Rôle + tâche + contexte + format."},
{q:"Qu’est-ce qu’une hallucination ?",o:["Une information fausse présentée comme vraie","Une réponse trop courte","Un bug d’affichage"],a:0,r:"p5",e:"C’est une information fausse, présentée comme vraie."},
{q:"Comment vérifier une information de l’IA ?",o:["Lui demander « Es-tu sûre ? »","La comparer avec des sources fiables","La recopier telle quelle"],a:1,r:"p5",e:"L’IA peut répéter ses erreurs. Il faut une source fiable."},
{q:"Que faire de tes données personnelles dans un prompt ?",o:["Les écrire sans y penser","Éviter de les partager","Les donner pour aider l’IA"],a:1,r:"p6",e:"Protège ta vie privée et tes données sensibles."},
{q:"Une température basse donne des réponses…",o:["Plus stables","Plus variées","Plus longues"],a:0,r:"p2",e:"Température basse : réponses plus stables. Température haute : réponses plus variées."},
{q:"Que représente la fenêtre de contexte ?",o:["Ce que l’IA peut garder en tête en même temps","La fenêtre de ton navigateur","Le nombre de réponses possibles"],a:0,r:"p2",e:"C’est la quantité de texte que l’IA peut prendre en compte. Les mots les plus anciens sortent."},
{q:"Qui est responsable de ton travail final ?",o:["L’IA","Personne","Toi"],a:2,r:"p6",e:"L’IA aide, mais tu restes responsable."}
];
const box=$("#quiz");let i=0,score=0,manq=[];const NOM={p2:"Comprendre l’IA",p3:"Écrire un prompt",p5:"Vérifier",p6:"Responsabilité"};
const el=(t,c,x)=>{const n=document.createElement(t);if(c)n.className=c;if(x)n.textContent=x;return n};
const shuffle=a=>{for(let k=a.length-1;k>0;k--){const j=Math.floor(Math.random()*(k+1));[a[k],a[j]]=[a[j],a[k]]}return a};
function ask(){
  box.textContent="";const d=Q[i];
  const pr=el("progress");pr.max=Q.length;pr.value=i;pr.setAttribute("aria-label","Progression du quiz");box.appendChild(pr);
  box.appendChild(el("p","step","Question "+(i+1)+" sur "+Q.length));
  const hq=el("h2",0,d.q);hq.tabIndex=-1;box.appendChild(hq);
  const wrap=el("div","opts");wrap.setAttribute("role","group");wrap.setAttribute("aria-label","Réponses possibles");
  const fb=el("div","fb");fb.hidden=true;fb.setAttribute("role","status");
  const order=shuffle(d.o.map((_,k)=>k));
  order.forEach(k=>{
    const b=el("button",0,d.o[k]);b.type="button";
    b.onclick=()=>{
      const all=$$("button",wrap);all.forEach(x=>x.disabled=true);
      const good=k===d.a;if(good)score++;else if(!manq.includes(d.r))manq.push(d.r);
      b.classList.add(good?"good":"bad");b.textContent=(good?"✔ ":"✖ ")+d.o[k];
      if(!good){const c=all[order.indexOf(d.a)];c.classList.add("good");c.textContent="✔ "+d.o[d.a]}
      fb.hidden=false;fb.textContent="";
      fb.appendChild(el("p",0,(good?"✔ Bravo ! ":"✖ Pas tout à fait. ")+d.e));
      if(!good){const rv=el("a","btn alt","Revoir");rv.href="#"+d.r;fb.appendChild(rv);fb.appendChild(document.createTextNode(" "))}
      const n=el("button","btn",i<Q.length-1?"Suite ▶":"Mon bilan ▶");n.type="button";
      n.onclick=()=>{stopAudio();i++;i<Q.length?ask():end()};fb.appendChild(n);n.focus();
    };
    wrap.appendChild(b);
  });
  box.appendChild(wrap);box.appendChild(fb);
  if(i>0)hq.focus();
}
function end(){
  box.textContent="";
  const hs=el("h2",0,"Ton score : "+score+" sur "+Q.length);hs.tabIndex=-1;box.appendChild(hs);
  const m=score>=Q.length*.8?"Excellent ! Tu es prêt à préparer ton exposé avec l’IA.":score>=Q.length*.5?"Bien joué ! Relis les pages où tu as hésité.":"Bon début ! Reprends le parcours, puis refais le quiz.";
  const r=el("div","retenir");r.appendChild(el("p",0,m));r.setAttribute("role","status");box.appendChild(r);
  if(manq.length){
    box.appendChild(el("h3",0,"Pages à revoir"));
    const ul=el("ul","revoir");
    manq.sort().forEach(k=>{const li=el("li"),a=el("a","btn alt",NOM[k]);a.href="#"+k;li.appendChild(a);ul.appendChild(li)});
    box.appendChild(ul);
  }
  const b=el("button","btn","↺ Recommencer");b.type="button";b.onclick=()=>{i=0;score=0;manq=[];ask()};box.appendChild(b);
  hs.focus();
}
ask();

if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register("sw.js").catch(()=>{});
})();
