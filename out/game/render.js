// Drawing the moonlit pond: sky, moon, hills, water, dock, angler and fish.
// Everything is canvas shapes — no images, no network.
export const W = 960;
export const H = 600;
export const WATER_Y = 330;
export const DOCK_X = 150;

const STARS = Array.from({ length: 130 }, (_, i) => ({
  x: (i * 173) % W, y: (i * 97) % 280, r: 0.6 + ((i * 7) % 10) / 6, tw: i * 0.7,
}));

export function drawScene(ctx, t, state) {
  drawSky(ctx, t);
  drawHills(ctx);
  drawWater(ctx, t);
  drawDock(ctx);
  drawAngler(ctx, state);
  if (state.bobber) drawLine(ctx, state);
  if (state.fishShown) drawFish(ctx, state.fishShown.x, state.fishShown.y, state.fishShown.species, state.fishShown.size, t);
  if (state.banner) drawBanner(ctx, state.banner);
}

function drawSky(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, '#0b1437'); g.addColorStop(0.7, '#1d2b53'); g.addColorStop(1, '#2c4470');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y);
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.6 * Math.abs(Math.sin(t * 0.001 + s.tw));
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // moon with a soft halo
  const halo = ctx.createRadialGradient(790, 92, 10, 790, 92, 130);
  halo.addColorStop(0, 'rgba(244,233,200,.5)'); halo.addColorStop(1, 'rgba(244,233,200,0)');
  ctx.fillStyle = halo; ctx.fillRect(640, 0, 320, 240);
  ctx.fillStyle = '#f4e9c8';
  ctx.beginPath(); ctx.arc(790, 92, 42, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(210,190,140,.55)';
  for (const [x, y, r] of [[772, 78, 8], [806, 104, 6], [788, 116, 5]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
}

function drawHills(ctx) {
  ctx.fillStyle = '#16244a';
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, WATER_Y - 46 - 34 * Math.sin(x / 190) - 14 * Math.sin(x / 61));
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#101c3c';
  for (let x = 24; x < W; x += 58) drawPine(ctx, x, WATER_Y - 30 - 22 * Math.sin(x / 190), 34 + (x % 3) * 9);
}

function drawPine(ctx, x, baseY, h) {
  ctx.fillRect(x - 2, baseY - 8, 4, 10);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.52 - i * 0.13), y = baseY - 6 - i * h * 0.3;
    ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x + w / 2, y); ctx.lineTo(x, y - h * 0.42);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, t) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, '#274b7a'); g.addColorStop(0.35, '#173763'); g.addColorStop(1, '#0a1f42');
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // moonlight path
  const mg = ctx.createLinearGradient(700, 0, 880, 0);
  mg.addColorStop(0, 'rgba(244,233,200,0)'); mg.addColorStop(0.5, 'rgba(244,233,200,.20)'); mg.addColorStop(1, 'rgba(244,233,200,0)');
  ctx.fillStyle = mg; ctx.fillRect(700, WATER_Y, 180, H - WATER_Y);
  ctx.strokeStyle = 'rgba(190,215,255,.35)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 14 + i * 10;
    const x = ((i * 211 + t * (0.012 + i * 0.0012)) % (W + 120)) - 60;
    const len = 26 + (i % 5) * 13;
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(t * 0.0016 + i));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + len, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawDock(ctx) {
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(0, WATER_Y + 34, DOCK_X + 70, 14);
  ctx.fillStyle = '#5d422a';
  for (let x = 6; x < DOCK_X + 64; x += 26) ctx.fillRect(x, WATER_Y + 34, 3, 14);
  ctx.fillStyle = '#3a2817';
  for (const x of [26, 110, 196]) ctx.fillRect(x, WATER_Y + 48, 12, 66);
  // lantern on a post
  ctx.fillStyle = '#2c1e10'; ctx.fillRect(196, WATER_Y - 58, 6, 94);
  const lg = ctx.createRadialGradient(199, WATER_Y - 66, 2, 199, WATER_Y - 66, 64);
  lg.addColorStop(0, 'rgba(255,196,86,.85)'); lg.addColorStop(1, 'rgba(255,196,86,0)');
  ctx.fillStyle = lg; ctx.fillRect(130, WATER_Y - 135, 140, 140);
  ctx.fillStyle = '#ffcf6e'; ctx.fillRect(190, WATER_Y - 78, 18, 24);
  ctx.strokeStyle = '#2c1e10'; ctx.lineWidth = 3; ctx.strokeRect(190, WATER_Y - 78, 18, 24);
  // bucket of the day's catch
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath(); ctx.moveTo(52, WATER_Y + 6); ctx.lineTo(96, WATER_Y + 6); ctx.lineTo(90, WATER_Y + 34); ctx.lineTo(58, WATER_Y + 34);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#96602e'; ctx.fillRect(50, WATER_Y + 2, 48, 7);
}

function drawAngler(ctx, state) {
  const x = 128, y = WATER_Y + 34;
  ctx.fillStyle = '#20264a';
  ctx.fillRect(x - 9, y - 46, 18, 46);            // coat
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(x, y - 58, 12, 0, 7); ctx.fill(); // head
  ctx.fillStyle = '#31406e';
  ctx.fillRect(x - 17, y - 68, 34, 6);            // hat brim
  ctx.fillRect(x - 10, y - 80, 20, 13);           // hat top
  // rod, bent by charge or by the fish
  const bend = state.rodBend || 0;
  const tipX = x + 118 - bend * 34, tipY = y - 128 + bend * 44;
  ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 8, y - 40);
  ctx.quadraticCurveTo(x + 74, y - 104 + bend * 26, tipX, tipY); ctx.stroke();
  state.rodTip = { x: tipX, y: tipY };
}

function drawLine(ctx, state) {
  const { rodTip, bobber } = state;
  ctx.strokeStyle = 'rgba(240,246,255,.85)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y);
  const sag = state.phase === 'reeling' ? 2 : 26;
  ctx.quadraticCurveTo((rodTip.x + bobber.x) / 2, Math.max(rodTip.y, bobber.y) + sag, bobber.x, bobber.y);
  ctx.stroke();
  // ripples and the red-white bobber
  ctx.strokeStyle = 'rgba(200,225,255,.55)';
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = 0.5 - i * 0.14;
    ctx.beginPath(); ctx.ellipse(bobber.x, bobber.y + 4, 12 + i * 11, 3.4 + i * 2.4, 0, 0, 7); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#e53e3e';
  ctx.beginPath(); ctx.arc(bobber.x, bobber.y, 7, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(bobber.x, bobber.y, 7, 0, Math.PI); ctx.fill();
}

export function drawFish(ctx, x, y, species, size, t) {
  const wiggle = Math.sin(t * 0.02) * 0.14;
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.5 + wiggle); ctx.scale(size, size);
  ctx.fillStyle = species.color;
  ctx.beginPath(); ctx.ellipse(0, 0, 46, 17, 0, 0, 7); ctx.fill();          // body
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-66, -19); ctx.lineTo(-66, 19); ctx.closePath(); ctx.fill(); // tail
  ctx.beginPath(); ctx.moveTo(-6, -14); ctx.lineTo(10, -30); ctx.lineTo(20, -13); ctx.closePath(); ctx.fill(); // fin
  ctx.fillStyle = species.belly;
  ctx.beginPath(); ctx.ellipse(4, 7, 36, 9, 0, 0, Math.PI); ctx.fill();     // belly
  ctx.fillStyle = '#10203c';
  ctx.beginPath(); ctx.arc(30, -5, 4, 0, 7); ctx.fill();                    // eye
  ctx.strokeStyle = 'rgba(16,32,60,.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(16, 0, 13, -1.1, 1.1); ctx.stroke();             // gill
  ctx.restore();
  // splash droplets
  ctx.fillStyle = 'rgba(210,232,255,.9)';
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI - Math.PI, d = 34 + (i % 4) * 15;
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + 26 + Math.sin(a) * d * 0.55, 2.6, 0, 7); ctx.fill();
  }
}

function drawBanner(ctx, text) {
  ctx.font = 'bold 40px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,14,38,.55)';
  const w = ctx.measureText(text).width + 56;
  ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, 64, w, 62, 16); ctx.fill();
  ctx.fillStyle = '#f4e9c8'; ctx.fillText(text, W / 2, 106);
  ctx.textAlign = 'left';
}
