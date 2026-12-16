# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado del proyecto

Juego de Arkanoid en HTML, CSS y JavaScript puro, **cero dependencias** (sin npm, bundler ni framework). Según el README, el juego todavía no está implementado: hoy solo existen los assets y el módulo de sprites. No hay `index.html`, build, lint ni tests; para probarlo se abre el HTML en el navegador (o un servidor estático, necesario si se carga el PNG desde `file://` y se lee el canvas).

## Arquitectura

- `assets/spritesheet.js`: script clásico (sin módulos ES) que expone funciones y constantes globales; debe cargarse con `<script>` antes del código del juego.
  - `loadSpritesheet(cb)`: carga `assets/spritesheet-breakout.png` una sola vez, lo copia a un canvas offscreen y llama a los callbacks. La ruta es relativa al HTML, así que el `index.html` debe estar en la raíz.
  - `SPRITES` (paddle, ball, `blocks[color]`) y `EXPLOSION_FRAMES[color]` (4 frames por color) son recortes `{sx, sy, sw, sh}` del spritesheet. `EXPLOSION_DURATION` = 150 (ms).
  - `drawSprite(ctx, name, x, y, w, h)`: `name` es `paddle`, `ball` o `block_<color>`. `drawFrame(ctx, frame, ...)` dibuja un frame de explosión. Ambas son no-op hasta que el spritesheet termina de cargar.
  - Colores de bloque: gray, red, yellow, cyan, magenta, hotpink, green. Las explosiones de `gray` reutilizan los frames de `red`.
- `assets/sounds/`: `ball-bounce.mp3` (rebote) y `break-sound.mp3` (bloque roto).

## Convenciones

- Idioma del proyecto y de las respuestas: español.
- `.claude/skills/gato`: skill local que hace responder a Claude como gato ("miau" + caritas) en la prosa; el código, comandos y commits se mantienen exactos.
