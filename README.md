# Arkanoid

Juego de Arkanoid (estilo Breakout) hecho con HTML, CSS y JavaScript puro sobre un `<canvas>` de 800×600. **Cero dependencias**: sin npm, bundler ni framework.

## Cómo ejecutarlo

Sirve la carpeta con cualquier servidor estático y abre `index.html`:

```sh
python -m http.server 8000   # luego abre http://localhost:8000
```

Abrir `index.html` directamente (`file://`) funciona, pero el navegador bloquea la lectura del spritesheet en el canvas y la carga de audio con `fetch`; el audio cae a un respaldo con elementos `<audio>`. Con servidor estático todo funciona sin avisos.

## Cómo se juega

Rompe todos los bloques con la pelota sin dejarla caer. Tienes 3 vidas y 5 niveles; la velocidad de la pelota sube con cada nivel (400 px/s + 25 por nivel). Al romper todos los bloques del último nivel ganas.

| Control | Acción |
|---|---|
| Ratón | Mueve la pala |
| `←` `→` / `A` `D` | Mueven la pala |
| Clic / `Espacio` | Lanza la pelota; continúa o reinicia en las pantallas de fin |
| `P` | Pausa / reanuda |
| `M` | Silencia / activa el sonido |

**Menú de pausa:** con `P` aparece `Continuar` y 5 casillas de nivel. Se navega con flechas + `Enter` o con el ratón. Elegir un nivel lo carga de nuevo conservando las vidas.

## Niveles

Definidos en `levels.js` como filas de texto (`r` rojo, `y` amarillo, `c` cian, `m` magenta, `h` rosa, `g` verde, `.` vacío):

1. Filas (60 bloques) · 2. Damero (30) · 3. Pirámide (40) · 4. Rombo (32) · 5. Muro (80)

Para añadir un nivel, agrega un objeto `{ name, rows }` al arreglo `LEVELS`. Hoy el menú de pausa muestra exactamente 5 casillas, así que un sexto nivel requeriría ampliarlo en `game.js`.

## Estructura

```
index.html            Página con el canvas; carga los 3 scripts en orden
style.css             Fondo oscuro y canvas centrado
levels.js             Patrones de los niveles
game.js               Estado, bucle, física, colisiones, audio, dibujo y menú de pausa
assets/
  spritesheet.js      Recortes del spritesheet (pala, pelota, bloques, explosiones)
  spritesheet-breakout.png
  sounds/             ball-bounce.mp3, break-sound.mp3
specs/                Especificaciones de cada funcionalidad
```

Los scripts son clásicos (sin módulos ES) y comparten globales, por eso el orden en `index.html` importa: `spritesheet.js` → `levels.js` → `game.js`.

## Cómo está hecho

- **Bucle de juego:** `requestAnimationFrame` con `dt` acotado a 50 ms; `update(dt)` avanza la física y `draw()` repinta el canvas completo.
- **Estado único:** un objeto `state` con `mode` (`ready`, `playing`, `levelup`, `won`, `lost`) y un flag `paused` aparte, para reanudar exactamente donde se pausó.
- **Colisiones:** rectángulos AABB; en bloques se invierte el eje de menor penetración y se rompe un bloque por golpe. La pala hace rebote especular.
- **Sprites:** `assets/spritesheet.js` recorta un único PNG a un canvas offscreen; `drawSprite` y `drawFrame` son no-op hasta que termina de cargar. Los bloques rotos reproducen una explosión de 4 frames (150 ms).
- **Audio:** Web Audio API (los mp3 se decodifican una vez y cada sonido crea una fuente nueva, así se solapan), con respaldo a `<audio>`.
- **Interfaz:** textos y menú dibujados en el propio canvas, con estética retro (fuente monoespaciada, bordes rectos de 4 px).

## Desarrollo por especificaciones

El juego se construyó de forma incremental a partir de specs en `specs/`, todas implementadas:

1. `01-mvp-jugable`: un nivel, 3 vidas, victoria / game over, ratón y teclado.
2. `02-animacion-destruccion-bloques`: explosión de 4 frames al romper bloques.
3. `03-niveles-y-sonidos`: 5 niveles, velocidad creciente, sonidos y silencio con `M`.
4. `04-pausa-y-ajustes-visuales`: pausa con selector de nivel, bloques centrados y pala más estrecha.

No hay build, lint ni tests: se prueba jugando en el navegador.
