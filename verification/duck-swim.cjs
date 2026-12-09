const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../follow-handson.js'), 'utf8');

function fixture(reducedMotion = false) {
 const spoken = [], effects = [], timers = new Map(), nodes = new Map();
 let timerId = 0, left = false;
 function node() {
  const classes = new Set(), attrs = new Map();
  return {
   dataset: {}, hidden: false, isConnected: true, attrs,
   classList: {
    add: name => classes.add(name),
    remove: (...names) => names.forEach(name => classes.delete(name)),
    contains: name => classes.has(name),
    toggle: (name, active) => active ? classes.add(name) : classes.delete(name)
   },
   style: {setProperty(name, value) { this[name] = value; }},
   setAttribute: (name, value) => attrs.set(name, value),
   removeAttribute: name => attrs.delete(name),
   focus() { document.activeElement = this; }
  };
 }
 const document = {hidden: false, activeElement: null};
 const screen = node(), tiles = Array.from({length: 6}, node);
 screen.querySelectorAll = () => tiles;
 screen.querySelector = selector => {
  if (selector === '.hands-crayon' || selector === '.hands-rainbow') return null;
  if (!nodes.has(selector)) nodes.set(selector, node());
  return nodes.get(selector);
 };
 const window = {
  matchMedia: () => ({matches: reducedMotion}),
  YanClassicShared: {app: {querySelector: () => screen}, say: text => spoken.push(text)},
  YanClassicAudio: {unlock() {}, play: sound => effects.push(sound)},
  YanSpeech: {cancel() {}}
 };
 vm.runInNewContext(source, {
  window, document, AbortController,
  setTimeout: callback => { timers.set(++timerId, callback); return timerId; },
  clearTimeout: id => timers.delete(id)
 });
 window.YanFollowHandson.start('duck', () => { left = true; });
 const arrive = () => {
  const [entry] = timers;
  assert(entry, 'an arrival is pending');
  timers.delete(entry[0]);
  entry[1]();
 };
 const click = (index, detail = 1) => tiles[index].onclick({detail});
 return {screen, spoken, effects, nodes, tiles, document, timers, arrive, click, left: () => left};
}

const game = fixture();
assert.equal(game.spoken.at(-1), '點右邊的荷葉。');
game.click(2);
assert(game.screen.classList.contains('hands-look-again'));
assert.equal(game.spoken.length, 1, 'an unrelated tap keeps the current spoken cue');
game.click(4);
assert(game.screen.classList.contains('hands-swimming'));
assert.equal(game.screen.dataset.step, 0);
assert(game.tiles.every(tile => tile.attrs.get('aria-disabled') === 'true'));
assert.equal(game.nodes.get('.hands-swimmer').style['--duck-x'], '50%');
game.click(1);
assert.equal(game.timers.size, 1, 'rapid taps cannot schedule a second swim');
game.arrive();
assert.equal(game.screen.dataset.step, 1);
assert.equal(game.spoken.at(-1), '點上面的荷葉。');
assert.equal(game.effects.length, 1);
game.click(1);
game.nodes.get('#hands-back').onclick();
assert(game.left());
assert.equal(game.timers.size, 0, 'return cancels the pending arrival');
assert.equal(game.spoken.at(-1), '點上面的荷葉。', 'return does not speak the next game cue');

const quietMotion = fixture(true);
for (const index of [4, 1, 2]) {
 quietMotion.tiles[index].focus();
 quietMotion.click(index, 0);
}
assert.equal(quietMotion.timers.size, 0, 'reduced motion advances immediately');
assert.equal(quietMotion.spoken.at(-1), '找到小鴨朋友了！');
assert.equal(quietMotion.document.activeElement, quietMotion.nodes.get('#hands-again'));
console.log('Duck swim: single arrival, quiet retry, return cancellation and reduced motion passed.');
