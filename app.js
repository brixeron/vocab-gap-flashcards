"use strict";
const $=id=>document.getElementById(id);
const KEY="vocab-gap-flashcards:v1", DAY=86400000, INTERVALS=[1,3,7,14,30,60,120];
let cards=[], reviews=Object.create(null), queue=[], index=0, revealed=false, ready=false, mode="due";
let correct=0, missed=0, theme=null, storageOK=true;
function warnStorage(){storageOK=false;$("storage-warning").hidden=false;}
function load(){
  try{
    const saved=JSON.parse(localStorage.getItem(KEY)||"{}");
    if(saved&&typeof saved==="object"){
      if(["light","dark"].includes(saved.theme))theme=saved.theme;
      if(saved.reviews&&typeof saved.reviews==="object"&&!Array.isArray(saved.reviews)){
        for(const [id,r] of Object.entries(saved.reviews)){
          if(/^http-[0-9]+$/.test(id)&&r&&Number.isFinite(r.due)&&Number.isInteger(r.streak)&&r.streak>=0&&r.streak<=INTERVALS.length&&["known","missed"].includes(r.rating))reviews[id]=r;
        }
      }
    }
  }catch{warnStorage();}
}
function save(){if(!storageOK)return;try{localStorage.setItem(KEY,JSON.stringify({reviews,theme}));}catch{warnStorage();}}
function isDue(c,now=Date.now()){return !reviews[c.id]||reviews[c.id].due<=now;}
function isMissed(c){return reviews[c.id]?.rating==="missed";}
function refreshStats(){
  const now=Date.now();$("total").textContent=cards.length;
  $("due").textContent=cards.filter(c=>isDue(c,now)).length;
  $("known").textContent=cards.filter(c=>reviews[c.id]?.rating==="known").length;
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
  mode=nextMode;index=0;revealed=false;correct=0;missed=0;
  document.querySelectorAll("[data-mode]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.mode===mode)));
  const now=Date.now();queue=cards.filter(c=>mode==="all"||(mode==="missed"?isMissed(c):isDue(c,now)));
  if(mode==="due")queue.sort((a,b)=>(reviews[a.id]?.due??0)-(reviews[b.id]?.due??0));
  render();
}
function render(){
  refreshStats();
  if(index>=queue.length){
    if(queue.length)message("Прохід завершено","Знаю: "+correct+" · Не знаю: "+missed,missed?"Повторити помилки":"Усі картки",()=>start(missed?"missed":"all"));
    else message(mode==="missed"?"Помилок немає":"На сьогодні все!","Можна повторити всі картки у довільний час.","Усі картки",()=>start("all"));
    return;
  }
  const c=queue[index];$("message").hidden=true;$("study").hidden=false;
  $("position").textContent=(index+1)+" / "+queue.length;$("topic").textContent=c.topic;
  $("progress").max=queue.length;$("progress").value=index;
  $("side").textContent=revealed?"ВІДПОВІДЬ":"ЗАПИТАННЯ";$("card-text").textContent=revealed?c.back:c.front;
  $("card").setAttribute("aria-pressed",String(revealed));$("card").setAttribute("aria-label",revealed?"Показати запитання":"Показати відповідь");
  $("miss").disabled=!revealed;$("know").disabled=!revealed;
}
function rate(known){
  if(!revealed||index>=queue.length)return;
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
$("card").addEventListener("click",()=>{revealed=!revealed;render();});
$("know").addEventListener("click",()=>rate(true));$("miss").addEventListener("click",()=>rate(false));
async function init(){
  try{
    const response=await fetch("./cards.json");if(!response.ok)throw Error("HTTP "+response.status);
    const data=await response.json();
    if(!Array.isArray(data)||!data.length||data.some(c=>!c||!["id","topic","front","back"].every(k=>typeof c[k]==="string"&&c[k]))||new Set(data.map(c=>c.id)).size!==data.length)throw Error("Invalid deck");
    cards=data;ready=true;start("due");
  }catch{message("Не вдалося завантажити картки","Перевір підключення до інтернету та повтори спробу.","Спробувати ще раз",init);}
}
init();
