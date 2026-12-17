(()=>{
'use strict';
const sh=window.YanClassicShared;
if(!sh)return;

const toys={
 balloon:{
  title:'🎈 幫氣球打氣', theme:'balloon', initial:'🔴',
  steps:[
   {icon:'🧰',cue:'點一下打氣筒。',label:'放好打氣筒',result:'🎈'},
   {icon:'👇',cue:'按打氣筒，讓氣球變大。',label:'按打氣筒',presses:3},
   {icon:'🎀',cue:'點蝴蝶結，綁住氣球。',label:'綁好氣球',result:'🎈🎀'}
  ],
  finish:'氣球綁好了！'
 },
 telescope:{
  title:'🔭 月亮在哪裡', theme:'telescope', initial:'☁️',
  steps:[
   {icon:'🔭',cue:'點望遠鏡，看天空。',label:'看天空',result:'☁️'},
   {icon:'↻',cue:'轉轉望遠鏡，找到月亮。',label:'轉望遠鏡',views:['⭐','🌙']},
   {icon:'📷',cue:'點相機，拍下月亮。',label:'拍下月亮',result:'🌙'}
  ],
  finish:'月亮拍到了！'
 }
};

function start(kind,onBack){
 const toy=toys[kind];
 window.YanSpeech?.cancel();
 sh.app.innerHTML=`<section class="screen toy-screen" data-toy="${toy.theme}">
  <header class="bar"><button class="iconbtn" data-back aria-label="返回遊戲圖書館">‹</button><span class="chip">${toy.title}</span><button class="iconbtn" data-voice aria-label="再聽一步">🔊</button></header>
  <div class="follow-cue" role="status"><span class="follow-picture" aria-hidden="true"></span><strong></strong></div>
  <div class="toy-stage"><div class="toy-picture" aria-hidden="true"></div><div class="toy-progress" aria-hidden="true"></div></div>
  <button class="toy-action"><span aria-hidden="true"></span></button>
 </section>`;
 const screen=sh.app.querySelector('.toy-screen');
 const cue=screen.querySelector('strong');
 const icon=screen.querySelector('.follow-picture');
 const picture=screen.querySelector('.toy-picture');
 const progress=screen.querySelector('.toy-progress');
 const action=screen.querySelector('.toy-action');
 let step=0,presses=0;
 const speak=()=>{if(screen.isConnected&&!document.hidden)sh.say(cue.textContent)};
 function showStep(){
  const current=toy.steps[step];
  cue.textContent=current?.cue||toy.finish;
  icon.textContent=current?.icon||'✓';
  action.firstElementChild.textContent=current?.icon||'↻';
  action.setAttribute('aria-label',current?.label||'再玩一次');
  progress.textContent='●'.repeat(step)+'○'.repeat(toy.steps.length-step);
 }
 picture.textContent=toy.initial;
 action.onclick=()=>{
  const current=toy.steps[step];
  if(!current){start(kind,onBack);return}
  presses++;
  if(current.views)picture.textContent=current.views[presses-1];
  else if(current.presses)picture.style.setProperty('--toy-grow',String(.65+presses*.23));
  else picture.textContent=current.result;
  if(presses<(current.presses||current.views?.length||1))return;
  if(kind==='balloon'&&step===0)picture.style.setProperty('--toy-grow','.65');
  if(current.result)picture.textContent=current.result;
  picture.classList.toggle('toy-photo',kind==='telescope'&&step===2);
  step++;
  presses=0;
  showStep();
  speak();
 };
 screen.querySelector('[data-back]').onclick=()=>{window.YanSpeech?.cancel();onBack()};
 screen.querySelector('[data-voice]').onclick=speak;
 showStep();
 speak();
}
window.YanFollowToys={supports:kind=>Object.hasOwn(toys,kind),start};
})();
