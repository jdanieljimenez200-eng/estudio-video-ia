# Estudio de video: guía para cualquier agente (Codex, Antigravity, OpenCode, Muse, Claude…)

**Antes de hacer nada, lee completo [`CLAUDE.md`](CLAUDE.md).** Es la única fuente de las reglas del
estudio y vale para ti aunque su nombre mencione a Claude. Este archivo solo explica cómo aplicarlas
desde otra herramienta; si algo se contradice, manda `CLAUDE.md`.

Lo que nunca se negocia: habla en español, no mezcles marcas, no construyas sin guion aprobado, no
inventes datos `[PENDIENTE]`, no sobrescribas finales y **no toques nada en `entrada/`** ni en `material-externo/` (solo
lectura, tampoco con comandos de terminal).

## Equivalencias
| En `CLAUDE.md` dice | Tú haces |
|---|---|
| Comando `/crear`, `/editar`, `/shorts`, `/marcas`, `/nueva-marca`, `/peticiones`, `/virales`, `/skills-virales`, `/skills-repositorio` | Abre `.claude/commands/[comando].md` y síguelo. Lo que el usuario escriba después del comando son sus `$ARGUMENTS`. |
| Carga la skill `X` | Lee `.claude/skills/X/SKILL.md` (o `.agents/skills/X/SKILL.md`) completo y sigue sus enlaces. Para cualquier video empieza por `hyperframes`. No abras las que vengan en `sin-skills` ni las de `skills-apagadas/estudio.json`. |
| Herramientas propias de Claude Code | Usa la equivalente que tengas. Si no existe, dilo; no la simules. |

En `.agents/skills/` hay skills adicionales del proyecto y las que el usuario añadió desde el panel (sección 6 de `peticiones.md`).

## Entorno
- El estudio funciona en Windows, Mac y Linux: usa la terminal que tengas y rutas con `/`. HyperFrames está en `node_modules`: usa siempre `npx hyperframes …`. FFmpeg está en el PATH.
- Para sacar un MP4 usa `python herramientas/render_mp4.py` (ver `CLAUDE.md`): el render directo deja una franja negra.
- El sonido se mezcla y se revisa con `python herramientas/sonido.py`, nunca a ojo (`docs/TECNICAS-AVANZADAS.md`, sección 3b).
- Las escenas 3D se hacen con `python herramientas/blender.py`, si Blender está instalado (sección 3c).
- Espera a que terminen los renders antes de dar algo por hecho.
- En las notas de `peticiones/*.json` firma con tu nombre en `de`: `codex`, `antigravity`, `opencode` o `muse`.
