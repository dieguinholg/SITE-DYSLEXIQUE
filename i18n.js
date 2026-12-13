(function(){
var LS=['fr','en','es'],VL={fr:'fr-FR',en:'en-GB',es:'es-ES'};
var D=window.I18N||{},orig=new WeakMap(),last=new WeakMap(),lang='fr';
try{var s=localStorage.getItem('lang');if(LS.indexOf(s)>-1)lang=s;else{var n=(navigator.language||'fr').slice(0,2);if(LS.indexOf(n)>-1)lang=n}}catch(e){}
window.LANG=lang;window.VL=function(){return VL[window.LANG]};
var TP={fr:['Tu es ','Je souhaite que tu ','Voici mon contexte : ','Présente ta réponse sous la forme suivante : ','[RÔLE]','[TÂCHE]','[CONTEXTE]','[FORMAT ATTENDU]'],
en:['You are ','I want you to ','Here is my context: ','Present your answer in the following form: ','[ROLE]','[TASK]','[CONTEXT]','[EXPECTED FORMAT]'],
es:['Eres ','Quiero que ','Este es mi contexto: ','Presenta tu respuesta de esta forma: ','[ROL]','[TAREA]','[CONTEXTO]','[FORMATO ESPERADO]']};
window.TPL=function(){return TP[window.LANG]};
var RULES=[[/^Passage (\d+) sur (\d+)$/,['Passage $1 of $2','Pasaje $1 de $2']],[/^Question (\d+) sur (\d+)$/,['Question $1 of $2','Pregunta $1 de $2']],[/^Ton score : (\d+) sur (\d+)$/,['Your score: $1 out of $2','Tu puntuación: $1 de $2']]];
function norm(s){return s.replace(/\s+/g,' ').trim()}
function tr(raw,i){
var k=norm(raw);if(!k)return null;var v=D[k]?D[k][i]:null;
if(v==null){for(var r=0;r<RULES.length;r++){if(RULES[r][0].test(k)){v=k.replace(RULES[r][0],RULES[r][1][i]);break}}}
if(v==null){var m=/^(✔ Bravo !|✖ Pas tout à fait\.|✔|✖)\s+(.+)$/.exec(k);
if(m&&D[m[2]]){v=(D[m[1]]?D[m[1]][i]:m[1])+' '+D[m[2]][i]}}
if(v==null)return null;
return raw.match(/^\s*/)[0]+v+raw.match(/\s*$/)[0]}
window.__tr=tr;
function one(n){var cur=n.nodeValue;
if(!orig.has(n)||(last.has(n)&&cur!==last.get(n)))orig.set(n,cur);
var o=orig.get(n),out=o;
if(lang!=='fr'){var t=tr(o,lang==='en'?0:1);if(t!=null)out=t}
if(out!==cur)n.nodeValue=out;last.set(n,out)}
function attr(e){['aria-label','placeholder'].forEach(function(a){var v=e.getAttribute(a);if(v==null)return;
e._o=e._o||{};if(!(a in e._o))e._o[a]=v;var out=e._o[a];
if(lang!=='fr'){var t=tr(out,lang==='en'?0:1);if(t!=null)out=t}e.setAttribute(a,out)})}
function walk(root){
var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:function(n){var p=n.parentNode;
return(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)||!n.nodeValue.trim())?2:1}});
var a=[];while(w.nextNode())a.push(w.currentNode);a.forEach(one);
if(root.querySelectorAll)root.querySelectorAll('[aria-label],[placeholder]').forEach(attr)}
new MutationObserver(function(ms){ms.forEach(function(m){
if(m.type==='characterData'){one(m.target)}
else m.addedNodes.forEach(function(n){if(n.nodeType===3){if(n.nodeValue.trim())one(n)}else if(n.nodeType===1)walk(n)})})
}).observe(document.documentElement,{childList:true,subtree:true,characterData:true});
function setLang(l){lang=l;window.LANG=l;try{localStorage.setItem('lang',l)}catch(e){}
document.documentElement.lang=l;walk(document.documentElement);
if(window.__pickVoice)window.__pickVoice();
var e=document.getElementById('in1');if(e)e.dispatchEvent(new Event('input'))}
document.documentElement.lang=lang;walk(document.documentElement);
var sel=document.getElementById('sLang');
if(sel){sel.value=lang;sel.addEventListener('change',function(){setLang(sel.value)})}
})();
