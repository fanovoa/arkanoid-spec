// r=red, y=yellow, c=cyan, m=magenta, h=hotpink, g=green, .=vacío
const LEVELS = [
  { name: 'Filas', rows: [
    'rrrrrrrrrr', 'yyyyyyyyyy', 'cccccccccc',
    'mmmmmmmmmm', 'hhhhhhhhhh', 'gggggggggg',
  ] },                                            // 60 bloques
  { name: 'Damero', rows: [
    'r.r.r.r.r.', '.y.y.y.y.y', 'c.c.c.c.c.',
    '.m.m.m.m.m', 'h.h.h.h.h.', '.g.g.g.g.g',
  ] },                                            // 30 bloques
  { name: 'Pirámide', rows: [
    '....rr....', '...yyyy...', '..cccccc..',
    '.mmmmmmmm.', 'hhhhhhhhhh', 'gggggggggg',
  ] },                                            // 40 bloques
  { name: 'Rombo', rows: [
    '....rr....', '...yyyy...', '..cccccc..', '.mmmmmmmm.',
    '..hhhhhh..', '...gggg...', '....rr....',
  ] },                                            // 32 bloques
  { name: 'Muro', rows: [
    'rrrrrrrrrr', 'yyyyyyyyyy', 'cccccccccc', 'mmmmmmmmmm',
    'hhhhhhhhhh', 'gggggggggg', 'rrrrrrrrrr', 'yyyyyyyyyy',
  ] },                                            // 80 bloques
];
