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

initBlocks();
state.paddleX = (W - PADDLE.w) / 2;
stickBall();
loadSpritesheet(draw);
