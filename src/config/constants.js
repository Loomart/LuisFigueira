/**
 * Global application constants
 * Centralizes configuration to avoid hardcoded values across the codebase.
 */

export const STORAGE_KEYS = {
  THEME: 'theme',
  LANGUAGE: 'i18nextLng',
  CONSENT: 'consent.preferences',
  CONTACT_RATE: 'contact.rate',
  AGRO_CLIMATE: 'agriculture.climate', // clima de los últimos pueblos buscados en Agricultura, 30 días (solo con consentimiento de preferencias)
  FUEL_PREFS: 'fuel.prefs', // Gasolineras: tipo de vehículo, filtros y datos de la batería, nunca el lugar (solo con consentimiento de preferencias)
  GAME_PREFS: 'game.polarGangsters.prefs', // volumen/tiempo del juego (solo con consentimiento de preferencias)
  SCOUT_BOY_PREFS: 'game.scoutBoy.prefs', // volumen de música y efectos y partida para «Continuar» (solo con consentimiento de preferencias)
  TAP_THE_FLY_PREFS: 'game.tapTheFly.prefs', // récord y silencio de "Atrapa la mosca" (solo con consentimiento de preferencias)
  POLAR_GANGSTERS_PREFS: 'game.polarGangstersQuick.prefs', // mejores tiempos y silencio de "Polar Gangsters" (juego rápido) (solo con consentimiento de preferencias)
  TRAFFIC_JAM: 'game.trafficJam.progress', // niveles resueltos de Atasco (solo con consentimiento de preferencias)
  SCREW_JAM: 'game.screwJam.progress', // niveles resueltos de Tornillos (solo con consentimiento de preferencias)
  SUDOKU: 'game.sudoku.progress', // niveles resueltos de Sudoku (solo con consentimiento de preferencias)
  MAZE: 'game.maze.progress', // laberintos superados y temática elegida (solo con consentimiento de preferencias)
  JIGSAW: 'game.jigsaw.prefs', // puzzles: último tamaño, estilo de pieza, giro y mesa elegidos (solo con consentimiento de preferencias; las partidas a medias van en IndexedDB)
  CASINO: 'game.casino.wallet', // monedero común de los juegos de casino: monedas ficticias, récord y silencio (con consentimiento de preferencias o cuenta sincronizada)
  FARM: 'game.farm.state', // granja de «Mi granja»: monedas, nivel, huertos, animales y adornos (solo con consentimiento de preferencias)
  LETTERS_NUMBERS: 'game.lettersNumbers.progress', // niveles superados de "Letras y números" (solo con consentimiento de preferencias)
  WORD_TRAIN: 'game.wordTrain.progress', // niveles superados de «El tren de las palabras» (con consentimiento de preferencias o cuenta sincronizada)
  HUNGRY_MONSTER: 'game.hungryMonster.progress', // niveles superados de «El monstruo comilón» (ídem)
  BUBBLE_POP: 'game.bubblePop.progress', // niveles superados de «Burbujas del mar» (ídem)
  DOT_TO_DOT: 'game.dotToDot.progress', // dibujos terminados de «Une los puntos» (ídem)
  FROG_JUMP: 'game.frogJump.progress', // niveles superados de «La rana saltarina» (ídem)
  TIMES_TABLES: 'game.timesTables.prefs', // tablas de multiplicar: tablas elegidas, bolitas sí/no y multiplicaciones ya acertadas (solo con consentimiento de preferencias)
  SEEK_FIND: 'game.seekFind.progress', // láminas completas de «Busca y encuentra» por nivel (con consentimiento de preferencias o cuenta sincronizada)
  NATIVITY: 'game.nativity.progress', // zonas y adivinanzas superadas de «Monta el belén» (con consentimiento de preferencias o cuenta sincronizada)
  STORIES: 'stories.read', // cuentos leídos hasta el final (con consentimiento de preferencias o cuenta sincronizada)
  MUSIC: 'site.music', // música de fondo: sonando o en pausa y volumen (solo con consentimiento de preferencias)
  VOICE_OFF: 'site.voiceOff', // '1' si la voz de ayuda está desactivada (solo con consentimiento de preferencias)
  VOICE: 'site.voice', // voz de los juegos: 'female' o 'male' (solo con consentimiento de preferencias)
  PLAY_TIME: 'games.playTime', // límite diario de juego y tiempo jugado hoy (solo con consentimiento de preferencias)
  SNOW: 'site.snow', // nieve navideña: 'on' u 'off' (solo con consentimiento de preferencias)
  INSTALL_HINT: 'site.installHint', // aviso «añadir a la pantalla de inicio» ya visto: 'seen' (solo con consentimiento de preferencias)
  GAME_RESUME: 'game.resume.', // prefijo de las partidas a medias (nivel, tablero, ronda) para seguir donde se dejó (solo con consentimiento de preferencias; si no, en memoria)
  PROGRESS_OWNER: 'game.progress.owner', // id de la cuenta dueña del progreso de juego guardado en este navegador, para no mezclar cuentas (con consentimiento de preferencias o cuenta sincronizada)
  PROGRESS_SHELF: 'game.progress.shelf.', // prefijo: progreso apartado de otra cuenta que usó este navegador, se le devuelve cuando vuelve a entrar
  GAME_PROFILE: 'games.profile', // modo de /games en este dispositivo: 'kid' (Peques) o 'adult' (Mayores) (solo con consentimiento de preferencias)
};

export const THEMES = {
  LIGHT: 'light',
  DARK: 'dark',
};

export const COOKIE_KEYS = {
  THEME: 'theme',
  GAME_SECTIONS: 'games_open_sections', // secciones abiertas de /games (solo con consentimiento de preferencias)
};

export const NOTIFICATION_TYPES = {
  SUCCESS: 'success',
  ERROR: 'error',
  INFO: 'info',
  WARNING: 'warning',
};

export const RATE_LIMITS = {
  CONTACT_MIN_INTERVAL_MS: 60000,
  CONTACT_MAX_PER_DAY: 5,
};
