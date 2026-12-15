(()=>{'use strict';
const sh=window.YanClassicShared,audio=window.YanClassicAudio;if(!sh||!audio)return;
const friends=[['🐰','小兔子'],['🐱','小貓咪'],['🐶','小狗狗']];
const places=[['🌳','大樹'],['🏕️','帳篷'],['🌻','花叢'],['📦','箱子']];
const earPicture=(friend,style)=>'<span class="'+style+' seek-ears ears-'+friend+'" aria-hidden="true"><i></i><i></i></span>';
let owner=null;
function stop(){owner=null;window.YanSpeech?.cancel()}
function checkpoint(saved){
 if(!saved||saved.version!==1||!Array.isArray(saved.deck)||saved.deck.length!==4||new Set(saved.deck).size!==4||saved.deck.some(n=>![-1,0,1,2].includes(n)))return null;
 if(!Array.isArray(saved.opened)||saved.opened.length>4||new Set(saved.opened).size!==saved.opened.length||saved.opened.some(n=>!Number.isInteger(n)||n<0||n>3))return null;
 const board={version:1,deck:[...saved.deck],opened:[...saved.opened]};
 if(saved.guideStage==='found'&&board.deck[board.opened.at(-1)]>=0)board.guideStage='found';
 if((saved.guideStage==='compare'||saved.guideStage==='point')&&board.deck.some((friend,i)=>friend>=0&&!board.opened.includes(i)))board.guideStage=saved.guideStage;
 return board;
}
function start(reset=false,onBack){
 stop();audio.unlock();
 const guided=typeof onBack==='function',sessionKey=guided?'hideSeekGuideSession':'hideSeekSession';
 const saved=reset===true?null:checkpoint(sh.state[sessionKey]);
 const deck=saved?saved.deck:[0,1,2,-1];if(!saved)for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const opened=new Set(saved?.opened);let celebrated=false,guideStage=guided?saved?.guideStage:null;
 const save=()=>{sh.state[sessionKey]={version:1,deck:[...deck],opened:[...opened],...(guideStage?{guideStage}:{})};sh.persist()};
 const clue=['長耳朵','尖耳朵','垂耳朵'];
 const current=()=>friends.findIndex((_,f)=>!opened.has(deck.indexOf(f)));
 const completedText=guided?'三位朋友都找到了！':'都找到了！按下面的猴子和轉圈圈，再玩一次！';
 const targetText=()=>{
  const target=current();
  if(target<0)return completedText;
  return guided?'找露出'+clue[target]+'的'+friends[target][1]+'。':'找找'+friends[target][1]+'，看看哪裡露出'+clue[target]+'。';
 };
 sh.app.innerHTML='<section class="screen seek-screen'+(guided?' seek-guided':'')+'">'
  +'<header class="bar"><button class="iconbtn" id="seek-home" aria-label="回首頁">⌂</button><span class="chip">🙈 躲貓貓</span><button class="iconbtn" id="seek-voice" aria-label="再聽一次">🔊</button></header>'
  +'<div class="seek-friends" aria-label="找小兔子、小貓咪、小狗狗">'+friends.map(([icon,name],i)=>
   '<span data-friend="'+i+'" aria-label="還沒找到'+name+'"><span class="seek-face" aria-hidden="true">'+icon+'</span>'+earPicture(i,'seek-ear-example')+'<small aria-hidden="true">？</small></span>').join('')+'</div>'
  +(guided?'<div class="follow-cue seek-cue"><span class="follow-picture" aria-hidden="true">👂</span><strong></strong></div>':'')
  +'<main class="seek-yard" aria-label="躲貓貓遊樂園"><div class="seek-sky" aria-hidden="true">☀️ ☁️ 🦋</div><div class="seek-spots">'+places.map(([icon,name],i)=>
   '<button class="seek-spot" data-spot="'+i+'" aria-label="找找'+name+'後面">'+earPicture(deck[i],'seek-clue')+
   '<span class="seek-cover" aria-hidden="true">'+icon+'</span><span class="seek-reveal" aria-hidden="true">'+(friends[deck[i]]?.[0]||'🦋')+'</span>'+
   '<span class="seek-found" aria-hidden="true">'+(deck[i]<0?'✨':'💛')+'</span><span class="seek-hand" aria-hidden="true">👆</span>'+(guided?'<span class="seek-look" aria-hidden="true">👀</span>':'')+'</button>').join('')+'</div></main>'
  +'<footer class="seek-footer"><button id="seek-hint" aria-label="給我一個提示">👂 ✨</button><button id="seek-again" aria-label="再玩一次" hidden>🙈 🔄</button></footer><div class="seek-status" role="status" aria-live="polite"></div></section>';
 owner=sh.app.querySelector('.seek-screen');const screen=owner;
 const live=()=>owner===screen&&screen.isConnected;
 const speak=text=>{if(live()&&!document.hidden)sh.say(text)};
 const announce=(text,audible=true)=>{screen.querySelector('.seek-status').textContent=text;if(audible)speak(text)};
 const cue=screen.querySelector('.follow-cue strong');
 const picture=screen.querySelector('.follow-picture');
 const markTarget=(target=current())=>{
  if(cue){
   cue.textContent=targetText();
   picture.innerHTML=target<0?friends.map(([face])=>face).join(''):friends[target][0]+earPicture(target,'seek-cue-ears');
  }
  screen.querySelectorAll('[data-friend]').forEach(b=>{
   const isTarget=Number(b.dataset.friend)===target;
   b.classList.toggle('seek-target',isTarget);
   if(isTarget)b.setAttribute('aria-label','現在找'+friends[target][1]+'，'+clue[target]);
  });
 };
 const hintButton=screen.querySelector('#seek-hint');
 const again=screen.querySelector('#seek-again');
 const spots=[...screen.querySelectorAll('[data-spot]')];
 let checkedSpot=null,discoveredSpot=null;
 const checkSpot=spot=>{
  checkedSpot?.classList.remove('seek-checked');
  checkedSpot=spot;
  checkedSpot?.classList.add('seek-checked');
 };
 const clearHint=()=>{
  screen.querySelector('.seek-peek')?.classList.remove('seek-peek','seek-peek-restored');
  screen.classList.remove('seek-compare');
  screen.classList.remove('seek-pointing');
  hintButton.setAttribute('aria-label','給我一個提示');
  hintButton.textContent='👂 ✨';
  checkSpot(null);
 };
 const guide=(text,audible)=>{cue.textContent=text;announce(text,audible)};
 const complete=(celebrate=true)=>{
  celebrated=true;
  screen.classList.add('seek-complete');
  again.hidden=false;
  hintButton.hidden=true;
  if(celebrate)audio.play('win');
  announce(completedText,celebrate);
 };
 const finishReveal=()=>{
  discoveredSpot.classList.remove('seek-new','seek-discovery');
  discoveredSpot=null;
  guideStage=null;
  screen.classList.remove('seek-showing-found');
  syncSpots();
  clearHint();
  markTarget();
  save();
  if(current()<0){
   complete();
   again.focus({preventScroll:true});
  }else announce(targetText());
 };
 const syncSpots=()=>{
  if(!guided)return;
  spots.forEach(spot=>
   spot.setAttribute('aria-disabled',String(!!discoveredSpot||current()<0||opened.has(Number(spot.dataset.spot)))));
 };
 const compareEars=(audible=true)=>{
  guideStage='compare';
  screen.classList.add('seek-compare');
  hintButton.setAttribute('aria-label','告訴我藏在哪裡');
  hintButton.textContent='👆';
  picture.innerHTML=earPicture(current(),'seek-cue-ears');
  guide('找一樣的耳朵。',audible);
 };
 const pointToPlace=(index,audible=true)=>{
  clearHint();
  guideStage='point';
  spots[index].classList.add('seek-peek');
  if(!audible)spots[index].classList.add('seek-peek-restored');
  screen.classList.add('seek-pointing');
  picture.textContent='👆 '+places[index][0];
  hintButton.textContent='👆';
  hintButton.setAttribute('aria-label','再聽藏身處提示');
  guide('點點'+places[index][1]+'。',audible);
 };
 const showDiscovery=(index,newlyFound=true)=>{
  guideStage='found';
  const friend=deck[index];
  discoveredSpot=spots[index];
  discoveredSpot.classList.add('seek-discovery');
  syncSpots();
  markTarget(-1);
  screen.classList.add('seek-showing-found');
  picture.textContent=friends[friend][0]+' ✓';
  const last=current()<0;
  hintButton.textContent=last?'🐰 🐱 🐶':'👣 ➜';
  hintButton.setAttribute('aria-label',last?'看看三位朋友':'找下一位朋友');
  if(newlyFound)hintButton.focus({preventScroll:true});
  const nextCue=last?'點下面的動物。':'點下面的腳印。';
  guide('找到'+friends[friend][1]+'了！'+nextCue,newlyFound);
 };
 const hint=()=>{
  if(!live())return;
  if(discoveredSpot){finishReveal();return}
  const target=current(),i=target<0?-1:deck.indexOf(target);
  if(i<0){speak(completedText);return}
  if(guided){
   if(!guideStage)compareEars();
   else if(guideStage==='compare')pointToPlace(i);
   else {speak(cue.textContent);return}
   save();
   return;
  }
  clearHint();
  spots[i].classList.add('seek-peek');
  speak('聽！'+friends[target][1]+'躲在'+places[i][1]+'後面。點點看！');
 };
 const showOpened=(i)=>{
  const f=deck[i],spot=spots[i];
  spot.classList.add('seek-open');
  spot.setAttribute('aria-label',f<0?'發現小蝴蝶':'找到'+friends[f][1]);
  if(f>=0){
   const badge=screen.querySelector('[data-friend="'+f+'"]');
   badge.classList.add('found');
   badge.querySelector('small').textContent='✓';
   badge.setAttribute('aria-label','找到'+friends[f][1]);
  }
 };
 spots.forEach((b,i)=>b.onclick=()=>{
  if(!live()||discoveredSpot||(guided&&celebrated))return;
  const f=deck[i];
  if(opened.has(i)){if(!guided)speak((f<0?'小蝴蝶也來玩了！':'找到'+friends[f][1]+'了！')+(celebrated?completedText:''));return}
  if(guided&&f!==current()){
   if(!celebrated){
    checkSpot(b);
    if(!guideStage){compareEars();save()}
   }
   return;
  }
  clearHint();
  opened.add(i);
  showOpened(i);
  b.classList.add('seek-new');
  audio.play(f<0?'tap':'hit');
  if(guided)showDiscovery(i);
  else{
   markTarget();
   if(current()<0&&!celebrated)complete();
   else announce((f<0?'哇，是小蝴蝶！':'找到'+friends[f][1]+'了！')+targetText());
  }
  save();
 });
 const back=screen.querySelector('#seek-home');
 const hub=window.YanGameHub;
 if(guided||hub?.enteredFromLibrary()){
  back.textContent='‹';
  back.setAttribute('aria-label','返回遊戲圖書館');
 }
 back.onclick=()=>{stop();if(guided)onBack();else if(hub)hub.returnFromPlay();else sh.renderHome()};
 again.onclick=()=>start(true,onBack);
 hintButton.onclick=hint;
 screen.querySelector('#seek-voice').onclick=()=>speak(cue?.textContent||targetText());
 opened.forEach(showOpened);
 markTarget();
 if(guideStage==='found')showDiscovery(saved.opened.at(-1),false);
 else if(guideStage==='compare')compareEars(false);
 else if(guideStage==='point')pointToPlace(deck.indexOf(current()),false);
 else{
  if(current()<0)complete(false);
  speak(guided||celebrated?targetText():(saved?'我們繼續找！':'我們玩躲貓貓！')+targetText());
 }
 syncSpots();save();
}
window.YanHideSeek={start,stop,checkpoint};
})();
