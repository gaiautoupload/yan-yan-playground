(()=>{
'use strict';
const sh=window.YanClassicShared,audio=window.YanClassicAudio;
if(!sh||!audio)return;

const instruments={
 drum:{icon:'🥁',name:'小鼓',cue:'敲一下小鼓。'},
 bell:{icon:'🔔',name:'鈴鐺',cue:'點一下鈴鐺。'},
 shaker:{icon:'🪇',name:'沙鈴',cue:'點一下沙鈴。'}
};
const songs=[['drum','bell','shaker'],['bell','shaker','drum']];
let pending=null;

function stop(){
 clearTimeout(pending);
 pending=null;
 window.YanSpeech?.cancel();
}

function start(onBack,song=0){
 stop();audio.unlock();
 const notes=songs[song];
 let step=0,playing=false;
 sh.app.innerHTML=`<section class="screen band-screen">
 <header class="bar"><button id="band-back" class="iconbtn" aria-label="返回遊戲圖書館">‹</button><span class="chip">🎵 小小樂隊</span><button id="band-speak" class="iconbtn" aria-label="再聽這一步">🔊</button></header>
 <div class="follow-cue" role="status"><span class="follow-picture" aria-hidden="true"></span><strong></strong></div>
 <main class="band-stage" aria-label="選一個樂器">
 <div class="band-canopy" aria-hidden="true"></div>
 <div class="band-pads">${Object.entries(instruments).map(([id,item])=>`<button data-pad="${id}" aria-label="${item.name}"><span class="band-instrument" aria-hidden="true">${item.icon}</span><span class="band-notes" aria-hidden="true">♪ ♫</span></button>`).join('')}</div>
 <div class="band-score" aria-label="演出進度">${notes.map(()=>'<span aria-hidden="true">○</span>').join('')}</div>
 </main><footer class="band-footer"><button id="band-again" aria-label="再演奏一次" hidden>🎵 ↻</button></footer></section>`;
 const screen=sh.app.querySelector('.band-screen');
 const pads=[...screen.querySelectorAll('[data-pad]')],score=[...screen.querySelectorAll('.band-score span')];
 const again=screen.querySelector('#band-again');
 function speak(){
  if(!screen.isConnected||playing)return;
  const note=instruments[notes[step]];
  const cue=note?.cue||'小小樂隊演出完成！';
  screen.querySelector('.follow-picture').textContent=note?.icon||'🎉';
  screen.querySelector('.follow-cue strong').textContent=cue;
  screen.dataset.instrument=notes[step]||'done';
  screen.classList.remove('band-compare');
  pads.forEach(b=>{
   const current=b.dataset.pad===notes[step];
   b.classList.toggle('band-next',current);
   if(current)b.setAttribute('aria-current','step');
   else b.removeAttribute('aria-current');
  });
  score.forEach((slot,i)=>slot.classList.toggle('band-slot-next',i===step));
  again.hidden=!!note;
  if(!document.hidden)sh.say(cue);
 }
 pads.forEach(b=>b.onclick=()=>{
  if(!screen.isConnected||playing||step===notes.length)return;
  if(b.dataset.pad!==notes[step]){screen.classList.add('band-compare');return}
  window.YanSpeech?.cancel();
  playing=true;screen.classList.remove('band-compare');
  b.classList.remove('band-next');b.removeAttribute('aria-current');b.classList.add('band-hit');
  score[step].textContent=instruments[notes[step]].icon;
  score[step].classList.remove('band-slot-next');
  score[step].dataset.instrument=notes[step];
  score[step].classList.add('band-played');
  step++;
  screen.querySelector('.band-score').setAttribute('aria-label',`完成 ${step} 個音符，共 ${notes.length} 個`);
  audio.play(b.dataset.pad);
  pending=setTimeout(()=>{
   pending=null;playing=false;b.classList.remove('band-hit');speak();
  },440);
 });
 screen.querySelector('#band-back').onclick=()=>{stop();onBack()};
 screen.querySelector('#band-speak').onclick=speak;
 again.onclick=()=>start(onBack,(song+1)%songs.length);
 speak();
}

window.YanFollowBand={start};
})();
