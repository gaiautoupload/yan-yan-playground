const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
function fixture({voice=true,canSpeak=true,practice=false,savedProgress=0}={}){
 let next=0;const jobs=new Map(),nodes=new Map(),events={},spoken=[];let cue,cancelled=0,speechCancelled=0;
 const node=id=>{
  if(!nodes.has(id)){
   const classes=new Set();
   nodes.set(id,{style:{},classList:{
    toggle:(name,on)=>on?classes.add(name):classes.delete(name),contains:name=>classes.has(name)
   },textContent:'',setAttribute(k,v){this[k]=v},addEventListener(k,fn){this[k]=fn},setPointerCapture(){}});
  }
  return nodes.get(id);
 };
 const app={querySelector:node};
 const state={woodLevel:1,voice,woodPractice:practice};
 if(savedProgress)state.woodCheckpoint={level:1,progress:savedProgress,misses:0};
 const audio={unlock(){},play(){},canSpeak:()=>canSpeak,voice:text=>spoken.push(text),cancelTimed(){cancelled++},speakTimed(text,finish,ms,start){cue={text,finish,start}}};
 const register=(target)=>(name,fn,options={})=>{(events[target+name]??=[]).push({fn,signal:options.signal})};
 const document={hidden:false,addEventListener:register('document')};
 const window={addEventListener:register('window'),YanClassicShared:{app,state,persist(){},say(){},fx(){},vib(){},bg:()=>'',renderHome(){}},YanClassicAudio:audio,YanSpeech:{cancel(){speechCancelled++}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../classics.js'),'utf8'),{window,document,AbortController,Date,setTimeout(fn){jobs.set(++next,fn);return next},clearTimeout(id){jobs.delete(id)}});
 window.YanClassics.wood();
 return {node,state,document,window,spoken,get cue(){return cue},get cancelled(){return cancelled},get speechCancelled(){return speechCancelled},emit(target,name){for(const x of events[target+name]||[])if(!x.signal?.aborted)x.fn()},run(){const batch=[...jobs];jobs.clear();for(const [,fn]of batch)fn()}};
}
for(const action of ['hidden','blur','resize']){
 const t=fixture();t.cue.finish();t.run();t.cue.start();
 t.node('#wood-hold').pointerdown({preventDefault(){},pointerId:1,button:0});
 const progress=parseFloat(t.node('#wood-progress').style.width),old=t.cue;
 if(action==='hidden'){t.document.hidden=true;t.emit('document','visibilitychange')}else t.emit('window',action);
 assert.equal(t.node('#wood-pause')['aria-label'],'繼續遊戲',action+' pauses automatically');
 assert(!t.node('#wood-kid').classList.contains('walking'),action+' stops the walking animation');
 old.finish();t.run();assert.equal(t.state.woodCheckpoint.progress,progress,action+' preserves progress');
 assert(!t.node('#wood-status').textContent.includes('再試'),action+' does not penalize');
 t.document.hidden=false;t.emit('document','visibilitychange');assert.equal(t.node('#wood-pause')['aria-label'],'繼續遊戲','return does not auto-resume');
 t.node('#wood-pause').onclick();t.run();t.cue.start();assert.equal(t.node('#wood-signal').className,'wood-signal green','explicit resume starts a new cue');
 t.window.YanClassics.clean();const count=t.cancelled;t.emit('window','blur');t.emit('window','resize');t.document.hidden=true;t.emit('document','visibilitychange');assert.equal(t.cancelled,count,'leaving removes background and resize listeners');
}
for(const action of ['hidden','resize'])for(const phase of ['intro','loading','red']){
 const t=fixture();
 if(phase!=='intro'){t.cue.finish();t.run()}
 if(phase==='red'){t.cue.start();t.cue.finish();t.run();assert.equal(t.node('#wood-signal').className,'wood-signal red')}
 const old=t.cue;if(action==='hidden'){t.document.hidden=true;t.emit('document','visibilitychange')}else t.emit('window','resize');const count=t.cancelled;
 t.emit('window','blur');t.emit('document','visibilitychange');assert.equal(t.cancelled,count,phase+' repeated background events do not cancel twice');
 old.start?.();old.finish();t.run();
 assert.equal(t.node('#wood-signal').className,'wood-signal paused',phase+' stale cue cannot resume');
 assert.equal(t.state.woodCheckpoint,null,phase+' at zero progress keeps checkpoint empty');
 assert(!t.node('#wood-status').textContent.includes('再試'),phase+' background cannot add a retry');
}
console.log('Woodman background: intro/loading/green/red pause, repeated events, preserved progress, stale cue, explicit resume and listener cleanup passed.');

const game = fixture();
assert.equal(game.cue.text,'綠燈按住，紅燈放開。');
game.cue.finish();
game.run();
assert.equal(game.cue.text,'一、二、三！','the green-light countdown contains only the count');
assert.equal(game.node('#wood-signal').className,'wood-signal loading','green waits until countdown audio starts');
game.cue.start();
const button = game.node('#wood-hold');
const walking = () => {
 const on = button.classList.contains('walking');
 assert.equal(game.node('#wood-kid').classList.contains('walking'), on, 'the hold cue and walking animation agree');
 return on;
};
const progress = () => parseFloat(game.node('#wood-progress').style.width);
const pointer = (pointerId, button = 0) => ({ pointerId, button, preventDefault() {} });
button.pointerdown(pointer(1, 2));
assert.equal(progress(), 0, 'secondary mouse button does not move');
assert.equal(walking(), false);
button.pointerdown(pointer(1));
const firstStep = progress();
assert(firstStep > 0, 'primary pointer takes the first step');
assert.equal(walking(), true);
button.pointerdown(pointer(2));
assert.equal(progress(), firstStep, 'a second finger does not add a step');
button.pointerup(pointer(2));
game.run();
assert(progress() > firstStep, 'releasing the second finger keeps the first finger moving');
assert.equal(walking(), true);
button.pointerup(pointer(1));
const stopped = progress();
game.run();
assert.equal(progress(), stopped, 'releasing the controlling finger stops the child');
assert.equal(walking(), false);
button.keydown({ key: ' ', preventDefault() {} });
assert.equal(walking(), true, 'keyboard holds use the same walking feedback');
const keyStep = progress();
button.keyup({ key: 'Enter' });
game.run();
assert(progress() > keyStep, 'an unrelated key release does not stop a keyboard hold');
button.blur();
const blurred = progress();
game.run();
assert.equal(progress(), blurred, 'leaving the button releases a keyboard hold');
assert.equal(walking(), false);
console.log('Woodman input: only the controlling finger or key can continue and stop a hold.');

for (const releasedPointer of [1, 2]) {
 const game = fixture();
 game.cue.finish();
 game.run();
 game.cue.start();
 const button = game.node('#wood-hold');
 button.pointerdown(pointer(1));
 game.cue.finish();
 game.run();
 assert.equal(game.node('#wood-signal').className, 'wood-signal red');
 assert.equal(game.spoken.at(-1),'木頭人！放開手！','the stop cue is requested at the red light');
 assert(button.classList.contains('release-needed'),'a held finger shows the lift cue');
 assert(!button.classList.contains('walking'),'red stops the walking cue even while the controlling pointer is held');
 assert(!game.node('#wood-kid').classList.contains('walking'),'red freezes the character immediately');
 button.pointerup(pointer(releasedPointer));
 assert.equal(button.classList.contains('released'),releasedPointer===1,
  'only a deliberate release of the controlling finger displays a check');
 assert.equal(button.classList.contains('release-needed'),releasedPointer===2);
 if(releasedPointer===1){
  assert.equal(game.spoken.at(-1),'停住了！','a confirmed release replaces the earlier stop instruction');
  assert.equal(game.node('#wood-words').textContent,'✋ ✓','the large picture confirms the release');
  assert(game.node('#wood-signal').textContent.includes('🔴'),'the signal remains red during confirmation');
  game.node('#classic-speak').onclick();
  assert.equal(game.spoken.at(-1),'停住了！','replay confirms a release');
 }
 game.run();
 assert.equal(game.node('#wood-status').textContent.includes('再試'), releasedPointer === 2,
  'the red-light grace period checks whether the controlling finger was released');
}
const practiceGame=fixture({practice:true,savedProgress:10});
practiceGame.cue.finish();practiceGame.run();practiceGame.cue.start();
const practiceButton=practiceGame.node('#wood-hold');
practiceButton.pointerdown(pointer(1));
practiceGame.cue.finish();practiceGame.run();
const practiceProgress=practiceGame.node('#wood-progress').style.width;
practiceGame.run();
assert.equal(practiceGame.node('#wood-progress').style.width,practiceProgress,'holding through red keeps progress in practice');
assert.equal(practiceGame.spoken.at(-1),'等綠燈，再按住。');
assert(!practiceGame.node('#wood-status').textContent.includes('再試'));
practiceButton.pointerup(pointer(1));
assert(!practiceButton.classList.contains('released'),'an overdue release cannot show the check');

const warmup=fixture({practice:true});
const warmupButton=warmup.node('#wood-hold');
warmup.cue.finish();
for(let i=0;i<40;i++)warmup.run();
assert.equal(warmup.spoken.at(-1),'綠燈亮了，按住小手。');
assert.equal(warmup.node('#wood-signal').className,'wood-signal green','the first green waits for the child');
warmupButton.pointerdown(pointer(1));
warmup.run();
warmupButton.pointerup(pointer(1));
for(let i=0;i<12;i++)warmup.run();
assert.equal(warmup.node('#wood-signal').className,'wood-signal green','quick release does not end practice');
function warmupHold(){
 warmupButton.pointerdown(pointer(1));
 for(let i=0;i<7;i++)warmup.run();
 assert.equal(warmup.node('#wood-signal').className,'wood-signal red');
}
warmupHold();
const warmupProgress=warmup.node('#wood-progress').style.width;
for(let i=0;i<45;i++)warmup.run();
assert.equal(warmup.node('#wood-signal').className,'wood-signal red','practice red waits for release');
assert.equal(warmup.node('#wood-progress').style.width,warmupProgress,'red keeps all progress');
warmupButton.pointercancel(pointer(1));
warmup.run();
assert(!warmupButton.classList.contains('released'),'cancelling a gesture does not count as release');
warmupHold();
warmupButton.pointerup(pointer(2));
assert(warmupButton.classList.contains('release-needed'),'a second finger cannot complete the lesson');
warmupButton.pointerup(pointer(1));
assert(warmupButton.classList.contains('released'),'deliberate release shows a check');
warmup.run();
assert.equal(warmup.cue.text,'一、二、三！','one successful release starts the regular countdown');
warmup.cue.start();
assert.equal(warmup.node('#wood-signal').className,'wood-signal green');
console.log('Woodman warmup: waiting for a hold, early release, canceled input, and confirmed release passed.');
for (const settings of [{voice:false},{canSpeak:false}]) {
 const game=fixture(settings);
 const cuePicture=()=>game.node('#wood-words').textContent;
 assert.equal(cuePicture(),'⏳','waiting is shown as a picture with or without audio');
 assert(!game.node('#wood-signal').textContent.includes('聽口令'),'silent prompt does not require listening');
 game.cue.finish();
 game.run();
 game.cue.start();
 assert.equal(cuePicture(),'👟 ➜ 🏠','green cue still shows how to move');
 game.cue.finish();
 game.run();
 assert.equal(cuePicture(),'✋ 🧊','red cue still shows how to stop');
 assert(!game.node('#wood-hold').classList.contains('release-needed'),'idle fingers already stay off the control');
 assert.equal(game.node('#wood-hold').textContent,'等綠燈');
}
console.log('Woodman picture cues: wait, go and stop stay visible when muted or speech is unavailable.');

const reenable = fixture({voice:false});
reenable.cue.finish();
reenable.run();
const originalCue = reenable.cue;
originalCue.start();
const speaker = reenable.node('#classic-speak');
const readProgress = () => parseFloat(reenable.node('#wood-progress').style.width);
reenable.node('#wood-hold').pointerdown(pointer(1));
const beforeReenable = readProgress();
speaker.onclick();
assert.equal(reenable.state.voice,true);
assert.equal(speaker.disabled,true);
assert.equal(reenable.cue,originalCue,'turning on voice does not restart the cue');
assert.equal(reenable.node('#wood-signal').className,'wood-signal green');
reenable.run();
assert(readProgress()>beforeReenable,'turning on voice does not release the controlling finger');
reenable.node('#wood-hold').pointerup(pointer(1));
originalCue.finish();
reenable.run();
assert.equal(reenable.node('#wood-signal').className,'wood-signal red');
assert.equal(speaker.disabled,false);
speaker.onclick();
assert.equal(reenable.spoken.at(-1),'木頭人！先別動。');
assert.equal(reenable.node('#wood-signal').className,'wood-signal red');
console.log('Woodman speaker: enabling voice preserves the green cue and a red replay stays red.');

const resumeGame=fixture({savedProgress:15});
const resumeButton=resumeGame.node('#wood-hold');
resumeGame.cue.finish();
resumeGame.cue.start();
resumeButton.pointerdown(pointer(1));
resumeGame.node('#wood-pause').onclick();
const savedDistance=resumeGame.node('#wood-progress').style.width;
assert.equal(resumeButton.disabled,false,'the big button is available when paused');
assert(resumeButton.classList.contains('wood-resume'));
assert.equal(resumeButton['aria-label'],'繼續木頭人');
assert.equal(resumeGame.node('#wood-words').textContent,'▶️ ➜ 🚦');
resumeGame.node('#classic-speak').onclick();
assert.equal(resumeGame.spoken.at(-1),'點三角形，繼續玩。');
resumeButton.keydown({key:'Enter',preventDefault(){assert.fail('paused button allows its native keyboard click')}});
resumeButton.pointerdown({button:0,pointerId:2,preventDefault(){assert.fail('paused button allows a tap')}});
const cancelledBeforeResume=resumeGame.speechCancelled;
resumeButton.onclick();
assert.equal(resumeGame.speechCancelled,cancelledBeforeResume+1,'resuming cancels the pause hint');
assert.equal(resumeButton.disabled,true,'the ready light waits before accepting movement');
resumeButton.onclick();
assert.equal(resumeGame.speechCancelled,cancelledBeforeResume+1,'repeated clicks cannot restart a live round');
resumeButton.pointerup(pointer(1));
resumeGame.run();
resumeGame.cue.start();
resumeGame.run();
assert.equal(resumeGame.node('#wood-progress').style.width,savedDistance,'resume and stale release do not move the player');
assert(!resumeButton.classList.contains('wood-resume'));
resumeButton.pointerdown(pointer(3));
assert(resumeButton.classList.contains('walking'),'a new hold moves on green');
console.log('Woodman large resume button: picture, native tap and keyboard, cancellation, and fresh green hold passed.');
