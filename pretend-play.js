(()=>{'use strict';
const sh=window.YanClassicShared,audio=window.YanClassicAudio;if(!sh||!audio)return;
let owner=null,cleanup=()=>{};
function stop(){cleanup();cleanup=()=>{};owner=null;window.YanSpeech?.cancel()}
function checkpoint(s){
 if(!s||s.version!==1||!['feed','bath','hug','sleep'].includes(s.activity)||!['🍌','🍓','🥣'].includes(s.food)||['sleeping','washed','fed'].some(k=>typeof s[k]!=='boolean')||s.sleeping&&s.activity!=='sleep')return null;
 return {version:1,activity:s.activity,food:s.food,sleeping:s.sleeping,washed:s.washed,fed:s.fed};
}
const activities={
 feed:{icon:'🥣',label:'餵飯',choose:'點點小碗。'},
 bath:{icon:'🛁',label:'洗澡',choose:'點點浴缸。',do:'用手幫小兔搓泡泡。'},
 hug:{icon:'🫶',label:'抱抱',choose:'點點愛心小手。',do:'按住小兔抱抱。'},
 sleep:{icon:'🌙',label:'睡覺',choose:'點點月亮。',do:'把星星被子拉向小兔。'}
};
const foodNames={'🍌':'香蕉','🍓':'草莓','🥣':'粥'};
const reactions={
 feed:'好好吃，謝謝你！',
 bath:'搓搓洗洗，娃娃洗乾淨了！',
 rinse:'泡泡沖乾淨了，香香的！',
 hug:'抱緊緊！小兔好開心。',
 sleep:'被子蓋好了，晚安。'
};
const feedReleaseCue='在小兔嘴邊放手。';
const bathReleaseCue='在浴缸上放手。';
const blanketReleaseCue='放手，幫小兔蓋被子。';
const hugReleaseCue='小兔抱住了，放開手。';
function guideCheckpoint(saved){
 const care=checkpoint(saved);
 if(!care||typeof saved.doing!=='boolean'||!Array.isArray(saved.done)||saved.done.length>4||new Set(saved.done).size!==saved.done.length||saved.done.some(key=>!Object.hasOwn(activities,key)))return null;
 if(saved.doing&&(care.sleeping||care.washed||care.fed))return null;
 if(saved.foodChosen!==undefined&&typeof saved.foodChosen!=='boolean')return null;
 // Older guides already offered the selected food for any active feeding step.
 const foodChosen=care.activity==='feed'&&(saved.foodChosen??saved.doing);
 const outcome={feed:care.fed,bath:care.washed,hug:true,sleep:care.sleeping};
 const reactionActivity=saved.reaction==='rinse'?'bath':saved.reaction;
 const reacted=!saved.doing&&saved.done.includes(care.activity)&&outcome[care.activity]&&reactionActivity===care.activity;
 return {...care,doing:saved.doing,foodChosen,done:[...saved.done],reaction:reacted?saved.reaction:null};
}
function start(onBack,restart=false){
 stop();audio.unlock();
 const guided=typeof onBack==='function';
 const saved=guided?(restart?null:guideCheckpoint(sh.state.pretendGuideSession)):checkpoint(sh.state.pretendSession);
 let {activity,food,sleeping,washed,fed}=saved||{activity:'hug',food:'🍌',sleeping:false,washed:false,fed:false};
 const done=new Set(saved?.done);
 let doing=saved?.doing??false;
 let foodChosen=saved?.foodChosen??false;
 let reaction=saved?.reaction??null;
 const choosingFood=()=>guided&&doing&&activity==='feed'&&!foodChosen;
 const suggested=()=>Object.keys(activities).find(key=>!done.has(key));
 const save=()=>{
  const care={version:1,activity,food,sleeping,washed,fed};
  if(guided)sh.state.pretendGuideSession={...care,doing,foodChosen,done:[...done],reaction};
  else sh.state.pretendSession=care;
  sh.persist();
 };
 sh.app.innerHTML=`<section class="screen pretend-screen${guided?' pretend-guided':''}">
 <header class="bar"><button class="iconbtn" id="pretend-home" aria-label="回首頁">⌂</button><span class="chip">🐰 照顧娃娃</span><button class="iconbtn" id="pretend-voice" aria-label="再聽一次">🔊</button></header>
 ${guided?'<div class="follow-cue"><span class="follow-picture" aria-hidden="true"></span><strong></strong><button id="pretend-forward" aria-label="下一個照顧動作" hidden>➜</button><button id="pretend-again" aria-label="再照顧小兔一次" hidden>↻</button></div>':''}
 <main class="pretend-room">
 <div class="pretend-window" aria-hidden="true">☀️ ☁️</div><div class="pretend-rug" aria-hidden="true"></div>
 <button class="pretend-baby" id="pretend-baby" aria-label="抱抱娃娃">
 <span class="bath-tub" aria-hidden="true"><i></i></span><span class="bath-foam" aria-hidden="true"><i></i><i></i><i></i></span><span class="bath-check" aria-hidden="true">✓</span><span class="bath-sparkles" aria-hidden="true"><i>✦</i><i>✧</i><i>✦</i></span><span class="pretend-pillow" aria-hidden="true"></span>
 <span class="pretend-face" aria-hidden="true"><span class="plush-body"></span><span class="plush-ear"></span><span class="plush-ear plush-ear-right"></span><span class="plush-paw"></span><span class="plush-paw plush-paw-right"></span><span class="plush-head"><i class="plush-eye"></i><i class="plush-eye plush-eye-right"></i><i class="plush-nose"></i><i class="plush-smile"></i><span class="pretend-feeding-guide"></span><span class="pretend-bite"></span></span><span class="plush-arm"></span><span class="plush-arm plush-arm-right"></span><span class="plush-hug-mark">💗</span></span>
 <span class="blanket-target" aria-hidden="true"></span><span class="pretend-blanket" aria-hidden="true"><span class="blanket-star">★</span><span class="blanket-handle"><i>←</i><b>✓</b></span></span><span class="pretend-effect" aria-hidden="true">💛</span><span class="pretend-hug-hearts" aria-hidden="true"><i>💗</i><i>💛</i></span><span class="pretend-hug-check" aria-hidden="true">✓</span><span class="pretend-hand" aria-hidden="true">👆</span>
 </button>
 <div class="pretend-bed" aria-hidden="true">🛏️</div><div class="pretend-food" aria-label="選擇食物" hidden><button data-food="🍌" aria-label="選香蕉">🍌</button><button data-food="🍓" aria-label="選草莓">🍓</button><button data-food="🥣" aria-label="選粥">🥣</button></div>
 </main><footer class="pretend-tools" aria-label="自由選擇照顧方式">${Object.entries(activities).map(([key,item])=>`<button data-activity="${key}" aria-label="${item.label}" aria-pressed="false"><span aria-hidden="true">${item.icon}</span></button>`).join('')}</footer>
 <div class="pretend-status" role="status" aria-live="polite"></div></section>`;
 const screen=sh.app.querySelector('.pretend-screen');owner=screen;
 const live=()=>owner===screen&&screen.isConnected;
 const baby=screen.querySelector('#pretend-baby'),effect=screen.querySelector('.pretend-effect');
 const blanket=screen.querySelector('.pretend-blanket'),bite=screen.querySelector('.pretend-bite');
 const head=screen.querySelector('.plush-head');
 const hugTarget=screen.querySelector('.pretend-face');
 const forward=screen.querySelector('#pretend-forward');
 const tell=(text,speak=true)=>{
  if(!live())return false;
  screen.querySelector('.pretend-status').textContent=text;
  return speak&&!document.hidden&&sh.say(text);
 };
 const releaseCue=()=>{
  if(baby.classList.contains('pretend-drop-ready'))return feedReleaseCue;
  if(baby.classList.contains('bath-ready'))return bathReleaseCue;
  if(baby.classList.contains('pretend-tuck-ready'))return blanketReleaseCue;
  if(baby.classList.contains('pretend-hugging'))return hugReleaseCue;
  return '';
 };
 function paint(){
  baby.classList.remove('pretend-scrubbing','bath-ready','pretend-hugged','pretend-hug-restored');
  if(reaction==='hug')baby.classList.add('pretend-hugged','pretend-hug-restored');
  bite.classList.remove('pretend-eating');
  const roomProps = { feed: '🪑', bath: '🛁', hug: '🧸', sleep: '🛏️' };
  screen.querySelector('.pretend-bed').textContent = roomProps[activity];
  baby.classList.toggle('bath-clean', activity==='bath' && washed);
  screen.classList.toggle('pretend-fed', activity==='feed' && fed);
  baby.querySelectorAll('.bath-foam i').forEach(bubble=>bubble.classList.remove('popped'));
  screen.dataset.activity=activity;screen.classList.toggle('is-asleep',sleeping);
  screen.querySelector('.pretend-hand').textContent=activity==='bath'?'🖐️ ↔':activity==='sleep'?(sleeping?'👆 ☀️':'⬅️ 👆'):'👆';
  screen.querySelector('.pretend-window').textContent=sleeping?'🌙 ⭐':'☀️ ☁️';
  screen.querySelector('.pretend-food').hidden=activity!=='feed';
  screen.querySelectorAll('[data-activity]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.activity===activity)));
  screen.querySelectorAll('[data-food]').forEach(b=>b.setAttribute('aria-pressed',String(!choosingFood()&&b.dataset.food===food)));
  effect.textContent=activity==='feed'?(fed?'💛':food):activity==='bath'?'🫧':activity==='sleep'?(sleeping?'💤':'🌙'):'💛';
  baby.setAttribute('aria-label',activity==='feed'?'餵娃娃吃東西':activity==='bath'?(washed?'再玩一次泡泡':'幫娃娃洗泡泡'):activity==='sleep'?(sleeping?'叫醒娃娃':'拉被子或點一下，哄娃娃睡覺'):'抱抱娃娃');
 }
 function guideCue(speak=true){
  const reactionText=reaction?reactions[reaction]:'';
  const movingFood=drag?.moved?drag.button.dataset.food:null;
  const pickFood=choosingFood()&&!movingFood;
  const shownFood=movingFood||food;
  const next=suggested();
  const item=activities[doing?activity:next];
  screen.classList.toggle('pretend-reaction',!!reactionText);
  screen.classList.toggle('pretend-doing',doing);
  screen.classList.toggle('pretend-choose-food',pickFood);
  baby.setAttribute('aria-disabled',String(!doing||choosingFood()));
  screen.querySelectorAll('[data-food]').forEach(button=>{button.disabled=!doing});
  screen.querySelectorAll('[data-activity]').forEach(b=>{
   const complete=done.has(b.dataset.activity);
   b.classList.toggle('care-next',!doing&&b.dataset.activity===next);
   b.classList.toggle('care-done',complete);
   b.setAttribute('aria-label',activities[b.dataset.activity].label+(complete?'，已完成':''));
   b.setAttribute('aria-pressed',String(doing&&b.dataset.activity===activity));
  });
  let line=item?(doing?item.do:item.choose):'小兔好開心，謝謝你！';
  const release=doing&&releaseCue();
  const pictures={feed:`${shownFood} → 🐰`,bath:'🖐️ ↔ 🫧',hug:'🫶 → 🐰',sleep:'🐰 ← ⭐'};
  if(doing&&activity==='feed'){
   line=pickFood?'挑一樣食物。':`把${foodNames[shownFood]}送到小兔嘴邊。`;
   if(pickFood)pictures.feed='🍌 🍓 🥣';
  }
  if(release)line=release;
  const releasePicture=release===feedReleaseCue?`${drag.button.dataset.food} 🖐️ ↑ ✓`:'🖐️ ↑ ✓';
  const picture=release?releasePicture:doing?pictures[activity]:item?.icon||'💛';
  screen.querySelector('.follow-picture').textContent=reactionText?activities[activity].icon+' ✓':picture;
  const message=reactionText||line;
  screen.querySelector('.follow-cue strong').textContent=message;
  forward.hidden=!reactionText||!next;
  forward.textContent=next?activities[next].icon+' ➜':'➜';
  forward.setAttribute('aria-label',next?'接著'+activities[next].label:'下一個照顧動作');
  screen.querySelector('#pretend-again').hidden=doing||!!next;
  const spokenMessage=reactionText&&next?reactionText+'點右邊的箭頭。':message;
  return tell(spokenMessage,speak);
 }
 function feedback(key){
  if(guided){done.add(activity);doing=false;reaction=key}
  save();
  if(guided)guideCue();
  else tell(reactions[key]);
 }
 let completedStrokeDistance=0;
 let drag=null,wash=null,hugging=null,blanketDrag=null,suppressBabyClick=false;const listeners=new AbortController();
 let releaseSpeechId=null,releaseSpeechTimer=null;
 function showReleaseReady(className,ready){
  if(baby.classList.contains(className)===ready)return false;
  baby.classList.toggle(className,ready);
  if(!ready){
   clearTimeout(releaseSpeechTimer);releaseSpeechTimer=null;
   if(releaseSpeechId!==null)window.YanSpeech?.cancelIf(releaseSpeechId);
   releaseSpeechId=null;
  }
  if(guided&&doing){
   guideCue(false);
   if(ready)releaseSpeechTimer=setTimeout(()=>{
    releaseSpeechTimer=null;
    if(live()&&doing&&releaseCue()&&guideCue())releaseSpeechId=window.YanSpeech?.id??null;
   },420);
  }
  return true;
 }
 function endWash(keepBubbles) {
  const stroke = wash;
  wash = null;
  baby.classList.remove('pretend-scrubbing');
  showReleaseReady('bath-ready',false);
  if (!keepBubbles) stroke.poppedBubbles.forEach(bubble => bubble.classList.remove('popped'));
  if (baby.hasPointerCapture(stroke.id)) baby.releasePointerCapture(stroke.id);
 }
 function finishWashing(){
  completedStrokeDistance=0;
  washed=true;
  paint();audio.play('pop');feedback('bath');
 }
 function bathReady(bubbles,strokeDistance=0){
  return completedStrokeDistance+strokeDistance>=80
   || (bubbles.length>0&&[...bubbles].every(bubble=>bubble.classList.contains('popped')));
 }
 function feedDoll(){
  foodChosen=true;
  fed=true;
  paint();
  bite.textContent=food;
  void bite.offsetWidth;
  bite.classList.add('pretend-eating');
  audio.play('pop');feedback('feed');
 }
 function hugDoll(){
  baby.classList.add('pretend-hugged');
  audio.play('pop');
  feedback('hug');
 }
 function endBlanketDrag(){
  const {id}=blanketDrag;
  blanketDrag=null;
  baby.classList.remove('pretend-tucking');
  showReleaseReady('pretend-tuck-ready',false);
  blanket.style.removeProperty('--blanket-pull');
  if(baby.hasPointerCapture(id))baby.releasePointerCapture(id);
 }
 function setSleeping(next){
  sleeping=next;
  paint();audio.play('tap');
  if(sleeping)feedback('sleep');
  else{save();tell('早安！我們再一起玩。')}
 }
 function cancelDrag(){
  showReleaseReady('pretend-hugging',false);
  if(hugging!==null){suppressBabyClick=true;const id=hugging;hugging=null;if(baby.hasPointerCapture(id))baby.releasePointerCapture(id)}
  if (wash) {
   suppressBabyClick = true;
   endWash(false);
  }
  if(blanketDrag){suppressBabyClick=true;endBlanketDrag()}
  const old=drag;
  drag=null;
  if(old?.speechId!=null)window.YanSpeech?.cancelIf(old.speechId);
  screen.querySelector('.pretend-drag-food')?.remove();
  if(!showReleaseReady('pretend-drop-ready',false)&&old?.moved&&guided&&doing)guideCue(false);
  if(old&&old.button.hasPointerCapture(old.id))old.button.releasePointerCapture(old.id);
 }
 cleanup=()=>{cancelDrag();listeners.abort()};
 const prompts={feed:'把食物送到小兔嘴邊。也可以點小兔餵一口。',bath:'洗澡囉！在泡泡上搓搓，也可以點一下。',hug:'按住娃娃，抱緊緊！放開再抱一次。',sleep:'把被子拉向娃娃，或點一下，陪他睡覺。'};
 function chooseActivity(key){
  if(!live())return;
  reaction=null;
  cancelDrag();
  const previouslyDoing=doing;
  doing=guided;
  if(activity!==key||(guided&&!previouslyDoing)){
   completedStrokeDistance=0;activity=key;sleeping=false;washed=false;fed=false;
   foodChosen=false;
   paint();save();audio.play('tap');
  }
  if(guided)guideCue();else tell(prompt());
 }
 screen.querySelectorAll('[data-activity]').forEach(b=>b.onclick=()=>chooseActivity(b.dataset.activity));
 if(forward)forward.onclick=()=>{const next=suggested();if(reaction&&next)chooseActivity(next)};
 function reaches(event, element, margin=14){
  const bounds=element.getBoundingClientRect();
  return event.clientX>=bounds.left-margin && event.clientX<=bounds.right+margin
   && event.clientY>=bounds.top-margin && event.clientY<=bounds.bottom+margin;
 }
 screen.querySelectorAll('[data-food]').forEach(b=>{
  let suppressClick=false;
  b.onclick=()=>{
   if(suppressClick){suppressClick=false;return}
   if(!live()||(guided&&!doing))return;
   food=b.dataset.food;foodChosen=true;fed=false;paint();save();
   if(guided)guideCue();else tell(foodNames[food]+'，拖給娃娃，或點娃娃餵一口。');
  };
  b.onpointerdown=e=>{if(!live()||activity!=='feed'||(guided&&!doing)||drag||e.button!==0)return;suppressClick=false;suppressBabyClick=false;drag={id:e.pointerId,button:b,x:e.clientX,y:e.clientY,moved:false};b.setPointerCapture(e.pointerId)};
  b.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId||drag.button!==b)return;
   if(!live()||activity!=='feed'){cancelDrag();return}
   const firstMove=!drag.moved;
   if(firstMove&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<8)return;
   drag.moved=true;suppressClick=true;e.preventDefault();
   let ghost=screen.querySelector('.pretend-drag-food');if(!ghost){ghost=document.createElement('span');ghost.className='pretend-drag-food';ghost.setAttribute('aria-hidden','true');ghost.textContent=b.dataset.food;screen.appendChild(ghost)}
   ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
   if(!showReleaseReady('pretend-drop-ready',reaches(e,head))&&firstMove&&guided)guideCue(false);
  };
  b.onpointerup=e=>{
   if(!drag||drag.id!==e.pointerId||drag.button!==b)return;
   const moved=drag.moved||Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>=8;
   const hit=moved&&live()&&activity==='feed'&&reaches(e,head);
   suppressClick=moved;
   cancelDrag();
   if(hit){food=b.dataset.food;feedDoll()}
   else if(moved){
    if(guided)guideCue();
    else tell('再試一次，拖到小兔嘴邊。');
   }
  };
  b.onpointercancel=b.onlostpointercapture=e=>{if(drag&&drag.id===e.pointerId){suppressClick=true;cancelDrag()}};
 });
 window.addEventListener('blur',cancelDrag,{signal:listeners.signal});
 window.addEventListener('resize',cancelDrag,{signal:listeners.signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelDrag()},{signal:listeners.signal});
 function pullBlanket(event){
  const dx=blanketDrag.x-event.clientX;
  if(Math.hypot(dx,event.clientY-blanketDrag.y)>=8)suppressBabyClick=true;
  const covered=Math.max(0,Math.min(1,dx/blanketDrag.distance));
  blanket.style.setProperty('--blanket-pull',String(covered));
  const canTuck=covered===1&&reaches(event,baby,0);
  showReleaseReady('pretend-tuck-ready',canTuck);
  return canTuck;
 }
 baby.onpointerdown=e=>{
  if(wash||drag||hugging!==null||blanketDrag)return;
  suppressBabyClick=false;
  if(!live()||(guided&&!doing)||e.button!==0)return;
  if(activity==='hug'){
   if(!reaches(e,hugTarget)){suppressBabyClick=true;return}
   hugging=e.pointerId;
   baby.classList.remove('pretend-hugged');
   showReleaseReady('pretend-hugging',true);
  }
  else if(activity==='bath')wash={id:e.pointerId,x:e.clientX,y:e.clientY,distance:0,travel:0,poppedBubbles:[]};
  else if(activity==='sleep'&&!sleeping&&blanket.contains(e.target)){
   const bounds=baby.getBoundingClientRect();
   blanketDrag={id:e.pointerId,x:e.clientX,y:e.clientY,distance:Math.max(24,(bounds.right-bounds.left)*.16)};
   baby.classList.add('pretend-tucking');
  }else return;
  baby.setPointerCapture(e.pointerId);
 };
 baby.onpointermove=e=>{
  if(hugging===e.pointerId){showReleaseReady('pretend-hugging',live()&&reaches(e,hugTarget));return}
  if(blanketDrag?.id===e.pointerId&&live()){pullBlanket(e);return}
  if(!wash||wash.id!==e.pointerId||!live()||activity!=='bath')return;
  const r=baby.getBoundingClientRect(),inside=(x,y)=>x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;
  const startX=wash.x, startY=wash.y;
  const distance=Math.hypot(e.clientX-startX,e.clientY-startY);
  const endsInside=inside(e.clientX,e.clientY);
  const inTub=inside(startX,startY)&&endsInside;
  wash.travel+=distance;
  if(inTub)wash.distance+=distance;
  wash.x=e.clientX;wash.y=e.clientY;
  if(wash.travel>=24){e.preventDefault();suppressBabyClick=true}
  if(washed)return;
  baby.classList.toggle('pretend-scrubbing',wash.distance>=24&&endsInside);
  const bubbles=baby.querySelectorAll('.bath-foam i');
  if(!inTub||!distance){
   showReleaseReady('bath-ready',endsInside&&wash.distance>=24&&bathReady(bubbles,wash.distance));
   return;
  }
  bubbles.forEach(bubble=>{
   if (bubble.classList.contains('popped')||wash.poppedBubbles.includes(bubble)) return;
   const bounds=bubble.getBoundingClientRect();
   // Clip the stroke to the bubble's padded rectangle on both axes.
   let enter = 0, leave = 1;
   for (const [start, end, low, high] of [
    [startX, e.clientX, bounds.left - 8, bounds.right + 8],
    [startY, e.clientY, bounds.top - 8, bounds.bottom + 8]
   ]) {
    if (start === end) {
     if (start < low || start > high) return;
    } else {
     const a = (low - start) / (end - start), b = (high - start) / (end - start);
     enter = Math.max(enter, Math.min(a, b));
     leave = Math.min(leave, Math.max(a, b));
    }
   }
   if (enter <= leave) wash.poppedBubbles.push(bubble);
  });
  if(wash.distance<24)return;
  const freshBubbles=wash.poppedBubbles.filter(bubble=>!bubble.classList.contains('popped'));
  freshBubbles.forEach(bubble=>bubble.classList.add('popped'));
  if(freshBubbles.length)audio.play('pop');
  showReleaseReady('bath-ready',bathReady(bubbles,wash.distance));
 };
 baby.onpointerup=e=>{
  if(blanketDrag?.id===e.pointerId){
   const tucked=live()&&pullBlanket(e);
   endBlanketDrag();
   if(tucked)setSleeping(true);
   return;
  }
  if(hugging===e.pointerId){
   const hugged=live()&&reaches(e,hugTarget);
   hugging=null;
   suppressBabyClick=true;
   showReleaseReady('pretend-hugging',false);
   if(baby.hasPointerCapture(e.pointerId))baby.releasePointerCapture(e.pointerId);
   if(hugged)hugDoll();
   return;
  }
  if(!wash||wash.id!==e.pointerId)return;
  const countsTowardBath = !washed && wash.distance >= 24 && reaches(e,baby,0);
  if (countsTowardBath) completedStrokeDistance += wash.distance;
  endWash(countsTowardBath);
  if(countsTowardBath&&bathReady(baby.querySelectorAll('.bath-foam i')))finishWashing();
 };
 baby.onpointercancel=baby.onlostpointercapture=e=>{if(hugging===e.pointerId||wash?.id===e.pointerId||blanketDrag?.id===e.pointerId)cancelDrag()};
 // Some touch and mouse transitions deliver the final events to the surrounding room.
 for(const type of ['pointermove','pointerup','pointercancel']){
  window.addEventListener(type,event=>{
   if((hugging===event.pointerId||wash?.id===event.pointerId||blanketDrag?.id===event.pointerId)&&!baby.contains(event.target))baby['on'+type](event);
  },{signal:listeners.signal});
 }
 baby.onclick=event=>{
  if(wash||drag||hugging!==null||blanketDrag)return;
  if(suppressBabyClick){suppressBabyClick=false;if(event?.detail!==0)return}
  if(!live()||(guided&&!doing))return;
  if(activity==='feed'){if(!choosingFood())feedDoll();return}
  if(activity==='hug'){hugDoll();return}
  if(activity==='bath'){completedStrokeDistance=0;washed=!washed}
  else if(activity==='sleep'){setSleeping(!sleeping);return}
  paint();audio.play('pop');
  if(washed)feedback('rinse');
  else{save();tell('搓搓泡泡，洗洗小手！')}
 };
 const back=screen.querySelector('#pretend-home');
 const hub=window.YanGameHub;
 if(guided||hub?.enteredFromLibrary()){
  back.textContent='‹';
  back.setAttribute('aria-label','返回遊戲圖書館');
 }
 back.onclick=()=>{stop();if(guided)onBack();else if(hub)hub.returnFromPlay();else sh.renderHome()};
 const prompt=()=>activity==='sleep'&&sleeping?'娃娃睡著了。點點娃娃，就可以叫他起床。':activity==='bath'&&washed?'娃娃洗乾淨了！再點娃娃，可以玩泡泡。':activity==='feed'&&fed?'好好吃！可以換一種食物，再餵一口。':prompts[activity];
 screen.querySelector('#pretend-voice').onclick=()=>{
  clearTimeout(releaseSpeechTimer);releaseSpeechTimer=null;
  const release=releaseCue();
  const spoken=guided?guideCue():tell(release||prompt());
  if(release&&spoken)releaseSpeechId=window.YanSpeech?.id??null;
  else if(guided&&drag?.moved&&spoken)drag.speechId=window.YanSpeech?.id;
 };
 paint();save();
 if(guided){screen.querySelector('#pretend-again').onclick=()=>start(onBack,true);guideCue(!reaction)}
 else tell(saved?prompt():'我們來照顧小兔娃娃！想玩哪一個都可以。');
}
window.YanPretendPlay={start,stop,checkpoint};
})();
