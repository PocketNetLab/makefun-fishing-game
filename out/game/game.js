// Moonlit Pond game flow: charge a cast, wait for the bite, then reel
// against the tension needle. 90 seconds, deeper casts find rarer fish.
import { pickSpecies, rollWeight } from './fish.js';
import { drawScene, W, WATER_Y } from './render.js';

const canvas = document.getElementById('pond');
const ctx = canvas.getContext('2d');
const el = (id) => document.getElementById(id);
const clockEl = el('clock'), scoreEl = el('score'), caughtEl = el('caught');
const bestEl = el('best'), hintEl = el('hint'), logEl = el('log');
const meterFill = el('meter-fill'), startBtn = el('start');

const ROUND_SECONDS = 90;
const state = {
  phase: 'ready', // ready | charging | flying | waiting | bite | reeling | caught | over
  timeLeft: ROUND_SECONDS, score: 0, caught: 0,
  best: Number(localStorage.getItem('moonlit-pond-best') || 0),
  charge: 0, rodBend: 0, bobber: null, depth: 0,
  species: null, weight: 0, tension: 0.5, reelProgress: 0,
  biteAt: 0, biteEnds: 0, fishShown: null, banner: '', bannerUntil: 0,
  log: [], lastTick: performance.now(),
};
bestEl.textContent = state.best;

function setHint(text) { hintEl.textContent = text; }
function addLog(html) {
  state.log.unshift(html);
  logEl.innerHTML = state.log.slice(0, 4).map((l) => `<li>${l}</li>`).join('');
}
function banner(text, ms = 1600) { state.banner = text; state.bannerUntil = performance.now() + ms; }

function startRound() {
  Object.assign(state, {
    phase: 'ready', timeLeft: ROUND_SECONDS, score: 0, caught: 0,
    bobber: null, fishShown: null, log: [], rodBend: 0,
  });
  logEl.innerHTML = '';
  startBtn.disabled = true;
  setHint('Hold anywhere (or Space) to charge, release to cast. Aim for the deep middle.');
  addLog('The pond is quiet. The koi are deep tonight.');
}

function beginCharge() {
  if (state.phase !== 'ready') return;
  state.phase = 'charging'; state.charge = 0;
  setHint('Charging… release in the white zone for the deep water.');
}

function releaseCast() {
  if (state.phase === 'charging') {
    const power = state.charge;
    state.depth = Math.min(1, power * 1.15);
    const targetX = 330 + state.depth * 520;
    state.bobber = { x: 246, y: WATER_Y - 120, vx: (targetX - 246) / 46, vy: -7.5, targetX };
    state.phase = 'flying';
    setHint('Cast away…');
  } else if (state.phase === 'bite') {
    hookFish();
  }
}

function landBobber() {
  state.phase = 'waiting';
  state.biteAt = performance.now() + 900 + Math.random() * 2600;
  setHint('Watch the bobber. When it plunges, press fast to hook!');
}

function startBite() {
  state.phase = 'bite';
  state.species = pickSpecies(state.depth);
  state.weight = rollWeight(state.species);
  state.biteEnds = performance.now() + 750 - state.species.fight * 260;
  state.bobber.y += 9;
  banner('!', 500);
  setHint('BITE! Press now!');
}

function hookFish() {
  state.phase = 'reeling';
  state.tension = 0.45; state.reelProgress = 0;
  setHint(`Hooked a ${state.species.name}! Hold to reel, ease off before the line snaps.`);
}

function landFish() {
  const points = Math.round(state.species.points * (0.7 + state.weight / state.species.weight[1] * 0.6));
  state.score += points; state.caught += 1;
  state.fishShown = {
    x: state.bobber.x, y: WATER_Y - 66, species: state.species,
    size: 0.8 + state.weight / state.species.weight[1] * 0.9,
  };
  banner(`${state.species.name} +${points}`);
  addLog(`<b>${state.species.name}</b> ${state.weight.toFixed(1)} kg — +${points} pts`);
  state.phase = 'caught';
  setTimeout(resetCast, 1500);
}

function loseFish(reason) {
  banner(reason, 1300);
  addLog(reason === 'Line snapped!' ? 'The line snapped. Too much tension.' : 'It slipped away. Too slack.');
  state.phase = 'caught'; state.fishShown = null;
  setTimeout(resetCast, 1100);
}

function resetCast() {
  if (state.timeLeft <= 0) return endRound();
  Object.assign(state, { phase: 'ready', bobber: null, fishShown: null, rodBend: 0, charge: 0 });
  setHint('Hold to charge the next cast. Deeper = rarer.');
}

function endRound() {
  state.phase = 'over'; state.bobber = null; state.fishShown = null;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem('moonlit-pond-best', String(state.best));
    bestEl.textContent = state.best;
  }
  banner(`Time! Score ${state.score}`, 4000);
  setHint(`You caught ${state.caught} fish for ${state.score} points. Best: ${state.best}.`);
  addLog(`<b>Day's catch:</b> ${state.caught} fish, ${state.score} pts.`);
  startBtn.disabled = false; startBtn.textContent = 'Fish again';
}

let holding = false;
function press() {
  holding = true;
  if (state.phase === 'ready') beginCharge();
  else if (state.phase === 'bite') releaseCast();
}
function release() {
  holding = false;
  if (state.phase === 'charging') releaseCast();
}
canvas.addEventListener('pointerdown', press);
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); press(); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });
startBtn.addEventListener('click', startRound);

function update(now, dt) {
  if (state.banner && now > state.bannerUntil) state.banner = '';
  if (state.phase !== 'ready' || state.score > 0 || state.caught > 0) {
    if (!['over'].includes(state.phase) && startBtn.disabled) state.timeLeft -= dt;
  }
  if (state.timeLeft <= 0 && state.phase !== 'over' && startBtn.disabled) {
    state.timeLeft = 0; endRound();
  }
  clockEl.textContent = Math.ceil(state.timeLeft);
  scoreEl.textContent = state.score;
  caughtEl.textContent = state.caught;

  if (state.phase === 'charging') {
    state.charge = Math.min(1, state.charge + dt * 0.85);
    state.rodBend = state.charge * 0.8;
  } else if (state.phase === 'flying') {
    const b = state.bobber;
    b.x += b.vx; b.y += b.vy; b.vy += 0.42;
    state.rodBend *= 0.9;
    if (b.y >= WATER_Y + 26 + state.depth * 60) { b.y = WATER_Y + 26 + state.depth * 60; landBobber(); }
  } else if (state.phase === 'waiting') {
    state.bobber.y += Math.sin(now * 0.004) * 0.22;
    if (now >= state.biteAt) startBite();
  } else if (state.phase === 'bite') {
    state.rodBend = 0.55 + Math.sin(now * 0.05) * 0.12;
    if (now > state.biteEnds) { banner('Too slow…', 1100); state.phase = 'caught'; setTimeout(resetCast, 900); }
  } else if (state.phase === 'reeling') {
    const fight = state.species.fight;
    state.tension += (holding ? 0.55 : -0.5) * dt + Math.sin(now * 0.006) * fight * dt * 0.9;
    state.tension = Math.max(0, Math.min(1.05, state.tension));
    if (holding && state.tension < 0.92) state.reelProgress += dt * (0.34 - fight * 0.13);
    state.rodBend = 0.3 + state.tension * 0.65;
    state.bobber.x -= dt * 26 * (holding ? 1 : -0.4);
    state.bobber.y = WATER_Y + 20 + Math.sin(now * 0.02) * 5;
    if (state.tension >= 1) loseFish('Line snapped!');
    else if (state.tension <= 0.02 && state.reelProgress > 0.05) loseFish('It slipped away…');
    else if (state.reelProgress >= 1) landFish();
  }
  // meter shows charge while charging, tension while reeling
  const meterValue = state.phase === 'reeling' ? state.tension : state.charge;
  meterFill.style.transform = `scaleX(${1 - Math.min(1, meterValue)})`;
}

function frame(now) {
  const dt = Math.min(0.05, (now - state.lastTick) / 1000);
  state.lastTick = now;
  update(now, dt);
  drawScene(ctx, now, state);
  requestAnimationFrame(frame);
}
addLog('Bluegill by the dock, golden koi in the deep.');
requestAnimationFrame(frame);

// Demo hooks for screenshots: ?demo=cast|bite|catch poses the game.
const demo = new URLSearchParams(location.search).get('demo');
if (demo) {
  startRound();
  state.score = 215; state.caught = 3; state.timeLeft = 47;
  addLog('<b>Rainbow Trout</b> 1.9 kg — +58 pts');
  addLog('<b>Yellow Perch</b> 0.9 kg — +24 pts');
  if (demo === 'cast') {
    state.phase = 'charging'; state.charge = 0.68; state.rodBend = 0.55;
    setHint('Charging… release in the white zone for the deep water.');
  } else if (demo === 'bite') {
    state.phase = 'reeling'; state.depth = 0.8;
    state.species = pickSpecies(0.95, () => 0.5); state.weight = 2.4;
    state.bobber = { x: 720, y: WATER_Y + 74 }; state.tension = 0.72; state.rodBend = 0.85;
    setHint('Hooked a Golden Koi! Hold to reel, ease off before the line snaps.');
  } else if (demo === 'catch') {
    state.phase = 'caught'; state.depth = 0.95;
    state.bobber = { x: 640, y: WATER_Y + 70 };
    const koi = pickSpecies(0.95, () => 0.5);
    state.fishShown = { x: 640, y: WATER_Y - 66, species: koi, size: 1.55 };
    banner('Golden Koi +287', 60000);
    addLog('<b>Golden Koi</b> 2.4 kg — +287 pts');
    setHint('A golden koi! The deep water pays off.');
  }
}
