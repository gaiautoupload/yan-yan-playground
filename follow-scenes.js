(()=>{
'use strict';
const sh=window.YanClassicShared,audio=window.YanClassicAudio;
if(!sh||!audio)return;

const scenes={
 garden:{
  title:'種一朵花',icon:'🌱',finish:'小花開了！',
  objects:[['seed','🌰','種子'],['water','💧','水滴'],['sun','☀️','太陽']],
  steps:[['seed','點種子，種下去。'],['water','點水滴，澆澆水。'],['sun','點太陽，讓小花曬曬。']],
  growth:['花盆裡有泥土','種子埋進土裡了','小芽長出來了','小花開了']
 },
 picnic:{
  title:'一起去野餐',icon:'🧺',finish:'野餐準備好了！',
  objects:[['berry','🍓','草莓'],['sandwich','🥪','三明治'],['plate','🍽️','野餐盤']],
  steps:[['berry','拿一顆草莓。'],['plate','把草莓拖到盤子上。'],['sandwich','拿一塊三明治。'],['plate','把三明治拖到盤子上。']]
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
 const picnic=kind==='picnic';
 const lantern=kind==='lantern';
 sh.app.innerHTML=`<section class="screen follow-scene" data-scene="${kind}">
  <header class="bar"><button id="scene-back" class="iconbtn" aria-label="返回遊戲圖書館">‹</button><span class="chip">${scene.icon} ${scene.title}</span><button id="scene-speak" class="iconbtn" aria-label="再聽這一步">🔊</button></header>
  <div class="follow-cue" role="status"><span class="follow-picture" aria-hidden="true"></span><strong></strong></div>
  <div class="scene-yard" aria-label="${scene.title}遊戲區">
   ${picnic?`<div class="picnic-mat">
    <div class="picnic-basket" aria-hidden="true"><span>🧺</span><span class="picnic-held" hidden></span></div>
    <button data-object="plate" aria-label="野餐盤"><span class="picnic-dish" aria-hidden="true"><span class="picnic-served"></span></span></button>
    <span class="picnic-arrow" aria-hidden="true" hidden>➜</span><span class="picnic-drag" aria-hidden="true" hidden></span>
   </div>`:''}
   ${scene.growth?`<div class="garden-plot" role="img">
    <span class="garden-sun" aria-hidden="true"></span>
    <span class="garden-plant" aria-hidden="true"><i></i><i></i><span class="garden-bloom"></span></span>
    <span class="garden-pot" aria-hidden="true"></span><span class="garden-soil" aria-hidden="true"></span>
    <span class="garden-seed" aria-hidden="true">🌰</span>
    <span class="garden-rain" aria-hidden="true"><i>💧</i><i>💧</i><i>💧</i></span>
   </div>`:''}
   <div class="scene-actions">${scene.objects.filter(([key])=>!picnic||key!=='plate').map(([key,icon,label])=>`<button data-object="${key}" aria-label="${label}"><span class="scene-object-icon" aria-hidden="true">${icon}</span></button>`).join('')}</div>
  </div>
  <footer class="scene-footer"><div class="scene-progress" aria-label="遊戲進度"></div><button id="scene-again" aria-label="再玩一次" hidden>↻</button></footer>
 </section>`;
 const screen=sh.app.querySelector('.follow-scene');
 const cue=screen.querySelector('.follow-cue strong');
 const plot=screen.querySelector('.garden-plot');
 const progress=screen.querySelector('.scene-progress');
 const again=screen.querySelector('#scene-again');
 const buttons=[...screen.querySelectorAll('[data-object]')];
 const objects=Object.fromEntries(scene.objects.map(([key,icon])=>[key,icon]));
 const speak=()=>{if(screen.isConnected)sh.say(cue.textContent)};
 const plate=screen.querySelector('[data-object=plate]');
 const carried=screen.querySelector('.picnic-held');
 const arrow=screen.querySelector('.picnic-arrow');
 const dragFood=screen.querySelector('.picnic-drag');
 const listeners=new AbortController();
 let dragPointer=null;

 function cancelDrag(){
  if(dragPointer===null)return;
  const pointer=dragPointer;
  dragPointer=null;
  if(carried.hasPointerCapture(pointer))carried.releasePointerCapture(pointer);
  dragFood.hidden=true;
  carried.classList.remove('picnic-lifted');
  plate.classList.remove('picnic-ready');
 }

 function atPlate(event){
  const {left,right,top,bottom}=plate.getBoundingClientRect();
  const margin=8;
  return event.clientX>=left-margin&&event.clientX<=right+margin&&event.clientY>=top-margin&&event.clientY<=bottom+margin;
 }

 if(picnic){
  const followPointer=event=>{
   dragFood.style.left=`${event.clientX}px`;
   dragFood.style.top=`${event.clientY}px`;
   plate.classList.toggle('picnic-ready',atPlate(event));
  };
  carried.onpointerdown=event=>{
   if(dragPointer!==null||!heldFood||event.button!==0)return;
   carried.setPointerCapture(event.pointerId);
   dragPointer=event.pointerId;
   dragFood.textContent=objects[heldFood];dragFood.hidden=false;
   carried.classList.add('picnic-lifted');
   followPointer(event);
  };
  carried.onpointermove=event=>{if(event.pointerId===dragPointer)followPointer(event)};
  carried.onpointerup=event=>{
   if(event.pointerId!==dragPointer)return;
   const reachedPlate=atPlate(event);
   cancelDrag();
   if(reachedPlate)advance('plate');
  };
  carried.onpointercancel=carried.onlostpointercapture=event=>{if(event.pointerId===dragPointer)cancelDrag()};
  window.addEventListener('resize',cancelDrag,{signal:listeners.signal});
  window.addEventListener('blur',cancelDrag,{signal:listeners.signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelDrag()},{signal:listeners.signal});
 }

 function paint(){
  const [target,line]=scene.steps[step]||[];
  const done=step===scene.steps.length;
  cue.textContent=line||scene.finish;
  screen.querySelector('.follow-picture').textContent=objects[target]||'✨';
  screen.classList.toggle('scene-complete',done);
  if(lantern){
   screen.dataset.lit=step;
   screen.classList.remove('lantern-compare');
  }
  buttons.forEach(button=>{
   const key=button.dataset.object;
   button.classList.toggle('scene-next',!lantern&&key===target);
   if(lantern){
    const lit=scene.steps.slice(0,step).some(([id])=>id===key);
    button.classList.toggle('scene-lit',lit);
    button.setAttribute('aria-pressed',String(lit));
   }
   button.classList.toggle('scene-picked',key===heldFood);
   button.disabled=done;
  });
  if(plot){
   plot.dataset.growth=step;
   plot.setAttribute('aria-label',scene.growth[step]);
  }
  if(picnic){
   carried.hidden=arrow.hidden=!heldFood;
   carried.textContent=objects[heldFood]||'';
   plate.querySelector('.picnic-served').textContent=servedFood.join(' ');
  }
  progress.setAttribute('aria-label',`完成 ${step} 個動作，共 ${scene.steps.length} 個`);
  progress.innerHTML=scene.steps.map((_,i)=>`<span aria-hidden="true">${i<step?'★':'○'}</span>`).join('');
  again.hidden=!done;
 }
 function advance(key){
  const target=scene.steps[step]?.[0];
  if(!screen.isConnected||!target||dragPointer!==null)return;
  if(key!==target){
   if(lantern){
    if(screen.classList.contains('lantern-compare'))buttons.find(item=>item.dataset.object===target).classList.add('scene-next');
    screen.classList.add('lantern-compare');
   }
   return;
  }
  if(picnic){
   if(key==='plate'){servedFood.push(objects[heldFood]);heldFood=''}
   else heldFood=key;
  }
  step++;
  paint();
  audio.play('pop');
  speak();
 }
 buttons.forEach(button=>button.onclick=()=>advance(button.dataset.object));
 const leave=()=>{cancelDrag();listeners.abort();window.YanSpeech?.cancel()};
 screen.querySelector('#scene-back').onclick=()=>{leave();onBack()};
 screen.querySelector('#scene-speak').onclick=speak;
 again.onclick=()=>{leave();start(kind,onBack)};
 paint();speak();
}

window.YanFollowScenes={start};
})();
