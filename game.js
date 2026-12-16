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

function draw() {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
}

loadSpritesheet(draw);
