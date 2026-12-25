// Contenido de la sección Guía. Es HTML propio y fijo: aquí no entra texto de usuarios ni de agentes.
const GUIA = [
{ id: 'empezar', titulo: 'Tu primer video en 4 pasos', html: `
<ol class="pasos">
<li><b>Pide.</b> Escribe la idea en Inicio, elige la marca y pulsa “Guardar y empezar ya”.</li>
<li><b>Revisa el guion.</b> La petición pasa a “Te toca a ti”. Ábrela, lee la propuesta y pulsa “Aprobar y continuar”, o escribe qué cambiar y pulsa “Pedir cambios”.</li>
<li><b>Mira la prueba.</b> El agente construye una versión rápida y vuelve a “Te toca a ti”. Abre la petición y ahí mismo ves el video.</li>
<li><b>Recibe el final.</b> Al aprobar la prueba, sale el video en máxima calidad. Lo encuentras en Entregas.</li>
</ol>
<p>Nada se construye ni se entrega sin que tú lo apruebes.</p>` },

{ id: 'sugerencias', titulo: 'Sugerencias al escribir', html: `
<p>Cuando una caja de texto está vacía, el panel te propone en gris qué poner. En Inicio puede ser algo pendiente, como revisar un guion o escribir los copys de tu último video, o una idea para tu marca. En una petición, una respuesta para el guion o la prueba.</p>
<div class="tab"><table><tr><th>Tecla</th><th>Qué hace</th></tr>
<tr><td><b>Tab</b> o <b>→</b></td><td>Escribe la sugerencia en la caja, para que la cambies a tu gusto</td></tr>
<tr><td><b>↓</b> y <b>↑</b></td><td>Enseñan otra</td></tr>
<tr><td><b>Enter</b></td><td>En Inicio, abre lo que dice la sugerencia</td></tr>
<tr><td><b>Esc</b></td><td>En Inicio, la quita</td></tr></table></div>
<p>También puedes pulsar las teclas dibujadas con el mouse. Si empiezas a escribir, la sugerencia desaparece. Nunca se envía ni se aprueba nada solo.</p>
<p>No hacen consultas aparte a la IA: salen de lo que ya hay en tu panel y de lo que la IA deja anotado al terminar cada paso.</p>` },

{ id: 'pedir', titulo: 'Cómo pedir bien', html: `
<p>Una buena petición responde cinco cosas: para quién es, qué quieres lograr, el mensaje principal, qué debe aparecer y qué no quieres.</p>
<div class="tab"><table><tr><th>En vez de</th><th>Escribe</th></tr>
<tr><td>Un video de mi cafetería</td><td>Reel de 20 s para que venga gente de oficina por la mañana. Mensaje: café recién tostado en 3 minutos. Que se vean la barra y las tazas, y cierre con la dirección. Sin emojis.</td></tr>
<tr><td>Hazlo más dinámico</td><td>Cambia de escena cada 2 segundos y haz más grande el texto del principio.</td></tr>
<tr><td>No me gustó</td><td>El gancho es lento. Empieza directo con la pregunta y quita la música triste.</td></tr></table></div>
<p>Si no sabes cómo se llama un efecto, descríbelo o pide “muéstrame 3 opciones”. El catálogo completo está al final de esta guía.</p>` },

{ id: 'estados', titulo: 'Qué significa cada columna', html: `
<div class="tab"><table><tr><th>Columna</th><th>Qué pasa</th><th>Qué haces tú</th></tr>
<tr><td>Nuevas</td><td>La idea está guardada, nadie la trabaja todavía</td><td>Ábrela y pulsa “Empezar ya”</td></tr>
<tr><td>En proceso</td><td>Un agente la está trabajando o quedó a medias</td><td>Espera. Si nadie trabaja en ella, pulsa “Continuar”</td></tr>
<tr><td>Te toca a ti</td><td>Hay un guion o una prueba por aprobar, preguntas, o falta material</td><td>Responde, aprueba o sube los archivos</td></tr>
<tr><td>Listas</td><td>El video final está entregado</td><td>Búscalo en Entregas. Aún puedes pedir cambios: saldrá una versión nueva</td></tr></table></div>
<p>El panel trabaja una petición a la vez. Las demás esperan en cola.</p>` },

{ id: 'modelos', titulo: 'Elegir el modelo', html: `
<p>Cada IA tiene varios modelos: los más ligeros van rápido y gastan poco; los más potentes cuidan más el detalle. Pulsa la escena animada de Inicio, o el nombre del modelo en la barra lateral, para cambiarlo.</p>
<ul>
<li>La escena es siempre el mismo mini video de 8 segundos, así comparas solo el acabado. Es una <b>ilustración dibujada por el panel</b>, no un video hecho por ese modelo.</li>
<li>Las barras de nivel ordenan los modelos dentro de una misma IA. No sirven para comparar Claude con Gemini.</li>
<li>Un modelo potente no arregla una idea poco clara ni una mala grabación.</li>
<li>El modelo se aplica a lo que empieces desde ese momento. Lo que ya está en marcha sigue con el suyo.</li>
<li>Si tu cuenta no puede usar un modelo de Claude, aparece como <b>Sin créditos extra</b> o <b>No incluido en tu plan</b>. Si el panel lo descubre al empezar, sigue con Opus o Sonnet y te deja una nota. Nunca cambia solo a uno que gaste más.</li>
<li>Antigravity también ofrece modelos de Claude, con un cupo aparte: útiles cuando se acaba el de Gemini.</li>
</ul>` },

{ id: 'otras-ias', titulo: 'Usar cualquier otra IA', html: `
<p>En “Trabajar con” hay cuatro opciones. Claude, Codex y Antigravity usan su propia cuenta. <b>OpenCode</b> es la puerta a las demás: OpenRouter, DeepSeek, modelos de tu computadora con Ollama o LM Studio, y muchas más.</p>
<ol class="pasos">
<li>Elige OpenCode y pulsa “Activarlo”. Son dos comandos que se pegan una sola vez.</li>
<li>Pulsa “Elegir modelo de OpenCode” y busca el tuyo.</li>
<li>Pide el video como siempre.</li>
</ol>
<ul>
<li>Un modelo pequeño puede servir para copys o ideas, pero suele quedarse a medias con un video completo. Haz primero una prueba corta.</li>
<li>Los modelos gratuitos pueden guardar lo que envías para mejorar el modelo. No los uses con datos privados.</li>
<li>Google Flow y la voz de Google con tu Chrome solo funcionan con Claude o Antigravity.</li>
<li>El panel no guarda tus claves ni sabe cuánto llevas gastado con cada proveedor: míralo en su página.</li>
</ul>` },

{ id: 'consumo', titulo: 'Cuánto te queda de cada plan', html: `
<p>En la barra lateral, debajo de “Trabajar con”, ves cuánto le queda al agente elegido. Con el equipo aparecen los dos. Pulsa ahí para ver el detalle y a qué hora se renueva.</p>
<ul>
<li>Es un <b>porcentaje</b>, porque así lo informan los planes: no dan un número de tokens.</li>
<li>Hay dos límites a la vez: uno cada 5 horas y otro semanal. La barra pequeña muestra el que esté más bajo.</li>
<li>Consultarlo no gasta nada. Se actualiza solo cada 5 minutos.</li>
<li>Cuenta todo lo que haces con esa cuenta, también fuera del panel.</li>
</ul>
<p>Con menos de 10% conviene esperar a que se renueve o cambiar de agente: si se acaba a mitad de un video, el trabajo se detiene y tendrás que pulsar “Continuar”.</p>` },

{ id: 'voz', titulo: 'Voz del video', html: `
<p>En una petición nueva eliges quién pone la voz. Con <b>HeyGen</b> la genera el agente cuando apruebas el guion. Con las demás te damos el texto exacto, generas el audio y lo subes a la petición.</p>
<div class="tab"><table><tr><th>Herramienta</th><th>Costo</th><th>Ten en cuenta</th></tr>
<tr><td>HeyGen</td><td>Pocos segundos gratis al mes</td><td>Automática</td></tr>
<tr><td>Google AI Studio</td><td>Gratis, con límite diario</td><td>Automática con tu Chrome: pulsa “Generar con mi Chrome” en la petición. La hace Claude o Antigravity, con tu sesión de Google. No escribas datos privados. Revisa sus condiciones antes de usarla en anuncios</td></tr>
<tr><td>Voicebox</td><td>Gratis</td><td>Se instala en tu computadora</td></tr>
<tr><td>VoiceStudio</td><td>Gratis</td><td>Se instala en tu computadora, unos 10 GB. Va mejor con tarjeta gráfica de 8 GB o más</td></tr>
<tr><td>Fish Audio</td><td>Unos minutos gratis al mes</td><td>Lo gratis es solo para uso personal; para un negocio pide plan de pago</td></tr>
<tr><td>La grabo yo</td><td>Gratis</td><td>Basta el celular y un lugar sin ruido</td></tr></table></div>
<ul>
<li>Lee el texto en voz alta antes de aprobar: aprobar el guion autoriza a generar esa voz una vez.</li>
<li>HeyGen usa los segundos de tu plan, que se renuevan cada mes. Si se acaban, el agente se detiene y te da el texto; nunca compra más.</li>
<li>Cada marca tiene su propia voz, anotada en su ficha.</li>
</ul>` },

{ id: 'externos', titulo: 'Google Flow y otras herramientas externas', html: `
<p>A veces un video necesita una toma que el estudio no puede fabricar, por ejemplo una persona caminando o un producto en una escena real. Eso se genera en una herramienta externa como Google Flow.</p>
<blockquote><b>Nada se genera sin tu permiso.</b> Puedes hacer los clips tú, o dejar que Claude o Antigravity genere uno en Google Flow con tu Chrome. En ese caso autorizas cada clip y pones un máximo de créditos.</blockquote>
<h3>Qué pasa cuando hace falta</h3>
<ol class="pasos">
<li>La petición pasa a “Te toca a ti” con la etiqueta <b>Sube material</b> y el agente se detiene.</li>
<li>Al abrirla ves una lista de clips. Cada uno trae el texto listo para copiar, el formato y la duración.</li>
<li>Pulsa “Copiar texto” y luego “Abrir Google Flow”. Se abre en otra pestaña; el panel sigue donde estaba.</li>
<li>En Flow pega el texto, elige el mismo formato y genera. Revisa cuántos créditos cuesta antes de generar.</li>
<li>Descarga el clip y arrástralo a su recuadro “Subir aquí”.</li>
<li>Pulsa “Ya subí el material”. El agente sigue desde donde se quedó.</li>
</ol>
<h3>Que lo haga Claude o Antigravity con tu Chrome</h3>
<p>Hace falta <b>Google Chrome</b>; Brave y Edge no sirven para esto. Al pulsar “Generar con mi Chrome” eliges quién lo hace:</p>
<ul><li><b>Claude</b> se conecta con su extensión. Una vez instalada, puedes lanzarlo desde lejos.</li>
<li><b>Antigravity</b> necesita que actives “Allow remote debugging” en <code>chrome://inspect/#remote-debugging</code> y que aceptes el permiso cuando empiece, en menos de 60 segundos. Desactívalo al terminar.</li></ul>
<ol class="pasos">
<li>Una sola vez, para usar Claude: instala la <a href="https://claude.ai/chrome" target="_blank" rel="noopener noreferrer">extensión de Claude para Chrome</a> y entra con tu misma cuenta de Claude. Abre Google Flow e inicia sesión.</li>
<li>Deja Chrome abierto. En el clip pulsa “Generar con mi Chrome” y escribe el máximo de créditos.</li>
<li>Claude abre una pestaña nueva, revisa el costo y genera una vez. Si cuesta más que tu máximo, se detiene sin gastar.</li>
<li>El clip aparece solo en su recuadro. Míralo y, si te gusta, pulsa “Ya subí el material”.</li>
</ol>
<p>Se detiene y te avisa si Flow pide iniciar sesión, demostrar que eres humano, aceptar condiciones o pagar. Funciona solo con la PC encendida. Google puede cambiar su página o limitar el uso automático; si pasa, genera el clip tú con los pasos de arriba.</p>
<h3>Si algo no sale</h3>
<ul>
<li><b>No tienes créditos o el clip no quedó bien:</b> sube los que sí tengas y explica en “Tu respuesta” qué hacer con los demás. El agente buscará otra solución.</li>
<li><b>Cerraste la pestaña:</b> no se pierde nada. La petición te espera el tiempo que necesites.</li>
<li><b>Quieres otra herramienta:</b> usa la que prefieras. El texto sirve igual en otros generadores.</li>
</ul>
<h3>Antes de publicar</h3>
<p>Los videos de Flow llevan una marca invisible de Google que los identifica como hechos con IA, y algunas redes piden avisarlo. No generes clips con la cara de personas reales sin su permiso.</p>
<h3>Dónde quedan esos archivos</h3>
<p>En la carpeta <code>material-externo</code>, separados por marca. También puedes subir clips sin una petición: entra en Material y elige la marca arriba.</p>` },

{ id: 'agentes', titulo: 'Con quién trabajar', html: `
<p>Abajo a la izquierda eliges qué agente hace el trabajo. Todos siguen las mismas reglas y puedes cambiar a mitad de una petición: cada nota dice quién la escribió.</p>
<div class="tab"><table><tr><th>Agente</th><th>Qué necesita</th></tr>
<tr><td>Claude</td><td>Claude Code instalado y con sesión iniciada</td></tr>
<tr><td>Antigravity</td><td>Antigravity CLI instalado y con sesión iniciada</td></tr>
<tr><td>Codex</td><td>La app de Codex y sesión con tu cuenta de ChatGPT. Aún no se ha probado haciendo un video completo</td></tr>
<tr><td>OpenCode</td><td>OpenCode instalado y un modelo elegido. Mira “Usar cualquier otra IA”</td></tr></table></div>
<p>Cada uno gasta del plan de su propia cuenta, solo cuando pulsas un botón que lo pone a trabajar. Construir un video gasta bastante más que un guion.</p>
<p>Trabajan con revisión automática de permisos. Si algo se bloquea, no lo fuerzan: te lo explican en la petición.</p>` },

{ id: 'equipo', titulo: 'Trabajar en equipo', html: `
<p>En “Trabajar con” elige <b>En equipo</b> y decide quién hace cada parte. De inicio viene así:</p>
<ol class="pasos">
<li><b>Claude escribe el guion.</b> Te lo manda para aprobar.</li>
<li><b>Antigravity diseña.</b> Con tu aprobación construye el video y saca la prueba.</li>
<li><b>Claude revisa.</b> Empieza solo: compara la prueba con el guion y la marca, corrige lo que falle y te la manda.</li>
<li><b>Claude hace el final</b> cuando apruebas la prueba.</li>
</ol>
<p>Pulsa “Cambiar equipo” para repartirlo de otra forma. Si pides cambios a la prueba, vuelve a diseño y pasa otra vez por revisión.</p>
<p>En equipo se gasta de los planes de los dos agentes, y tarda algo más porque hay una revisión extra.</p>` },

{ id: 'skills', titulo: 'Añadir skills', html: `
<p>Una skill es una receta escrita que los agentes consultan cuando el trabajo la necesita. Por ejemplo, tu manera de escribir ganchos.</p>
<ul><li><b>Escribirla:</b> ponle nombre, di cuándo usarla y explica los pasos.</li>
<li><b>Traerla de GitHub:</b> pega el enlace del repositorio y pulsa “Revisar”. Verás las skills que trae, sus instrucciones y avisos si incluye programas. Eliges cuáles instalar.</li></ul>
<blockquote>Una skill de otra persona le da órdenes a tus agentes en tu PC. Lee lo que hace e instala solo las de gente en la que confíes. Los avisos ayudan, pero no garantizan que sea segura.</blockquote>
<p>Las que añades las usan todos los agentes. Puedes apagarlas sin perderlas: quedan guardadas en <code>skills-apagadas</code>.</p>` },

{ id: 'marcas', titulo: 'Dar de alta una marca', html: `
<ol class="pasos">
<li>Entra en Marcas y pulsa “Nueva marca”.</li>
<li>Solo el nombre es obligatorio. Al elegir el logo, el panel te propone sus colores para que escojas.</li>
<li>Al terminar se crean sus carpetas y su ficha. Lo que dejaste vacío aparece en “Por completar”.</li>
<li>Sube logo, música con licencia, fuentes, fotos y videos de referencia en “Subir archivos”.</li>
</ol>
<p>Al elegir una marca arriba a la derecha, el panel toma los colores de su ficha. Con “Todas las marcas” vuelve a su aspecto normal.</p>
<p>Las marcas nunca se mezclan: cada video usa solo los colores, fuentes, logo y música de la suya. Los datos que falten no se inventan; el agente te los pregunta.</p>` },

{ id: 'virales', titulo: 'Usar los virales', html: `
<p>Virales es tu colección de videos que funcionan, separada por marca. Hay dos formas de llenarla:</p>
<ul><li><b>Tú guardas un enlace</b> y anotas qué te gustó.</li><li><b>“Buscar tendencias”</b> pone al agente a investigar y a explicar por qué funciona cada ejemplo.</li></ul>
<p>Cuando uno te convenza, pulsa “Adaptar a mi marca” y se abre una petición con la idea ya escrita.</p>
<blockquote>Se adapta la idea: el gancho, el ritmo o la estructura. Nunca se descargan ni se copian videos, música o textos de otros. Abre siempre el enlace para comprobar que el ejemplo sigue disponible.</blockquote>` },

{ id: 'versiones', titulo: 'Versiones del video y lupa', html: `
<p>Al crear una petición eliges qué archivos quieres recibir: uno solo o varios. Puedes cambiarlo cuando apruebes la prueba.</p>
<div class="tab"><table><tr><th>Versión</th><th>Para qué</th></tr>
<tr><td>Normal</td><td>Full HD. La que se publica en redes</td></tr>
<tr><td>4K</td><td>Pantallas grandes. Tarda y pesa mucho más; una grabación que no sea 4K solo se agranda</td></tr>
<tr><td>Sin música</td><td>Para ponerle un audio de tendencia dentro de la red</td></tr>
<tr><td>Ligero</td><td>Para enviar por WhatsApp o correo</td></tr></table></div>
<p><b>Lupa:</b> al abrir una foto, pasa el mouse por encima para verla de cerca y gira la rueda para acercar más. El botón “Lupa” la apaga.</p>
<p><b>¿Dudas?</b> Pasa el mouse por cualquier signo <b>?</b> para saber qué hace esa opción.</p>` },

{ id: 'copys', titulo: 'Copys con hashtags', html: `
<p>Abre un video en <b>Entregas</b> y pulsa <b>Copys y hashtags</b>. Elige dónde publicas y recibes dos opciones por red, con botón para copiar.</p>
<p>También puedes marcar las redes al crear una petición: los copys se escriben solos cuando el video final está listo.</p>
<div class="tab"><table><tr><th>Red</th><th>Qué recibes</th></tr>
<tr><td>Instagram</td><td>Texto y hasta 5 hashtags</td></tr>
<tr><td>TikTok</td><td>Texto corto y hasta 5 hashtags</td></tr>
<tr><td>Facebook</td><td>Texto y hasta 3 hashtags</td></tr>
<tr><td>YouTube</td><td>Título, descripción y 3 hashtags</td></tr></table></div>
<p>Si no te convencen, pulsa <b>Escribir otros</b> y di qué cambiar. Los anteriores no se pierden.</p>
<blockquote>Usan el tono y los datos de la ficha de tu marca. Revisa siempre precios, fechas y promociones antes de publicar. El panel no publica nada por ti.</blockquote>` },

{ id: 'eliminar', titulo: 'Eliminar y vaciar', html: `
<p>En la columna <b>Listas</b> y en <b>Virales</b> puedes eliminar uno por uno o pulsar <b>Vaciar</b>. Si tienes una marca elegida arriba, solo se vacía esa marca.</p>
<ul><li>Tus videos no se borran: siguen en Entregas.</li><li>Tienes 10 segundos para pulsar <b>Deshacer</b>. Después, lo eliminado queda guardado en <code>peticiones/archivadas</code> y <code>virales/[marca]/archivados</code>, por si lo necesitas.</li></ul>` },

{ id: 'archivos', titulo: 'Dónde está cada cosa', html: `
<div class="tab"><table><tr><th>En el panel</th><th>Carpeta</th><th>Qué hay</th></tr>
<tr><td>Entregas</td><td><code>salida</code></td><td>Videos finales, por marca y mes</td></tr>
<tr><td>Proyectos</td><td><code>proyectos</code></td><td>Los archivos con los que se arma cada video</td></tr>
<tr><td>Borradores</td><td><code>borradores</code></td><td>Pruebas y capturas</td></tr>
<tr><td>Material</td><td><code>entrada</code></td><td>Tus videos crudos. Los pones tú y nadie los modifica</td></tr>
<tr><td>Material</td><td><code>material-externo</code></td><td>Lo que subes desde el panel</td></tr>
<tr><td>Marcas</td><td><code>marcas</code></td><td>Ficha, logos, música y plantillas</td></tr></table></div>
<p>Para usar un video crudo, cópialo en <code>entrada</code>, dentro de la carpeta de su marca, y aparecerá en Material.</p>` },

{ id: 'problemas', titulo: 'Si algo falla', html: `
<p><button class="btn" data-revisar>Revisar mi equipo</button></p>
<div class="tab"><table><tr><th>Qué ves</th><th>Qué hacer</th></tr>
<tr><td>“El panel está apagado”</td><td>En Windows abre <code>Abrir panel.bat</code>; en Mac o Linux ejecuta <code>bash abrir-panel.sh</code></td></tr>
<tr><td>“Falta un paso” junto al agente</td><td>Pulsa “Activarlo” y sigue las instrucciones, o elige otro agente</td></tr>
<tr><td>“No pude terminar” en una petición</td><td>Lee el motivo en la nota y pulsa “Continuar”. Si se repite, prueba con otro agente</td></tr>
<tr><td>Lleva mucho en proceso</td><td>Un render puede tardar varios minutos. Si la actividad no cambia, pulsa “Detener” y luego “Continuar”: lo hecho se conserva</td></tr>
<tr><td>Aviso sobre <code>entrada</code></td><td>Algún video crudo cambió durante el trabajo. Revisa la lista de la nota</td></tr></table></div>
<p>No cierres la ventana negra del panel mientras alguien trabaja: al cerrarla, el trabajo se detiene.</p>` },

{ id: 'celular', titulo: 'Fuera de casa', html: `
<p>Por seguridad, el panel solo se abre en esta PC. Desde el celular puedes hablar con Claude usando el control remoto de la app y pedirle que revise o avance una petición.</p>
<p>La PC debe estar encendida, sin suspenderse y con la app de Claude abierta.</p>` },
];
