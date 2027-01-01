// El ritmo de los clips de Google Flow: uno a la vez y con una pausa antes de pedir el siguiente.
// Google no publica cuántos deja hacer. Su ayuda dice que baja la velocidad a quien genera mucho en un día y que, si avisa de “actividad
// inusual”, se espere un poco antes de volver a intentarlo. En este estudio, el aviso salió al pedir varios muy seguidos, después de que Flow
// rechazara algunos. Por eso las pausas son fijas, valen para toda la cuenta (aunque los clips sean de videos distintos) y se alargan cuando algo
// no va bien. Sirven para no ir más rápido de lo que Google deja; no disimulan que esto es un programa.
const MIN = 60000, DIA = 24 * 60 * MIN;
const PAUSA = 2 * MIN; //   entre un clip y el siguiente
const CALMA = 5 * MIN; //   si el anterior falló, si ya van muchos en 24 horas o si Google avisó en ese tiempo
const MUCHOS = 6; //        cuántos clips en 24 horas ya son muchos
const PARADA = 30 * MIN; // después de un aviso de Google, antes de volver a probar
const CLIP = 1.5 * MIN; //  lo que suele tardar Flow con cada uno, para calcular cuánto falta

// Lo de hace más de un día ya no cuenta, y un reloj que se atrasó no alarga la espera.
const reciente = (t, ahora) => (t > 0 && ahora - t < DIA ? Math.min(t, ahora) : 0);
const pedidos = (d, ahora) => (d.pedidos || []).filter((t) => reciente(t, ahora));

// Desde cuándo se puede pedir el siguiente clip y por qué. `d` es lo que navegador.js apunta en .navegador/estudio.json.
function turno(d, ahora = Date.now()) {
  const freno = reciente(d.freno, ahora), ultimo = reciente(d.ultimo?.en, ahora), hoy = pedidos(d, ahora).length;
  const por = freno || reciente(d.aviso, ahora) ? 'aviso' : ultimo && d.ultimo.mal ? 'fallo' : hoy >= MUCHOS ? 'muchos' : '';
  return { a: Math.max(ultimo && ultimo + (por ? CALMA : PAUSA), freno && freno + PARADA), por, hoy };
}
// Los minutos que llevará hacer n clips, con sus pausas.
function minutos(d, n, ahora = Date.now()) {
  const { a, por, hoy } = turno(d, ahora);
  let t = Math.max(0, a - ahora) + n * CLIP;
  for (let i = 1; i < n; i++) t += (por && por !== 'fallo') || hoy + i >= MUCHOS ? CALMA : PAUSA;
  return Math.ceil(t / MIN);
}

// Lo que hay que apuntar al pedir un clip y cuando termina, bien o mal. `freno`: true si Google pidió parar, false si contestó otra cosa y nada si
// no contestó. `aviso` recuerda la última vez que pidió parar aunque el clip siguiente salga bien: ese día se va con calma.
const pide = (d, t = Date.now()) => ({ pedidos: [...pedidos(d, t), t], ultimo: { en: t, mal: false }, aviso: d.freno || d.aviso || 0 });
const acaba = ({ mal = false, freno = mal ? undefined : false } = {}, t = Date.now()) => ({ ultimo: { en: t, mal }, ...(freno === undefined ? {} : { freno: freno ? t : 0 }) });

module.exports = { PAUSA, CALMA, PARADA, acaba, minutos, pide, turno };
