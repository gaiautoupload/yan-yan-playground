const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function restore(opened){
 const said=[],effects=[],nodes=new Map(),timers=new Map();
 let nextTimer=0;
 const document={hidden:false};
 const node=key=>{
  if(!nodes.has(key)){
   const classes=new Set(),attributes=new Map();
   nodes.set(key,{isConnected:true,hidden:false,dataset:{},classList:{
    toggle(name,enabled){if(enabled)classes.add(name);else classes.delete(name)},
    add:name=>classes.add(name),remove:name=>classes.delete(name),contains:name=>classes.has(name)
   },reset(){classes.clear();attributes.clear();this.hidden=key==='#seek-again';this.textContent='';this.innerHTML=''},
   setAttribute:(name,value)=>attributes.set(name,value),getAttribute:name=>attributes.get(name),querySelector:k=>node(key+k),focus(){}});
  }
  return nodes.get(key);
 };
 const spots=Array.from({length:4},(_,i)=>Object.assign(node('spot'+i),{dataset:{spot:String(i)}}));
 const friends=Array.from({length:3},(_,i)=>Object.assign(node('friend'+i),{dataset:{friend:String(i)}}));
 const screen=node('screen');
 screen.querySelector=k=>{
  if(k==='.seek-peek')return spots.find(spot=>spot.classList.contains('seek-peek'));
  if(k==='.seek-new')return spots.find(spot=>spot.classList.contains('seek-new'));
  const spot=k.match(/^\[data-spot="(\d)"\]$/),friend=k.match(/^\[data-friend="(\d)"\]$/);
  return spot?spots[+spot[1]]:friend?friends[+friend[1]]:node(k);
 };
 screen.querySelectorAll=k=>k==='[data-friend]'?friends:spots;
 const window={YanSpeech:{cancel(){}},YanClassicAudio:{unlock(){},play:x=>effects.push(x)},YanClassicShared:{state:{hideSeekSession:{version:1,deck:[2,-1,0,1],opened}},persist(){},say:x=>said.push(x),app:{querySelector:()=>screen},renderHome(){}}};
 Object.defineProperty(window.YanClassicShared.app,'innerHTML',{
  get(){return this.markup},
  set(html){this.markup=html;for(const element of nodes.values())element.reset();node('#seek-again').hidden=true}
 });
 const runTimers=()=>{for(const [id,callback] of timers){timers.delete(id);callback()}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../hide-seek.js'),'utf8'),{
  window,document,setTimeout:callback=>{timers.set(++nextTimer,callback);return nextTimer},clearTimeout:id=>timers.delete(id)
 });window.YanHideSeek.start();
 return {said,effects,node,spots,friends,window,document,runTimers};
}
const targets=round=>round.friends.map(friend=>friend.classList.contains('seek-target'));
const complete=restore([0,2,3]);
assert.equal(complete.said.length,1,'restoration speaks once, not every old discovery');
assert(complete.said[0].includes('猴子和轉圈圈'),'completed resume identifies the picture replay control');
assert.deepEqual(complete.effects,[],'restoring completion does not replay celebration sounds');
assert(complete.spots.every(spot=>!spot.classList.contains('seek-new')),'restored friends are already visible without replaying the reveal animation');
assert.equal(complete.node('#seek-again').hidden,false);
assert.deepEqual(targets(complete),[false,false,false],'completed rounds have no active ear reference');
const partial=restore([2]);assert.equal(partial.said.length,1);assert(partial.said[0].includes('小貓咪')&&partial.said[0].includes('尖耳朵'),'partial resume points to the next animal and matching ears');
assert.deepEqual(targets(partial),[false,true,false],'the restored target supplies the visible reference');
assert.equal(partial.friends[1].getAttribute('aria-label'),'現在找小貓咪，尖耳朵');
console.log('Hide-and-seek resume voice: picture replay guidance, single prompt, silent restore and next-animal clue passed.');
const free=restore([]);
const html=free.window.YanClassicShared.app.innerHTML;
for (const [animal,spot] of [[0,2],[1,3],[2,0]]) {
 assert.match(html,new RegExp('data-friend="'+animal+'"[^<]+<span[^<]+</span><span class="seek-ear-example seek-ears ears-'+animal+'"'));
 assert.match(html,new RegExp('data-spot="'+spot+'"[^<]+<span class="seek-clue seek-ears ears-'+animal+'"'));
}
assert.deepEqual(targets(free),[true,false,false]);
free.node('#seek-hint').onclick();
assert.deepEqual(free.spots.map(spot=>spot.classList.contains('seek-peek')),[false,false,true,false],'help highlights only the rabbit hiding place');
free.spots[3].onclick(); // Cat before the requested rabbit still counts.
assert(free.spots[3].classList.contains('seek-new'),'the newly found friend starts the reveal animation');
assert(!free.spots.some(spot=>spot.classList.contains('seek-peek')),'finding a different friend clears the previous pointing hand');
assert(free.said.at(-1).includes('小兔子')&&free.said.at(-1).includes('長耳朵'));
assert.deepEqual(targets(free),[true,false,false],'an early cat discovery leaves the rabbit reference visible');
assert.deepEqual(Array.from(free.window.YanClassicShared.state.hideSeekSession.opened),[3]);
free.node('#seek-hint').onclick();assert(free.said.at(-1).includes('小兔子躲在花叢後面'));
free.spots[2].onclick();assert(free.said.at(-1).includes('小狗狗')&&free.said.at(-1).includes('垂耳朵'),'guidance skips the already found cat');
assert.deepEqual(targets(free),[false,false,true],'the reference advances to the dog');
free.node('#seek-hint').onclick();assert(free.said.at(-1).includes('小狗狗躲在大樹後面'));
free.spots[0].onclick();assert.equal(free.node('#seek-again').hidden,false,'three friends complete without requiring the butterfly');
assert.deepEqual(targets(free),[false,false,false]);
free.spots[1].onclick();assert(free.said.at(-1).includes('猴子和轉圈圈'),'optional butterfly preserves picture replay guidance');
const wins=free.effects.filter(x=>x==='win').length;free.spots[0].onclick();assert.equal(free.effects.filter(x=>x==='win').length,wins,'repeated discoveries do not celebrate twice');
console.log('Hide-and-seek free order: early cat counts, hints follow remaining friends, optional butterfly preserves completion.');

const guided=restore([]);
const {state}=guided.window.YanClassicShared;
state.hideSeekGuideSession={version:1,deck:[2,-1,0,1],opened:[]};
let returned=false;
guided.window.YanHideSeek.start(false,()=>{returned=true});
guided.node('#seek-again').hidden=true;
assert.equal(guided.said.at(-1),'找露出長耳朵的小兔子。');
guided.spots[1].onclick();
assert(guided.spots[1].classList.contains('seek-checked'),'a missed spot shows the look marker');
assert.equal(guided.said.at(-1),'找一樣的耳朵。');
assert.equal(guided.node('#seek-hint').textContent,'👆','the next hint offers to point');
assert.match(guided.node('.follow-picture').innerHTML,/^<span[^>]+seek-cue-ears seek-ears ears-0/,'comparison shows the target silhouette by itself');
const firstMissVoiceCount=guided.said.length;
guided.spots[3].onclick();
assert(!guided.spots[1].classList.contains('seek-checked')&&guided.spots[3].classList.contains('seek-checked'),'the marker moves to the last checked spot');
assert.equal(guided.said.length,firstMissVoiceCount,'repeated misses do not restart the voice');
guided.node('#seek-voice').onclick();
assert.equal(guided.said.at(-1),'找一樣的耳朵。','replay reads the current guidance');
assert(!guided.spots.some(spot=>spot.classList.contains('seek-peek')),'misses do not reveal the hideout');
const beforeCompareRestore=guided.said.length;
guided.node('#seek-home').onclick();
guided.window.YanHideSeek.start(false,()=>{});
assert.equal(guided.node('.follow-cue strong').textContent,'找一樣的耳朵。','reopening restores the comparison picture');
assert.equal(guided.said.length,beforeCompareRestore,'returning does not restart the old hint');
guided.node('#seek-hint').onclick();
assert(guided.spots[2].classList.contains('seek-peek'),'the explicit hint after comparing shows the hiding place');
assert(!guided.spots.some(spot=>spot.classList.contains('seek-checked')),'the pointing hint clears the look marker');
assert.equal(guided.said.at(-1),'點點花叢。');
assert.equal(guided.node('.follow-picture').textContent,'👆 🌻','the spoken hideout has the matching picture');
assert.equal(guided.node('#seek-hint').getAttribute('aria-label'),'再聽藏身處提示');
guided.spots[1].onclick();
assert(guided.spots[2].classList.contains('seek-peek'),'an incorrect guess keeps the requested hideout highlighted');
assert.deepEqual(Array.from(state.hideSeekGuideSession.opened),[],'a wrong guess cannot progress the guide');
guided.node('#seek-home').onclick();
guided.window.YanHideSeek.start(false,()=>{});
assert(guided.spots[2].classList.contains('seek-peek-restored'),'the pointing hand returns at the same spot without animating');
assert.equal(guided.node('.follow-cue strong').textContent,'點點花叢。');
guided.spots[2].onclick();
assert(!guided.spots.some(spot=>spot.classList.contains('seek-peek')),'completing the step clears the hint');
assert(!guided.spots.some(spot=>spot.classList.contains('seek-checked')),'completing the step clears the look marker');
assert.equal(guided.node('.follow-cue strong').textContent,'找到小兔子了！點下面的腳印。');
assert.equal(guided.said.at(-1),'找到小兔子了！點下面的腳印。','the spoken discovery agrees with its picture');
assert.equal(guided.node('#seek-hint').getAttribute('aria-label'),'找下一位朋友');
guided.spots[3].onclick();
assert.deepEqual(Array.from(state.hideSeekGuideSession.opened),[2]);
assert.deepEqual(Array.from(state.hideSeekSession.opened),[]);
guided.runTimers();
assert.equal(guided.said.at(-1),'找到小兔子了！點下面的腳印。','a discovery never advances on a timer');
guided.node('#seek-voice').onclick();
assert.equal(guided.said.at(-1),'找到小兔子了！點下面的腳印。','the speaker rereads the discovery without advancing');
guided.node('#seek-hint').onclick();
assert.equal(guided.said.at(-1),'找露出尖耳朵的小貓咪。');
assert.equal(guided.node('#seek-hint').textContent,'👂 ✨','the next animal starts with a comparison hint');
guided.node('#seek-hint').onclick();
assert(guided.node('screen').classList.contains('seek-compare'));
assert(!guided.spots.some(spot=>spot.classList.contains('seek-peek')),'the first guided hint for a fresh target keeps the hideout secret');
guided.spots[3].onclick();
const beforeLeaving=guided.said.length;
guided.node('#seek-home').onclick();
guided.runTimers();
assert(returned);
assert.equal(guided.said.length,beforeLeaving,'leaving during a reveal cannot play the next cue');
guided.window.YanHideSeek.start(false,()=>{});
assert.equal(guided.said.length,beforeLeaving,'a saved discovery returns silently');
assert.equal(guided.node('.follow-cue strong').textContent,'找到小貓咪了！點下面的腳印。');
assert(guided.spots[3].classList.contains('seek-discovery')&&!guided.spots[3].classList.contains('seek-new'),'the cat stays visible without popping up again');
assert.equal(guided.node('#seek-hint').getAttribute('aria-label'),'找下一位朋友');
guided.node('#seek-hint').onclick();
assert.equal(guided.said.at(-1),'找露出垂耳朵的小狗狗。','the next prompt starts on the arrow');
guided.spots[0].onclick();
assert.equal(guided.node('.follow-cue strong').textContent,'找到小狗狗了！點下面的動物。','the last animal still gets a discovery cue');
assert.equal(guided.node('#seek-again').hidden,true,'replay waits until the last animal is shown');
guided.node('#seek-home').onclick();
guided.window.YanHideSeek.start(false,()=>{});
assert.equal(guided.node('#seek-again').hidden,true,'returning to the final discovery still waits for the group button');
assert.equal(guided.node('.follow-cue strong').textContent,'找到小狗狗了！點下面的動物。');
guided.node('#seek-voice').onclick();
assert.equal(guided.said.at(-1),'找到小狗狗了！點下面的動物。','the speaker reads the discovery on screen');
assert.equal(guided.node('#seek-again').hidden,true,'replaying does not complete the round');
assert.equal(guided.node('#seek-hint').getAttribute('aria-label'),'看看三位朋友');
guided.node('#seek-hint').onclick();
assert.equal(guided.said.at(-1),'三位朋友都找到了！');
assert.equal(guided.node('.follow-picture').innerHTML,'🐰🐱🐶');
assert.equal(guided.node('#seek-again').hidden,false);
assert.equal(guided.effects.filter(effect=>effect==='win').length,1);
guided.spots[1].onclick();
assert.deepEqual(Array.from(state.hideSeekGuideSession.opened),[2,3,0],'the optional butterfly cannot be opened after a guided ending');
assert.equal(state.hideSeekGuideSession.guideStage,undefined);
guided.runTimers();
assert.equal(guided.effects.filter(effect=>effect==='win').length,1,'the fallback cannot complete the round again');
console.log('Hide-and-seek guided ending: last-animal reveal, replay, and three-friend completion passed.');
