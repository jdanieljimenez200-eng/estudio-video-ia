# Recetas de animación 3D

La idea de cada efecto y los números que funcionaron. Los nombres son una sugerencia para tu propio código.

## Reglas del motor (HyperFrames)

- Todo se calcula con el tiempo: `render3D(t)` da siempre la misma imagen para el mismo `t`. Nada de `Math.random()`,
  `Date` ni sumar posiciones cuadro a cuadro. Para "azar" usa una semilla fija (`rnd`).
- El gancho cabe entero en constantes: `T_BRAKE` (golpe), `T_BODY` (revelación), `T_VENN` (siguiente escena).
- `gsap.timeline({ paused: true })` y `window.__timelines = { main: tl }`.

## 1. Objeto reconocible sin modelos descargados (`loftGeometry`)

Un coche no es una caja: es una silueta. Se define con pocos puntos clave a lo largo y se "estira una piel" entre ellos.

1. Tres listas `[x, valor]`: altura de arriba, altura de abajo y medio ancho (`BODY` y `CAB`).
2. En cada `x` se dibuja un contorno de superelipse (`n: 3.4` = caja redondeada). Unas 110 secciones × 40 puntos.
3. Cada punta se cierra con 6 secciones que se encogen (`cap`).
4. Cristales, puertas, manijas y pasos de rueda **se pintan** en una textura de `canvas` (`carTextures`).
5. Detalles que lo hacen creíble: llantas con rin, faros con brillo, calaveras, espejos, placa y **sombra en el piso**.
6. Material `MeshPhysicalMaterial`: `roughness 0.34`, `metalness 0.45`, `clearcoat 0.8`, `envMapIntensity 0.62`.

Sirve igual para otros objetos: silla, celular, mochila, volante, zapato.

## 2. Golpe y abolladura (`crumple` y `poseCrash`)

| Momento | Qué pasa | Valor |
|---|---|---|
| Antes | Se acerca sin suavizado | 10.5 m/s |
| Golpe | Destello dorado en pantalla | sube en 0.04 s, se va en 0.34 s, opacidad 0.62 |
| 0 – 0.26 s | Se abolla (exponencial de salida) | 0.64 m de aplastamiento |
| 0 – 0.75 s | Chispas a velocidad real | 70 |
| 0 – 1.1 s | Tiembla la cámara y decae | `exp(-d * 5.2)`, 0.42 unidades |
| Desde 0.20 s | Cámara lenta en los vidrios | 7.5 % de velocidad, 150 pedazos |
| 0 – 0.85 s | El coche golpeado avanza hacia la cámara | 0.9 m |

El aplastamiento mueve los vértices de la punta con ruido de senos y recalcula normales con `computeVertexNormals()`. Los
faros y la placa se mueven con la lámina; uno de los faros parpadea.

## 3. Radiografía: de sólido a transparente (`ghostMaterial` y `ghost`)

Dos mallas con la misma geometría: la sólida se desvanece y encima aparece una "cáscara" que solo brilla en los bordes
(efecto Fresnel: `pow(1 - abs(dot(normal, vista)), 2.4)`, mezcla aditiva). Dura 0.5 s y va con la palabra clave de la voz.

Para que **no brinque**:
- Lámina en `FrontSide` (nunca `DoubleSide`) y `depthWrite = true` hasta que vaya al 80 % del desvanecido.
- Lo que está adentro se dibuja antes: `renderOrder = -1`.
- Si con `FrontSide` el objeto se ve al revés (por dentro), los triángulos están volteados: cambia `(a, b, c)` por `(a, c, b)`.

Sirve para mostrar el hueso dentro del cuerpo, la pieza dentro de la máquina o la app dentro del teléfono.

## 4. Cámara (`HOOK_CAM` y `hookCam`)

Lista de `[tiempo, posición, a dónde mira, ángulo]`. Primer tramo a velocidad constante; los demás suavizados.

- Ángulo de 50° en la acción (dramático) y de 34° en la revelación (limpio).
- Para ver dos objetos que chocan en vertical, la cámara va **casi sobre el eje del movimiento** (unos 20°) y un poco
  arriba: uno queda cerca y grande, el otro llega desde el fondo. De lado los dos salen chiquitos.
- Último tramo: un acercamiento lento. Nunca congelada.

## 5. Luz por momento (`noche` y `contraste`)

Cambia intensidades según `t`, no enciendas ni apagues luces (obliga a recompilar).

| | Choque | Revelación y tarjetas | Escenas claras |
|---|---|---|---|
| `environmentIntensity` | 0.32 | 0.55 | 1.0 |
| `hemi` | 0.20 | 0.42 | 0.90 |
| `keyLight` | 0.85 | 1.75 | 1.95 |
| `rimGold` (contraluz) | 2.2 | 1.9 | 1.25 |

Brillos de faros y luces del fondo: `Sprite` con textura de degradado, `AdditiveBlending`, `depthWrite: false`, `toneMapped: false`.

## 6. Pantalla con tarjetas (`ESCENA 2: MAPA`)

- Un objeto grande al centro y las tarjetas **a los lados**, cada una con una línea que termina en un punto sobre la zona que nombra.
- Aparecen con la palabra de la voz, entran desde su lado (60 px, `back.out(1.5)`, 0.34 s) y **se quedan**: la idea se acumula.
- Con cada una el 3D reacciona: cae un anillo, se enciende la zona, la columna da un tironcito.
- Anillos vistos de frente parecen barras: inclínalos 0.30 rad.
- Barra de progreso de 3 tramos abajo, con la misma frase que dice la voz.
- Número en cursiva dorada, título de 45 px, dato de 24 px en una sola línea (`white-space: nowrap`).

## 7. Texto

- Título 84 a 88 px, dos líneas, segunda en cursiva de color. Entra con la voz (sube 26 px en 0.30 s, `power3.out`).
- Degradado oscuro **por encima** del 3D y por debajo del texto (`hook-grad`) para que siempre se lea.

## 8. Sonido del golpe

Rechinido que crece → golpe grave (110 → 40 Hz) + crujido de lámina en 4 tiempos + resonancias metálicas + vidrios agudos +
eco corto. La cola se corta 0.2 s después para dejar libre la voz.

Errores que ya costaron un render:
- `impact-bass-1.mp3` es un grave sostenido de 2 s: a volumen 0.40 tapó la voz. Va a 0.08.
- La voz debe quedar cerca de -15 dB por tramo ya normalizada. Compara con `volumen.py`.

## 9. Errores técnicos ya resueltos

| Síntoma | Causa | Arreglo |
|---|---|---|
| Un texto se asoma antes de tiempo | `fromTo` con `immediateRender: false` sin estado inicial | `opacity: 0` en el CSS |
| El fondo nuevo no aparece | Está debajo de otra capa en el HTML | Desvanecer la capa de arriba, no subir la de abajo |
| El título se parte en 3 líneas | Caja angosta | `white-space: nowrap` y caja de 900 px |
| Un objeto lejano desaparece | `far` de la cámara en 60 | `far = 220` |
| La cámara salta entre escenas | El ángulo no se mezcla | Incluir `fov` en `blendStates` |
| El objeto 3D se ve lavado | Demasiada luz ambiente | Bajar `environmentIntensity` y `hemi` |
| El coche 3D "aparece" atravesado por la columna | La columna siempre visible | Ocultarla hasta `T_BODY - 0.10` |
