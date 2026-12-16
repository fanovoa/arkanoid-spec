const W = 800, H = 600;                    // canvas, origen arriba-izquierda
const COLS = 10, ROWS = 6;
const COLORS = ['red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green']; // fila 0..5
const BLOCK = { w: 76, h: 24, cellW: 80, cellH: 28, top: 60 }; // celda de 80 px, bloque centrado
const PADDLE = { w: 128, h: 16, y: 560, speed: 600 };          // px/s
const BALL = { size: 16, speed: 400 };                          // px/s

const state = {
  mode: 'ready',        // 'ready' | 'playing' | 'won' | 'lost'
  lives: 3,
  paddleX: 0,           // borde izquierdo de la pala
  ball: { x: 0, y: 0, vx: 0, vy: 0 },
  blocks: [],           // { x, y, color, alive }
};

const ctx = document.getElementById('game').getContext('2d');

function initBlocks() {
  state.blocks = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      state.blocks.push({
        x: c * BLOCK.cellW + (BLOCK.cellW - BLOCK.w) / 2,
        y: BLOCK.top + r * BLOCK.cellH + (BLOCK.cellH - BLOCK.h) / 2,
        color: COLORS[r],
        alive: true,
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
  drawSprite(ctx, 'paddle', state.paddleX, PADDLE.y, PADDLE.w, PADDLE.h);
  drawSprite(ctx, 'ball', state.ball.x, state.ball.y, BALL.size, BALL.size);
}

const canvas = ctx.canvas;
const keys = {};

function clampPaddle() {
  state.paddleX = Math.max(0, Math.min(W - PADDLE.w, state.paddleX));
}

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (W / rect.width);
  state.paddleX = mx - PADDLE.w / 2;
  clampPaddle();
});

window.addEventListener('keydown', (e) => { keys[e.code] = true; });
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function update(dt) {
  const dir = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0);
  state.paddleX += dir * PADDLE.speed * dt;
  clampPaddle();
  if (state.mode === 'ready') stickBall();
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
