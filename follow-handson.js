(()=>{
'use strict';
const sh=window.YanClassicShared,audio=window.YanClassicAudio;
if(!sh||!audio)return;

const rainbow=[
 ['🖍️','把蠟筆往右滑。','珊瑚紅和橘色'],
 ['🖍️','再畫一條。','金黃和薄荷綠'],
 ['🖍️','畫上最後一條。','水藍和淡紫']
];
const pond=[
 ['→','點右邊的荷葉。',4],
 ['↑','點上面的荷葉。',1],
 ['→','點右邊的小鴨。',2]
];
const pondPlaces=['睡蓮','上面的荷葉','小鴨朋友','小鴨出發的地方','右邊的荷葉','水草'];
const lilyPad='<i class="hands-pad" aria-hidden="true"></i>';
const rainbowArt='<div class="hands-clouds" aria-hidden="true">☁️ <span>☁️</span></div><div class="hands-rainbow" role="img" aria-label="天空"></div><button class="hands-crayon" aria-label="蠟筆，往右拖或點一下"><span aria-hidden="true">🖍️</span><span aria-hidden="true">➜</span></button>';
const pondArt='<div class="hands-pond">'+pondPlaces.map((label,i)=>
 '<button class="hands-lily" aria-label="'+label+'"><span aria-hidden="true">'+['🪷',lilyPad,'🐤',lilyPad,lilyPad,'🌱'][i]+'</span></button>'
).join('')+'<span class="hands-swimmer" aria-hidden="true">🐥</span></div>';

function start(kind,onBack){
 const painting=kind==='rainbow';
 const steps=painting?rainbow:pond;
 const [icon,title,finish]=painting?['🌈','畫一道彩虹','彩虹出來了！']:['🐤','小鴨游泳','找到小鴨朋友了！'];
 window.YanSpeech?.cancel();
 audio.unlock();
 let step=0,position=3,drag=null,swimTimer=null;
 sh.app.innerHTML='<section class="screen hands-screen" data-hands="'+kind+'">'
  +'<header class="bar"><button class="iconbtn" id="hands-back" aria-label="返回遊戲圖書館">‹</button>'
  +'<span class="chip">'+icon+' '+title+'</span><button class="iconbtn" id="hands-speak" aria-label="再聽這一步">🔊</button></header>'
  +'<div class="follow-cue" role="status"><span class="follow-picture" aria-hidden="true"></span><strong></strong></div>'
  +'<main class="hands-stage" aria-label="'+title+'遊戲區">'+(painting?rainbowArt:pondArt)+'</main>'
  +'<footer class="hands-footer"><div class="hands-progress" aria-label="遊戲進度"></div><button id="hands-again" aria-label="再玩一次" hidden>↻</button></footer></section>';
 const screen=sh.app.querySelector('.hands-screen');
 const cue=screen.querySelector('.follow-cue strong'), cuePicture=screen.querySelector('.follow-picture');
 const progress=screen.querySelector('.hands-progress'), again=screen.querySelector('#hands-again');
 const arc=screen.querySelector('.hands-rainbow'), crayon=screen.querySelector('.hands-crayon');
 const lilies=[...screen.querySelectorAll('.hands-lily')];
 const swimmer=screen.querySelector('.hands-swimmer');
 const listeners=new AbortController();
 const speak=()=>{if(screen.isConnected&&!document.hidden)sh.say(cue.textContent)};

 function paint(){
  const next=steps[step];
  screen.dataset.step=step;
  cue.textContent=next?.[1]||finish;
  if(painting)cuePicture.textContent=next?'🖍️ ➜':icon;
  else cuePicture.innerHTML=next?next[0]+' '+(step===2?'🐤':lilyPad):'🐥 💛 🐤';
  progress.setAttribute('aria-label','完成 '+step+' 步，共 '+steps.length+' 步');
  progress.innerHTML=steps.map((_,i)=>'<span aria-hidden="true">'+(i<step?'★':'○')+'</span>').join('');
  again.hidden=!!next;
  if(painting){
   crayon.hidden=!next;
   arc.setAttribute('aria-label',step?'已畫出'+steps.slice(0,step).map(item=>item[2]).join('、'):'還沒有彩虹的天空');
  }else{
   screen.classList.remove('hands-swimming','hands-look-again');
   lilies.forEach((tile,i)=>{
    const occupied=i===position;
    tile.classList.toggle('hands-duck',occupied);
    tile.classList.toggle('hands-target',i===next?.[2]);
    tile.disabled=!next||![1,2,4].includes(i)||occupied;
    tile.removeAttribute('aria-disabled');
    tile.setAttribute('aria-label',pondPlaces[i]+(occupied?'，小鴨在這裡':''));
   });
  }
 }
 function advance(){
  if(!screen.isConnected||step===steps.length)return;
  step++;
  paint();
  audio.play('pop');
  speak();
 }

 function placeDuck(index){
  swimmer.style.setProperty('--duck-x',((index%3+.5)*100/3)+'%');
  swimmer.style.setProperty('--duck-y',(index<3?25:75)+'%');
  swimmer.classList.toggle('hands-met-friend',index===2);
 }
 function swim(index,keyboard){
  if(!screen.isConnected||swimTimer!==null||step===steps.length)return;
  if(steps[step][2]!==index){
   screen.classList.add('hands-look-again');
   return;
  }
  const arrive=()=>{
   swimTimer=null;
   if(!screen.isConnected)return;
   const focusNext=keyboard&&document.activeElement===lilies[index];
   position=index;
   advance();
   if(focusNext)(lilies[steps[step]?.[2]]||again).focus({preventScroll:true});
  };
  window.YanSpeech?.cancel();
  screen.classList.add('hands-swimming');
  cue.textContent='小鴨在游泳。';
  cuePicture.textContent='🐥';
  lilies.forEach(tile=>tile.setAttribute('aria-disabled','true'));
  placeDuck(index);
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)arrive();
  else swimTimer=setTimeout(arrive,420);
 }
 if(swimmer){
  placeDuck(position);
  lilies.forEach((tile,i)=>tile.onclick=event=>swim(i,event.detail===0));
 }

 let skipClick=false;
 function releaseCrayon(){
  if(!drag)return;
  const pointer=drag.id;
  drag=null;
  crayon.style.removeProperty('--crayon-move');
  arc.style.removeProperty('--stroke');
  if(crayon.hasPointerCapture(pointer))crayon.releasePointerCapture(pointer);
 }
 if(crayon){
  crayon.onpointerdown=event=>{
   if(drag||event.button!==0||step===steps.length)return;
   skipClick=false;
   drag={id:event.pointerId,x:event.clientX,distance:Math.min(140,arc.clientWidth*.45)};
   crayon.setPointerCapture(drag.id);
  };
  crayon.onpointermove=event=>{
   if(drag?.id!==event.pointerId)return;
   const movement=Math.min(drag.distance,Math.max(0,event.clientX-drag.x));
   if(Math.abs(event.clientX-drag.x)>8)skipClick=true;
   crayon.style.setProperty('--crayon-move',movement+'px');
   arc.style.setProperty('--stroke',String(movement/drag.distance));
  };
  crayon.onpointerup=event=>{
   if(drag?.id!==event.pointerId)return;
   const distance=event.clientX-drag.x;
   const drawn=distance>=drag.distance*.85;
   skipClick=skipClick||Math.abs(distance)>8;
   releaseCrayon();
   if(drawn)advance();
  };
  crayon.onpointercancel=crayon.onlostpointercapture=event=>{
   if(drag?.id===event.pointerId){skipClick=true;releaseCrayon()}
  };
  crayon.onclick=event=>{if(!skipClick||event.detail===0)advance();skipClick=false};
  const interrupt=()=>{if(drag){skipClick=true;releaseCrayon()}};
  window.addEventListener('resize',interrupt,{signal:listeners.signal});
  window.addEventListener('blur',interrupt,{signal:listeners.signal});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)interrupt()},{signal:listeners.signal});
 }
 const leave=()=>{clearTimeout(swimTimer);releaseCrayon();listeners.abort();window.YanSpeech?.cancel()};
 screen.querySelector('#hands-back').onclick=()=>{leave();onBack()};
 screen.querySelector('#hands-speak').onclick=speak;
 again.onclick=()=>{leave();start(kind,onBack)};
 paint();
 speak();
}
window.YanFollowHandson={start,supports:kind=>kind==='rainbow'||kind==='duck'};
})();
