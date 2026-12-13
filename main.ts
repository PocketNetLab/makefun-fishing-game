// Moonlit Pond — an offline browser fishing game in a single file.
// Hold to charge your cast, release to throw, wait for the bite, then
// hold/release to keep the tension needle in the green zone until the
// fish is landed. 90 seconds, rarer fish hide deeper. No network, no assets.

type Fish = { name: string; emoji: string; weight: number; points: number; fight: number; color: string };
const SPECIES: Fish[] = [
  { name: "Bluegill", emoji: "🐟", weight: 0.4, points: 10, fight: 0.7, color: "#7fd4ff" },
  { name: "Perch", emoji: "🐠", weight: 0.9, points: 25, fight: 1.0, color: "#ffd166" },
  { name: "Rainbow Trout", emoji: "🌈", weight: 1.6, points: 60, fight: 1.4, color: "#ff9ecb" },
  { name: "Catfish", emoji: "🐡", weight: 3.2, points: 120, fight: 1.9, color: "#b8a7ff" },
  { name: "Golden Koi", emoji: "✨", weight: 2.4, points: 300, fight: 2.6, color: "#ffe14d" },
];

type Phase = "ready" | "charging" | "waiting" | "bite" | "reeling" | "caught" | "escaped" | "over";
let phase: Phase = "ready";
let power = 0, powerDir = 1;
let bobber = { x: 0, y: 0 };
let biteAt = 0, biteWindowEnd = 0;
let tension = 50, progress = 0, fish: Fish | null = null, fishDepth = 0;
let score = 0, caught: Fish[] = [], timeLeft = 90, lastTick = 0, message = "";
let holding = false, raf = 0, splash: { x: number; y: number; r: number; a: number }[] = [];

const canvas = document.createElement("canvas");
const ctx = canvas.getContext("2d")!;
canvas.width = 760; canvas.height = 470;
canvas.style.cssText = "display:block;margin:0 auto;border-radius:14px;max-width:96vw;height:auto;touch-action:none;cursor:pointer;box-shadow:0 10px 40px rgba(0,0,0,.45);";
document.body.style.cssText = "margin:0;background:linear-gradient(#0a1230,#13224d);color:#eaf2ff;font-family:system-ui,sans-serif;text-align:center;padding:14px;box-sizing:border-box;";
const title = document.createElement("h1");
title.textContent = "🎣 Moonlit Pond";
title.style.cssText = "margin:2px 0;font-size:30px;";
const hud = document.createElement("div");
hud.style.cssText = "margin:8px auto;font-size:16px;min-height:24px;max-width:760px;";
const hint = document.createElement("p");
hint.textContent = "Hold (mouse / touch / Space) to charge the cast, release to throw. When “!” appears, press fast! Then hold & release to keep tension in the green until the fish lands. Deeper casts = rarer fish.";
hint.style.cssText = "opacity:.8;font-size:14px;max-width:720px;margin:10px auto;";
const btn = document.createElement("button");
btn.textContent = "↻ New game (90s)";
btn.style.cssText = "background:#1d3a6e;color:#fff;border:1px solid #4a6db3;border-radius:9px;padding:9px 18px;font-size:15px;cursor:pointer;margin-bottom:10px;";
btn.onclick = () => reset();
document.body.append(title, hud, canvas, btn, hint);

function reset(): void {
  phase = "ready"; score = 0; caught = []; timeLeft = 90; power = 0;
  fish = null; message = "Hold to charge your cast…"; lastTick = performance.now();
  cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
function pickFish(depth: number): Fish {
  // depth 0..1 (cast power). Deeper water shifts odds toward rare species.
  const weights = SPECIES.map((s, i) => Math.max(0.02, (SPECIES.length - i) * (1 - depth) + (i + 0.3) * depth * depth * 2.2));
  let total = weights.reduce((a, b) => a + b, 0), roll = Math.random() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}
function press(): void {
  if (phase === "ready" || phase === "caught" || phase === "escaped") { phase = "charging"; power = 0; powerDir = 1; message = "Charging… release to cast!"; }
  else if (phase === "bite") {
    phase = "reeling"; tension = 50; progress = 12;
    message = `Hooked a ${fish!.name}! Keep tension in the green!`;
  }
  holding = true;
}
function release(): void {
  holding = false;
  if (phase === "charging") {
    fishDepth = power / 100;
    bobber = { x: 210 + fishDepth * 480, y: 300 + Math.random() * 90 };
    fish = pickFish(fishDepth);
    biteAt = performance.now() + 900 + Math.random() * 2600;
    phase = "waiting"; message = "Waiting for a bite… watch the bobber.";
    splash.push({ x: bobber.x, y: bobber.y, r: 4, a: 1 });
  }
}
canvas.addEventListener("pointerdown", (e) => { e.preventDefault(); press(); });
window.addEventListener("pointerup", release);
window.addEventListener("keydown", (e) => { if (e.code === "Space" && !e.repeat) { e.preventDefault(); press(); } });
window.addEventListener("keyup", (e) => { if (e.code === "Space") release(); });

function update(dt: number, now: number): void {
  if (phase !== "over") {
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0; phase = "over";
      const best = Number(localStorage.getItem("moonlit-pond-best") || "0");
      if (score > best) localStorage.setItem("moonlit-pond-best", String(score));
      message = `Time! Score ${score} · ${caught.length} fish · Best ${localStorage.getItem("moonlit-pond-best")}. Press New game.`;
      return;
    }
  }
  if (phase === "charging") {
    power += powerDir * dt * 130;
    if (power >= 100) { power = 100; powerDir = -1; }
    if (power <= 0) { power = 0; powerDir = 1; }
  } else if (phase === "waiting" && now >= biteAt) {
    phase = "bite"; biteWindowEnd = now + 750; message = "❗ BITE! Press NOW!";
    splash.push({ x: bobber.x, y: bobber.y, r: 6, a: 1 });
  } else if (phase === "bite" && now > biteWindowEnd) {
    phase = "escaped"; message = "It got away… hold to cast again.";
  } else if (phase === "reeling" && fish) {
    // Fish pulls tension around; holding raises it, releasing lowers it.
    const pull = Math.sin(now / 260) * 34 * fish.fight + (Math.random() - 0.5) * 26 * fish.fight;
    tension += ((holding ? 62 : -52) + pull) * dt;
    tension = Math.max(0, Math.min(100, tension));
    if (tension >= 32 && tension <= 72) progress += dt * 26;
    else progress -= dt * 13;
    if (tension >= 99) { phase = "escaped"; message = "💥 Line snapped! Too much tension. Hold to cast again."; }
    else if (tension <= 1) { phase = "escaped"; message = "The line went slack and it slipped off… Hold to cast again."; }
    else if (progress >= 100) {
      phase = "caught"; caught.push(fish); score += fish.points;
      message = `${fish.emoji} Caught a ${fish.name} (${fish.weight} kg) +${fish.points} pts! Hold to cast again.`;
    } else if (progress <= -25) { phase = "escaped"; message = "It shook the hook loose… Hold to cast again."; }
  }
  splash = splash.filter((s) => (s.r += dt * 55, s.a -= dt * 1.6, s.a > 0));
  hud.textContent = `⏳ ${Math.ceil(timeLeft)}s · ⭐ Score ${score} · 🧺 ${caught.length} fish${caught.length ? " (" + caught.map((f) => f.emoji).join("") + ")" : ""} — ${message}`;
}
function draw(now: number): void {
  const W = canvas.width, H = canvas.height;
  const sky = ctx.createLinearGradient(0, 0, 0, 250);
  sky.addColorStop(0, "#101c44"); sky.addColorStop(1, "#2b4a7a");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 250);
  ctx.font = "44px serif"; ctx.textAlign = "left"; ctx.fillText("🌕", W - 90, 62);
  ctx.fillStyle = "rgba(255,255,255,.85)";
  for (let i = 0; i < 46; i++) ctx.fillRect((i * 173) % W, (i * 97) % 210, 2, 2);
  // distant hills + reeds
  ctx.fillStyle = "#16294d";
  ctx.beginPath(); ctx.moveTo(0, 250);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, 218 + Math.sin(x / 90) * 18);
  ctx.lineTo(W, 250); ctx.fill();
  const water = ctx.createLinearGradient(0, 250, 0, H);
  water.addColorStop(0, "#1d4e6e"); water.addColorStop(1, "#0c2c47");
  ctx.fillStyle = water; ctx.fillRect(0, 250, W, H - 250);
  ctx.strokeStyle = "rgba(180,225,255,.35)"; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, 278 + i * 27 + Math.sin(x / 55 + now / 700 + i) * 3);
    ctx.stroke();
  }
  // dock + angler
  ctx.fillStyle = "#6b4a2b"; ctx.fillRect(0, 292, 168, 14);
  ctx.fillRect(18, 306, 12, 60); ctx.fillRect(132, 306, 12, 60);
  ctx.font = "52px serif"; ctx.fillText("🧑‍🌾", 58, 292);
  const rodTip = { x: 196, y: 196 - (phase === "charging" ? power * 0.35 : 0) };
  ctx.strokeStyle = "#d9c9a3"; ctx.lineWidth = 4; ctx.beginPath();
  ctx.moveTo(104, 252); ctx.quadraticCurveTo(158, 208, rodTip.x, rodTip.y); ctx.stroke();
  // line + bobber
  if (phase === "waiting" || phase === "bite" || phase === "reeling") {
    const dip = phase === "bite" ? 9 : Math.sin(now / 420) * 3;
    ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(rodTip.x, rodTip.y); ctx.quadraticCurveTo((rodTip.x + bobber.x) / 2, Math.min(rodTip.y, bobber.y) - 26, bobber.x, bobber.y + dip); ctx.stroke();
    ctx.font = "24px serif"; ctx.textAlign = "center";
    ctx.fillText(phase === "reeling" && fish ? fish.emoji : "🔴", bobber.x, bobber.y + dip + 8);
    if (phase === "bite") { ctx.font = "bold 40px system-ui"; ctx.fillStyle = "#ffe14d"; ctx.fillText("!", bobber.x, bobber.y - 26); }
  }
  for (const s of splash) {
    ctx.strokeStyle = `rgba(200,235,255,${s.a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.32, 0, 0, Math.PI * 2); ctx.stroke();
  }
  // power meter
  if (phase === "charging") {
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(230, 26, 300, 22);
    const g = ctx.createLinearGradient(230, 0, 530, 0);
    g.addColorStop(0, "#4ade80"); g.addColorStop(0.7, "#facc15"); g.addColorStop(1, "#f87171");
    ctx.fillStyle = g; ctx.fillRect(232, 28, 296 * power / 100, 18);
    ctx.fillStyle = "#fff"; ctx.font = "bold 15px system-ui"; ctx.textAlign = "center";
    ctx.fillText(`CAST POWER ${Math.round(power)}% — deeper = rarer fish`, 380, 66);
  }
  // tension + progress meters
  if (phase === "reeling") {
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(180, 24, 400, 24);
    ctx.fillStyle = "#2f9e5f"; ctx.fillRect(180 + 400 * 0.32, 24, 400 * 0.40, 24);
    ctx.fillStyle = "#fff"; ctx.fillRect(180 + 400 * tension / 100 - 3, 18, 6, 36);
    ctx.font = "bold 14px system-ui"; ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    ctx.fillText("TENSION — keep the needle in the green (hold = up, release = down)", 380, 66);
    ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(180, 76, 400, 14);
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(182, 78, 396 * Math.max(0, Math.min(100, progress)) / 100, 10);
  }
  if (phase === "over") {
    ctx.fillStyle = "rgba(4,10,28,.72)"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "bold 38px system-ui";
    ctx.fillText("🎣 Time's up!", W / 2, 190);
    ctx.font = "22px system-ui";
    ctx.fillText(`Score ${score} · ${caught.length} fish caught`, W / 2, 232);
    ctx.font = "30px serif"; ctx.fillText(caught.map((f) => f.emoji).join(" ") || "—", W / 2, 278);
  }
}
function loop(now: number): void {
  const dt = Math.min(0.05, (now - lastTick) / 1000 || 0.016);
  lastTick = now;
  update(dt, now); draw(now);
  raf = requestAnimationFrame(loop);
}
reset();
