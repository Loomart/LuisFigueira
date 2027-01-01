# Estado de la web

Foto del estado actual de la web (rama `main`) para que los agentes no tengan que comprobarlo todo al empezar cada tarea. **Léelo antes de verificar nada**: si lo que necesitas está aquí, fíate de ello y no vuelvas a lanzar las comprobaciones.

**Última actualización:** 2027-01-01, tras reorganizar el menú principal (solo la estructura personal a la vista; IA, Música y el resto dentro de «Más», tras Contacto), tras ampliar `/construccion` a 20 proyectos y 19 tutoriales (índice de la página, filtro de proyectos y enlaces a tutoriales), tras los 10 proyectos para hacer tú mismo de `/construccion` (`verify:diy` en CI), tras la sección nueva «Construcción civil» (`/construccion`; para contar sus visitas requiere `supabase/page_time_building.sql`), tras añadir Portugal a «Gasolineras» (precios de la DGEG y puntos de MOBI.E), tras ampliar «Agricultura» a 34 cultivos y quitarle el dinero (ahora habla de cosecha para la familia y puntos), tras adaptar el creador de ritmos de `/musica` a tablet y móvil, 2027-01-01, tras la sección nueva «Fórmula 1» (`/formula1`; para contar sus visitas requiere `supabase/page_time_f1.sql`), tras la sección nueva «Gasolineras» (`/gasolineras`; para contar sus visitas requiere `supabase/page_time_fuel.sql`), tras conectar «Agricultura» con el clima de cada pueblo, los precios de la UE, los avisos de AEMET y el SIGPAC (workflow `agro-data.yml`, rama `agro-data`), tras añadir a «Agricultura» los pasos de la semilla al producto final, tras ocultar los dos juegos de pingüinos (interruptor en Construcción), tras la sección nueva «Agricultura» (`/agricultura`; para contar sus visitas requiere `supabase/page_time_agriculture.sql`), tras ampliar los mini proyectos de `/ia` a 150 skills en 15 perfiles, 2026-12-31, tras la sección nueva «Música» (`/musica`) con el creador de ritmos (para contar sus visitas requiere `supabase/page_time_music.sql`), tras los mini proyectos por perfil en `/ia`, tras la sección nueva «Inteligencia Artificial» (`/ia`; para contar sus visitas requiere `supabase/page_time_ai.sql`), tras las páginas en construcción (pestaña Construcción del panel; requiere `supabase/site_flags_construction.sql`), 2026-12-30, tras esconder el bote de miel de Montimel y la pestaña Patrocinios del panel (requiere `supabase/site_flags.sql`), 2026-12-25, tras el juego nuevo «La aldea de los lobos» (`wolfVillage`), 2026-12-25, tras encoger los trofeos de «nivel superado» y arreglar desbordes en móviles de 320 px, 2026-12-25, tras arrastrar el dedo en «Mi granja» (cosechar, plantar y regar de una pasada), tras el juego «Monta el belén» (`nativity`) y el cuento «La ovejita del belén», tras los cuentos de Navidad y Reyes (de temporada, hasta el 6 de enero), tras la sección nueva «Cuentos» (`/cuentos`), tras apartar la mariquita de los juegos en el móvil, tras cinco juegos nuevos de letras y números (`wordTrain`, `hungryMonster`, `bubblePop`, `dotToDot`, `frogJump`), tras el juego nuevo «Busca y encuentra» (`seekFind`, láminas de buscar dibujos), tras el botón de borrar usuarios del panel (requiere `supabase/admin_delete_user.sql`), tras la CSP en `index.html` (protege también en GitHub Pages), tras la auditoría de seguridad (enlace `mailto:` del panel validado, iframe de Montimel con `sandbox`, `frame-src` solo `montimel.vercel.app`, `npm audit` en CI y Dependabot), tras revisar las traducciones al francés (completas; se corrige una pregunta de Cohete sabio) y el arreglo del idioma que se quedaba en inglés tras un despliegue, tras la bandeja de mensajes del panel (leído/no leído y carpetas Entrada, Sorteo y Archivados; requiere `supabase/messages_inbox.sql`), tras el nombre, los sonidos y el minijuego del Tamagotchi, tras el rediseño del aparato del Tamagotchi (iconos dentro del huevo, carcasa gris con selector de color), tras el widget Tamagotchi (mascota que pasea por la web con sesión iniciada, estado en la cuenta; requiere `supabase/tamagotchi.sql`), tras los efectos de sonido de los juegos que ya no cortan la música de la web, tras la etiqueta del fruto en los árboles de «Mi granja», tras «seguir donde lo dejé» en los juegos que aún lo perdían (Formas a su sitio, Dibujar números, tablero de Atasco y Tornillos, partida de Animales gemelos y «Continuar partida» en Scout Boy), tras el arreglo de Puzzles (la partida con foto se sigue al volver, también con cuenta iniciada), tras cambiar la pantalla completa de la cabecera por el botón ⛶ «maximizar» dentro de todos los juegos (como el de los Puzzles), tras «Mi granja» con etiqueta de lo plantado, botón para tirar cosas y adornos que dan moneditas, tras la boca y el acabado suave del croupier, tras el arreglo de «Mi granja» (los toques en la tienda ya no pasan al campo), tras separar el progreso de los juegos por cuenta en un mismo dispositivo, tras «Mi granja» con árboles frutales, malas hierbas, granero que se limpia, pinito de Navidad, lago para pescar, cocina, pedidos de los vecinos y estaciones, tras el croupier nuevo del blackjack (personaje CC0 de Quaternius vestido en Blender), tras el botón «Terminar solo» de Tornillos (desde Experto, cuando ya no se puede perder), tras la regla «todo juego tiene su `GAME.md`» (19 ficheros nuevos), tras el ahorro de batería (modo calma `src/lib/calm.js` y 30 fps en Atasco, Tornillos y Mi granja), tras el croupier 3D del blackjack (Three.js, se carga solo al abrir el blackjack), tras el arreglo de la voz en iPad (pantalla en blanco/negro al empezar un juego y voz del navegador al tocar cualquier cosa), tras el mando táctil común de Polar Gangsters: Aventura y Scout Boy (stick + botones, `src/games/shared/touchPad.js`), tras el botón de la mariquita para avisar de problemas (`ReportBug`, pestaña Incidencias del panel; requiere `supabase/incident_reports.sql`), tras los botones de redes sociales de la barra social (14 redes, cada una con su variable), tras el salón de casino con camarero y bar, tras el préstamo diario de monedas del casino (sustituye a la recarga gratis), tras la barra social escondida (`SocialBar`), tras la sección nueva **Casino** (perfil Mayores: ruleta, blackjack, Texas Hold'em y tres tragaperras con un monedero común de monedas ficticias; `verify:casino` en CI), tras las clasificaciones de Letras y números, Tablas de multiplicar y Mi granja, tras el contenido nuevo de «Inventa historias» (dados de 24 caras, 61 «¿Y si…?», modo Retos), tras el botón de donación (`Donate`, pendiente de `VITE_DONATE_URL`), tras la pestaña Sorteo del panel (boletos con correo y jugador, primer premio y ganadores; requiere `supabase/raffle_admin.sql`), tras «seguir donde lo dejé» en los juegos de ronda, Reloj, Tablas y Animales gemelos (ajustes), tras «seguir donde lo dejé» (`useResumeState`), tras el juego nuevo «Superpoderes de los sentidos» (`senseCheck`, pistas sobre vista, colores y oído), tras el juego nuevo «Inventa historias» (`storyMaker`, dados de cuentos y «¿Y si…?», con grabación de la historia en memoria), tras el juego nuevo «Mi granja» (`farm`, Peques, Phaser), tras el juego nuevo «Cohete sabio» (`quizRocket`, concurso de preguntas para 1-4 jugadores por turnos), tras el juego nuevo «Tabuada / Tablas de multiplicar» (`timesTables`), tras el arreglo de jugabilidad de «Animales gemelos» y el juego nuevo «Animales gemelos» (`twinAnimals`, 2-4 niños en la misma pantalla), tras el tiempo por sección y por usuario (panel Visitas, requiere `supabase/page_time.sql`), tras las estadísticas de visitas (GoatCounter, pendiente de activar con `VITE_GOATCOUNTER_CODE`), tras el aviso «añadir a la pantalla de inicio» (manifiesto web y guía por navegador), tras el botón de pantalla completa en todos los juegos, tras la exportación del CV (PDF, CSV, XML, Europass), el soporte de mando de consola en los juegos, la auditoría de datos sensibles (`docs/SEGURIDAD_DATOS_SENSIBLES.md`) y tras los PRs #51 (inicio de sesión), #55 (Navidad), #58 (pino de Navidad), #52/#56 (voces de Azure), el de los niveles nuevos de Atasco, el del juego de Laberintos y el del juego «Cada cosa a su sitio» y el de las pistas desactivables, el de la pestaña Predictor del panel (#64, comprobada en producción contra Render) y el del análisis de compra/venta de Crypto, la página Genealogía y el botón de Montimel (bote de miel con abejas); y el arreglo de la voz en iOS (iPad) de «Cada cosa a su sitio».

## Cómo mantenerlo

- Regla de CV: si un PR usa una tecnología nueva, la añade a la lista «Este sitio web» del CV (`cv.skills.thisSite`, ver `CLAUDE.md`).
- Todo PR que cambie el estado de la web (un juego, una ruta, un número de niveles, una comprobación de CI, el despliegue, un problema conocido…) actualiza este fichero **en el mismo PR**: cambia la sección afectada, pon la fecha y el PR en "Última actualización" y añade una línea al registro de cambios del final.
- **Cada juego tiene su `GAME.md`** en `src/games/<id>/` (menos Casino, que comparte el suyo): su historia, reglas, ajustes, guardado, voz e historial. Se lee antes de tocar el juego y se actualiza en el mismo PR que lo cambia (regla en `CLAUDE.md`).
- Si un PR no cambia nada de lo que aquí se cuenta (texto, estilos, refactor interno), no hace falta tocarlo.
- Si encuentras algo aquí que ya no es verdad, corrígelo en tu PR y dilo en la descripción.
- Solo se escribe lo que se ha comprobado (comando ejecutado o código leído), no lo que se supone.

## Comprobaciones (CI)

`.github/workflows/ci.yml` corre en cada PR. Último resultado en `main`, 2026-12-18:

| Comando | Resultado |
|---|---|
| `npm run lint` | ✅ limpio |
| `npm run build` | ✅ |
| `npm run verify:traffic-jam` | ✅ 40 niveles, sin casi repetidos ni saltos de dificultad |
| `npm run verify:screw-jam` | ✅ 124 niveles |
| `npm run verify:sudoku` | ✅ 124 niveles (31 por pestaña) |
| `npm run verify:maze` | ✅ 108 niveles (36 por tipo), dificultad siempre subiendo |
| `npm run verify:twin-animals` | ✅ 31 cartas, cada pareja comparte un animal; 1800 partidas simuladas en 5 modos (nuevo, aún no ejecutado en `main`) |
| `npm run verify:quiz-rocket` | ✅ 72 preguntas (24 por nivel) en 4 idiomas; 3000 partidas simuladas de 1-4 jugadores (nuevo, aún no ejecutado en `main`) |
| `npm run verify:casino` | ✅ ruleta (ventaja 1/37 en las 49 apuestas), blackjack con estrategia básica ≈ 99,5 %, Hold'em sin perder monedas en 1000 manos, RTP de las tragaperras ≈ 96 % (nuevo, aún no ejecutado en `main`) |
| `npm run verify:learning-games` | ✅ palabras y textos en 4 idiomas, 16 dibujos de puntos y 35 500 rondas simuladas (nuevo) |
| `npm run verify:stories` | ✅ 63 cuentos en 6 categorías, 359 páginas en 4 idiomas |
| `npm run verify:nativity` | ✅ 36 figuras en 7 zonas y 21 adivinanzas en 4 idiomas (nuevo) |
| `npm run verify:wolf-village` | ✅ 30 personajes en 4 idiomas, 26 reglas y 5400 partidas simuladas (nuevo, aún no ejecutado en `main`) |
| `npm run verify:beat-maker` | ✅ 25 sonidos, línea de tiempo, WAV, proyectos y textos en 4 idiomas (nuevo, aún no ejecutado en `main`) |
| `npm run verify:agriculture` | ✅ 34 cultivos, 6 climas, 1776 planes, pasos de la semilla al producto, avisos y textos en 4 idiomas (nuevo, aún no ejecutado en `main`) |
| `npm run verify:fuel` | ✅ 9 vehículos, 15 combustibles, 52 provincias, lectura de precios y puntos de recarga, calculadora y textos en 4 idiomas (nuevo, aún no ejecutado en `main`) |
| `npm run verify:building` | ✅ 7 mezclas, 7 piezas, 7 calculadoras, 19 tutoriales con 114 dibujos y textos en 4 idiomas (nuevo, aún no ejecutado en `main`) |
| `npm run verify:diy` | ✅ 20 proyectos, 482 combinaciones de medidas, cortes, materiales y textos en 4 idiomas (nuevo, aún no ejecutado en `main`) |
| `npm run verify:f1` | ✅ lectura de F1DB, 7 medios, 16 canales de YouTube, cálculos, calendario iCal y textos en 4 idiomas (nuevo, aún no ejecutado en `main`) |
| `npm run verify:ai-projects` | ✅ 150 skills en 15 perfiles y 4 idiomas, con sus scripts ejecutados sobre los datos de ejemplo (nuevo, aún no ejecutado en `main`) |
| `npm run voice:check` | ✅ inventario de voces al día |

No hay tests unitarios. Mientras trabajas, lanza solo las comprobaciones que tocan lo que cambias; CI lanza el resto en el PR.

## Despliegue

- Dominio: `luis-figueira.net` (`public/CNAME`), servido por GitHub Pages (`.github/workflows/deploy.yml`, en cada push a `main`). Último despliegue: ✅ 2026-12-18.
- Vercel (`vercel.json`) con CSP estricta: un origen externo nuevo necesita entrar en `connect-src`.
- Supabase: si faltan las variables `VITE_SUPABASE_*`, la web funciona sin cuentas ni nada bloqueado.

## Rutas

| Ruta | Página | Acceso |
|---|---|---|
| `/` | Sobre mí | pública |
| `/portfolio`, `/cv`, `/certificaciones`, `/contacto`, `/privacidad` | páginas profesionales | públicas |
| `/ia` | Inteligencia Artificial: catálogo de skills, MCP, agentes, librerías y lecturas (ver abajo) | **en construcción**: el público ve el aviso, solo el admin ve la página |
| `/musica` | Música: creador de ritmos (ver abajo) | **en construcción**: el público ve el aviso, solo el admin ve la página |
| `/agricultura` | Agricultura: planificador de cultivos (ver abajo) | **en construcción**: el público ve el aviso, solo el admin ve la página |
| `/gasolineras` | Gasolineras y puntos de recarga (ver abajo) | **en construcción**: el público ve el aviso, solo el admin ve la página |
| `/construccion` | Construcción civil y soldadura (ver abajo) | **en construcción**: el público ve el aviso, solo el admin ve la página |
| `/formula1` | Fórmula 1: calendario, resultados, clasificaciones, pilotos, equipos, circuitos, récords, noticias, vídeos y guía (ver abajo) | **en construcción**: el público ve el aviso, solo el admin ve la página |
| `/games` | juegos | requiere cuenta (🔒) |
| `/cuentos` | cuentos infantiles | requiere cuenta (🔒), como los juegos (ver abajo) |
| `/crypto` | criptomonedas | requiere cuenta (🔒), `noindex`, fuera del sitemap; con análisis de compra/venta de la moneda elegida (ver abajo) |
| `/genealogia` | buscador genealógico | requiere cuenta (🔒), `noindex`, fuera del sitemap (ver abajo) |
| `/panel-privado-8743` | admin (Mensajes, Usuarios, Juegos, Predictor) | login propio |
| `/montimel-preview/` | copia estática del sitio Montimel, la abre el botón del bote de miel | `noindex` y `Disallow` en `robots.txt` |

La pestaña **Predictor** (`?s=predictor`, solo con el permiso `system_settings`) lee la API de `predictator-back` (`VITE_PREDICTOR_API_URL`, por defecto `https://predictator-api.onrender.com`, en la CSP de Vercel) con la sesión de Supabase del admin. Muestra el estado, «¿Acierta el predictor?», posiciones, señales, órdenes simuladas y pasadas; permite apagar o encender el operar y lanzar una pasada. Dinero ficticio. El plan gratis de Render se duerme: la primera carga puede tardar cerca de un minuto.

## Inteligencia Artificial

`/ia` (`src/pages/AI/`, catálogo en `src/data/ai.js`, textos en `ai.*`): 6 secciones: 32 recursos (6 skills, 9 servidores MCP, 5 agentes, 6 para crear agentes, 6 lecturas), con enlace oficial y comando para copiar, y 150 mini proyectos con skills, 10 en cada uno de 15 perfiles con filtro: día a día, panadería, comercio, familia, software, hostelería, educación, administración, reformas, belleza, turismo, creación de contenido, estudiantes, inmobiliaria y campo (`src/data/aiProjects.js`, una descarga por perfil en `src/data/aiSkills/`, `Projects.jsx` y scripts reales en `src/pages/AI/projects/`), cada uno con sus ficheros y comando, y línea de cron si se programa. Enlaza a cada sección con `/ia#skills`, `#projects`, `#mcp`, `#agents`, `#build`, `#learn`. Está en «Más» del menú principal (tras Contacto). No guarda nada ni llama a servicios externos. **Nace cerrada al público** (`DEFAULTS` en `src/lib/siteFlags.js`, `build_ai`): se abre en el panel → Construcción (`?s=construction`), (`supabase/site_flags_construction.sql` ejecutado el 2026-12-31). Enlaces y comandos revisados el 2026-12-31 (al revisarlos otra vez, cambia también `ai.reviewed`). Visitas: `supabase/page_time_ai.sql`, ejecutado por el dueño el 2026-12-31.

## Música

`/musica` (`src/pages/Music/`, motor en `src/music/beatMaker/`, textos en `musicPage.*`), en «Más» del menú principal, junto a «IA». **Nace cerrada al público** (`build_music` en `DEFAULTS` de `src/lib/siteFlags.js`): se abre en el panel → Construcción, sin SQL nuevo. Por ahora tiene el **creador de ritmos**: tablero de 5×5 botones con 25 sonidos sintetizados (cada botón suena una vez o en bucle, al compás), subida de sonidos propios (hasta 20 MB, se usa el primer minuto), línea de tiempo de 5 a 60 s con 8 pistas (volumen, silenciar, solo), grabar lo que se toca, deshacer y teclado. Guardado: solo en este navegador (IndexedDB `beatMaker`, con cookies de preferencias o cuenta iniciada), archivo de proyecto `.beat.json` y audio final en WAV. Nada se envía a ningún servidor. Tablero y línea de tiempo caben siempre en una pantalla: en tablets y móviles se abre a pantalla completa (con botón para salir) y en móvil los ajustes van en ventanas inferiores. Probado en Chromium con táctil simulado (360×560 a 1180×730, vertical y horizontal); el cambio de tamaño no está probado en aparatos reales. Para contar sus visitas hay que ejecutar `supabase/page_time_music.sql`.

## Agricultura

`/agricultura` (`src/pages/Agriculture/`, cálculo en `src/lib/agriculture/`, textos en `agriculture.*`), la primera del menú «Más». **Nace cerrada al público** (`build_agriculture`): se abre en el panel → Construcción, sin SQL nuevo. Se elige entre 34 cultivos (19 de huerta, 3 de fresas y frutos del bosque, 4 extensivos, 8 leñosos), tipo de planta, tamaño, clima (6 zonas con datos de AEMET), agua y suelo (por defecto, 100 m² y trabajo de la familia), y calcula: plantas, cosecha, calendario, riego mes a mes, podas, horas de trabajo, **lo que puedes llegar a tener** (2000 años simulados: kilos en año malo, normal y bueno, por semana de recogida y por planta), si compensa el esfuerzo y, en leñosos, cuándo. **Sin dinero a la vista, por decisión del dueño** (es para la familia, no para vender): el balance sale en «puntos»; por dentro un punto equivale a un euro, y los precios, jornales y ventas ya no se enseñan ni se pueden editar. Olas de calor y heladas: riesgo por mes, qué hacer antes, durante y después, efecto de proteger, y previsión de 16 días de Open-Meteo con avisos para el cultivo elegido. **De la semilla al producto final**: 12-14 pasos por cultivo con sus fechas (semillero o vivero, injerto, tierra, plantación, nascencia, cuidados, riego, podas, flor, plagas, cosecha, conservación, producto y cierre del ciclo), la semilla o plantas que hacen falta y, si se transforma, cuánto aceite, vino, harina… sale (`process.js`; textos largos en `src/lib/agriculture/process/<idioma>.json`, se descargan al abrir la página). La previsión también dice si la tierra está ya a punto para sembrar. Tabla que compara los 34 cultivos en la misma parcela. No guarda nada (los datos van en la dirección). Puntos, horas y umbrales de calor son estimaciones; el resto parte de FAO, AEMET, MAPA, IMIDA y AEMO. **La previsión se ha probado con datos inventados, no contra el servicio real** (el entorno de desarrollo no llega a él).

**Datos reales, todos gratis y sin cuenta ni clave** (decisión del dueño: no usar servicios que pidan cuenta):
- Clima del pueblo: diez años del archivo de Open-Meteo, desde el navegador; se guarda 30 días (`STORAGE_KEYS.AGRO_CLIMATE`, solo con preferencias o sesión). Comprobado en dos ciudades: se parece a los normales de AEMET, con las máximas de la meseta hasta 1,3 °C más altas.
- Precios de la UE y avisos de AEMET: no se pueden pedir desde el navegador. `agro-data.yml` los copia a la rama `agro-data` (un solo commit que se sustituye): avisos cada hora y precios una vez al día. La página los lee de `raw.githubusercontent.com`; sin ellos usa las estimaciones y enlaza a AEMET. GitHub pausa los horarios tras 60 días sin actividad: se reactivan en Actions.
- Precio directo de mercado en tomate (ensalada y cherry), manzana, naranja, melocotón, trigo, maíz, girasol y oliva (calculado desde el aceite). En pimiento, calabacín, melón, patata, cebolla, ajo, lechuga, cereza, aguacate, zanahoria, judía verde, pepino, berenjena, sandía y fresa la UE solo publica el precio de almacén y la cuenta usa la estimación. Ningún precio se enseña: solo alimentan los puntos. Garbanzo, almendra, viña, tomate de industria, judía seca, calabaza, brócoli, guisante, haba, espinaca, frambuesa y mora no tienen serie.
- Parcela del SIGPAC por referencia, coordenadas o ubicación: superficie medida sobre el contorno.

## Gasolineras

`/gasolineras` (`src/pages/Fuel/`, cálculo en `src/lib/fuel/`, textos en `fuel.*`), en el menú «Más». **Nace cerrada al público** (`build_fuel`): se abre en el panel → Construcción, sin SQL nuevo. Se elige entre 9 tipos de vehículo (gasolina, diésel, híbrido, híbrido enchufable, eléctrico, GLP, gas natural, hidrógeno, agrícola) y un lugar (ubicación, o pueblo de España o Portugal), y salen las gasolineras o puntos de recarga cercanos con filtros, orden y ruta en Google Maps, Apple Maps y Waze. Los enchufables tienen además una calculadora de horas de carga (potencia del cargador, batería, carga actual y final), con energía, coste y autonomía.

- Precios de España: API del Ministerio (`energia.serviciosmin.gob.es`), pedida desde el navegador. Según quienes la usan, solo responde a conexiones desde España, así que no hay copia en GitHub: fuera de España o si se cae, la página lo dice y enlaza a las webs oficiales.
- Precios de Portugal continental (sin Azores ni Madeira): lista de la DGEG, también desde el navegador, sin clave. Cada gasolinera lleva la fecha de su precio. No da horarios, ni E10, E85, AdBlue, diésel renovable ni hidrógeno.
- Puntos de recarga: registros de la DGT y de MOBI.E, que `fuel-data.yml` copia cada día a la rama `fuel-data`. Si uno falla, se queda su copia anterior. Sin precio ni ocupación: el mapa REVE los tiene para España, pero pide una clave, y las tarifas de MOBI.E no incluyen la energía.
- Comprobado el 2027-01-01 con datos reales: DGT (12 262 emplazamientos), MOBI.E (9105) y precios de la DGEG (2972 gasolineras con gasolina 95).
- Precios de España: comprobados por el dueño en la web publicada el 2027-01-01 (salen gasolina y diésel). Desde los entornos de trabajo de los agentes no se pueden comprobar: el Ministerio corta la conexión.

## Construcción civil

`/construccion` (`src/pages/Building/`, cálculo en `src/lib/building/`, tutoriales en `src/data/building/`, textos en `building.*`), en el menú «Más». **Nace cerrada al público** (`build_building`): se abre en el panel → Construcción, sin SQL nuevo.

- 7 calculadoras: mezclas (de lo que tienes a lo que sale, y al revés; arena seca o húmeda), muro, solera/zanja/postes, enfoscado, baldosas, escalera y soldadura (electrodo, hilo, inoxidable).
- 19 tutoriales (12 de albañilería, 7 de soldadura) con 114 dibujos SVG propios, herramientas, seguridad y fallos típicos. Enlaces directos: `?guia=<id>` y `?calc=<id>`.
- Las proporciones salen de las fuentes enlazadas en la página; densidades, agua, consumos intermedios y horas son **estimaciones** y la página lo dice. No calcula estructuras. El Código Estructural (BOE) no se pudo leer desde el entorno de trabajo.

Proyectos para hacer tú mismo (`src/pages/Building/diy/`, `src/lib/building/diy/`, enlace `?diy=<id>`): 20 proyectos (14 de madera, 2 de palets, 4 de obra) con medidas ajustables, filtro por tipo y enlaces a los tutoriales que ayudan; los dibujos, los cortes y la compra salen del mismo modelo de piezas. Se comprueban con `verify:diy`.

## Fórmula 1

`/formula1` (`src/pages/F1/`, cálculo en `src/lib/f1/`, textos en `f1.*`), en el menú «Más». **Nace cerrada al público** (`build_f1`): se abre en el panel → Construcción, sin SQL nuevo. Once secciones: portada, calendario (con horarios locales y descarga `.ics`), resultados (carrera, sprint, clasificación y tabla de toda la temporada), clasificaciones con gráfica, pilotos (ficha, filtros y comparador), equipos, circuitos, récords, noticias, vídeos y guía. Todas las temporadas desde 1950; los filtros van en la dirección.

- Datos en la rama `f1-data`, que escribe `f1-data.yml`: noticias y vídeos cada hora; resultados, fotos y textos cada 6 horas. La primera copia se hace al llegar a `main`; hasta entonces la página dice que no puede cargar los datos.
- Fuentes sin cuenta ni clave: F1DB (CC BY 4.0), RSS de 7 medios (en español solo Motorsport.com: el RSS de Marca está parado), 16 canales de YouTube (los de los equipos, según el canal oficial), Wikipedia y Wikimedia Commons con autor y licencia.
- Comprobado el 2027-01-01 con datos reales: 78 temporadas, 794 pilotos, 24 carreras y 10 sprints de 2027, noticias y vídeos. Primera copia hecha por GitHub Actions ese mismo día: 99 fotos libres (casi todos los pilotos y los coches actuales; la mayoría de los circuitos no tiene foto y enseña su trazado) y unos 160 textos por idioma. El registro del workflow lista «sin artículo» y «sin foto libre»: los títulos se corrigen en `wiki.mjs`. Si Wikimedia corta a medias se guarda lo leído y se reintenta cada hora.
- Las reglas de la guía (2026 y 2027) están escritas a mano: repasarlas cada temporada.

## Montimel

**Estado: escondido por defecto desde 2026-12-30.** Solo se dibuja si el interruptor `montimel` de la tabla `site_flags` está activo; el admin lo cambia en la pestaña **Patrocinios** del panel (`?s=sponsors`, `SponsorsPanel.jsx`, `src/lib/siteFlags.js`). **Falta que Luis ejecute `supabase/site_flags.sql`** (sin la tabla el bote queda escondido y el interruptor no guarda).

Botón flotante abajo a la izquierda en todas las páginas (`src/components/Montimel/`): frasco de vidrio con miel que ondula, burbujas y gota, sobre un disco oscuro con anillo holográfico, favo y polen; tres abejas en órbitas 3D que pasan por delante y por detrás del frasco (todo quieto con movimiento reducido). Abre un modal con el sitio de la cooperativa Montimel (repo `Loomart/montimel`, Next.js) en un iframe y un botón «Abrir en página nueva». La dirección sale de `VITE_MONTIMEL_URL` (en el despliegue de Pages, `https://montimel.vercel.app/` salvo que la variable del repo diga otra); sin ella (desarrollo local), abre la copia estática de `public/montimel-preview/`, generada con `node scripts/montimel/build-preview.mjs <checkout-de-montimel>` (solo páginas públicas, sin Supabase). La copia no se actualiza sola. En Vercel la CSP permite `frame-src` a `https://*.vercel.app` y la copia tiene cabeceras propias (Next mete scripts en línea).

## Donaciones

Botón flotante con una hucha de cerdito a la que caen monedas y suben corazones (`src/components/Donate/`), encima del bote de Montimel (independiente de él); no sale en `/games` ni en el panel. Abre en pestaña nueva el enlace de `VITE_DONATE_URL` (variable del repo, `deploy.yml`); sin ella no se muestra. **Estado: código listo; falta crear la cuenta de Ko-fi y poner la variable.** No guarda nada.

## Tamagotchi

Mascota de píxeles flotante (`src/components/Tamagotchi/`, reglas en `src/games/tamagotchi/`, ver su `GAME.md`): pasea, salta y se arrastra por la web; al tocarla se abre un aparato con forma de huevo (comer, jugar, limpiar, medicina, luz). Solo con sesión iniciada; no sale en `/games` ni en el panel. Su estado se guarda siempre en la cuenta (tabla `tamagotchi`). **Estado: en producción; Luis ejecutó `supabase/tamagotchi.sql` el 2026-12-20.** No usa localStorage.

## Avisar de un problema

Botón flotante con una mariquita animada (`src/components/ReportBug/`), abajo a la izquierda justo encima del bote de Montimel (la hucha de Donate queda encima de él); está por encima de los modales de juego (z-index 1100) para verse también jugando, y no sale en el panel ni sin claves de Supabase. Abre un formulario (tipo: algo no funciona / la pantalla se bloquea / veo algo que no es de mi modo / contenido inadecuado / otra cosa, y texto de 5 a 1000 caracteres) que llama a `report_incident()` (`supabase/incident_reports.sql`) con la ruta, el juego abierto (`currentDetail()` de `activity.js`), idioma, modo Peques/Mayores, tamaño de pantalla y navegador; sin IP, nombre ni correo, y con el id de cuenta si hay sesión. Tope en servidor (60 por hora, 300 por día) y de 30 s entre avisos por navegador. El admin los lee en la pestaña **Incidencias** (`?s=incidents`, `incident_list()` / `incident_resolve()`). **Estado: código listo; falta que Luis ejecute `supabase/incident_reports.sql` en Supabase.** Texto en la política de privacidad («Avisos de problemas»). Strings `reportBug.*` y `admin.incidents.*`.

## Barra social

`src/components/SocialBar/`: pestaña con una estrella pegada al borde derecho (escondida; cada 25 s se mueve un poco para llamar la atención, salvo con movimiento reducido). Al pulsarla se despliega con «Dale una estrella en GitHub» (enlace a `Loomart/LuisFigueira`) y un botón por cada red social cuya variable de repo (`deploy.yml`) tenga enlace: `VITE_INSTAGRAM_URL`, `VITE_YOUTUBE_URL`, `VITE_TWITCH_URL`, `VITE_TIKTOK_URL`, `VITE_FACEBOOK_URL`, `VITE_X_URL`, `VITE_THREADS_URL`, `VITE_BLUESKY_URL`, `VITE_LINKEDIN_URL`, `VITE_PINTEREST_URL`, `VITE_TELEGRAM_URL`, `VITE_WHATSAPP_URL`, `VITE_DISCORD_URL`, `VITE_MASTODON_URL` (solo `http(s)://`; sin variable, sin botón; insignia de color, no logotipo oficial). **Estado: sin ninguna red creada todavía.** Solo enlaces a pestaña nueva: no carga scripts ni guarda nada, sin cambios en la CSP. No sale en `/games` ni en el panel. Textos bajo `socialBar.*`.

## Estadísticas de visitas

`src/lib/analytics.js` + `src/components/AnalyticsTracker.jsx`: cuenta cada cambio de ruta con GoatCounter (sin cookies, sin script externo: envía una imagen de 1 píxel a `https://<código>.goatcounter.com/count`, sin cambios en la CSP). Se activa solo si el repo tiene la variable `VITE_GOATCOUNTER_CODE` (Settings → Variables → Actions) con el subdominio de la cuenta en goatcounter.com; sin ella no hace nada. No cuenta localhost, el panel privado, `/montimel-preview/` ni a quien envía «No rastrear». Política de privacidad y CV actualizados. **Estado: código listo; falta crear la cuenta y poner la variable.** Los datos se ven en `https://<código>.goatcounter.com`.

## Tiempo por sección (panel → Visitas)

`src/lib/activity.js` + `src/components/ActivityTracker.jsx`: mide los segundos que cada visita pasa en cada sección (about, portfolio, cv, certifications, contact, games, stories, crypto, genealogy, privacy, other) con la pestaña visible, y el juego abierto en `/games` (`trackDetail`). Se envía cada 30 s, al cambiar de sección y al irse a la función `track_time()` de Supabase. Identificador de visita al azar solo en memoria (sin cookies); con sesión iniciada Supabase añade el id de la cuenta. No cuenta localhost, panel privado ni «No rastrear». La pestaña **Visitas** del panel (`?s=visits`, solo `system_settings`, `VisitsPanel.jsx`) lee `time_report()` (solo admin): visitas, tiempo total/medio, reparto por sección, juegos, entradas/rebote/salidas y tiempo por usuario con cuenta. **Requiere ejecutar `supabase/page_time.sql` una vez en Supabase** (si falta, la pestaña lo dice). Política de privacidad actualizada. Sin probar contra un Supabase real.

## Instalar como app

`public/manifest.webmanifest` (+ `icon-192.png`, `icon-512.png`, enlazado en `index.html`) permite instalar la web en la pantalla de inicio; no hay service worker. `src/components/InstallApp/`: aviso de una sola vez (6 s después de entrar, solo con las cookies ya decididas, fuera de `/games` y del panel, y no si ya está instalada) con «Enséñame cómo» / «No volver a mostrar» / ×; cualquiera de ellos lo da por visto (`STORAGE_KEYS.INSTALL_HINT`, solo con consentimiento de preferencias; sin él, solo durante la sesión de la pestaña). La guía (iPhone/iPad, Android, ordenador, según navegador; botón «Instalar ahora» donde Chrome/Edge ofrecen `beforeinstallprompt`) se abre siempre desde «Más → Añadir a la pantalla de inicio». Textos bajo `installApp.*`. Probado en Chromium con Playwright (móvil, UA de iPhone); no probado en dispositivos reales.

## Juegos (`src/data/games.js`)

Perfil: **P** = Peques (`kid`), **M** = Mayores (`adult`).

| Sección | Juego (`id`) | Perfil | Notas |
|---|---|---|---|
| Aprender | `numbers` | P | |
| | `drawNumbers` | P | |
| | `vowels` | P | |
| | `alphabet` | P | |
| | `lettersNumbers` | P | 8 niveles (letras y números 1-50) |
| | `wordTrain` | P | El tren de las palabras: una letra en cada vagón; 6 niveles, palabras propias por idioma |
| | `hungryMonster` | P | El monstruo comilón: darle justo lo que pide; 5 niveles (hasta 5, hasta 10, sumas, restas, cajas de diez) |
| | `bubblePop` | P | Burbujas del mar: explotar la letra o el número que pide el pez; 9 niveles |
| | `dotToDot` | P | Une los puntos: 16 dibujos con números, letras y saltos; álbum |
| | `frogJump` | P | La rana saltarina: recta numérica en una charca; 6 niveles (buscar, adelante, atrás, de 2 en 2 y de 5 en 5) |
| | `timesTables` | P | Tablas de multiplicar: tablas del 1 al 5, del 1 al 10 o sueltas; bolitas para contar (se pueden quitar); 3 modos (ver la tabla, elegir, escribir con teclado); medalla 🏅 por tabla al acertar a la primera cada una de sus cuentas |
| | `colors` | P | |
| | `shapeSorter` | P | |
| | `clock` | P | ¿Qué hora es? |
| | `trafficJam` | P+M | 40 niveles (2-36 movimientos, 3-12 vehículos), Phaser |
| | `screwJam` | P+M | 124 niveles, Phaser 2.5D; desde Experto, botón «Terminar solo» cuando ya no se puede perder |
| | `sudoku` | P+M | 124 niveles en 4 pestañas |
| | `maze` | P+M | Laberintos: 108 niveles (cuadrados, panal y redondos, 36 cada uno), 6 temáticas, ver su `GAME.md` |
| | `jigsaw` | P+M | Puzzles: 10 dibujos de inicio o foto propia (recorte y giro, no sale del navegador), 9 a ~1000 piezas, 4 formas de pieza, 5 mesas, giro como dificultad, corte nuevo en cada partida, partidas guardadas en IndexedDB (con consentimiento o cuenta iniciada; al volver se abre la que estaba en la mesa); ver su `GAME.md` |
| Descubrir | `animalSounds` | P | |
| | `schoolThings` | P | |
| | `connectPaths` | P | Cada cosa a su sitio: arrastrar por el camino (19 parejas); si se sale, vuelve a empezar |
| | `chores` | P | |
| | `positions` | P | |
| | `oddOneOut` | P | |
| | `sameDifferent` | P | |
| | `twinAnimals` | P | Animales gemelos: 2-4 niños en la misma tableta, 31 cartas (cada dos comparten un animal), 5 modos; ver su `GAME.md` |
| | `quizRocket` | P+M | Cohete sabio: concurso de preguntas para 1-4 jugadores por turnos en el mismo aparato, escalera de 12 peldaños (3 niveles), 2 bases espaciales, aterrizar y 3 ayudas; 72 preguntas; ver su `GAME.md` |
| | `farm` | P | Mi granja: plantar, regar y cosechar (tocando o arrastrando el dedo), monedas, tienda (animales, árboles, adornos, huertos) y niveles; adornos que dan moneditas, botón para tirar cosas; árboles frutales, malas hierbas, granero que se ensucia (nieve en Navidad), pinito de Navidad, lago para pescar, granero con cocina y pedidos de los vecinos, estaciones del año; Phaser; ver su `GAME.md` |
| | `senseCheck` | P+M | Superpoderes de los sentidos: vista (figuras cada vez más pequeñas, un ojo cada vez, ajuste de tamaño con tarjeta), colores (7 láminas de puntos generadas: práctica, rojo-verde, azul-amarillo) y oído (pitidos a izquierda/derecha con auriculares, 4 tonos × 3 volúmenes, pruebas sin sonido). No es diagnóstico: solo pistas y, si sale flojo, sugiere hablar con el médico. Nada se guarda ni se envía; ver su `GAME.md` |
| | `storyMaker` | P | Inventa historias: dados de cuentos (4 dados de 24 caras: quién, dónde, qué aparece, sorpresa), 61 preguntas «¿Y si…?» y 32 Retos (consignas para contar), todo contenido fijo sin IA; grabar la historia con el micrófono y escucharla (solo en memoria); ver su `GAME.md` |
| | `spotTheDifference` | P+M | |
| | `whatIsIt` | P | |
| | `seekFind` | P+M | Busca y encuentra: lámina de dibujos en gris con contorno y lista de lo que hay que buscar (se pinta al encontrarlo); 11 láminas de temas y 5 de colores (rojo, amarillo, naranja, verde, azul; lámina siempre en gris) × 3 niveles (20/35/54 dibujos, buscar 4/6/8), 188 dibujos; progreso por lámina y nivel sincronizado con la cuenta; ver su `GAME.md` |
| | `nativity` | P | Monta el belén: llevar 36 figuras a su sombra en 7 zonas, 21 adivinanzas en 3 rondas y «Mi belén» (mover todo, añadir cosas, día y noche); todo el año; ver su `GAME.md` |
| Aventura | `polarGangstersAdventure` | M | Phaser, ver su `GAME.md` |
| | `scoutBoy` | M | |
| Arcade | `polarGangsters` | M | partida rápida |
| | `ticTacToe` | P+M | |
| | `tapTheFly` | P+M | |
| | `wolfVillage` | M | La aldea de los lobos: roles ocultos (30 personajes); en solitario contra vecinos del ordenador (6-14) o en grupo con un aparato que hace de narrador (6-18); 3 barajas preparadas o a gusto; ver su `GAME.md` |
| Casino | `roulette` | M | Ruleta europea: plenos, docenas, columnas y suertes sencillas, rueda SVG con el orden real |
| | `blackjack` | M | 6 barajas, banca se planta en 17, 3 a 2, doblar y separar, consejo de estrategia básica |
| | `holdem` | M | Texas Hold'em sin límite contra 1-5 rivales del ordenador (Monte Carlo), botes secundarios |
| | `slotFruits` | M | Tragaperras de 3 rodillos y 5 líneas (RTP ≈ 95 %) |
| | `slotPirate` | M | Tragaperras de 5 rodillos y 10 líneas, comodín, tiradas gratis ×2 (RTP ≈ 96 %) |
| | `slotCosmic` | M | Tragaperras de 243 maneras, comodín, tiradas gratis ×3 (RTP ≈ 96 %) |

Los seis juegos de Casino comparten un monedero de **monedas ficticias** (`src/games/casino/wallet.js`, `STORAGE_KEYS.CASINO`): 1000 al empezar; por debajo de 50, préstamo de 1000 **como mucho uno al día** (queda como deuda que se puede devolver; si ya se pidió hoy, mensaje amable para volver mañana); nunca dinero real ni compras. Se guarda con consentimiento de preferencias o con la cuenta del jugador (está en `SYNCED`). Todos siguen donde se dejaron (apuestas, mano, mesa, tiradas gratis). Sin voz. Ver `src/games/casino/GAME.md`.

Todos los juegos tienen un botón ⛶ **maximizar** dentro, arriba a la derecha (el mismo aspecto que el de los Puzzles, que conserva el suyo en la barra de herramientas): la ventana ocupa toda la pantalla sin cabecera, con la voz al lado del botón; Escape sale de maximizar sin cerrar el juego. Es solo CSS (funciona también en iPhone) y se recuerda en memoria al pasar de un juego a otro. Ya no hay botón de pantalla completa del navegador en la cabecera.

Los seis juegos de Casino van dentro de un **salón** (`CasinoLounge`): luces, letrero de neón, gente que pasa y un camarero que viene cada pocos minutos (o con la campanilla 🛎️) a ofrecer bebidas y aperitivos sin alcohol pagados con las monedas ficticias; la bebida se recuerda entre juegos. En pantalla completa la sala ocupa todo.

El **blackjack** se juega por defecto en una mesa 3D con un **croupier** que reparte (`src/games/casino/croupier3d/`, Three.js, cargado aparte solo al abrir el blackjack: ~180 KB comprimido de código más el modelo `croupier.glb` de 384 KB): saca cada carta del zapato, la lanza a su sitio, destapa su carta oculta, recoge las fichas que pierdes y paga las que ganas, y saluda si haces blackjack. El croupier es un personaje CC0 de Quaternius vestido en Blender (`scripts/croupier/build.py`) con los brazos movidos por cinemática inversa. Botón «Mesa 2D» para volver a la mesa de siempre (se recuerda); sin WebGL sale la 2D. Comprobado con Playwright (Chromium, escritorio y móvil, separar, ganar/perder, movimiento reducido); no probado en un móvil real.

## Cuentos (`src/data/stories.js`)

`/cuentos` (`src/pages/Stories/`, motor, dibujos y textos en `src/stories/`, ver su `STORIES.md`): 63 cuentos ilustrados para niños de 4 a 10 años: 13 de «Navidad y Reyes» (visibles solo del 1 de diciembre al 6 de enero; el 7 se esconden solos) y 10 en cada una de las demás categorías: clásicos, princesas y magia, fábulas, toca y juega, para dormir. En cada página se toca, arrastra, desliza, destapa o sopla algo; hay botón de MAYÚSCULAS y estrella en los leídos. Dibujos propios en SVG. Se guarda la página, la categoría y los cuentos leídos (estos últimos también en la cuenta). No cuenta para el límite de tiempo de juego. **Sin voces por decisión del dueño (coste); no generar audio hasta que lo pida.** Para que el panel cuente el tiempo en Cuentos hay que volver a ejecutar `supabase/page_time.sql`.

## Mando de consola

`src/lib/gamepad.js`: con un juego abierto en `/games`, los mandos (Xbox, PlayStation…, Gamepad API) se leen y se convierten en teclas (cruceta/stick → flechas, A → Espacio, B/View → Escape, X/Y → X, Menu → Enter, LB/RB → Mayús). Sirve en cualquier juego que se maneje con teclado: Scout Boy (completo, con pausa y cerraduras), Polar Gangsters (aventura y partida rápida), Atasco y Tornillos. Los menús de Scout Boy y Polar Gangsters aceptan Espacio además de Enter. En iPad/iPhone el mando aparece para la web tras pulsar un botón con la página delante.

## Crypto

`/crypto` (`src/pages/Crypto/`): top 20 en directo, gráfico, noticias, tabla y, desde el 2026-12-19, un **análisis de compra/venta** de la moneda elegida (`src/lib/crypto/analysis.js`, `Analysis.jsx`), calculado en el navegador con un año de precios diarios de CoinGecko: puntuación de −100 a +100 con veredicto (venta fuerte → compra fuerte) a partir de 11 señales en 4 grupos (tendencia, impulso, valoración, sentimiento), niveles de soporte/resistencia, escenarios a 7 y 30 días, riesgo (volatilidad, peor caída, Sharpe/Sortino), calculadora «Si inviertes…», simulador «¿Todo de golpe o poco a poco?» (todo el primer día, aportación fija semanal o mensual, y aportación guiada por la señal), histórico de aciertos de la señal (backtest sin comisiones) y ánimo del mercado (índice de miedo y codicia de alternative.me, dominancia BTC/ETH de CoinGecko `/global`). Un **radar** (`useRadar.js`, `Radar.jsx`) puntúa las monedas del top 20 que no son estables con la misma señal y las ordena; también sale como columna «Señal» en la tabla. Carga un año de histórico por moneda, una cada 20 s (límite gratuito de CoinGecko), espera un minuto tras un 429 y se para con la pestaña oculta; todo queda en memoria. El gráfico de 1 m/3 m/1 a/Máx muestra medias de 50 y 200 días y bandas de Bollinger (botón «Indicadores»). Orígenes externos: `api.coingecko.com`, `cryptocurrency.cv` y `api.alternative.me` (los tres en la CSP de `vercel.json`). Comprobado con datos simulados en el navegador; con los datos reales solo se verá en producción.

## Genealogía

`/genealogia` (`src/pages/Genealogy/`, cliente en `src/lib/genealogy/api.js`): formulario (nombre, apellido, lugar de nacimiento) que busca personas en WikiTree a través del servicio `genealogia-api` (Spring Boot en el plan gratis de Render; `VITE_GENEALOGY_API_URL`, por defecto `https://genealogia-api.onrender.com`, en la CSP de Vercel). Cada resultado enlaza a su perfil de WikiTree y tiene un botón «Ver antepasados» que lista hasta 4 generaciones. La web manda la sesión de Supabase del usuario; el servicio la comprueba si tiene `SUPABASE_URL` y `SUPABASE_ANON_KEY`, y solo responde a navegadores de los orígenes de su `CORS_ALLOWED_ORIGINS`. No se guarda nada. Solo salen perfiles públicos de WikiTree (no personas vivas). Comprobado en producción el 2026-12-19 contra el servicio de Render (`https://genealogia-api.onrender.com`, con `CORS_ALLOWED_ORIGINS`, `SUPABASE_URL` y `SUPABASE_ANON_KEY` puestos allí): búsqueda con sesión iniciada correcta.

## Pistas

Las pistas que salen tras fallar están **desactivadas por defecto** y se encienden por juego en el panel (Parámetros de los juegos, casilla "Pistas"; `hints` en `src/data/gameSettings.js`, parámetro con `toggle: true`). Juegos con pista: `positions` (la escena buena late tras 2 fallos), `clock` (agujas buenas en gris tras 2 fallos) y `maze` (botón 💡 Pista, que no aparece si está apagada). Un juego nuevo con pistas debe usar el mismo parámetro.

## Temporada

- **Navidad** (del 1 de diciembre al 6 de enero, `src/config/christmas.js`): pino de Navidad decorativo abajo a la derecha (estrella, adornos, luces, regalos y confeti; pequeño y semitransparente en móvil; no en el panel), nieve ligera con el botón ❄️ para apagarla (no apaga el pino) y un regalo mágico que cruza la pantalla (no en `/games` ni en el panel) y abre el cartel del sorteo. **Sorteo del Niño**: cada jugador registrado recibe un boleto gratis de 5 cifras (`my_raffle()` en `supabase/raffle.sql`); gana si sus 3 últimas cifras coinciden con las del primer premio del Sorteo del Niño (6 de enero). Además hay que acertar una adivinanza (19 pistas, una al día del 19 dic al 6 ene, cada vez más claras; la respuesta no está en el código, Luis la comprueba a mano). El ganador escribe por el formulario de contacto con su número y su respuesta (`/contacto?tema=sorteo&boleto=…`) y Luis le envía el regalo. Fuera de esas fechas no se monta nada.

## Voces

La voz de ayuda se puede silenciar en cualquier momento: interruptor en el panel de música y voz de la cabecera y botón 🔊/🔇 en la cabecera de la ventana de cada juego (`voicePreference.setEnabled`; guardado en `site.voiceOff` solo con cookies de preferencias).

Audios grabados en `public/voice/<idioma>/<female|male>/` (2026-12-18): en 1701, es 1682, fr 1707, pt 1694 por voz. Lo que no tiene audio se dice con `speechSynthesis`, solo después de un primer toque (antes, iOS la dejaba en cola y hablaba con el siguiente toque). Las frases de «Cada cosa a su sitio» (`connectPaths`) y de «Busca y encuentra» (`seekFind`) están en el inventario pero aún sin grabar en ningún idioma: falta `npm run voice:missing`. es y pt se graban con Azure Speech (`es-ES-IreneNeural`/`ArnauNeural`, `pt-PT-FernandaNeural`/`DuarteNeural`; hace falta `AZURE_SPEECH_KEY` y `AZURE_SPEECH_REGION`); en y fr, con Kokoro/Piper. Mientras no se regeneren, los audios de es y pt siguen siendo los de Kokoro y el próximo `voice:missing` los rehará enteros.

## Trabajo en curso

PRs abiertos el 2026-12-18 (puede haber cambiado; si importa para tu tarea, confírmalo con `gh api repos/Loomart/LuisFigueira/pulls`):

- Regenerar es y pt con Azure (a la espera de que Luis lance `generate.py --lang es pt`).

- Clasificaciones nuevas (Laberintos, Letras y números, Tablas de multiplicar, Mi granja): hay que volver a ejecutar `supabase/players.sql` en Supabase para que `score_limit()` acepte `maze`, `lettersNumbers`, `timesTables` y `farm`; hasta entonces sus puntuaciones se rechazan (los juegos funcionan igual).
- Laberintos: sus 19 frases nuevas por idioma suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`.

- Tablas de multiplicar: sus frases nuevas (100 preguntas, 100 resultados y medallas por idioma) suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`.

- Juegos de letras y números (tren, monstruo, burbujas, puntos y rana): unas 100 frases nuevas por idioma suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`; las preguntas, letras y números ya grabados se reutilizan.

- Monta el belén: sus 97 frases por idioma suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`.

- Animales gemelos: sus frases (31 animales, reglas de los 5 modos, quién gana) suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`. Jugadores del ordenador: el motor ya los sabe mover (`botAction`), falta la interfaz; Luis lo quiere más adelante.

- Mi granja: sus 2 frases (objetivo y subir de nivel) suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`. Es una primera versión: Luis la quiere ir mejorando.

- Borrar usuarios (panel → Usuarios, botón 🗑️ con confirmación): llama a `admin_delete_user()`, que borra la cuenta y todo en cascada; no deja borrarte a ti ni a otro administrador (hay que quitarle antes el rol). **Requiere ejecutar `supabase/admin_delete_user.sql` una vez.** Sin probar contra un Supabase real.
- Sorteo de Navidad (panel → Sorteo, `?s=raffle`, `RafflePanel.jsx`): muestra cada boleto con correo y jugador, permite poner/quitar el primer premio y marca los ganadores, sin ir a Supabase. **Requiere ejecutar `supabase/raffle_admin.sql` una vez** (si falta, la pestaña lo dice). Sin probar contra un Supabase real.
- Sorteo de Navidad: `supabase/raffle.sql` ya ejecutado en Supabase (2026-12-19). El 6 de enero hay que poner el primer premio con `update public.raffle_settings set winning_number = '12345' where id;` (ver el final del SQL).

- Superpoderes de los sentidos: sus 11 frases (explicaciones) suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`. Los umbrales son orientativos y sin calibrar (pantalla y volumen de cada aparato); no probado en dispositivos reales.

- Cohete sabio: sus frases (reglas, 72 preguntas con sus respuestas, turnos y final) suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`.

- Inventa historias: sus frases (96 caras de dados, 61 «¿Y si…?», 32 retos y el final) suenan con `speechSynthesis` hasta que se graben con `npm run voice:missing`. La grabación con micrófono está probada en Chromium (micrófono simulado); falta probarla en iPad/iPhone reales.

- Seguridad (auditoría 2026-12-20, informe `AUDITORIA_SEGURIDAD_2026-12-20.md` en los ficheros del proyecto), pendiente:
  - Luis: `supabase/security_hardening.sql` ya ejecutado en Supabase (2026-12-20). Pendiente: activar MFA en su cuenta admin; revisar Supabase Auth (CAPTCHA, SMTP propio, Site URL y Redirect URLs solo sus dominios); poner HSTS y `frame-ancestors`/`X-Frame-Options` en Cloudflare (el dominio sale de GitHub Pages, donde `vercel.json` no se aplica; la CSP ya va también en un `<meta>` de `index.html`).
  - Cadena de suministro y CI: fijar por hash de commit las acciones de `ci.yml` y `deploy.yml` (`actions/checkout`, `setup-node`, `upload-pages-artifact`, `deploy-pages`); activar en GitHub secret scanning con push protection y protección de la rama `main` (PR y CI obligatorios).
  - Estrechar  de la CSP al host exacto del proyecto (falta confirmar el host).
  - Revisar los servicios `predictator-back` y `genealogia-api` (JWT en todas las rutas, CORS, rate limit, codificar parámetros hacia WikiTree).
  - Sorteo: decidir cómo evitar boletos múltiples con muchas cuentas de correo.

## Problemas conocidos

- Sin «seguir donde lo dejé» a propósito (regla del dueño: si el juego tiene tiempo, se termina): Atrapa la mosca, Polar Gangsters rápido y el nivel en curso de Polar Gangsters: Aventura y Scout Boy (estas dos recuerdan el nivel alcanzado; Scout Boy además monedas, vidas y punto de control). Superpoderes de los sentidos no guarda a propósito (datos de salud). Todos los demás siguen donde se dejaron; niveles superados y récords se guardan en todos.
- `.github/copilot-instructions.md` y `.github/copilot-ingredients.md` están desfasados (hablan de `server.js` y `api/`, que ya no existen). La referencia buena es `CLAUDE.md`.
- El progreso que una cuenta ya mezcló antes de este arreglo (con otra cuenta en el mismo navegador) sigue mezclado en su fila de `game_progress` y en ese navegador: el arreglo evita mezclas nuevas, no deshace las viejas.

## Registro de cambios

- 2027-01-01: mini proyectos de `/ia` ampliados a 150 skills: 10 por perfil y cinco perfiles nuevos (turismo, creación de contenido, estudiantes, inmobiliaria, campo y jardinería), en 4 idiomas. Cada perfil se descarga al abrirlo. `verify:ai-projects` en CI. Las skills no se han ejecutado con un modelo.
- 2027-01-01: «Agricultura» sin monedas ni ventas: sección nueva «Lo que puedes llegar a tener» en kilos, balance en puntos, fuera los campos de precio, jornal, agua, alquiler y venta; 100 m² por defecto. `verify:agriculture` falla si vuelve a salir dinero en los textos.
- 2027-01-01: «Agricultura»: 14 cultivos nuevos (zanahoria, judía verde, judía seca, calabaza, pepino, berenjena, sandía, brócoli, guisante, haba, espinaca, fresa, frambuesa y mora) con tipos, podas, pasos y consejos en 4 idiomas; grupo nuevo «Fresas y frutos del bosque». Probado en Chromium a 1280 y 375 px.
- 2027-01-01: «Agricultura»: clima del pueblo (Open-Meteo), precios de la UE, avisos oficiales de AEMET y parcela del SIGPAC, sin cuentas; workflow `agro-data.yml`. Los cuatro servicios respondieron en una prueba desde GitHub Actions; la página se probó en Chromium a 1280 y 375 px con datos inventados.
- 2027-01-01: «Agricultura»: pasos de la semilla al producto final en los 20 cultivos, cantidad de semilla y aviso de temperatura de la tierra (Open-Meteo, mismo servicio). Probado en Chromium a 1280 y 375 px con previsión inventada.
- 2027-01-01: sección nueva «Agricultura» (`/agricultura`, en construcción para el público) en 4 idiomas; `verify:agriculture` en CI; `agriculture` en las visitas (`supabase/page_time_agriculture.sql`); Open-Meteo en la CSP. Probada con Chromium en escritorio y móvil simulado.
- 2026-12-31: mini proyectos de `/ia` por perfil: 20 skills nuevas para nueve oficios, con filtro, en 4 idiomas. Scripts probados con los datos de ejemplo (el de Jenkins, contra un servidor simulado); las skills no se han ejecutado con un modelo.
- 2026-12-31: 8 mini proyectos con skills para automatizar el día a día en `/ia` (`#projects`), en 4 idiomas. Scripts probados con los datos de ejemplo; las skills no se han ejecutado con un modelo.
- 2027-01-01: creador de ritmos adaptado a tablet y móvil (tablero y línea de tiempo en la misma pantalla, pantalla completa) y sin menú del sistema al mantener pulsado un sonido: ahora sirve para cogerlo y moverlo.
- 2026-12-31: sección nueva «Música» (`/musica`, en construcción para el público) con el creador de ritmos; `verify:beat-maker` en CI; `music` en las visitas (`supabase/page_time_music.sql`); cabecera algo más ancha para que quepa el menú.
- 2026-12-31: sección nueva «Inteligencia Artificial» (`/ia`, en construcción para el público) en 4 idiomas; `ai` en las visitas (`supabase/page_time_ai.sql`).
- 2026-12-25: «Mi granja»: arrastrar el dedo (o el ratón) por los huertos cosecha, planta, riega y arranca hierbas de una pasada; vale también para animales, árboles, adornos y granero, no para el lago ni el modo 🗑️.
- 2026-12-24: juego nuevo «Monta el belén» (`nativity`, Descubre, Peques) y cuento «La ovejita del belén» (Navidad y Reyes), con dibujos propios compartidos; `npm run verify:nativity` en CI. Probado con Playwright en escritorio y móvil simulado (las 7 zonas, una ronda de adivinanzas, Mi belén, cerrar y volver, las 8 páginas del cuento); no en aparatos reales.
- 2026-12-23: Cuentos, categoría nueva «Navidad y Reyes» con 12 cuentos (6 y 6), que se esconde sola el 7 de enero y vuelve el 1 de diciembre.
- 2026-12-23: sección nueva Cuentos (`/cuentos`, al lado de Juegos, requiere cuenta): 50 cuentos ilustrados que se tocan y se mueven, en 4 idiomas y sin voces; `npm run verify:stories` en CI; `stories` en `page_time.sql` (hay que volver a ejecutarlo).
- 2026-12-22: en el móvil, con una ventana abierta, el botón de avisar de un problema (mariquita) se hace pequeño y baja a la esquina para no tapar los juegos. Los cinco juegos nuevos, jugados en `luis-figueira.net` con una sesión simulada en el navegador de pruebas.
- 2026-12-22: cinco juegos nuevos en Aprende (Peques): El tren de las palabras, El monstruo comilón, Burbujas del mar, Une los puntos y La rana saltarina. Piezas comunes en `src/components/LearnKit/` y `src/games/shared/`; progreso en `SYNCED` y partida a medias con `useResumeState`; `npm run verify:learning-games` en CI. Probado con Playwright: todos los niveles y dibujos en escritorio, y en móvil simulado todos los de Burbujas y Rana, el primer nivel de Tren y Monstruo y dos dibujos de Une los puntos; no en aparatos reales.
- 2026-12-21: juego nuevo «Busca y encuentra» (`seekFind`, Descubre, Peques y Mayores): lámina de dibujos (emojis en gris con contorno, filtro SVG) y lista para buscar, 16 láminas × 3 niveles, láminas de colores, giro de la lámina en el móvil de pie, pista opcional, progreso en `STORAGE_KEYS.SEEK_FIND` (en `SYNCED`) y partida a medias con `useResumeState`. Voz en el inventario, sin grabar aún. Probado con Playwright (escritorio y móvil, terminar una lámina, cerrar y volver a la mitad).
- 2026-12-20: la CSP (`index.html` y `vercel.json`) solo permite conectar al proyecto de Supabase del sitio (`kkhmiuuxdqjbdjwstmzd.supabase.co`) en vez de cualquier `*.supabase.co`. Si cambias de proyecto, actualiza los dos ficheros.
- 2026-12-20: `index.html` lleva la misma CSP que `vercel.json` en un `<meta http-equiv>` (sin `frame-ancestors`), porque el dominio sale de GitHub Pages, que no manda cabeceras. Comprobado sin violaciones en `/`, `/cv`, `/contacto`, `/games` y `/privacidad`. Si cambias la CSP, cámbiala en los dos sitios.
- 2026-12-20: `supabase/security_hardening.sql` (requiere ejecutarlo en Supabase): `messages` solo admite `name`, `email`, `message` y `hp` desde la web y valida el correo; `track_time()` con tope global; el correo del perfil debe ser el de la sesión; `handle_new_user()` con `search_path` fijo; `submit_score()` limita cuánto puede subir una puntuación según el tiempo (`score_rate()`, también en `players.sql`). Pendiente de Luis: activar MFA en su cuenta admin de Supabase.
- 2026-12-20: auditoría de seguridad (`AUDITORIA_SEGURIDAD_2026-12-20.md`): el botón «Responder» del panel solo abre `mailto:` con un correo de forma válida (sin `?`, comas ni espacios); el iframe de Montimel lleva `sandbox` y `referrerPolicy="no-referrer"`; la CSP de Vercel limita `frame-src` a `https://montimel.vercel.app`; CI corre `npm audit --omit=dev --audit-level=high`; Dependabot semanal (npm y GitHub Actions). SQL ya ejecutado por Luis (2026-12-20).
- 2026-12-20: revisión de las traducciones al francés: todas las claves de `es`, `en` y `pt` existen en `fr` (solo faltan las propias de otro idioma, como la Ñ o el femenino de adjetivos que en francés no cambian) y la web abierta en francés (páginas y los 49 juegos) no muestra textos en otro idioma. Se corrige «Que tombe des nuages…» → «Qu'est-ce qui tombe des nuages…» en Cohete sabio.
- 2026-12-20: idioma que no cambiaba: una pestaña abierta (o un `index.html` en caché) de antes de un despliegue pedía el trozo del idioma del build anterior, que ya no existe; el fallo dejaba la web en inglés aunque se pulsara FR/ES/PT. Ahora se recarga una vez (como mucho cada 30 s) para traer el build nuevo, también si falla un trozo de una página o juego (`vite:preloadError`; `src/lib/staleBuild.js`).
- 2026-12-20: los efectos de sonido de los juegos (Puzzles, Casino, Atrapa la mosca, Scout Boy, Polar Gangsters) ya no pausan la música de la web: suenan por encima (se quita `pingGameSound`). La voz ya no la para: la baja al 30 % mientras habla. Solo la pausan la música propia de un juego, la prueba de oído y la grabación de «Inventa historias» (`holdGameAudio`).
- 2026-12-20: «seguir donde lo dejé» en los juegos que aún perdían lo de a medias al cerrar: Formas a su sitio (ronda y formas encajadas), Dibujar números y vocales (modo, símbolo, ronda, baraja, color), Atasco y Tornillos (el tablero: los movimientos se rehacen al volver, con Deshacer), Animales gemelos (la partida, con cuenta atrás al volver) y Scout Boy («Continuar partida»: nivel, monedas, vidas y punto de control). Arreglo general en `useResumeState`: el valor inicial también se guarda (una ronda nueva al azar que aún no había cambiado se perdía al volver). Las aventuras recuerdan en memoria preferencias y nivel alcanzado aunque no haya consentimiento. Juegos con tiempo (Atrapa la mosca, Polar Gangsters) no guardan la partida a medias, a propósito. Puzzles va aparte.
- 2026-12-20: el botón de pantalla completa de la cabecera de la ventana del juego (API de pantalla completa del navegador) se quita y se cambia por un botón ⛶ «maximizar» dentro del juego, igual que el de los Puzzles, en **todos** los juegos (`maximizable` en `src/components/Modal`; Puzzles tiene `ownMaximize` y usa el suyo). Maximizada, la ventana llena la pantalla sin cabecera y la voz pasa al lado del botón; Escape sale primero de maximizar. Funciona también en iPhone.
- 2026-12-20: «Mi granja»: los árboles frutales llevan una etiqueta con su fruto (como los huertos) hasta que el fruto sale.
- 2026-12-20: «Mi granja»: cada huerto lleva una etiqueta con lo que se plantó; botón 🗑️ Tirar para quitar plantas, animales, árboles y adornos (devuelve la mitad del precio); los adornos juntan moneditas que se recogen tocándolos.
- 2026-12-20: Polar Gangsters: Aventura usa en móvil el mismo mando táctil que Scout Boy (stick virtual + botón de salto con el pingüino), común en `src/games/shared/touchPad.js`.
- 2026-12-18: se crea este fichero (estado tras el PR #53).
- 2026-12-18: PR #51 fusionado (inicio de sesión: explica el límite de correos y deja usar un código ya recibido).
- 2026-12-20: bandeja de Mensajes del panel: leído/no leído, carpetas (Sorteo automática) y filtros; `supabase/messages_inbox.sql` pendiente de ejecutar por Luis (sin él, el panel sigue como antes y lo avisa).
- 2026-12-20: pestaña Sorteo en el panel (`raffle_admin_report()` y `raffle_admin_set_winning()`).
- 2026-12-19: sorteo de Navidad real (boleto por jugador, Sorteo del Niño, 3 últimas cifras; sustituye a las pistas diarias).
- 2026-12-19: el sorteo vuelve a tener pistas diarias progresivas (adivinanza) además del boleto.
- 2026-12-18: PR #55 fusionado (Navidad: nieve y regalo del sorteo).
- 2026-12-18: PR #58 (pino de Navidad de fondo con adornos, luces y regalos).
- 2026-12-18: PR #52 fusionado (motor Azure Speech) y voces de es y pt fijadas en Azure (Irene, Arnau, Fernanda, Duarte).
- 2026-12-18: Atasco con 40 niveles nuevos: sin casi repetidos y sin el salto de 5 a 13 vehículos del nivel 11; `verify:traffic-jam` lo comprueba.
- 2026-12-18: juego nuevo Laberintos (`maze`): 108 niveles en 3 tipos y 6 temáticas; `verify:maze` en CI.
- 2026-12-18: juego nuevo «Cada cosa a su sitio» (`connectPaths`, Peques, Descubrir): 19 parejas, caminos que se curvan más en cada ronda; frases en el inventario, audios pendientes.
- 2026-12-18: pistas tras fallar apagadas por defecto y activables por juego en el panel (`positions`, `clock`, `maze`); casillas sí/no en el panel.
- 2026-12-19: pestaña Predictor en el panel de admin (estado, aciertos de las señales, posiciones, órdenes simuladas y controles) contra la API de `predictator-back`; origen nuevo en la CSP y variable `VITE_PREDICTOR_API_URL`.
- 2026-12-19: Crypto con análisis de compra/venta (puntuación, señales, escenarios, riesgo, backtest, miedo y codicia) e indicadores en el gráfico; `api.alternative.me` añadido a la CSP.
- 2026-12-19: Crypto: radar de compra/venta del top 20 (columna «Señal» en la tabla) y simulador de compra de golpe o poco a poco.
- 2026-12-19: auditoría de datos sensibles (sin secretos ni credenciales en el repo ni en su historial); `.vercel/` deja de versionarse. Informe en `docs/SEGURIDAD_DATOS_SENSIBLES.md`.
- 2026-12-19: mando de consola (Xbox, PlayStation…) en los juegos que se manejan con teclado (`src/lib/gamepad.js`); menús de Scout Boy y Polar Gangsters aceptan Espacio.
- 2026-12-19: pestaña Predictor comprobada en producción contra la API de Render (tras fusionar `predictator-back` #5 y ajustar `SUPABASE_URL`/`SUPABASE_ANON_KEY` en Render).
- 2026-12-19: juego nuevo Puzzles (`jigsaw`, Peques y Mayores, Aprender): dibujos de inicio o foto propia, de 9 a ~1000 piezas, partidas a medias guardadas en el navegador; la política de privacidad lo explica.
- 2026-12-19: página nueva Genealogía (`/genealogia`, requiere cuenta): buscador de personas y antepasados en WikiTree a través del servicio `genealogia-api`; origen nuevo en la CSP y variable `VITE_GENEALOGY_API_URL`; política de privacidad actualizada.
- 2026-12-19: Genealogía comprobada en producción contra el servicio de Render (variables de CORS y Supabase puestas en Render).
- 2026-12-31: pestaña Construcción del panel (`?s=construction`): interruptor por página (`build_<id>` en `site_flags`, ampliado con `supabase/site_flags_construction.sql`); el público ve «en construcción» y el admin ve la página con una banda de aviso (`src/components/UnderConstruction/`). SQL ejecutado el 2026-12-31.
- 2026-12-30: el bote de miel de Montimel se esconde por defecto y se reactiva desde la pestaña nueva Patrocinios del panel (`site_flags`, `supabase/site_flags.sql`; solo admin).
- 2026-12-19: botón de Montimel (bote de miel con abejas) en todas las páginas: abre el sitio de la cooperativa (`https://montimel.vercel.app/`) en un modal, con botón para abrirlo en página nueva; `VITE_MONTIMEL_URL` o copia estática en `public/montimel-preview/` (script `scripts/montimel/build-preview.mjs`), `noindex` y fuera de `robots.txt`; `frame-src` y cabeceras propias en `vercel.json`.
- 2026-12-19: voz del navegador en iOS: se desbloquea con el primer toque real (touchend/click) y cada frase tiene un tope, para que una frase que Safari no dice ni termina no deje mudo el juego ni bloquee «Cada cosa a su sitio».
- 2026-12-19: CV (`/cv`): grupo de habilidades «Este sitio web» con las tecnologías de este proyecto y Python; botones para exportar a PDF (impresión del navegador con estilos de impresión), CSV, XML genérico y XML de importación de Europass (esquema v3.3 de los ejemplos oficiales; no validado contra el XSD ni probado en Europass); regla en `CLAUDE.md` para que los agentes añadan al CV cada tecnología nueva.
- 2026-12-19: botón de pantalla completa en la cabecera del modal de **todos** los juegos (`fullscreenButton` en `src/components/Modal`, texto `games.fullscreen`/`games.exitFullscreen`); antes solo las dos aventuras lo hacían, al primer toque en móvil. No sale donde el navegador no lo permite (iPhone).
- 2026-12-19: aviso de una sola vez y guía «añadir a la pantalla de inicio» (manifiesto web, iconos, entrada en «Más»); política de privacidad y CV («Web App Manifest») actualizados.
- 2026-12-19: estadísticas de visitas con GoatCounter (`VITE_GOATCOUNTER_CODE`, en `deploy.yml`); sección nueva en la política de privacidad y «GoatCounter» en el CV.
- 2026-12-19: Laberintos: ninguna estrella detrás de la meta (niveles regenerados, mismos ids).
- 2026-12-19: opción para desactivar la voz de ayuda, dentro y fuera de los juegos.
- 2026-12-19: voz: una frase del navegador que no llegaba a empezar (iOS espera un toque) se quedaba en cola y hablaba con el siguiente toque aunque el juego estuviera cerrado; ahora se descarta al saltar el tope y al cerrar el juego (`src/lib/voice/player.js`).
- 2026-12-19: GoatCounter: `VITE_GOATCOUNTER_CODE` también acepta la dirección completa (`https://<código>.goatcounter.com/count`), porque así se puso en el repo y no contaba nada.
- 2026-12-19: tiempo por sección y por usuario con cuenta (`activity.js`, `supabase/page_time.sql`, pestaña Visitas del panel); privacidad actualizada en 4 idiomas.
- 2026-12-19: juego nuevo «Animales gemelos» (`twinAnimals`, Peques, Descubrir): 2-4 niños en la misma pantalla, baraja de plano proyectivo de orden 5, 5 modos y duelo de desempate; `verify:twin-animals` en CI; frases en el inventario, audios pendientes.
- 2026-12-19: «Animales gemelos»: la carta boca abajo salía con una pata gigante que tapaba las demás cartas; sin pausa ⏳ tras fallar (por defecto 0, ajustable); un toque repetido al acertar no cuenta como fallo; arrastrar el dedo ya no mueve la página.
- 2026-12-19: juego nuevo «Tablas de multiplicar» (`timesTables`, Peques): elegir tablas (1-5, 1-10 o sueltas), bolitas, ver/elegir/escribir y medallas por tabla.
- 2026-12-19: botón 🔗 «Compartir esta web» en la cabecera (entrada del menú en móviles): abre la hoja de compartir del sistema o copia el enlace (`src/components/ShareButton/`, textos `share.*`).
- 2026-12-19: juego nuevo «Cohete sabio» (`quizRocket`) y `verify:quiz-rocket` en CI.
- 2026-12-19: juego nuevo «Mi granja» (`farm`, Peques, Descubrir): plantar, regar, cosechar, animales, adornos, huertos que se compran y niveles; Phaser; guardado en el dispositivo con consentimiento; parámetro `speed` en el panel; frases en el inventario, audios pendientes.
- 2026-12-19: juego nuevo «Inventa historias» (`storyMaker`, Peques, Descubrir): dados de cuentos, «¿Y si…?» y grabar/escuchar la historia (solo en memoria); `vercel.json` permite el micrófono (`microphone=(self)`) y `blob:` en `media-src`; privacidad y CV («MediaRecorder API») actualizados; frases en el inventario, audios pendientes.
- 2026-12-19: juego nuevo «Superpoderes de los sentidos» (`senseCheck`, Peques y Mayores, Descubrir): pistas de juego sobre vista, colores y oído, con aviso de que no es una prueba médica y consejo de ir al médico si sale flojo; resultados solo en memoria; frases en el inventario, audios pendientes.
- 2026-12-19: «seguir donde lo dejé» (`src/lib/gameResume.js`, `useResumeState`): al salir de un juego y volver (aunque se juegue a otro entre medias) siguen en su sitio el nivel abierto y el tablero/ronda de Sudoku, Laberintos (posición), Atasco y Tornillos (el nivel, el tablero empieza de nuevo), Letras y números, Cohete sabio y Tres en raya; en memoria siempre y en localStorage con consentimiento. Ya lo hacían por su cuenta Mi granja, Puzzles, y los niveles superados/récords de todos los demás. Aún sin guardar lo de a medias: Reloj, Tablas de multiplicar (ronda), Animales gemelos, juegos de ronda de Peques, arcades (Atrapa la mosca, Polar Gangsters, aventuras) y Superpoderes de los sentidos (a propósito). Criterio añadido a `CLAUDE.md`.
- 2026-12-19: `useResumeState` también en los juegos de ronda de Peques (Números, Colores, Vocales, Abecedario, Sonidos de animales, Tareas, Intruso, Igual o diferente, Cosas del cole, Posiciones, Cada cosa a su sitio, Diferencias, ¿Qué es?), Reloj (pantalla, nivel, modo, pregunta, ronda), Tablas de multiplicar (partida a medias) y Animales gemelos (modo y niños).
- 2026-12-19: arreglo de la pantalla oscura con pantalla completa: el botón ahora pone en pantalla completa toda la página (`documentElement`) y el diálogo la rellena con la clase `modal-dialog--full`, en vez de poner solo el diálogo; así los paneles que se pintan fuera del diálogo (música, aviso de tiempo de juego, fin de tiempo, overlays de las aventuras en móvil) siguen visibles. Sale de pantalla completa al cerrar el juego.
- 2026-12-20: botón de donación `Donate` (hucha de cerdito), activo solo con `VITE_DONATE_URL`.
- 2026-12-20: máscara «regalo de despedida» de Navidad (`ExitGift`) al intentar salir de la web.
- 2026-12-20: el progreso de los juegos (niveles superados de Atasco, Tornillos, Sudoku, Laberintos, Letras y números, Tablas de multiplicar y récord de Atrapa la mosca) viaja con la cuenta del jugador: tabla nueva `game_progress` (`supabase/game_progress.sql`, **pendiente de ejecutar en Supabase**), `src/lib/progressSync.js` y `useCanPersist`. Con sesión iniciada se guarda aunque se hayan elegido «Solo necesarias» las cookies; antes se perdía al recargar. Las puntuaciones del ranking no se perdían (comprobado en Supabase). Sin la tabla creada, todo sigue como antes. Pendiente: Mi granja, Puzzles y arcades no se sincronizan.
- 2026-12-20: «Inventa historias» con mucho más contenido fijo escrito una vez (sin IA ni coste por jugador): dados de 12 a 24 caras, «¿Y si…?» de 18 a 61, modo nuevo Retos (32 consignas) y «seguir donde lo dejé»; frases en el inventario, audios pendientes.
- 2026-12-20: clasificaciones para 3 juegos más: Letras y números (niveles superados, máx. 8), Tablas de multiplicar (multiplicaciones aprendidas, máx. 100) y Mi granja (nivel de la granja). Sin clasificación a propósito: juegos de varios niños en el mismo aparato (Cohete sabio, Animales gemelos, Tres en raya), creativos (Inventa historias, Dibujar números), Superpoderes de los sentidos (datos de salud) y los de rondas sin puntuación. Requiere volver a ejecutar `supabase/players.sql`.
- 2026-12-20: sección nueva **Casino** (perfil Mayores): ruleta, blackjack, Texas Hold'em contra el ordenador y tres tragaperras («Frutas de la suerte», «Tesoro pirata», «Viaje cósmico») con un monedero común de monedas ficticias que se guarda y viaja con la cuenta; `npm run verify:casino` en CI; política de privacidad (monedas del casino entre los datos de la cuenta).
- 2026-12-20: barra social escondida en el borde derecho (`SocialBar`): estrella en GitHub y, con `VITE_FACEBOOK_URL`, Facebook.
- 2026-12-20: la barra social suma botones para 14 redes (Instagram, YouTube, Twitch, TikTok, Facebook, X, Threads, Bluesky, LinkedIn, Pinterest, Telegram, WhatsApp, Discord, Mastodon), cada uno con su variable `VITE_<RED>_URL`.
- 2026-12-20: Casino: la recarga gratis se cambia por un préstamo de 1000 monedas ficticias, como mucho uno al día, que queda como deuda y se puede devolver; si ya se pidió hoy, mensaje amable de volver mañana.
- 2026-12-20: Casino con ambiente de salón (`CasinoLounge`): luces, gente que pasa, camarero y carta del bar (bebidas sin alcohol pagadas con monedas ficticias); ventana del juego en oscuro y dorado.
- 2026-12-20: botón de la mariquita (`ReportBug`) para avisar de problemas (fallo, pantalla bloqueada, contenido de otro modo…), pestaña Incidencias en el panel, SQL `supabase/incident_reports.sql` y sección en la política de privacidad. La hucha de Donate sube un escalón para dejarle sitio.
- 2026-12-20: los juegos van dentro de `GameErrorBoundary` (`src/components/GameErrorBoundary.jsx`): si uno falla al cargar o al dibujarse, sale un aviso con el error dentro de la ventana del juego (y «Recargar la página» si el fallo es descargar el juego tras un despliegue) en vez de quedarse toda la página en negro. Motivo: «Superpoderes de los sentidos» se quedaba en negro en el iPad de Luis (Chrome y Brave); no se ha podido reproducir en WebKit de escritorio ni en Chromium.
- 2026-12-20: voz en iPad/iPhone (`src/lib/voice/player.js`): (1) al empezar una frase mientras sonaba otra de la voz del navegador, Safari llama a su `onend` dentro de `cancel()` y `speakLine` acababa leyendo `null` («null is not an object (evaluating 't.done')»), error que tumbaba el juego entero: pantalla en blanco/negro en «Dibuja números y letras», «Superpoderes de los sentidos» y otros; ahora se guarda la frase antes de cortar y `useSpeech` nunca lanza errores. (2) El silencio que desbloquea el `<audio>` era un WAV sin muestras que Safari no reproduce, así que el audio nunca quedaba desbloqueado y, tras un toque (p. ej. elegir color), todas las frases pasaban a la voz del navegador; ahora es 0,1 s de silencio, cualquier audio que suena cuenta como desbloqueo y, si el navegador no deja sonar sin toque, la frase se calla en vez de quedarse en cola con la voz del navegador.
- 2026-12-20: Blackjack con croupier 3D (Three.js): reparte las cartas desde el zapato, destapa la oculta, cobra y paga fichas; botón para volver a la mesa 2D. Three.js añadido al CV.
- 2026-12-20: ahorro de batería en móvil: (1) modo calma (`src/lib/calm.js`, atributo `data-calm` en `<html>`): con un modal/juego abierto o tras 20 s sin tocar nada se pausan las animaciones del frasco de Montimel, la hucha, el árbol y el regalo de Navidad, y la nieve para su canvas; (2) los juegos Phaser de tablero (Atasco, Tornillos, Mi granja) van limitados a 30 fps (`fps.limit`) y piden GPU de bajo consumo (`powerPreference: 'low-power'`).
- 2026-12-20: regla nueva en `CLAUDE.md`: todo juego (nuevo o actual) tiene `src/games/<id>/GAME.md` con su historia, reglas, ajustes, guardado, voz e historial, que se lee antes de tocar el juego y se actualiza en el mismo PR. Creados los 19 que faltaban (números, dibujar números, vocales, abecedario, letras y números, tablas, colores, formas, sonidos de animales, cosas del cole, cada cosa a su sitio, tareas, posiciones, el intruso, iguales/diferentes, diferencias, ¿qué es?, tres en raya y atrapa la mosca).
- 2026-12-20: Tornillos: desde Experto (nivel 19), cuando ya no se puede perder sale «🪄 Terminar solo» y los tornillos que quedan salen solos uno a uno con su animación; el nivel cuenta como superado. `verify:screw-jam` comprueba que ese momento llega en cada nivel y que desde ahí se termina.
- 2026-12-20: «Mi granja»: árboles frutales (regar, recoger la fruta, barrer las hojas), pinito de Navidad (solo en Navidad), malas hierbas en los huertos, granero más bonito con ventanas y portón que se ensucian y nieve en la puerta en Navidad, corral más pequeño y lago para pescar.
- 2026-12-20: «Mi granja»: vuelve el granero (más bonito); lo cosechado se guarda en él; cocina con 11 recetas, pedidos de 3 vecinos del bosque y estaciones del año (cada 15 min) con cosechas de temporada que valen más.
- 2026-12-20: «Mi granja»: un toque en la tienda o el granero ya no llega también al campo de debajo (se plantaba o se compraba sin querer).
- 2026-12-20: Blackjack: el croupier de figuras se cambia por un personaje humano animado (Quaternius, CC0) vestido de croupier en Blender y comprimido (`croupier.glb`); brazos con cinemática inversa sobre su esqueleto, saluda al hacer blackjack. Blender y glTF/meshopt añadidos al CV.
- 2026-12-20: cada cuenta tiene su propio progreso de juego aunque compartan dispositivo. Antes, al entrar con otra cuenta en el mismo navegador, se veía (y se subía a la nueva cuenta) el progreso de la anterior. Ahora el navegador apunta de quién es lo guardado (`game.progress.owner`); si entra otra cuenta, lo de la anterior se aparta (`game.progress.shelf.<id>`, se le devuelve cuando vuelve), se borran las partidas y puzzles a medias y se recarga la página. «Mi granja» viaja con la cuenta (`SYNCED`, gana la granja con más experiencia) y se guarda también con «Solo necesarias» si hay sesión.
- 2026-12-20: Blackjack: el croupier tiene boca y un acabado suave (subdivisión y sombreado suave en Blender); modelo de 322 a 384 KB.
- 2026-12-20: Puzzles: la partida a medias con foto ya no se pierde al cerrar. Guarda también con cuenta iniciada, la foto va como bytes (no Blob) en IndexedDB, se escribe antes de recortar la lista y al volver al juego se abre directamente el puzzle que estaba en la mesa; política de privacidad actualizada.
- 2026-12-20: widget Tamagotchi (mascota que pasea y salta con sesión iniciada; huevo → adulto; estado en la cuenta, tabla `tamagotchi`, `supabase/tamagotchi.sql`); privacidad actualizada.
- 2026-12-20: Tamagotchi: Luis ejecutó `supabase/tamagotchi.sql` en Supabase; el widget ya se muestra con sesión iniciada.
- 2026-12-20: Tamagotchi: iconos 4 arriba y 3 abajo de la pantalla (se salían del huevo); carcasa gris por defecto y selector de 7 colores guardado en la cuenta.
- 2026-12-20: Tamagotchi: con la luz apagada la pantalla se oscurece y el bicho se ve claro (modo noche).
- 2026-12-20: Tamagotchi: nombre (12 fijos, sin texto libre), pitidos con interruptor y minijuego «¿Izquierda o derecha?»; todo en la cuenta (sin SQL nuevo).
- 2026-12-20: Tamagotchi: iconos pequeños y redondos; el color de la carcasa se cambia con un solo botón 🎨.
- 2026-12-20: Tamagotchi: dormida carga la energía en ~20 min (antes tardaba horas) y los ajustes (color, nombre, sonido, esconder) van en una pantalla ⚙️ del LCD.
- 2026-12-20: Tamagotchi estilo clásico: menú de iconos dentro de la pantalla (A gira, B acepta, C cancela) y carcasa que sigue el tema claro/oscuro (sin elegir color).
- 2026-12-20: botón de borrar usuarios en el panel (`admin_delete_user()`).
- 2026-12-25: pantallas «nivel superado» en móviles bajos: los trofeos y dibujos grandes de los juegos se encogen con la altura de la pantalla (`Modal.css`), para ver el botón de continuar sin scroll.
- 2026-12-25: revisión responsive en móvil (320-390 px y horizontal): Laberintos (menú de niveles), abecedario y Contacto ya no se salen de la pantalla.
- 2026-12-25: juego nuevo «La aldea de los lobos» (`wolfVillage`, Mayores, Arcade) y `verify:wolf-village` en CI; frases del narrador en el inventario, audios pendientes de grabar (mientras, voz del navegador). Nombres, símbolos y textos de los personajes propios, sin parecidos con juegos comerciales.

- 2026-12-30: revisión de derechos de autor: nuevo `docs/CREDITOS_Y_LICENCIAS.md`. Pendiente del dueño: confirmar licencias de los sprites de Polar Gangsters y Scout Boy (GameDev Market) y el origen del tileset del desierto.
- 2026-12-31: los dos juegos de pingüinos (Polar Gangsters: Aventura y partida rápida) están **ocultos al público por defecto** (`HIDEABLE_GAMES` en `src/data/games.js`, flag `build_penguins` en `site_flags`, `DEFAULTS` en `siteFlags.js`); se muestran desde panel → Construcción → «Juegos ocultos». No requiere SQL nuevo. Motivo: licencias de sprites de terceros pendientes (ver `docs/CREDITOS_Y_LICENCIAS.md`).
- 2027-01-01: sección nueva «Gasolineras» (`/gasolineras`), workflow `fuel-data.yml` y `verify:fuel` en CI. Requiere `supabase/page_time_fuel.sql` para contar sus visitas.
- 2027-01-01: «Gasolineras» funciona también en Portugal y a los dos lados de la frontera.
- 2027-01-01: sección nueva «Construcción civil» (`/construccion`) con soldadura, y `verify:building` en CI. Requiere `supabase/page_time_building.sql` para contar sus visitas.
- 2027-01-01: «Construcción civil» suma 10 proyectos para hacer tú mismo (caja nido, mesa de palets, bancal, banco, estantería, caseta de perro, camino de losas, barbacoa, casita de madera y caseta de ladrillo) con medidas ajustables, dibujo de cada paso, plano de corte y lista de la compra; `verify:diy` en CI.
- 2027-01-01: «Construcción civil» pasa a 20 proyectos (jardinera, sofá de palets, compostador, arenero, mesa de jardín, banco de trabajo, leñero, valla, jardinera de ladrillo y pérgola) y 19 tutoriales (murete de bloques, poste en hormigón, rejuntar, tacos y anclajes, amoladora y marco soldado); índice al principio de la página, filtro de proyectos por tipo y enlaces de cada proyecto a sus tutoriales.
- 2027-01-01: sección nueva «Fórmula 1» (`/formula1`), workflow `f1-data.yml` y `verify:f1` en CI. Requiere `supabase/page_time_f1.sql` para contar sus visitas.
- 2027-01-01: «Fórmula 1»: foto del coche de Red Bull y direcciones de las fotos sin parámetros de seguimiento.
- 2027-01-01: menú principal reorganizado: a la vista Sobre mí, Portfolio, CV, Certificaciones y Contacto; IA y Música pasan a «Más» con el resto.
