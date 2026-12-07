(()=>{
'use strict';
const sh=window.YanClassicShared,audio=window.YanClassicAudio;
if(!sh||!audio)return;

const scenes={
 garden:{
  title:'種一朵花',icon:'🌱',finish:'小花開了！',
  objects:[['seed','🌰','種子'],['water','💧','水滴'],['sun','☀️','太陽']],
  steps:[['seed','點種子，種下去。','🪴'],['water','點水滴，澆澆水。','🌱'],['sun','點太陽，讓小花曬曬。','🌻']]
 },
 picnic:{
  title:'一起去野餐',icon:'🧺',finish:'野餐準備好了！',
  objects:[['berry','🍓','草莓'],['sandwich','🥪','三明治'],['plate','🍽️','野餐盤']],
  steps:[['berry','拿一顆草莓。'],['plate','點盤子，把草莓放下。'],['sandwich','拿一塊三明治。'],['plate','把三明治也放進盤子。']]
 },
 lantern:{
  title:'點亮小燈籠',icon:'🏮',finish:'小花園都亮起來了！',
  objects:[['heart','♥','愛心燈籠'],['moon','☾','月亮燈籠'],['star','★','星星燈籠']],
  steps:[['star','找一找，星星在哪裡？'],['heart','點亮愛心。'],['moon','點亮彎彎的月亮。']]
 }
};

function start(kind,onBack){
 const scene=scenes[kind];
 if(!scene)return;
 window.YanSpeech?.cancel();audio.unlock();
 let step=0,heldFood='',servedFood=[];
 sh.app.innerHTML=`<section class="screen follow-scene" data-scene="${kind}">
  <header class="bar"><button id="scene-back" class="iconbtn" aria-label="返回遊戲圖書館">‹</button><span class="chip">${scene.icon} ${scene.title}</span><button id="scene-speak" class="iconbtn" aria-label="再聽這一步">🔊</button></header>
  <div class="follow-cue" role="status"><span class="follow-picture" aria-hidden="true"></span><strong></strong></div>
  <div class="scene-yard" aria-label="${scene.title}遊戲區">
   <div class="scene-picture" aria-hidden="true"></div>
   <div class="scene-actions">${scene.objects.map(([key,icon,label])=>`<button data-object="${key}" aria-label="${label}"><span aria-hidden="true">${icon}</span></button>`).join('')}</div>
  </div>
  <footer class="scene-footer"><div class="scene-progress" aria-label="遊戲進度"></div><button id="scene-again" aria-label="再玩一次" hidden>↻</button></footer>
 </section>`;
 const screen=sh.app.querySelector('.follow-scene');
 const cue=screen.querySelector('.follow-cue strong');
 const picture=screen.querySelector('.scene-picture');
 const progress=screen.querySelector('.scene-progress');
 const again=screen.querySelector('#scene-again');
 const buttons=[...screen.querySelectorAll('[data-object]')];
 const objects=Object.fromEntries(scene.objects.map(([key,icon])=>[key,icon]));
 const speak=()=>{if(screen.isConnected)sh.say(cue.textContent)};

 function paint(){
  const [target,line]=scene.steps[step]||[];
  const done=step===scene.steps.length;
  cue.textContent=line||scene.finish;
  screen.querySelector('.follow-picture').textContent=objects[target]||'✨';
  screen.classList.toggle('scene-complete',done);
  buttons.forEach(button=>{
   const key=button.dataset.object;
   button.classList.toggle('scene-next',kind!=='lantern'&&key===target);
   button.classList.toggle('scene-lit',kind==='lantern'&&scene.steps.slice(0,step).some(([id])=>id===key));
   button.classList.toggle('scene-picked',key===heldFood);
   button.disabled=done;
  });
  if(kind==='garden')picture.textContent=scene.steps[step-1]?.[2]||'';
  if(kind==='picnic'){
   picture.textContent=heldFood?`🤲 ${objects[heldFood]}`:'🧺';
   screen.querySelector('[data-object=plate] span').textContent=servedFood.join(' ')||objects.plate;
  }
  progress.setAttribute('aria-label',`完成 ${step} 個動作，共 ${scene.steps.length} 個`);
  progress.innerHTML=scene.steps.map((_,i)=>`<span aria-hidden="true">${i<step?'★':'○'}</span>`).join('');
  again.hidden=!done;
 }
 buttons.forEach(button=>button.onclick=()=>{
  const key=button.dataset.object;
  const target=scene.steps[step]?.[0];
  if(!screen.isConnected||!target)return;
  if(key!==target){
   if(kind==='lantern')buttons.find(item=>item.dataset.object===target).classList.add('scene-next');
   return;
  }
  if(kind==='picnic'){
   if(key==='plate'){servedFood.push(objects[heldFood]);heldFood=''}
   else heldFood=key;
  }
  step++;
  paint();
  audio.play('pop');
  speak();
 });
 screen.querySelector('#scene-back').onclick=()=>{window.YanSpeech?.cancel();onBack()};
 screen.querySelector('#scene-speak').onclick=speak;
 again.onclick=()=>start(kind,onBack);
 paint();speak();
}

window.YanFollowScenes={start};
})();
