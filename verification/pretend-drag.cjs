const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture(){
 let screen,ghost=null,nextTimer=0;const spoken=[],cancelled=[],timers=new Map();
 function node(){const attrs={},classes=new Set(),captured=new Set();return {querySelectorAll:()=>[],contains(target){return target===this},dataset:{},style:{setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}},isConnected:true,textContent:'',hidden:false,offsetWidth:10,
  classList:{add:(...a)=>a.forEach(x=>classes.add(x)),remove:(...a)=>a.forEach(x=>classes.delete(x)),contains:c=>classes.has(c),toggle:(c,v)=>v?classes.add(c):classes.delete(c)},
  setAttribute:(k,v)=>attrs[k]=v,getAttribute:k=>attrs[k],click(){this.onclick?.()},
  setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id),
  getBoundingClientRect:()=>({left:100,right:200,top:100,bottom:200}),remove(){if(ghost===this)ghost=null}}}
 const baby=node(),effect=node(),status=node();
 const food=['🍌','🍓','🥣'].map(x=>Object.assign(node(),{dataset:{food:x}}));
 const modes=['feed','bath','hug','sleep'].map(x=>Object.assign(node(),{dataset:{activity:x}}));
 const map={'.pretend-bed':node(),'#pretend-baby':baby,'.pretend-effect':effect,'.pretend-status':status,'.pretend-window':node(),'.pretend-hand':node(),'.pretend-face':node(),'.pretend-food':node(),'.pretend-blanket':node(),'.pretend-bite':node(),'.plush-head':node(),'#pretend-home':node(),'#pretend-voice':node(),'.follow-picture':node(),'.follow-cue strong':node(),'#pretend-again':node(),'#pretend-forward':node()};
 screen=Object.assign(node(),{querySelector:q=>q==='.pretend-drag-food'?ghost:map[q],querySelectorAll:q=>q==='[data-food]'?food:modes,appendChild:g=>{ghost=g}});
 const listeners={};const document={hidden:false,createElement:node,addEventListener:(name,fn)=>listeners[name]=fn};
 const voice={id:0,cancel(){},cancelIf(id){if(id===this.id)cancelled.push(id)}};
 const window={addEventListener:(name,fn)=>listeners[name]=fn,YanSpeech:voice,YanClassicAudio:{unlock(){},play(){}},YanClassicShared:{state:{},persist(){},app:{querySelector:()=>screen},say(t){voice.id++;return spoken.push(t)},renderHome(){screen.isConnected=false}}};
 vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../pretend-play.js'),'utf8'),{
  window,document,AbortController,setTimeout(fn){timers.set(++nextTimer,fn);return nextTimer},clearTimeout(id){timers.delete(id)}
 });
 window.YanPretendPlay.start();modes[0].click();
 const event=(x,y,id=1)=>({clientX:x,clientY:y,pointerId:id,button:0,preventDefault(){}});
 const begin=()=>{food[1].onpointerdown(event(10,10));food[1].onpointermove(event(140,140))};
 const runTimers=()=>{for(const [id,fn] of timers){timers.delete(id);fn()}};
 return {food,modes,baby,effect,status,screen,window,document,listeners,event,begin,ghost:()=>ghost,spoken,cancelled,map,runTimers};
}
for(const cancel of ['pointercancel','lostpointercapture','blur','visibilitychange','mode','stop']){
 const f=fixture();f.begin();assert(f.ghost(),'drag image appears');
 if(cancel==='mode')f.modes[1].click();else if(cancel==='stop')f.window.YanPretendPlay.stop();
 else if(cancel==='blur')f.listeners.blur();else if(cancel==='visibilitychange'){f.document.hidden=true;f.listeners.visibilitychange()}
 else f.food[1]['on'+cancel](f.event(140,140));
 assert.equal(f.ghost(),null,cancel+' removes drag image');
 f.food[1].onpointerup(f.event(140,140));assert(!f.spoken.some(s=>s.startsWith('好好吃')),cancel+' cannot feed on late release');
}
const f=fixture();f.begin();f.food[1].onpointerup(f.event(140,140));f.food[1].click();
assert.equal(f.effect.textContent,'💛');assert.equal(f.spoken.filter(s=>s.startsWith('好好吃')).length,1,'drop feeds once');assert.equal(f.ghost(),null);
assert.equal(f.map['.pretend-bite'].textContent,'🍓','the bite uses the food that was dropped');
assert(f.map['.pretend-bite'].classList.contains('pretend-eating'));
const mouthDrop=fixture();
mouthDrop.map['.plush-head'].getBoundingClientRect=()=>({left:130,right:170,top:110,bottom:140});
mouthDrop.begin();
assert(mouthDrop.baby.classList.contains('pretend-drop-ready'),'the face is a forgiving feeding target');
mouthDrop.food[1].onpointermove(mouthDrop.event(150,190));
assert(!mouthDrop.baby.classList.contains('pretend-drop-ready'),'the body below the face does not offer a bite');
mouthDrop.food[1].onpointerup(mouthDrop.event(150,190));
assert(!mouthDrop.window.YanClassicShared.state.pretendSession.fed,'dropping well below the face does not feed');
assert(f.screen.classList.contains('pretend-fed'),'successful feeding clears the food direction cue');
f.food[0].click();
assert(!f.screen.classList.contains('pretend-fed'),'choosing another food restores the direction cue');
assert(!f.map['.pretend-bite'].classList.contains('pretend-eating'),'choosing another food clears the old bite');
const missed=fixture();missed.begin();missed.food[1].onpointerup(missed.event(500,500));assert(!missed.spoken.some(s=>s.startsWith('好好吃')));assert.equal(missed.ghost(),null);
const tap=fixture();tap.food[2].onpointerdown(tap.event(10,10));tap.food[2].onpointerup(tap.event(10,10));tap.food[2].click();tap.baby.click();assert.equal(tap.effect.textContent,'💛');
assert.equal(tap.map['.pretend-bite'].textContent,'🥣','tapping uses the same bite feedback');
for(const [releaseX,feeds] of [[140,true],[290,false]]){
 const fast=fixture();
 fast.food[1].onpointerdown(fast.event(10,10));
 fast.food[1].onpointerup(fast.event(releaseX,140));
 fast.food[1].click();
 assert.equal(fast.spoken.filter(s=>s.startsWith('好好吃')).length,feeds?1:0,'a release is recognized without a move event');
 assert.equal(fast.window.YanClassicShared.state.pretendSession.food,feeds?'🍓':'🍌','a synthetic click cannot select food after a fast release');
}
console.log('Pretend drag: successful drop once, miss, tap fallback, pointer cancellation, capture loss, blur, hidden page, mode change and late release passed.');

const resume=fixture();resume.modes[3].click();resume.baby.click();
assert.equal(resume.window.YanClassicShared.state.pretendSession.sleeping,true);
resume.window.YanPretendPlay.stop();resume.window.YanPretendPlay.start();
assert.equal(resume.baby.getAttribute('aria-label'),'叫醒娃娃');
assert.equal(resume.map['.pretend-hand'].textContent,'👆 ☀️','sleeping resume shows the wake-up cue');
resume.map['#pretend-voice'].click();assert(resume.spoken.at(-1).includes('叫他起床'));
resume.baby.click();assert.equal(resume.window.YanClassicShared.state.pretendSession.sleeping,false);
assert.equal(resume.map['.pretend-hand'].textContent,'⬅️ 👆','waking shows the blanket gesture again');
const cp=resume.window.YanPretendPlay.checkpoint;
const valid=resume.window.YanClassicShared.state.pretendSession;
assert.equal(cp({...valid,food:'invalid'}),null);
assert.equal(cp({...valid,activity:'feed',sleeping:true}),null);
assert.equal(cp({...valid,version:2}),null);
assert.notEqual(cp(valid),valid);
console.log('Pretend save: sleeping resume, wake guidance, waking and invalid checkpoints passed.');
for (const end of ['tuck','short','wrong-way','outside','cancel','capture-loss','resize','switch']) {
 const bed=fixture();
 bed.modes[3].click();
 const blanket=bed.map['.pretend-blanket'];
 const handle={};
 blanket.contains=node=>node===blanket||node===handle;
 const inBed=()=>bed.window.YanClassicShared.state.pretendSession.sleeping;
 const start={...bed.event(170,150),target:handle};
 bed.baby.onpointerdown(start);
 assert(bed.baby.hasPointerCapture(1));
 assert(bed.baby.classList.contains('pretend-tucking'));
 bed.baby.onpointermove(bed.event(155,150));
 assert.equal(blanket.style['--blanket-pull'],'0.625','blanket follows a partial pull');
 assert(!bed.baby.classList.contains('pretend-tuck-ready'),'a short pull keeps the arrow');
 bed.baby.onpointermove(bed.event(140,150));
 assert(bed.baby.classList.contains('pretend-tuck-ready'),'a full pull signals release while the doll is awake');
 bed.baby.onpointermove(bed.event(155,150));
 assert(!bed.baby.classList.contains('pretend-tuck-ready'),'retracting a pull restores the arrow');
 bed.baby.onpointerup(bed.event(140,150,2));
 assert(bed.baby.hasPointerCapture(1),'another finger cannot end the blanket pull');
 assert.equal(inBed(),false);
 if(end==='cancel')bed.baby.onpointercancel(bed.event(140,150));
 else if(end==='capture-loss')bed.baby.onlostpointercapture(bed.event(140,150));
 else if(end==='resize')bed.listeners.resize();
 else if(end==='switch')bed.modes[0].click();
 const release={short:[155,150],'wrong-way':[192,150],outside:[140,205]}[end]||[140,150];
 if(end==='outside')bed.listeners.pointerup({...bed.event(...release),target:bed.screen});
 else bed.baby.onpointerup(bed.event(...release));
 bed.baby.click();
 assert.equal(inBed(),end==='tuck',end+' ends in the expected sleep state');
 assert.equal(blanket.style['--blanket-pull'],undefined,end+' clears live blanket styling');
 assert(!bed.baby.hasPointerCapture(1));
 assert(!bed.baby.classList.contains('pretend-tucking'));
 assert(!bed.baby.classList.contains('pretend-tuck-ready'));
 assert.equal(bed.spoken.filter(text=>text.includes('被子蓋好了')).length,end==='tuck'?1:0);
 if(end==='tuck'){
  bed.baby.onpointerdown(bed.event(150,150));
  bed.baby.onpointerup(bed.event(150,150));
  bed.baby.click();
  assert.equal(inBed(),false,'a fresh tap still wakes the tucked doll');
 }
}
const blanketTap=fixture();blanketTap.modes[3].click();
blanketTap.baby.onpointerdown({...blanketTap.event(170,150),target:blanketTap.map['.pretend-blanket']});
blanketTap.baby.onpointerup(blanketTap.event(170,150));blanketTap.baby.click();
assert(blanketTap.window.YanClassicShared.state.pretendSession.sleeping,'a tap also works directly on the blanket');
console.log('Pretend bedtime: pulling, on-bed release, tap and wake, single-pointer ownership, and gesture cancellation passed.');
const replayBath = fixture();
replayBath.modes[1].click();
replayBath.baby.click();
replayBath.window.YanPretendPlay.stop();
replayBath.window.YanPretendPlay.start();
assert(replayBath.baby.classList.contains('bath-clean'), 'completed bath survives return');
replayBath.map['#pretend-voice'].click();
assert(replayBath.spoken.at(-1).includes('再點娃娃'), 'returning child can hear how to replay');
const promptsBeforeCleanSwipe = replayBath.spoken.length;
replayBath.baby.onpointerdown(replayBath.event(110, 150));
replayBath.baby.onpointermove(replayBath.event(195, 150));
assert(!replayBath.baby.classList.contains('pretend-scrubbing'), 'a clean bath does not show scrubbing feedback');
replayBath.baby.onpointerup(replayBath.event(195, 150));
replayBath.baby.click();
assert.equal(replayBath.spoken.length, promptsBeforeCleanSwipe, 'a clean bath swipe does not repeat completion');
assert(replayBath.baby.classList.contains('bath-clean'), 'a clean bath swipe does not reopen the bath');
replayBath.baby.onpointerdown(replayBath.event(150, 150));
replayBath.baby.onpointerup(replayBath.event(150, 150));
replayBath.baby.click();
assert.equal(replayBath.window.YanClassicShared.state.pretendSession.washed, false);
assert(!replayBath.baby.classList.contains('bath-clean'), 'replaying restores the bubbly bath');
replayBath.baby.click();
assert(replayBath.baby.classList.contains('bath-clean'), 'second bath can finish by tap');

const repeat=fixture();repeat.baby.click();repeat.modes[0].click();
assert.equal(repeat.effect.textContent,'💛','reselecting feeding preserves its feedback');
assert(repeat.spoken.at(-1).includes('換一種食物'),'fed guidance acknowledges feeding');
repeat.modes[1].click();repeat.baby.click();repeat.modes[1].click();
assert.equal(repeat.baby.classList.contains('bath-clean'),true,'reselecting bathing preserves clean feedback');
assert(repeat.spoken.at(-1).includes('洗乾淨了'),'clean guidance acknowledges washing');
repeat.window.YanPretendPlay.stop();repeat.window.YanPretendPlay.start();
assert.equal(repeat.baby.classList.contains('bath-clean'),true,'clean feedback survives restart');
repeat.modes[0].click();assert.equal(repeat.effect.textContent,'🍌','changing activities starts a new interaction');
console.log('Repeated activity selection preserves feeding and bathing feedback; switching activities still works.');
for(const action of ['up','cancel','blur','hidden','mode','stop']){
 const h=fixture();h.modes[2].click();h.baby.onpointerdown(h.event(150,150,1));assert(h.baby.classList.contains('pretend-hugging'),'pointer press starts hug feedback');
 h.baby.onpointerdown(h.event(150,150,2));h.baby.onpointerup(h.event(150,150,2));assert(h.baby.classList.contains('pretend-hugging'),'second pointer cannot end the first hug');
 if(action==='up')h.baby.onpointerup(h.event(150,150,1));else if(action==='cancel')h.baby.onpointercancel(h.event(150,150,1));else if(action==='blur')h.listeners.blur();else if(action==='hidden'){h.document.hidden=true;h.listeners.visibilitychange()}else if(action==='mode')h.modes[0].click();else h.window.YanPretendPlay.stop();
 assert(!h.baby.classList.contains('pretend-hugging'),action+' clears hug feedback');assert(!h.baby.hasPointerCapture(1),action+' releases hug capture');
}
const wash=fixture();wash.modes[1].click();wash.baby.onpointerdown(wash.event(110,150));wash.baby.onpointermove(wash.event(195,150));wash.baby.onpointerup(wash.event(195,150));wash.baby.click();
assert.equal(wash.baby.classList.contains('bath-clean'),true,'washing gesture stays clean after synthetic click');
assert.equal(wash.spoken.filter(s=>s.startsWith('搓搓洗洗')).length,1);
const cancelledWash=fixture();cancelledWash.modes[1].click();cancelledWash.baby.onpointerdown(cancelledWash.event(110,150));cancelledWash.baby.onpointercancel(cancelledWash.event(110,150));cancelledWash.baby.onpointermove(cancelledWash.event(195,150));cancelledWash.baby.onpointerup(cancelledWash.event(195,150));cancelledWash.baby.click();assert.equal(cancelledWash.effect.textContent,'🫧');
console.log('Washing gesture: clean feedback once, synthetic-click suppression and cancellation passed.');
for(const action of ['cancel','lostcapture','blur','hidden']){
 const h=fixture();h.modes[2].click();h.baby.onpointerdown(h.event(150,150,1));
 if(action==='cancel')h.baby.onpointercancel(h.event(150,150,1));else if(action==='lostcapture')h.baby.onlostpointercapture(h.event(150,150,1));else if(action==='blur')h.listeners.blur();else {h.document.hidden=true;h.listeners.visibilitychange();h.document.hidden=false;}
 h.baby.onpointerup(h.event(150,150,1));h.baby.click();
 assert(!h.baby.classList.contains('pretend-hugging'),action+' late events keep hug released');assert(!h.baby.hasPointerCapture(1));
 assert(!h.spoken.some(s=>s.startsWith('抱緊緊')),action+' ignores the interrupted click');
 h.baby.onpointerdown(h.event(150,150,3));assert(h.baby.classList.contains('pretend-hugging'),action+' allows a new hug');h.baby.onpointerup(h.event(150,150,3));h.baby.click();
 assert.equal(h.spoken.filter(s=>s.startsWith('抱緊緊')).length,1,action+' new hug responds once');assert(!h.baby.hasPointerCapture(3));
}
console.log('Hug interruption: cancelled late clicks ignored; deliberate new hugs recover once.');
const hugged=fixture();
hugged.modes[2].click();
hugged.baby.onpointerdown(hugged.event(150,150));
hugged.listeners.pointermove({...hugged.event(260,250),target:hugged.screen});
assert(!hugged.baby.classList.contains('pretend-hugging'),'moving away lowers the arms before release');
assert(hugged.baby.hasPointerCapture(1),'the same pointer can return to the bunny');
hugged.listeners.pointerup({...hugged.event(260,250),target:hugged.screen});
hugged.baby.click();
assert(!hugged.spoken.some(s=>s.startsWith('抱緊緊')),'a release past the bunny does not complete a hug');
hugged.baby.onpointerdown(hugged.event(150,150));
hugged.baby.onpointermove(hugged.event(260,250));
hugged.baby.onpointermove(hugged.event(150,150));
assert(hugged.baby.classList.contains('pretend-hugging'),'returning raises the arms again');
hugged.baby.onpointerup(hugged.event(150,150));
assert(hugged.baby.classList.contains('pretend-hugged'),'releasing over the bunny completes the hug before click');
hugged.baby.click();
assert.equal(hugged.spoken.filter(s=>s.startsWith('抱緊緊')).length,1);
for(const mode of [0,1,2]){
 const t=fixture();t.modes[mode].click();
 if(mode===0)t.begin();else {t.baby.onpointerdown(t.event(110,150));if(mode===1)t.baby.onpointermove(t.event(140,150));}
 const before=t.spoken.length;
 assert.equal(typeof t.listeners.resize,'function','viewport resize must cancel gestures');t.listeners.resize();
 assert.equal(t.ghost(),null);assert(!t.baby.classList.contains('pretend-drop-ready'));assert(!t.baby.classList.contains('pretend-scrubbing'));assert(!t.baby.classList.contains('pretend-hugging'));
 assert(!t.baby.hasPointerCapture(1));assert(!t.food[1].hasPointerCapture(1));
 if(mode===0){t.food[1].onpointerup(t.event(140,140));t.food[1].click();}else {t.baby.onpointerup(t.event(140,150));t.baby.click();}
 assert.equal(t.spoken.length,before,'late release after resize cannot perform the old gesture');
 t.modes[0].click();t.begin();t.food[1].onpointerup(t.event(140,140));assert.equal(t.effect.textContent,'💛','new food drag works after resize');
}
for(const mode of [1,2]){
 const t=fixture();t.modes[mode].click();t.baby.onpointerdown(t.event(110,150,1));
 const before=t.spoken.length;
 t.baby.onpointerdown(t.event(150,150,2));t.baby.onpointerup(t.event(150,150,2));t.baby.click();
 assert.equal(t.spoken.length,before,'secondary click cannot complete an owned baby gesture');
 assert.equal(t.effect.textContent,mode===1?'🫧':'💛');
 t.baby.onpointerup(t.event(110,150,1));t.baby.click();
 assert.equal(t.spoken.length,before+1,'owner release still responds once');
}
const shortWash=fixture();shortWash.modes[1].click();shortWash.baby.onpointerdown(shortWash.event(110,150));shortWash.baby.onpointermove(shortWash.event(140,150));shortWash.baby.onpointerup(shortWash.event(140,150));shortWash.baby.click();assert.equal(shortWash.effect.textContent,'🫧','short rub does not complete or fall through to tap');
for (const [endY, shouldPop] of [[130, true], [170, false]]) {
 const bath = fixture();
 bath.modes[1].click();
 const popped = new Set();
 const bubble = { classList: {add: name => popped.add(name), contains: name => popped.has(name)},
  getBoundingClientRect: () => ({left: 135, right: 140, top: 127, bottom: 132}) };
 bath.baby.querySelectorAll = () => [bubble];
 bath.baby.onpointerdown(bath.event(110, 130));
 bath.baby.onpointermove(bath.event(170, endY));
 assert.equal(popped.has('popped'), shouldPop, 'only pop bubbles crossed by the stroke');
}
const cancelledBubbleBath = fixture();
cancelledBubbleBath.modes[1].click();
function mockFoam(positions) {
 return positions.map(left => {
  const classes = new Set();
  return {
   classList: {add: name => classes.add(name), remove: name => classes.delete(name), contains: name => classes.has(name)},
   getBoundingClientRect: () => ({left, right: left + 5, top: 145, bottom: 155})
  };
 });
}
const foam = mockFoam([130, 175]);
cancelledBubbleBath.baby.querySelectorAll = () => foam;
cancelledBubbleBath.baby.onpointerdown(cancelledBubbleBath.event(110, 150));
cancelledBubbleBath.baby.onpointermove(cancelledBubbleBath.event(140, 150));
cancelledBubbleBath.baby.onpointerup(cancelledBubbleBath.event(140, 150));
assert(foam[0].classList.contains('popped'), 'releasing a valid stroke keeps its bubble popped');
cancelledBubbleBath.baby.onpointerdown(cancelledBubbleBath.event(140, 150));
cancelledBubbleBath.baby.onpointermove(cancelledBubbleBath.event(180, 150));
assert(foam[1].classList.contains('popped'), 'bubble pops before the child releases');
cancelledBubbleBath.baby.onpointercancel(cancelledBubbleBath.event(180, 150));
assert(!foam[1].classList.contains('popped'), 'cancelled stroke restores its own bubble');
assert(foam[0].classList.contains('popped'), 'cancelled stroke preserves the earlier completed stroke');

const bubbleBath = fixture();
bubbleBath.modes[1].click();
const shortFoam = mockFoam([112, 150, 164]);
bubbleBath.baby.querySelectorAll = () => shortFoam;
bubbleBath.baby.onpointerdown(bubbleBath.event(110, 150));
bubbleBath.baby.onpointermove(bubbleBath.event(128, 150));
assert(!shortFoam[0].classList.contains('popped'), 'tap jitter does not visibly pop foam');
bubbleBath.baby.onpointermove(bubbleBath.event(140, 150));
assert(shortFoam[0].classList.contains('popped'), 'a deliberate stroke includes bubbles crossed in its first samples');
bubbleBath.baby.onpointerup(bubbleBath.event(140, 150));
bubbleBath.baby.click();
for (const action of ['cancel', 'up']) {
 bubbleBath.baby.onpointerdown(bubbleBath.event(143, 150));
 bubbleBath.baby.onpointermove(bubbleBath.event(171, 150));
 assert(shortFoam.every(bubble => bubble.classList.contains('popped')));
 assert(bubbleBath.baby.classList.contains('bath-ready'),'the last short scrub shows a check while still held');
 assert(!bubbleBath.baby.classList.contains('bath-clean'), 'the final short stroke is still in progress');
 bubbleBath.baby['onpointer'+action](bubbleBath.event(171, 150));
 bubbleBath.baby.click();
 assert(!bubbleBath.baby.classList.contains('bath-ready'),'release or cancellation clears the check');
 assert.equal(bubbleBath.baby.classList.contains('bath-clean'), action==='up');
}
assert.equal(bubbleBath.spoken.filter(text => text.startsWith('搓搓洗洗')).length, 1,
 'clearing all bubbles finishes once after just 58 pixels across two completed strokes');
console.log('Bath bubbles: short strokes include their first samples, finish on release, and roll back on cancellation.');

const gradualBath = fixture();
gradualBath.modes[1].click();
// A cancelled stroke must not count towards the next deliberate short strokes.
gradualBath.baby.onpointerdown(gradualBath.event(110, 150));
gradualBath.baby.onpointermove(gradualBath.event(150, 150));
gradualBath.baby.onpointercancel(gradualBath.event(150, 150));
gradualBath.baby.click();
assert(!gradualBath.baby.classList.contains('bath-clean'), 'late click after cancellation is ignored');
for (let stroke = 1; stroke <= 3; stroke++) {
  gradualBath.baby.onpointerdown(gradualBath.event(110, 150));
  gradualBath.baby.onpointermove(gradualBath.event(140, 150));
  gradualBath.baby.onpointerup(gradualBath.event(140, 150));
  gradualBath.baby.click();
  assert.equal(gradualBath.baby.classList.contains('bath-clean'), stroke === 3,
    'three separate short strokes finish the bath only on the third stroke');
}
const outsideWash=fixture();outsideWash.modes[1].click();outsideWash.baby.onpointerdown(outsideWash.event(110,150));outsideWash.baby.onpointermove(outsideWash.event(400,150));outsideWash.baby.onpointerup(outsideWash.event(400,150));outsideWash.baby.click();assert.equal(outsideWash.effect.textContent,'🫧','outside movement does not wash clean');
const returnWash=fixture();returnWash.modes[1].click();returnWash.baby.onpointerdown(returnWash.event(110,150));returnWash.baby.onpointermove(returnWash.event(400,150));returnWash.baby.onpointermove(returnWash.event(110,150));assert.equal(returnWash.effect.textContent,'🫧','leaving and returning does not count outside travel as rubbing');returnWash.baby.onpointermove(returnWash.event(195,150));returnWash.baby.onpointerup(returnWash.event(195,150));assert.equal(returnWash.baby.classList.contains('bath-clean'),true,'rubbing inside still completes after returning');
const outsideRelease=fixture();outsideRelease.modes[1].click();outsideRelease.baby.onpointerdown(outsideRelease.event(110,150));outsideRelease.baby.onpointermove(outsideRelease.event(400,150));outsideRelease.baby.onpointermove(outsideRelease.event(110,150));outsideRelease.baby.onpointerup(outsideRelease.event(110,150));outsideRelease.baby.click();assert.equal(outsideRelease.effect.textContent,'🫧','return and release cannot fall through to tap');assert.equal(outsideRelease.baby.hasPointerCapture(1),false,'outside-return release frees capture');outsideRelease.baby.onpointerdown(outsideRelease.event(150,150));outsideRelease.baby.onpointerup(outsideRelease.event(150,150));outsideRelease.baby.click();assert.equal(outsideRelease.baby.classList.contains('bath-clean'),true,'next intentional tap still works');
const interruptedOutside=fixture();interruptedOutside.modes[1].click();interruptedOutside.baby.onpointerdown(interruptedOutside.event(110,150));interruptedOutside.baby.onpointermove(interruptedOutside.event(400,150));interruptedOutside.baby.onpointercancel(interruptedOutside.event(400,150));interruptedOutside.baby.onpointermove(interruptedOutside.event(110,150));interruptedOutside.baby.onpointerup(interruptedOutside.event(110,150));interruptedOutside.baby.click();assert.equal(interruptedOutside.effect.textContent,'🫧','cancelled outside wash ignores late re-entry and click');assert.equal(interruptedOutside.baby.hasPointerCapture(1),false,'cancelled outside wash frees capture');
const tapWash=fixture();tapWash.modes[1].click();tapWash.baby.onpointerdown(tapWash.event(110,150));tapWash.baby.onpointermove(tapWash.event(115,150));tapWash.baby.onpointerup(tapWash.event(115,150));tapWash.baby.click();assert.equal(tapWash.baby.classList.contains('bath-clean'),true,'small tap jitter retains tap fallback');
for(const action of ['up','cancel','outside','mode','stop','blur','hidden']){
 const t=fixture();t.modes[1].click();t.baby.onpointerdown(t.event(110,150));t.baby.onpointermove(t.event(140,150));assert(t.baby.classList.contains('pretend-scrubbing'),'short valid rub gives feedback before completion');assert.equal(t.effect.textContent,'🫧');
 if(action==='up')t.baby.onpointerup(t.event(140,150));else if(action==='cancel')t.baby.onpointercancel(t.event(140,150));else if(action==='outside')t.baby.onpointermove(t.event(400,150));else if(action==='mode')t.modes[0].click();else if(action==='blur')t.listeners.blur();else if(action==='hidden'){t.document.hidden=true;t.listeners.visibilitychange()}else t.window.YanPretendPlay.stop();
 assert(!t.baby.classList.contains('pretend-scrubbing'),action+' removes scrubbing feedback');
 if(action==='blur'||action==='hidden'){t.baby.onpointermove(t.event(195,150));t.baby.onpointerup(t.event(195,150));t.baby.click();assert.equal(t.effect.textContent,'🫧',action+' cannot finish washing on late events');assert(!t.baby.classList.contains('pretend-scrubbing'),action+' late events cannot restart feedback')}
}
const washToFeed=fixture();washToFeed.modes[1].click();washToFeed.baby.onpointerdown(washToFeed.event(110,150));washToFeed.modes[0].click();washToFeed.baby.onpointerup(washToFeed.event(195,150));washToFeed.baby.click();assert(!washToFeed.spoken.some(s=>s.startsWith('好好吃')),'cancelled washing release cannot feed');washToFeed.begin();washToFeed.food[1].onpointerup(washToFeed.event(140,140));assert.equal(washToFeed.effect.textContent,'💛','new intentional food drag works after cancelled washing');assert.equal(washToFeed.spoken.filter(s=>s.startsWith('好好吃')).length,1);
const hugToFeed=fixture();hugToFeed.modes[2].click();hugToFeed.baby.onpointerdown(hugToFeed.event(150,150));hugToFeed.modes[0].click();hugToFeed.baby.onpointerup(hugToFeed.event(150,150));hugToFeed.baby.click();assert(!hugToFeed.spoken.some(s=>s.startsWith('好好吃')),'cancelled hug release cannot feed after changing activity');assert(!hugToFeed.baby.classList.contains('pretend-hugging'));hugToFeed.begin();hugToFeed.food[1].onpointerup(hugToFeed.event(140,140));assert.equal(hugToFeed.effect.textContent,'💛','new intentional food drag works after cancelled hug');assert.equal(hugToFeed.spoken.filter(s=>s.startsWith('好好吃')).length,1,'new drag feeds exactly once');
const multiWash=fixture();multiWash.modes[1].click();multiWash.baby.onpointerdown(multiWash.event(110,150,1));multiWash.baby.onpointerdown(multiWash.event(110,150,2));multiWash.baby.onpointermove(multiWash.event(195,150,2));assert.equal(multiWash.effect.textContent,'🫧','second finger cannot replace active wash');multiWash.baby.onpointermove(multiWash.event(195,150,1));assert(!multiWash.baby.classList.contains('bath-clean'),'long stroke waits for release');multiWash.baby.onpointerup(multiWash.event(195,150,1));assert(multiWash.baby.classList.contains('bath-clean'),'first finger retains ownership');assert.equal(multiWash.baby.hasPointerCapture(1),false);assert.equal(multiWash.baby.hasPointerCapture(2),false);
const longCancel=fixture();
longCancel.modes[1].click();
const longFoam=mockFoam([130,150,175]);
longCancel.baby.querySelectorAll=()=>longFoam;
longCancel.baby.onpointerdown(longCancel.event(110,150));
longCancel.baby.onpointermove(longCancel.event(195,150));
assert(longFoam.every(bubble=>bubble.classList.contains('popped')));
assert(!longCancel.baby.classList.contains('bath-clean'));
longCancel.baby.onpointercancel(longCancel.event(195,150));
assert(longFoam.every(bubble=>!bubble.classList.contains('popped')),'a cancelled long stroke restores all uncommitted foam');
assert(!longCancel.window.YanClassicShared.state.pretendSession.washed,'an interrupted gesture does not complete bathing');
longCancel.baby.onpointerdown(longCancel.event(110,150));
longCancel.baby.onpointermove(longCancel.event(195,150));
assert(longCancel.baby.classList.contains('bath-ready'));
longCancel.listeners.pointermove({...longCancel.event(230,150),target:longCancel.screen});
assert(!longCancel.baby.classList.contains('bath-ready'),'moving outside removes the check');
longCancel.listeners.pointerup({...longCancel.event(230,150),target:longCancel.screen});
longCancel.baby.click();
assert(longFoam.every(bubble=>!bubble.classList.contains('popped')),'releasing outside restores the current stroke');
assert(!longCancel.baby.classList.contains('bath-clean'),'releasing outside cannot finish');
for(const action of ['mode','blur','visibilitychange','stop']){
 const f=fixture();f.modes[1].click();f.baby.onpointerdown(f.event(110,150));
 if(action==='mode')f.modes[0].click();else if(action==='stop')f.window.YanPretendPlay.stop();else if(action==='visibilitychange'){f.document.hidden=true;f.listeners.visibilitychange()}else f.listeners.blur();
 f.baby.onpointermove(f.event(195,150));f.baby.onpointerup(f.event(195,150));f.baby.click();
 assert(!f.spoken.some(s=>s.startsWith('搓搓洗洗')||s.startsWith('好好吃')),action+' blocks late washing/click');
}

const guided=fixture();
const beforeGuide=JSON.stringify(guided.window.YanClassicShared.state.pretendSession);
let returned=false;
guided.window.YanPretendPlay.start(()=>{returned=true});
assert.equal(guided.spoken.at(-1),'點點小碗。');
guided.baby.click();
assert(guided.modes[0].classList.contains('care-next'),'tapping the doll before choosing an activity does not advance');
guided.modes[3].click();
assert.equal(guided.spoken.at(-1),'把星星被子拉向小兔。');
assert.equal(guided.map['.follow-picture'].textContent,'🐰 ← ⭐');
const guidedBlanket=guided.map['.pretend-blanket'];
guidedBlanket.contains=target=>target===guidedBlanket;
const beginTuck=()=>{
 guided.baby.onpointerdown({...guided.event(170,150),target:guidedBlanket});
 guided.baby.onpointermove(guided.event(140,150));
 assert.equal(guided.map['.follow-cue strong'].textContent,'放手，幫小兔蓋被子。');
 assert(!guided.modes[3].classList.contains('care-done'));
};
beginTuck();
guided.map['#pretend-voice'].click();
assert.equal(guided.spoken.at(-1),'放手，幫小兔蓋被子。');
const releaseVoice=guided.window.YanSpeech.id;
guided.listeners.resize();
assert(guided.cancelled.includes(releaseVoice),'an interrupted pull cancels the replayed release cue');
guided.baby.onpointerup(guided.event(140,150));
assert.equal(guided.map['.follow-cue strong'].textContent,'把星星被子拉向小兔。');
assert(!guided.modes[3].classList.contains('care-done'));
beginTuck();
guided.baby.onpointerup(guided.event(140,150));
assert(guided.modes[3].classList.contains('care-done'),'putting the doll to bed first is supported');
assert.equal(guided.map['.follow-cue strong'].textContent,'被子蓋好了，晚安。');
assert(guided.modes[0].classList.contains('care-next'),'the next suggestion lights up while the bunny reacts');
guided.runTimers();
assert.equal(guided.spoken.at(-1),'被子蓋好了，晚安。點右邊的箭頭。','the next prompt waits for an activity to be chosen');
guided.map['#pretend-voice'].click();
assert.equal(guided.spoken.at(-1),'被子蓋好了，晚安。點右邊的箭頭。','replay reads the reaction without advancing');
guided.baby.click();
assert(guided.screen.classList.contains('is-asleep'),'extra tap during the next prompt does not undo the completed step');
assert.equal(JSON.stringify(guided.window.YanClassicShared.state.pretendSession),beforeGuide,'guided play leaves free play progress intact');
guided.map['#pretend-home'].click();
assert(returned);
const reopenGuide=()=>guided.window.YanPretendPlay.start(()=>{});
const beforeRestoreSleep=guided.spoken.length;
reopenGuide();
assert(guided.screen.classList.contains('is-asleep'),'sleeping room resumes');
assert(guided.modes[3].classList.contains('care-done'),'completed activities survive returning to the library');
assert.equal(guided.spoken.length,beforeRestoreSleep,'restoring a reaction is silent');
assert.equal(guided.map['.follow-cue strong'].textContent,'被子蓋好了，晚安。');
assert.equal(guided.map['#pretend-forward'].hidden,false,'returning retains the next activity arrow');
guided.map['#pretend-forward'].click();
assert.equal(guided.spoken.at(-1),'挑一樣食物。','feeding opens on the food choice');
assert(guided.food.every(food=>food.getAttribute('aria-pressed')==='false'));
guided.baby.click();
assert(!guided.modes[0].classList.contains('care-done'),'early tap cannot feed a default food');
guided.map['#pretend-home'].click();
reopenGuide();
assert.equal(guided.spoken.at(-1),'挑一樣食物。','an unfinished choice stays open after returning');
guided.food[1].click();
assert.equal(guided.spoken.at(-1),'把草莓送到小兔嘴邊。');
guided.map['#pretend-home'].click();
reopenGuide();
assert.equal(guided.spoken.at(-1),'把草莓送到小兔嘴邊。','the current action prompt resumes');
assert.equal(guided.food[1].getAttribute('aria-pressed'),'true','the selected food is still ready');
delete guided.window.YanClassicShared.state.pretendGuideSession.foodChosen;
reopenGuide();
assert.equal(guided.spoken.at(-1),'把草莓送到小兔嘴邊。','older in-progress saves preserve the selected food');
const feedingCue=()=>guided.map['.follow-cue strong'].textContent;
guided.begin();
assert.equal(feedingCue(),'在小兔嘴邊放手。');
assert(guided.map['.follow-picture'].textContent.includes('🍓'),'release shows the held food');
guided.map['#pretend-voice'].click();
assert.equal(guided.spoken.at(-1),'在小兔嘴邊放手。','speaker reads the feeding release cue');
const feedingReleaseId=guided.window.YanSpeech.id;
guided.food[1].onpointermove(guided.event(290,150));
assert.equal(feedingCue(),'把草莓送到小兔嘴邊。');
assert(guided.cancelled.includes(feedingReleaseId),'moving away cancels the release prompt');
guided.food[1].onpointerup(guided.event(290,150));
assert(!guided.modes[0].classList.contains('care-done'),'missing the face does not feed');
guided.begin();
guided.listeners.resize();
assert.equal(feedingCue(),'把草莓送到小兔嘴邊。','resizing restores the current food cue');
guided.food[1].onpointerup(guided.event(140,140));
assert(!guided.modes[0].classList.contains('care-done'),'late release after resizing cannot feed');
guided.baby.click();
assert(guided.food.every(food=>food.disabled),'finished meal tray has no active targets');
assert.equal(guided.window.YanClassicShared.state.pretendGuideSession.reaction,'feed');
guided.modes[1].click();
const guidedFoam=mockFoam([118,155,185]);
guided.baby.querySelectorAll=()=>guidedFoam;
const bathCue=()=>guided.map['.follow-cue strong'].textContent;
assert.equal(bathCue(),'用手幫小兔搓泡泡。');
const beginGuidedScrub=()=>{
 guided.baby.onpointerdown(guided.event(108,150));
 guided.baby.onpointermove(guided.event(194,150));
 assert.equal(bathCue(),'在浴缸上放手。');
 assert(!guided.modes[1].classList.contains('care-done'),'bubble stroke waits for release');
};
beginGuidedScrub();
guided.map['#pretend-voice'].click();
assert.equal(guided.spoken.at(-1),'在浴缸上放手。','speaker reads the current bathing step');
guided.baby.onpointermove(guided.event(210,150));
assert.equal(bathCue(),'用手幫小兔搓泡泡。','leaving the tub removes the release cue');
guided.baby.onpointerup(guided.event(210,150));
assert(!guided.modes[1].classList.contains('care-done'),'release outside cannot finish');
assert(guidedFoam.every(bubble=>!bubble.classList.contains('popped')));
beginGuidedScrub();
guided.baby.onpointerup(guided.event(194,150));
assert(guided.modes[1].classList.contains('care-done'),'release finishes the bath');
guided.modes[2].click();
guided.runTimers();
const hugCue=()=>guided.map['.follow-cue strong'].textContent;
guided.baby.getBoundingClientRect=()=>({left:80,right:220,top:80,bottom:220});
guided.baby.onpointerdown(guided.event(82,150));
guided.baby.onpointerup(guided.event(82,150));
guided.baby.click();
assert.equal(hugCue(),'按住小兔抱抱。','a room tap cannot start a hug');
guided.baby.onpointerdown(guided.event(150,150));
assert.equal(hugCue(),'小兔抱住了，放開手。');
assert(!guided.modes[2].classList.contains('care-done'),'holding the bunny has not completed the hug');
guided.map['#pretend-voice'].click();
assert.equal(guided.spoken.at(-1),'小兔抱住了，放開手。');
const hugVoice=guided.window.YanSpeech.id;
guided.baby.onpointermove(guided.event(82,150));
assert(guided.cancelled.includes(hugVoice),'moving off the bunny cancels the release cue');
assert.equal(hugCue(),'按住小兔抱抱。');
guided.baby.onpointermove(guided.event(150,150));
assert.equal(hugCue(),'小兔抱住了，放開手。','the same hug can resume on reentry');
guided.baby.onpointerup(guided.event(150,150));
assert.equal(hugCue(),'抱緊緊！小兔好開心。');
const beforeExit=guided.spoken.length;
guided.map['#pretend-home'].click();
guided.runTimers();
assert.equal(guided.spoken.length,beforeExit,'leaving during the bunny reaction cannot play a late hint');
reopenGuide();
assert.equal(guided.spoken.length,beforeExit,'returning to the completed guide does not replay the hug');
assert(guided.baby.classList.contains('pretend-hug-restored'),'the completed hug returns as a still picture');
assert.equal(hugCue(),'抱緊緊！小兔好開心。');
assert.equal(guided.map['#pretend-again'].hidden,false,'completed guides retain replay');
guided.map['#pretend-voice'].click();
assert.equal(guided.spoken.at(-1),'抱緊緊！小兔好開心。');
delete guided.window.YanClassicShared.state.pretendGuideSession.reaction;
reopenGuide();
assert.equal(guided.spoken.at(-1),'小兔好開心，謝謝你！','older completion saves still resume');
guided.map['#pretend-again'].click();
assert(!guided.modes.some(mode=>mode.classList.contains('care-done')),'Replay deliberately starts a fresh guide');
const guideState=guided.window.YanClassicShared.state;
guideState.pretendGuideSession={...guideState.pretendGuideSession,done:['bogus']};
reopenGuide();
assert.equal(guided.spoken.at(-1),'點點小碗。','an invalid checkpoint starts a fresh guide');
assert.equal(JSON.stringify(guideState.pretendSession),beforeGuide);
console.log('Care guide: save, current action restore, completion restore, replay, and free mode isolation passed.');
const nextCare=fixture();
nextCare.window.YanPretendPlay.start(()=>{});
nextCare.modes[2].click();
nextCare.baby.onpointerdown(nextCare.event(150,150));
nextCare.runTimers();
assert.equal(nextCare.spoken.at(-1),'小兔抱住了，放開手。','staying in a hug speaks the release cue');
const heldCue=nextCare.window.YanSpeech.id;
nextCare.baby.onpointerup(nextCare.event(150,150));
assert(nextCare.cancelled.includes(heldCue),'releasing cancels the old cue');
assert.equal(nextCare.map['#pretend-forward'].hidden,false);
assert.equal(nextCare.map['#pretend-forward'].getAttribute('aria-label'),'接著餵飯');
nextCare.map['#pretend-forward'].click();
assert.equal(nextCare.spoken.at(-1),'挑一樣食物。','the child controls when the next action begins');
assert.equal(nextCare.map['#pretend-forward'].hidden,true);
assert.equal(nextCare.window.YanClassicShared.state.pretendGuideSession.reaction,null,'opening the next activity clears the previous reaction');

const directCare=fixture();
directCare.window.YanPretendPlay.start(()=>{});
directCare.modes[0].click();
const directCue=()=>directCare.map['.follow-cue strong'].textContent;
assert.equal(directCue(),'挑一樣食物。');
directCare.food[1].onpointerdown(directCare.event(10,10));
directCare.food[1].onpointermove(directCare.event(36,66));
assert.equal(directCue(),'把草莓送到小兔嘴邊。','a direct drag shows the food actually held before it reaches the target');
assert.equal(directCare.map['.follow-picture'].textContent,'🍓 → 🐰');
assert.equal(directCare.screen.classList.contains('pretend-choose-food'),false);
directCare.map['#pretend-voice'].click();
const carryingVoice=directCare.window.YanSpeech.id;
directCare.listeners.resize();
assert(directCare.cancelled.includes(carryingVoice),'rotating cancels the old carry cue');
assert.equal(directCue(),'挑一樣食物。','cancelling a direct drag restores the food choice');
assert(directCare.screen.classList.contains('pretend-choose-food'));
directCare.food[1].onpointerup(directCare.event(140,140));
assert(!directCare.modes[0].classList.contains('care-done'),'a late release still cannot feed');
directCare.begin();
assert.equal(directCue(),'在小兔嘴邊放手。');
directCare.runTimers();
assert.equal(directCare.spoken.at(-1),'在小兔嘴邊放手。','holding food at the target plays the release cue');
const directReleaseVoice=directCare.window.YanSpeech.id;
directCare.food[1].onpointerup(directCare.event(140,140));
assert.equal(directCue(),'好好吃，謝謝你！','a new direct drag feeds normally');

assert(directCare.cancelled.includes(directReleaseVoice),'feeding cancels the release cue before the success response');

const switchedCare=fixture();
switchedCare.window.YanPretendPlay.start(()=>{});
switchedCare.modes[0].click();
switchedCare.begin();
assert.equal(switchedCare.map['.follow-cue strong'].textContent,'在小兔嘴邊放手。');
switchedCare.modes[1].click();
const bathPrompt=switchedCare.map['.follow-cue strong'].textContent;
const speechCount=switchedCare.spoken.length;
switchedCare.runTimers();
switchedCare.food[1].onpointerup(switchedCare.event(140,140));
assert.equal(switchedCare.spoken.length,speechCount,'switching activities cancels a pending feeding release cue');
assert.equal(switchedCare.spoken.at(-1),bathPrompt);
assert(!switchedCare.modes[0].classList.contains('care-done'),'late release cannot feed during bath');

const hiddenCare=fixture();
hiddenCare.window.YanPretendPlay.start(()=>{});
const beforeBackground=hiddenCare.spoken.length;
hiddenCare.document.hidden=true;
hiddenCare.listeners.visibilitychange();
hiddenCare.modes[1].click();
const backgroundCue=hiddenCare.map['.follow-cue strong'].textContent;
assert.equal(hiddenCare.spoken.length,beforeBackground,'an action arriving in the background cannot start narration');
hiddenCare.document.hidden=false;
hiddenCare.map['#pretend-voice'].click();
assert.equal(hiddenCare.spoken.at(-1),backgroundCue,'the current cue can be replayed on return');
