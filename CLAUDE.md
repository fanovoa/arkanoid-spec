# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado del proyecto

Juego de Arkanoid en HTML, CSS y JavaScript puro, **cero dependencias** (sin npm, bundler ni framework). El juego está implementado (ver README y `specs/`). No hay build, lint ni tests; para probarlo se abre `index.html` en el navegador (o un servidor estático, necesario si se carga el PNG desde `file://` y se lee el canvas).

## Arquitectura

- `index.html` (raíz) carga, en este orden y sin módulos ES: `assets/spritesheet.js` → `levels.js` → `game.js`. Todo comparte globales.
- `game.js`: constantes (`BLOCK`, `PADDLE`, `BALL`, `PAUSE_MENU`), objeto único `state` (`mode`: ready/playing/levelup/won/lost; `paused` es un flag aparte de `mode`), bucle `update(dt)`/`draw()`, colisiones AABB, audio (Web Audio con respaldo `<audio>`) y menú de pausa dibujado en el canvas.
- `levels.js`: `LEVELS`, 5 niveles como filas de texto (`r y c m h g`, `.` = vacío). El menú de pausa asume exactamente 5 niveles.
- `style.css`: fondo oscuro y canvas centrado.

- `assets/spritesheet.js`: script clásico (sin módulos ES) que expone funciones y constantes globales; debe cargarse con `<script>` antes del código del juego.
  - `loadSpritesheet(cb)`: carga `assets/spritesheet-breakout.png` una sola vez, lo copia a un canvas offscreen y llama a los callbacks. La ruta es relativa al HTML, así que el `index.html` debe estar en la raíz.
  - `SPRITES` (paddle, ball, `blocks[color]`) y `EXPLOSION_FRAMES[color]` (4 frames por color) son recortes `{sx, sy, sw, sh}` del spritesheet. `EXPLOSION_DURATION` = 150 (ms).
  - `drawSprite(ctx, name, x, y, w, h)`: `name` es `paddle`, `ball` o `block_<color>`. `drawFrame(ctx, frame, ...)` dibuja un frame de explosión. Ambas son no-op hasta que el spritesheet termina de cargar.
  - Colores de bloque: gray, red, yellow, cyan, magenta, hotpink, green. Las explosiones de `gray` reutilizan los frames de `red`.
- `assets/sounds/`: `ball-bounce.mp3` (rebote) y `break-sound.mp3` (bloque roto).

## Desarrollo guiado por specs

Toda funcionalidad nueva parte de una spec en `specs/NN-slug.md` (numeración correlativa; `specs/.spec-config.yml` configura el flujo `/spec-impl`). Hoy hay 4 specs, todas `Implementado`. Antes de tocar código, escribir o actualizar la spec; no mezclar varias funcionalidades en una.

Estructura obligatoria de cada spec, en este orden:

1. Título `# SPEC NN — Nombre` y cabecera en citas: `Status` (Borrador → Implementado), `Depends on` (specs previas), `Date` (YYYY-MM-DD) y `Objective` (una frase).
2. `## Alcance`: lista **Dentro** y **Fuera de alcance (para specs futuras)**.
3. `## Modelo de datos`: constantes y campos de `state` que cambian, con fragmentos de código, y qué archivos no se modifican.
4. `## Plan de implementación`: pasos numerados y pequeños; cada uno termina en una `Prueba:` observable.
5. `## Criterios de aceptación`: checklist `- [ ]` verificable a mano en el navegador (incluye "sin errores en consola").
6. `## Decisiones`: **Sí:** / **No:** con el porqué; indicar si es "Decisión del usuario" o "Interpretación de Claude".
7. `## Riesgos`: tabla Riesgo | Mitigación.
8. `## Lo que **no** está en esta spec`: lo excluido; cada punto, si se aborda, va en su propia spec.

Reglas:

- Implementar siguiendo el plan paso a paso, verificando la `Prueba:` de cada paso. Con `AutoCommitSteps: false` no se hace commit por paso salvo que el usuario lo pida.
- Si durante la implementación el usuario cambia algo, actualizar la spec (incluida la sección Decisiones) para que refleje lo construido, y solo entonces marcar `Status: Implementado`.
- Mantener README y este archivo coherentes con las specs implementadas.

## Convenciones

- Cero dependencias: sin npm, bundler ni módulos ES; no añadir ninguno sin una spec que lo justifique.
- Idioma del proyecto y de las respuestas: español.
- `.claude/skills/gato`: skill local que hace responder a Claude como gato ("miau" + caritas) en la prosa; el código, comandos y commits se mantienen exactos.
