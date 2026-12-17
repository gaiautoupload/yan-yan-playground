const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const state={yanHubLastPlayed:{id:'build',i:0}},calls=[];
let library=null, menu=null, onRender;
const app={querySelector:selector=>selector==='#yan-hub'?library:selector==='.classic-menu'?menu:null};
const window={YanClassicShared:{app,state,persist:()=>calls.push('save'),renderHome:()=>calls.push('home')},YanSpeech:{cancel:()=>calls.push('cancel')},YanHideSeek:{start:()=>calls.push('seek')},YanPretendPlay:{start:()=>calls.push('pretend')},YanClassics:{menu:()=>calls.push('library')}};
const context={window,document:{createElement:()=>({dataset:{},addEventListener(){},closest:()=>null})},
 MutationObserver:class{constructor(callback){onRender=callback}observe(){}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../game-hub.js'),'utf8'),context);
const hub=window.YanGameHub;
assert.equal(hub.groups.find(g=>g[0]==='build')[4][0][3],'YanDeliveryGame','old catalogue indices remain stable');
assert.equal(hub.run('play',0,true),true);assert.equal(hub.lastPlayed().item[3],'YanHideSeek');assert.equal(hub.session().relay,false);
assert.equal(hub.run('play',1,false),true);assert.equal(hub.lastPlayed().item[3],'YanPretendPlay');
assert.deepEqual(calls,['cancel','save','seek','cancel','save','pretend']);
const before=JSON.stringify(state);assert.equal(hub.run('play',99,false),false);assert.equal(JSON.stringify(state),before);
assert.equal(hub.enteredFromLibrary(),false);
hub.returnFromPlay();
assert.equal(calls.at(-1),'home','a home shortcut returns home');
window.YanClassics.menu=()=>{
 calls.push('library');
 menu={querySelector:app.querySelector,classList:{add(){}},insertBefore:element=>{library=element}};
 onRender();
};
for(const group of ['', 'play']){
 library={dataset:{group}};
 assert(hub.run('play',1,false));
 library=null;menu=null;
 assert(hub.enteredFromLibrary(),'the game remembers the library after its DOM is replaced');
 assert.equal(hub.run('play',99,false),false);
 hub.returnFromPlay();
 assert.equal(calls.at(-1),'library','a library launch returns to the library');
 assert.equal(library.dataset.group,group,'the same category or library landing page is restored');
 if(group===''){
  const quickCards=Array.from(library.innerHTML.matchAll(/data-p="([^"]+)"/g), match=>match[1]);
  assert.deepEqual(quickCards,['action:0','play:0','play:1'],'all three preschool games launch directly from the library landing page');
  assert.deepEqual(Array.from(library.innerHTML.matchAll(/data-guided="([^"]+)"/g),match=>match[1]),['seek','care','rainbow','duck','nest','snowman','post','brook','band','garden','picnic','lantern','sail','puzzle','ordering','maze','balloon','telescope'],'step-by-step games are directly reachable from the library');
  assert.deepEqual(Array.from(library.innerHTML.matchAll(/data-shelf="([^"]+)"/g),match=>match[1]),['hub-guided-shelf','hub-free-shelf'],'mode shortcuts come in child-facing order');
  assert(library.innerHTML.indexOf('id="hub-guided-shelf"')<library.innerHTML.indexOf('id="hub-free-shelf"'),'guided play appears above free play');
  assert(library.innerHTML.indexOf('hub-quick')<library.innerHTML.indexOf('hub-cats'),'the picture shortcuts appear before the category list');
  const categories=Array.from(library.innerHTML.matchAll(/data-g="([^"]+)"/g), match=>match[1]);
  assert.deepEqual(categories.slice(0,2),['play','action'],'preschool categories appear first');
  assert.equal(new Set(categories).size,hub.groups.length,'the library still shows every category once');
 }else{
  assert(library.innerHTML.includes('data-p="play:0"')&&library.innerHTML.includes('data-p="play:1"'),'both play cards remain direct launches');
 }
}
library=null;menu=null;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../world-passport.js'),'utf8'),context);
assert.equal(window.YanWorldPassport.progress('play').total,0,'free play does not require completion');
assert.equal(window.YanWorldPassport.summary().total,18,'original five groups only');
console.log('Play routing: last-played, stable old indices, no relay, invalid entry and free-play passport exclusion passed.');
