const W = 800, H = 600;                    // canvas, origen arriba-izquierda
const COLOR_OF = { r: 'red', y: 'yellow', c: 'cyan', m: 'magenta', h: 'hotpink', g: 'green' };
const BLOCK = { w: 60, h: 24, cellW: 64, cellH: 28, top: 60, left: 80 }; // celda de 64 px; 80 px libres a cada lado
const PADDLE = { w: 96, h: 16, y: 560, speed: 600 };          // px/s
const BALL = { size: 16, speed: 400, speedStep: 25 };           // px/s; speed = nivel 1

// ponytail: fuente monoespaciada del sistema; para pixel-font real, añadir "Press Start 2P" vía @font-face
const FONT = '"Courier New", Consolas, monospace';

// Menú de pausa retro: botón `Continuar` arriba y 5 casillas de nivel en horizontal debajo.
// pauseRect(i) da el rectángulo de la opción i (0 = Continuar, 1..5 = nivel); sirve para dibujar y para el clic.
const PAUSE_MENU = { contY: 190, contW: 280, contH: 44, tilesY: 290, tileW: 96, tileH: 96, gap: 16 };
const PAUSE_COLORS = ['#ff3b3b', '#ffee00', '#00eaff', '#ff00ff', '#ff69b4']; // un color por nivel
function pauseRect(i) {
  const m = PAUSE_MENU;
  if (i === 0) return { x: (W - m.contW) / 2, y: m.contY, w: m.contW, h: m.contH };
  const total = 5 * m.tileW + 4 * m.gap;
  return { x: (W - total) / 2 + (i - 1) * (m.tileW + m.gap), y: m.tilesY, w: m.tileW, h: m.tileH };
}

const state = {
  mode: 'ready',        // 'ready' | 'playing' | 'levelup' | 'won' | 'lost'
  level: 0,             // índice en LEVELS (0..4)
  muted: false,         // se alterna con la tecla M; no se persiste
  paused: false,        // menú de pausa abierto; mode no cambia
  pauseIndex: 0,        // opción resaltada: 0 = Continuar, 1..5 = Nivel 1..5
  lives: 3,
  paddleX: 0,          // borde izquierdo de la pala
  ball: { x: 0, y: 0, vx: 0, vy: 0 },
  blocks: [],           // { x, y, color, alive, explode }
};

// Web Audio: los mp3 se decodifican una vez y cada play() crea una fuente nueva
// (sin latencia y con solape). Requiere servidor estático: con file:// fetch falla y
// se usa un respaldo con elementos <audio> precargados (reparto circular para solapar).
const audioCtx = new AudioContext();
const SOUNDS = {};   // name -> AudioBuffer
const POOLS = {};    // name -> { els: Audio[], i }
for (const [name, file] of [['bounce', 'ball-bounce'], ['break', 'break-sound']]) {
  const url = 'assets/sounds/' + file + '.mp3';
  fetch(url)
    .then((r) => r.arrayBuffer())
    .then((buf) => audioCtx.decodeAudioData(buf))
    .then((decoded) => { SOUNDS[name] = decoded; })
    .catch((err) => {
      console.warn('Web Audio no disponible para ' + name + ', uso <audio>:', err);
      POOLS[name] = { els: Array.from({ length: 4 }, () => new Audio(url)), i: 0 };
    });
}

function play(name) {
  if (state.muted) return;
  if (SOUNDS[name]) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const src = audioCtx.createBufferSource();
    src.buffer = SOUNDS[name];
    src.connect(audioCtx.destination);
    src.start();
  } else if (POOLS[name]) {
    const p = POOLS[name];
    const el = p.els[p.i++ % p.els.length];
    el.currentTime = 0;
    el.play().catch(() => {});
  }
}

const ctx = document.getElementById('game').getContext('2d');

function initBlocks() {
  state.blocks = [];
  const rows = LEVELS[state.level].rows;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (rows[r][c] === '.') continue;
      state.blocks.push({
        x: BLOCK.left + c * BLOCK.cellW + (BLOCK.cellW - BLOCK.w) / 2,
        y: BLOCK.top + r * BLOCK.cellH + (BLOCK.cellH - BLOCK.h) / 2,
        color: COLOR_OF[rows[r][c]],
        alive: true,
        explode: null,
      });
    }
  }
}

// En 'ready' la pelota va centrada sobre la pala.
function stickBall() {
  state.ball.x = state.paddleX + (PADDLE.w - BALL.size) / 2;
  state.ball.y = PADDLE.y - BALL.size;
}

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
  for (const b of state.blocks) {
    if (b.alive) drawSprite(ctx, 'block_' + b.color, b.x, b.y, BLOCK.w, BLOCK.h);
  }
  for (const b of state.blocks) {
    if (b.alive || b.explode === null) continue;
    const f = Math.min(3, Math.floor(b.explode / (EXPLOSION_DURATION / 4)));
    drawFrame(ctx, EXPLOSION_FRAMES[b.color][f], b.x, b.y, BLOCK.w, BLOCK.h);
  }
  drawSprite(ctx, 'paddle', state.paddleX, PADDLE.y, PADDLE.w, PADDLE.h);
  if (state.mode !== 'lost') drawSprite(ctx, 'ball', state.ball.x, state.ball.y, BALL.size, BALL.size);
  ctx.fillStyle = '#fff';
  for (let i = 0; i < state.lives; i++) drawSprite(ctx, 'ball', 10 + i * 22, 8, 20, 20);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 18px ' + FONT;
  ctx.fillText('NIVEL ' + (state.level + 1) + '/' + LEVELS.length, W - 10, 18);
  if (state.muted) ctx.fillText('SILENCIADO', W - 10, 40);

  if (state.mode === 'won' || state.mode === 'lost' || state.mode === 'levelup') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 48px ' + FONT;
    const title = { won: '¡VICTORIA!', lost: 'GAME OVER', levelup: 'NIVEL SUPERADO' }[state.mode];
    ctx.fillText(title, W / 2, H / 2 - 20);
    ctx.font = 'bold 20px ' + FONT;
    ctx.fillText(state.mode === 'levelup' ? 'Clic o Espacio para continuar' : 'Clic o Espacio para reiniciar', W / 2, H / 2 + 30);
  }

  if (state.paused) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 56px ' + FONT;
    ctx.fillStyle = '#ff00ff';            // sombra desplazada, estilo arcade
    ctx.fillText('PAUSA', W / 2 + 4, 124);
    ctx.fillStyle = '#00eaff';
    ctx.fillText('PAUSA', W / 2, 120);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px ' + FONT;
    ctx.fillText('ELIGE NIVEL', W / 2, PAUSE_MENU.tilesY - 22);

    for (let i = 0; i <= 5; i++) {
      const r = pauseRect(i);
      const color = i === 0 ? '#fff' : PAUSE_COLORS[i - 1];
      const sel = i === state.pauseIndex;
      ctx.fillStyle = sel ? color : '#000';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = color;               // borde de 4 px sin redondeo
      ctx.lineWidth = 4;
      ctx.strokeRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
      ctx.fillStyle = sel ? '#000' : color;
      if (i === 0) {
        ctx.font = 'bold 22px ' + FONT;
        ctx.fillText('CONTINUAR', r.x + r.w / 2, r.y + r.h / 2);
      } else {
        ctx.font = 'bold 44px ' + FONT;
        ctx.fillText(String(i), r.x + r.w / 2, r.y + 40);
        ctx.font = 'bold 13px ' + FONT;
        ctx.fillText(LEVELS[i - 1].name.toUpperCase(), r.x + r.w / 2, r.y + r.h - 18);
      }
    }
  }
}

const canvas = ctx.canvas;
const keys = {};

function clampPaddle() {
  state.paddleX = Math.max(0, Math.min(W - PADDLE.w, state.paddleX));
}

// Opción del menú de pausa bajo el cursor (0..5), o -1 si no hay ninguna.
function pauseHit(e) {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (W / rect.width);
  const my = (e.clientY - rect.top) * (H / rect.height);
  for (let i = 0; i <= 5; i++) {
    const r = pauseRect(i);
    if (mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h) return i;
  }
  return -1;
}

canvas.addEventListener('mousemove', (e) => {
  if (state.paused) {
    const i = pauseHit(e);
    if (i >= 0) state.pauseIndex = i;
    return;
  }
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (W / rect.width);
  state.paddleX = mx - PADDLE.w / 2;
  clampPaddle();
});

const LAUNCH_ANGLE = Math.PI / 6; // 30° desde la vertical

function restart() {
  state.lives = 3;
  state.level = 0;
  initBlocks();
  state.mode = 'ready';
  stickBall();
}

// Pasa al siguiente nivel conservando las vidas.
function nextLevel() {
  state.level++;
  initBlocks();
  state.mode = 'ready';
  stickBall();
}

// Carga el nivel n (índice) conservando las vidas y cierra el menú de pausa.
function loadLevel(n) {
  state.level = n;
  initBlocks();
  state.mode = 'ready';
  stickBall();
  state.paused = false;
}

// Activa una opción del menú de pausa: 0 reanuda, 1..5 carga ese nivel.
function chooseOption(i) {
  if (i === 0) state.paused = false;
  else loadLevel(i - 1);
}

// Navegación del menú: izquierda/derecha entre casillas (con vuelta), abajo/arriba entre Continuar y la fila.
function pauseNav(code) {
  const i = state.pauseIndex;
  if (code === 'ArrowDown' && i === 0) state.pauseIndex = 1;
  else if (code === 'ArrowUp' && i > 0) state.pauseIndex = 0;
  else if (code === 'ArrowRight' && i > 0) state.pauseIndex = i % 5 + 1;
  else if (code === 'ArrowLeft' && i > 0) state.pauseIndex = (i + 3) % 5 + 1;
  else if (code === 'Enter') chooseOption(i);
}

// Clic o Espacio: lanza la pelota, o reinicia si hay un overlay.
function launch() {
  if (state.paused) return;
  if (state.mode === 'won' || state.mode === 'lost') { restart(); return; }
  if (state.mode === 'levelup') { nextLevel(); return; }
  if (state.mode !== 'ready') return;
  audioCtx.resume(); // el navegador exige un gesto del usuario para activar el audio
  const side = Math.random() < 0.5 ? -1 : 1;
  const speed = BALL.speed + state.level * BALL.speedStep;
  state.ball.vx = side * speed * Math.sin(LAUNCH_ANGLE);
  state.ball.vy = -speed * Math.cos(LAUNCH_ANGLE);
  state.mode = 'playing';
}

canvas.addEventListener('click', (e) => {
  if (state.paused) {
    const i = pauseHit(e);
    if (i >= 0) chooseOption(i);   // un clic fuera de las opciones no hace nada
    return;
  }
  launch();
});
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) launch(); }
  if (state.paused && !e.repeat) pauseNav(e.code);
  if (e.code === 'KeyM' && !e.repeat) state.muted = !state.muted;
  if (e.code === 'KeyP' && !e.repeat && (state.paused || state.mode === 'ready' || state.mode === 'playing')) {
    state.paused = !state.paused;
    state.pauseIndex = 0;
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function update(dt) {
  if (state.paused) return;
  for (const k of state.blocks) {
    if (k.explode === null) continue;
    k.explode += dt * 1000;
    if (k.explode >= EXPLOSION_DURATION) k.explode = null;
  }
  const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  state.paddleX += dir * PADDLE.speed * dt;
  clampPaddle();
  if (state.mode === 'ready') { stickBall(); return; }
  if (state.mode !== 'playing') return;

  const b = state.ball;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx); play('bounce'); }
  else if (b.x > W - BALL.size) { b.x = W - BALL.size; b.vx = -Math.abs(b.vx); play('bounce'); }
  if (b.y < 0) { b.y = 0; b.vy = Math.abs(b.vy); play('bounce'); }

  // Pala: rebote especular solo si la pelota baja.
  if (b.vy > 0 && overlaps(b.x, b.y, BALL.size, BALL.size, state.paddleX, PADDLE.y, PADDLE.w, PADDLE.h)) {
    b.y = PADDLE.y - BALL.size;
    b.vy = -Math.abs(b.vy);
    play('bounce');
  }

  // Bloques: se rompe uno por golpe; se invierte el eje de menor penetración.
  for (const k of state.blocks) {
    if (!k.alive || !overlaps(b.x, b.y, BALL.size, BALL.size, k.x, k.y, BLOCK.w, BLOCK.h)) continue;
    k.alive = false;
    k.explode = 0;
    play('break');
    const ox = Math.min(b.x + BALL.size - k.x, k.x + BLOCK.w - b.x);
    const oy = Math.min(b.y + BALL.size - k.y, k.y + BLOCK.h - b.y);
    if (ox < oy) {
      b.vx = -b.vx;
      b.x += b.x + BALL.size / 2 < k.x + BLOCK.w / 2 ? -ox : ox;
    } else {
      b.vy = -b.vy;
      b.y += b.y + BALL.size / 2 < k.y + BLOCK.h / 2 ? -oy : oy;
    }
    if (!state.blocks.some((x) => x.alive)) state.mode = state.level < LEVELS.length - 1 ? 'levelup' : 'won';
    break;
  }

  // Pérdida de pelota: sale por abajo.
  if (b.y > H) {
    state.lives--;
    if (state.lives > 0) { state.mode = 'ready'; stickBall(); }
    else state.mode = 'lost';
  }
}

function overlaps(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

let last = 0;
function loop(t) {
  const dt = Math.min((t - last) / 1000, 0.05);
  last = t;
  update(dt);
  draw();
  requestAnimationFrame(loop);
}

initBlocks();
state.paddleX = (W - PADDLE.w) / 2;
stickBall();
loadSpritesheet(() => requestAnimationFrame((t) => { last = t; loop(t); }));
