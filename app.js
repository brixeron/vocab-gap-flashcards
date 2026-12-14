"use strict";
const $=id=>document.getElementById(id);
const KEY="vocab-gap-flashcards:v1", DAY=86400000, INTERVALS=[1,3,7,14,30,60,120];
let cards=[], reviews=Object.create(null), queue=[], index=0, revealed=false, ready=false, mode="due";
let correct=0, missed=0, theme=null, storageOK=true, section="", focusIds=[], focusConfigured=false;
const FOCUS="@focus";
const CARD_ID=/^(?:http|gap|auth|micro|oop)-[0-9]+$/;
function validFocus(ids,deck){
  if(!Array.isArray(ids))return [];
  const known=new Set(deck.map(c=>c.id));
  return [...new Set(ids.filter(id=>typeof id==="string"&&CARD_ID.test(id)&&known.has(id)))];
}
function importFocus(){
  const params=new URLSearchParams(location.hash.slice(1));
  if(!params.has("focus"))return false;
  const raw=params.get("focus")||"";
  const ids=validFocus(raw.split(","),cards);
  if(raw&&!ids.length)return false;
  focusConfigured=true;focusIds=ids;section=FOCUS;return true;
}
function warnStorage(){storageOK=false;$("storage-warning").hidden=false;}
function load(){
  try{
    const saved=JSON.parse(localStorage.getItem(KEY)||"{}");
    if(saved&&typeof saved==="object"){
      if(["light","dark"].includes(saved.theme))theme=saved.theme;
      if(typeof saved.section==="string")section=saved.section;
      if(Array.isArray(saved.focusIds))focusIds=saved.focusIds.filter(id=>typeof id==="string"&&CARD_ID.test(id));
      focusConfigured=saved.focusConfigured===true||focusIds.length>0;
      if(saved.reviews&&typeof saved.reviews==="object"&&!Array.isArray(saved.reviews)){
        for(const [id,r] of Object.entries(saved.reviews)){
          if(CARD_ID.test(id)&&r&&Number.isFinite(r.due)&&Number.isInteger(r.streak)&&r.streak>=0&&r.streak<=INTERVALS.length&&["known","missed"].includes(r.rating))reviews[id]=r;
        }
      }
    }
  }catch{warnStorage();}
}
function save(){if(!storageOK)return;try{localStorage.setItem(KEY,JSON.stringify({reviews,theme,section,focusIds,focusConfigured}));}catch{warnStorage();}}
function finishImport(){
  save();
  // Keep the import link when persistence is unavailable. Otherwise, avoid re-importing on every refresh.
  if(storageOK){try{history.replaceState(null,"",location.pathname+location.search);}catch{}}
}
function isDue(c,now=Date.now()){return !reviews[c.id]||reviews[c.id].due<=now;}
function isMissed(c){return reviews[c.id]?.rating==="missed";}
function scopedCards(){
  if(section===FOCUS){const byId=new Map(cards.map(c=>[c.id,c]));return focusIds.map(id=>byId.get(id)).filter(Boolean);}
  return section?cards.filter(c=>c.section===section):cards;
}
function refreshStats(){
  const now=Date.now(), scope=scopedCards();
  $("total").textContent=scope.length;
  $("due").textContent=scope.filter(c=>isDue(c,now)).length;
  $("known").textContent=scope.filter(c=>reviews[c.id]?.rating==="known").length;
}
function populateSections(){
  const select=$("section-filter");
  const counts=new Map();
  for(const c of cards)counts.set(c.section,(counts.get(c.section)||0)+1);
  select.replaceChildren();
  const add=(value,label)=>{const option=document.createElement("option");option.value=value;option.textContent=label;select.append(option);};
  add("","All topics ("+cards.length+")");
  if(focusConfigured)add(FOCUS,"Пріоритетна підколода ("+focusIds.length+")");
  for(const [name,count] of counts)add(name,name+" ("+count+")");
  if(section===FOCUS?!focusConfigured:section&&!counts.has(section))section="";
  select.value=section;select.disabled=false;
}
function message(title,detail,label,action){
  $("study").hidden=true;const panel=$("message");panel.replaceChildren();
  const h=document.createElement("h2");h.textContent=title;panel.append(h);
  const p=document.createElement("p");p.textContent=detail;panel.append(p);
  if(action){const b=document.createElement("button");b.type="button";b.textContent=label;b.addEventListener("click",action);panel.append(b);}
  panel.hidden=false;
}
function start(nextMode){
  if(!ready)return;
  const focus=section===FOCUS;
  mode=focus?"all":nextMode;index=0;revealed=false;correct=0;missed=0;
  $("review-modes").hidden=focus;
  $("review-due-stat").hidden=focus;$("review-known-stat").hidden=focus;
  $("stats").classList.toggle("focus-stats",focus);
  $("focus-note").hidden=!focus;
  $("ratings").hidden=focus;$("focus-nav").hidden=!focus;
  document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
  const now=Date.now();queue=scopedCards().filter(c=>mode==="all"||(mode==="missed"?isMissed(c):isDue(c,now)));
  if(mode==="due")queue.sort((a,b)=>Number(!reviews[a.id])-Number(!reviews[b.id])||(reviews[a.id]?.due??0)-(reviews[b.id]?.due??0));
  render();
}
function render(){
  refreshStats();
  if(section===FOCUS&&index>=queue.length){
    if(queue.length)message("Підколоду переглянуто","Оцінки знань визначаються у Vocab-GAP, не за переглядом карток.","Переглянути ще раз",()=>start("all"));
    else message("Пріоритетна підколода порожня","Нові картки додаються за результатами занять у Vocab-GAP.");
    return;
  }
  if(index>=queue.length){
    if(queue.length)message("Прохід завершено","Знаю: "+correct+" · Не знаю: "+missed,missed?"Повторити помилки":"Усі картки",()=>start(missed?"missed":"all"));
    else message(mode==="missed"?"Помилок немає":"На сьогодні все!","Можна повторити всі картки у довільний час.","Усі картки",()=>start("all"));
    return;
  }
  const c=queue[index];$("message").hidden=true;$("study").hidden=false;
  $("position").textContent=(index+1)+" / "+queue.length;$("topic").textContent=c.topic;
  $("progress").max=queue.length;$("progress").value=index;
  $("side").textContent=revealed?"ВІДПОВІДЬ / ANSWER":"ЗАПИТАННЯ / QUESTION";
  $("card-en").textContent=revealed?c.back:c.front;
  $("card-uk").textContent=revealed?c.back_uk:c.front_uk;
  $("card").setAttribute("aria-pressed",String(revealed));$("card").setAttribute("aria-label",revealed?"Показати запитання":"Показати відповідь");
  $("miss").disabled=!revealed;$("know").disabled=!revealed;
  $("focus-prev").disabled=index===0;
  $("focus-next").textContent=index===queue.length-1?"Завершити":"Далі →";
}
function rate(known){
  if(section===FOCUS||!revealed||index>=queue.length)return;
  const c=queue[index], now=Date.now(), previous=reviews[c.id];
  const early=known&&previous?.rating==="known"&&previous.due>now;
  const streak=known?Math.min((previous?.streak||0)+1,INTERVALS.length):0;
  reviews[c.id]={rating:known?"known":"missed",streak:early?previous.streak:streak,due:known?(early?previous.due:now+INTERVALS[streak-1]*DAY):now};
  known?correct++:missed++;save();index++;revealed=false;render();
  if(!$("study").hidden)$("card").focus({preventScroll:true});
}
const systemTheme=matchMedia("(prefers-color-scheme: dark)");
function applyTheme(){
  if(theme)document.documentElement.dataset.theme=theme;else delete document.documentElement.dataset.theme;
  const dark=theme?theme==="dark":systemTheme.matches;
  $("theme").textContent=dark?"☀":"☾";$("theme").setAttribute("aria-label",dark?"Увімкнути світлу тему":"Увімкнути темну тему");
}
load();applyTheme();
if(systemTheme.addEventListener)systemTheme.addEventListener("change",()=>{if(!theme)applyTheme();});
$("theme").addEventListener("click",()=>{const dark=theme?theme==="dark":systemTheme.matches;theme=dark?"light":"dark";applyTheme();save();});
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>start(b.dataset.mode)));
$("section-filter").addEventListener("change",()=>{if(!ready)return;section=$("section-filter").value;save();start(mode);});
$("card").addEventListener("click",()=>{revealed=!revealed;render();});
$("know").addEventListener("click",()=>rate(true));$("miss").addEventListener("click",()=>rate(false));
function navigateFocus(delta){
  if(section!==FOCUS||!ready||index>=queue.length)return;
  index=Math.max(0,Math.min(queue.length,index+delta));revealed=false;render();
  if(! $("study").hidden)$("card").focus({preventScroll:true});
}
$("focus-prev").addEventListener("click",()=>navigateFocus(-1));
$("focus-next").addEventListener("click",()=>navigateFocus(1));
async function init(){
  try{
    const response=await fetch("./cards.json?v=37");if(!response.ok)throw Error("HTTP "+response.status);
    const data=await response.json();
    if(!Array.isArray(data)||!data.length||data.some(c=>!c||!["id","section","topic","front","back","front_uk","back_uk"].every(k=>typeof c[k]==="string"&&c[k]))||new Set(data.map(c=>c.id)).size!==data.length)throw Error("Invalid deck");
    cards=data;focusIds=validFocus(focusIds,cards);
    const imported=importFocus();populateSections();ready=true;
    if(imported){finishImport();start("all");}else start("due");
  }catch{message("Не вдалося завантажити картки","Перевір підключення до інтернету та повтори спробу.","Спробувати ще раз",init);}
}
init();
window.addEventListener("hashchange",()=>{if(ready&&importFocus()){populateSections();finishImport();start("all");}});

/* Installation and offline readiness are independent of review storage. */
let installPrompt=null, registration=null, applyUpdate=false, workerReady=false, workerFailed=false;
const standalone=matchMedia("(display-mode: standalone)");
function installed(){return standalone.matches||navigator.standalone===true;}
function updateInstallUI(){
  $("install").hidden=installed();
  if(installed()){$("install-help").hidden=true;$("install").setAttribute("aria-expanded","false");}
}
window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();installPrompt=event;updateInstallUI();
});
window.addEventListener("appinstalled",()=>{installPrompt=null;$("install").hidden=true;$("install-help").hidden=true;});
if(standalone.addEventListener)standalone.addEventListener("change",updateInstallUI);
$("install").addEventListener("click",async()=>{
  if(installPrompt){
    const prompt=installPrompt;installPrompt=null;
    try{await prompt.prompt();await prompt.userChoice;}catch{$("install-help").hidden=false;}
  }else{$("install-help").hidden=!$("install-help").hidden;}
  $("install").setAttribute("aria-expanded",String(!$("install-help").hidden));
});
updateInstallUI();
function updateOfflineStatus(){
  const el=$("offline-status");
  el.dataset.ready=String(workerReady);
  if(workerReady)el.textContent=navigator.onLine?"Офлайн готовий":"Офлайн · картки доступні";
  else if(workerFailed)el.textContent="Офлайн недоступний";
  else el.textContent=navigator.onLine?"Підготовка офлайн…":"Немає з’єднання";
}
window.addEventListener("online",updateOfflineStatus);
window.addEventListener("offline",updateOfflineStatus);
function showUpdate(){if(registration?.waiting&&navigator.serviceWorker.controller)$("update").hidden=false;}
$("update").addEventListener("click",()=>{
  if(!registration?.waiting)return;
  applyUpdate=true;$("update").disabled=true;$("update").textContent="Оновлення…";
  registration.waiting.postMessage({type:"ACTIVATE_UPDATE"});
});
async function setupOffline(){
  if(!("serviceWorker" in navigator)){workerFailed=true;updateOfflineStatus();return;}
  navigator.serviceWorker.addEventListener("controllerchange",()=>{
    if(applyUpdate){location.reload();return;}
    workerReady=Boolean(navigator.serviceWorker.controller);updateOfflineStatus();
  });
  try{
    registration=await navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"});
    workerReady=Boolean(navigator.serviceWorker.controller);updateOfflineStatus();showUpdate();
    const watch=worker=>{
      if(!worker)return;
      const check=()=>{
        if(worker.state==="installed")showUpdate();
        if(worker.state==="redundant"&&!navigator.serviceWorker.controller){workerFailed=true;updateOfflineStatus();}
      };
      worker.addEventListener("statechange",check);check();
    };
    watch(registration.installing);
    registration.addEventListener("updatefound",()=>watch(registration.installing));
    navigator.serviceWorker.ready.then(()=>{workerReady=Boolean(navigator.serviceWorker.controller);updateOfflineStatus();});
    document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&navigator.onLine)registration.update().catch(()=>{});});
  }catch{workerFailed=true;updateOfflineStatus();}
}
setupOffline();
