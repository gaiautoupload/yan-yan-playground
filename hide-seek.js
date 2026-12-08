(()=>{'use strict';
const sh=window.YanClassicShared,audio=window.YanClassicAudio;if(!sh||!audio)return;
const friends=[['🐰','小兔子'],['🐱','小貓咪'],['🐶','小狗狗']];
const places=[['🌳','大樹'],['🏕️','帳篷'],['🌻','花叢'],['📦','箱子']];
const earPicture=(friend,style)=>'<span class="'+style+' seek-ears ears-'+friend+'" aria-hidden="true"><i></i><i></i></span>';
let owner=null,revealTimer=null,revealSpeech=null;
function stop(){
 owner=null;clearTimeout(revealTimer);revealTimer=null;
 revealSpeech?.cancel();revealSpeech=null;window.YanSpeech?.cancel();
}
function checkpoint(saved){
 if(!saved||saved.version!==1||!Array.isArray(saved.deck)||saved.deck.length!==4||new Set(saved.deck).size!==4||saved.deck.some(n=>![-1,0,1,2].includes(n)))return null;
 if(!Array.isArray(saved.opened)||saved.opened.length>4||new Set(saved.opened).size!==saved.opened.length||saved.opened.some(n=>!Number.isInteger(n)||n<0||n>3))return null;
 return {version:1,deck:[...saved.deck],opened:[...saved.opened]};
}
function start(reset=false,onBack){
 stop();audio.unlock();
 const guided=typeof onBack==='function',sessionKey=guided?'hideSeekGuideSession':'hideSeekSession';
 const saved=reset===true?null:checkpoint(sh.state[sessionKey]);
 const deck=saved?saved.deck:[0,1,2,-1];if(!saved)for(let i=deck.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const opened=new Set();let celebrated=false,restoring=false;
 const save=()=>{sh.state[sessionKey]={version:1,deck:[...deck],opened:[...opened]};sh.persist()};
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
 const speak=text=>{if(live()&&!restoring&&!document.hidden)sh.say(text)};
 const announce=text=>{screen.querySelector('.seek-status').textContent=text;speak(text)};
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
 let checkedSpot=null;
 const checkSpot=spot=>{
  checkedSpot?.classList.remove('seek-checked');
  checkedSpot=spot;
  checkedSpot?.classList.add('seek-checked');
 };
 const clearHint=()=>{
  screen.querySelector('.seek-peek')?.classList.remove('seek-peek');
  screen.classList.remove('seek-compare');
  screen.classList.remove('seek-pointing');
  hintButton.setAttribute('aria-label','給我一個提示');
  hintButton.textContent='👂 ✨';
  checkSpot(null);
 };
 const guide=text=>{cue.textContent=text;announce(text)};
 const complete=()=>{
  celebrated=true;
  screen.classList.add('seek-complete');
  screen.querySelector('#seek-again').hidden=false;
  hintButton.hidden=true;
  if(!restoring)audio.play('win');
  announce(completedText);
 };
 const finishReveal=()=>{
  clearTimeout(revealTimer);
  revealTimer=null;
  revealSpeech?.cancel();
  revealSpeech=null;
  if(!live())return;
  screen.classList.remove('seek-showing-found');
  screen.querySelector('.seek-new')?.classList.remove('seek-new');
  markTarget();
  if(current()<0)complete();else announce(targetText());
 };
 const compareEars=()=>{
  screen.classList.add('seek-compare');
  hintButton.setAttribute('aria-label','告訴我藏在哪裡');
  hintButton.textContent='👆';
  picture.innerHTML=earPicture(current(),'seek-cue-ears');
  guide('找一樣的耳朵。');
 };
 markTarget();
 const hint=()=>{
  if(!live()||revealTimer!==null)return;
  const target=current(),i=target<0?-1:deck.indexOf(target);
  if(i<0){speak(completedText);return}
  if(guided&&!screen.classList.contains('seek-compare')&&!screen.querySelector('.seek-peek')){
   compareEars();
   return;
  }
  clearHint();
  screen.querySelector('[data-spot="'+i+'"]').classList.add('seek-peek');
  if(guided){
   screen.classList.add('seek-pointing');
   picture.textContent='👆 '+places[i][0];
   hintButton.textContent='👆';
   hintButton.setAttribute('aria-label','再聽藏身處提示');
   guide('點點'+places[i][1]+'。');
  }else speak('聽！'+friends[deck[i]][1]+'躲在'+places[i][1]+'後面。點點看！');
 };
 screen.querySelectorAll('[data-spot]').forEach(b=>b.onclick=()=>{
  if(!live()||revealTimer!==null)return;const i=Number(b.dataset.spot),f=deck[i];
  if(opened.has(i)){if(!guided)speak((f<0?'小蝴蝶也來玩了！':'找到'+friends[f][1]+'了！')+(celebrated?completedText:''));return}
  if(guided&&!restoring&&f!==current()){
   if(!celebrated){
    checkSpot(b);
    if(!screen.querySelector('.seek-peek')&&!screen.classList.contains('seek-compare'))compareEars();
   }
   return;
  }
  clearHint();
  opened.add(i);b.classList.add('seek-open');
  b.setAttribute('aria-label',f<0?'發現小蝴蝶':'找到'+friends[f][1]);
  if(!restoring){b.classList.add('seek-new');audio.play(f<0?'tap':'hit')}
  if(f>=0){const badge=screen.querySelector('[data-friend="'+f+'"]');badge.classList.add('found');badge.querySelector('small').textContent='✓';badge.setAttribute('aria-label','找到'+friends[f][1])}
  if(!restoring)save();
  const done=deck.every((f,i)=>f<0||opened.has(i));
  if(guided&&!restoring){
   window.YanSpeech?.cancel();
   markTarget(-1);
   screen.classList.add('seek-showing-found');
   picture.textContent=friends[f][0]+' ✓';
   cue.textContent='找到'+friends[f][1]+'了！';
   screen.querySelector('.seek-status').textContent=cue.textContent;
   revealTimer=setTimeout(finishReveal,750);
   return;
  }
  markTarget();
  if(done&&!celebrated)complete();
  else announce(guided?targetText():(f<0?'哇，是小蝴蝶！':'找到'+friends[f][1]+'了！')+targetText());
 });
 const back=screen.querySelector('#seek-home');
 const hub=window.YanGameHub;
 if(guided||hub?.enteredFromLibrary()){
  back.textContent='‹';
  back.setAttribute('aria-label','返回遊戲圖書館');
 }
 back.onclick=()=>{stop();if(guided)onBack();else if(hub)hub.returnFromPlay();else sh.renderHome()};
 screen.querySelector('#seek-again').onclick=()=>start(true,onBack);
 hintButton.onclick=hint;
 screen.querySelector('#seek-voice').onclick=()=>{
  if(revealTimer===null){speak(cue?.textContent||targetText());return}
  if(sh.state.voice===false||revealSpeech)return;
  clearTimeout(revealTimer);
  revealTimer=setTimeout(finishReveal,4200);
  revealSpeech=audio.speakTimed(cue.textContent,finishReveal,3000);
 };
 restoring=true;for(const i of saved?.opened||[])screen.querySelector('[data-spot="'+i+'"]').onclick();restoring=false;save();
 speak(guided||celebrated?targetText():(saved?'我們繼續找！':'我們玩躲貓貓！')+targetText());
}
window.YanHideSeek={start,stop,checkpoint};
})();
