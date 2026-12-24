// Lista las voces en español de HeyGen (id · nombre). No genera audio ni gasta crédito.
import { heygenAuthHeaders, heygenJSON } from '../.claude/skills/media-use/audio/scripts/lib/heygen.mjs';

const r = await heygenJSON('/voices?engine=starfish&type=public&language=Spanish&limit=100', { headers: await heygenAuthHeaders() });
for (const v of r.data ?? r.voices ?? []) console.log(v.voice_id + '\t' + v.name);
