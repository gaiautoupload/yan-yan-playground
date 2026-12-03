(()=>{'use strict';
// v312: One-tap next unplayed challenge after winning. Tap-to-play stamps preserve recognizable icons and completion badges. Five-world adventure passport. No changes to old game progress or photos.
const sh=window.YanClassicShared,hub=window.YanGameHub;if(!sh||!hub)return;
const {app,state,persist}=sh,groups=hub.groups.filter(g=>g[0]!=='play'); // Free play has no completion stamp requirement.
const validGroup=id=>groups.find(g=>g[0]===id);
function clean(id){
 const g=validGroup(id);if(!g)return [];
 const raw=state.yanWorldPassport&&state.yanWorldPassport[id];
 return [...new Set((Array.isArray(raw)?raw:[]).map(Number).filter(n=>Number.isInteger(n)&&n>=0&&n<g[4].length))].sort((a,b)=>a-b);
}
function progress(id){const g=validGroup(id);return g?{done:clean(id).length,total:g[4].length,medal:clean(id).length===g[4].length}:{done:0,total:0,medal:false}}
function summary(){const counts=groups.map(g=>progress(g[0]));return{done:counts.reduce((n,p)=>n+p.done,0),total:counts.reduce((n,p)=>n+p.total,0),medals:counts.filter(p=>p.medal).length}}
function nextUnplayed(id,from=-1){
 const g=validGroup(id);if(!g)return -1;
 const got=clean(id),len=g[4].length;
 for(let k=1;k<=len;k++){const i=(from+k+len)%len;if(!got.includes(i))return i}
 return (from+1+len)%len;
}
// v315: observer-safe one-tap surprise from the five-world hub, preferring uncollected passport games.
function pickSurprise(rng=Math.random){
 const missing=[],all=[];
 for(const g of groups){
  const done=new Set(clean(g[0]));
  g[4].forEach((item,index)=>{const entry={id:g[0],index,name:item[1]};all.push(entry);if(!done.has(index))missing.push(entry)});
 }
 const pool=missing.length?missing:all;
 if(!pool.length)return null;
 const n=Number(rng());
 return pool[Math.min(pool.length-1,Math.max(0,Math.floor((Number.isFinite(n)?n:0)*pool.length)))];
}
function record(id,i){
 const g=validGroup(id);if(!g||!Number.isInteger(i)||i<0||i>=g[4].length)return false;
 const old=clean(id);if(old.includes(i))return false;
 state.yanWorldPassport=state.yanWorldPassport&&typeof state.yanWorldPassport==='object'&&!Array.isArray(state.yanWorldPassport)?state.yanWorldPassport:{};
 state.yanWorldPassport[id]=[...old,i].sort((a,b)=>a-b);persist();return true;
}
function isVictory(overlay,group,index){
 if(!overlay||!validGroup(group))return false;
 if(overlay.querySelector('[id$="-next"], #classic-next'))return true;
 // Meteor dodge is survival, not a conventional victory. Ten dodges earns the stamp.
 if(group==='action'&&index===2&&overlay.classList.contains('meteor-over')){
  const m=(overlay.textContent||'').match(/躲開\s*(\d+)\s*顆/);return !!m&&Number(m[1])>=10;
 }
 return false;
}
function decorateWin(){
 const s=hub.session();if(!s||!s.active||app.querySelector('.classic-menu'))return;
 const overlay=app.querySelector('.overlay');if(!overlay||!overlay.querySelector('.popup')||overlay.dataset.passportChecked)return;
 if(!isVictory(overlay,s.active,s.index))return;
 overlay.dataset.passportChecked='1';
 const fresh=record(s.active,s.index),p=progress(s.active);
 const popup=overlay.querySelector('.popup');if(!popup||popup.querySelector('.passport-win'))return;
 const stamp=document.createElement('div');stamp.className='passport-win';stamp.setAttribute('role','status');
 stamp.textContent=p.medal?'🏅 世界護照集滿！ '+p.done+'/'+p.total:(fresh?'📒 收到新印章！ ':'📒 已收集的印章 ')+p.done+'/'+p.total;
 const heading=popup.querySelector('h2');if(heading)heading.insertAdjacentElement('afterend',stamp);else popup.prepend(stamp);

}
function decorateHub(){
 const el=app.querySelector('#yan-hub');if(!el)return;
 if(!el.querySelector('.hub-cats')||el.querySelector('.passport-book'))return;
 const book=document.createElement('details');
 book.className='passport-book hub-more';
 const toggle=document.createElement('summary');
 toggle.textContent='📒 冒險護照';
 book.appendChild(toggle);
 const totals=summary();
 const overview=document.createElement('p');
 overview.textContent='印章 '+totals.done+'/'+totals.total+'　🏅 '+totals.medals+'/'+groups.length;
 book.appendChild(overview);
 const list=document.createElement('ul');
 for(const [id,icon,title] of groups){
  const count=progress(id),row=document.createElement('li');
  row.textContent=icon+' '+title+'　'+count.done+'/'+count.total+(count.medal?' 🏅':'');
  list.appendChild(row);
 }
 book.appendChild(list);
 el.appendChild(book);
}

const observer=new MutationObserver(()=>{decorateWin();decorateHub()});observer.observe(app,{childList:true,subtree:true});decorateHub();
window.YanWorldPassport={progress,summary,nextUnplayed,pickSurprise,record,isVictory,decorateWin,decorateHub};
})();