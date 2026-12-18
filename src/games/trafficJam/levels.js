/**
 * Los 40 niveles de "Atasco" (generado por scripts/trafficJam/pick.mjs; no editar a mano sin
 * pasar después `npm run verify:traffic-jam`).
 * board: 36 casillas fila a fila ('.' vacía, 'A' coche rojo, otra letra = vehículo); ver solver.js.
 * min: movimientos de la solución más corta (un movimiento = deslizar un vehículo cualquier distancia).
 */
export const LEVELS_PER_TIER = 10;

// Niveles por dificultad, como los colores de las cartas del juego de mesa.
export const TIERS = [
  { id: 'beginner', color: '#16a34a' },
  { id: 'intermediate', color: '#ea580c' },
  { id: 'advanced', color: '#2563eb' },
  { id: 'expert', color: '#dc2626' },
];

const BOARDS = [
  { board: '...............AAC.....C......BB....', min: 2 }, // 1: 3 vehículos
  { board: '..............AABC....BC............', min: 3 }, // 2: 3 vehículos
  { board: '............AA...B.....B.....B.DDDCC', min: 4 }, // 3: 4 vehículos
  { board: '............AA..B...C.B...C.B...C.DD', min: 5 }, // 4: 4 vehículos
  { board: '...........BAAC..B..C..B..CDDD......', min: 6 }, // 5: 4 vehículos
  { board: '...........D...AAD...B.D...BCC...B..', min: 6 }, // 6: 4 vehículos
  { board: '..............AAC....BC...DBC...DBEE', min: 7 }, // 7: 5 vehículos
  { board: '...............AAB..EC.B..EC.B..ECDD', min: 8 }, // 8: 5 vehículos
  { board: '..............AAD..CCCD...E.D...EBB.', min: 8 }, // 9: 5 vehículos
  { board: '...........B.AAC.B...C.B.E.CDD.E....', min: 9 }, // 10: 5 vehículos
  { board: '..........B..AA.B...CDB..ECDFF.ECD..', min: 10 }, // 11: 6 vehículos
  { board: '..........B.AAECB..FECB..FE.DD......', min: 10 }, // 12: 6 vehículos
  { board: '.........EC.AA.EC....EC..F.BBD.F...D', min: 11 }, // 13: 6 vehículos
  { board: '.........C...AACFB.D.CFB.D.EEB......', min: 12 }, // 14: 6 vehículos
  { board: '.........D.BAAED.B.CE..B.CEGFF...G..', min: 12 }, // 15: 7 vehículos
  { board: '............AAEB..CCEB.DG.EB.DG..FFD', min: 13 }, // 16: 7 vehículos
  { board: '..............AA.DBEEG.DBF.G.D.F.GCC', min: 14 }, // 17: 7 vehículos
  { board: '...........DAA.CBDGG.CB..F.CB..F..EE', min: 14 }, // 18: 7 vehículos
  { board: '..........C.GAA.C.GHH.C.G.EBB.FFEDD.', min: 15 }, // 19: 8 vehículos
  { board: '............AA.CGBFF.CGBDH.C.BDHEEE.', min: 16 }, // 20: 8 vehículos
  { board: '..........B..AAHB.FFEHB.D.EHGGD.E.CC', min: 17 }, // 21: 8 vehículos
  { board: '.........BC.AAFBCEGGFB.E.DF..E.D..HH', min: 18 }, // 22: 8 vehículos
  { board: '.........EHC.AAEHCGG.EHC.FIDD..FIBB.', min: 19 }, // 23: 9 vehículos
  { board: '......GGGEBCAA.EBC..DHB.I.DHFFI.....', min: 20 }, // 24: 9 vehículos
  { board: '........E.C.AAEDC.GHHDC.GIFD...IFBBB', min: 21 }, // 25: 9 vehículos
  { board: '.......BBBDI.AACDIH..C.IH.FGEE..FG..', min: 22 }, // 26: 9 vehículos
  { board: '...GGGH...EBHAAJEB..FJE...FCDD.IIC..', min: 23 }, // 27: 10 vehículos
  { board: '....B.FFFIB..AAIB.G..J..G.HJDDEEHCC.', min: 24 }, // 28: 10 vehículos
  { board: '..GFFFDDGCE..AACE...JCIIB.JHH.B.....', min: 25 }, // 29: 10 vehículos
  { board: '..C.....CHDDIAAH.BIGG..BJJJE.F...E.F', min: 26 }, // 30: 10 vehículos
  { board: '......GGGH.D.AAHBD.KKEBDI.FECCI.F.JJ', min: 27 }, // 31: 11 vehículos
  { board: '...IKK...IH.AABFH.JJBF.DG.BEEDG.CCCD', min: 28 }, // 32: 11 vehículos
  { board: '..JHHHKKJFG.CAAFGDC.II.DEEBBBD......', min: 29 }, // 33: 11 vehículos
  { board: '..IIKK..B...AABFHDJJBFHDG.EE.DG.CCC.', min: 30 }, // 34: 11 vehículos
  { board: '..HH.C..BE.CAABE.CFFBIJJDKKIG.D.LLG.', min: 31 }, // 35: 12 vehículos
  { board: 'CCCBB.LLL..DAAK..DJ.K.FFJII.HEGGG.HE', min: 32 }, // 36: 12 vehículos
  { board: 'FJ.IIIFJ..B.FAAKB.GGDKB...DHHCLL.EEC', min: 33 }, // 37: 12 vehículos
  { board: 'J.LDKKJ.LDC.AA.DCFIIBEEF..B..H..GGGH', min: 34 }, // 38: 12 vehículos
  { board: 'DDDI.BHHHI.BAA.G.BKFFG..K.JCC.EEJ...', min: 35 }, // 39: 11 vehículos
  { board: 'F..DDDF..E.HFAAEIH.JJJIH..GCI...GCBB', min: 36 }, // 40: 10 vehículos
];

export const LEVELS = BOARDS.map((l, i) => ({ ...l, tier: Math.floor(i / LEVELS_PER_TIER) }));

/** Estrellas: 3 con la solución más corta, 2 si sobran pocos movimientos, 1 al terminar. */
export const starsFor = (moves, min) => {
  if (moves <= min) return 3;
  if (moves <= Math.ceil(min * 1.5) + 1) return 2;
  return 1;
};
