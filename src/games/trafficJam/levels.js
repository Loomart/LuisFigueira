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
  { board: '............AA...B.....B............', min: 2 }, // 1: 2 vehículos
  { board: '.............AA.CB....CB....C.......', min: 3 }, // 2: 3 vehículos
  { board: '..........D..AABDC...B.C............', min: 4 }, // 3: 4 vehículos
  { board: '...........B...AAB.....B...DCC...D..', min: 5 }, // 4: 4 vehículos
  { board: '..............AAC...D.C...D.C...DBB.', min: 6 }, // 5: 4 vehículos
  { board: '........B...AAB..D..B..D.....DCCC...', min: 7 }, // 6: 4 vehículos
  { board: '........B...AAB..D..B..D.CCC.D......', min: 8 }, // 7: 4 vehículos
  { board: '..........D.AAE.D.B.E.D.B.ECC.......', min: 9 }, // 8: 5 vehículos
  { board: '.........EB..AAEB..D.EB..DCC........', min: 10 }, // 9: 5 vehículos
  { board: '.........E...AAE.B.D.E.B.DCC.B......', min: 11 }, // 10: 5 vehículos
  { board: 'MJCCC.MJ.BKKAA.B..LG.EEELG.DDI.HHFFI', min: 12 }, // 11: 13 vehículos
  { board: 'IMJJJKIMEE.KAA.BCFHHGBCFL.GDD.L.....', min: 13 }, // 12: 13 vehículos
  { board: 'MMII....CBLEAACBLE..FBHHD.F..GDKKJJG', min: 14 }, // 13: 13 vehículos
  { board: 'MK.FHHMKCFBBAAC..I..CEEIDLL..JDGG..J', min: 15 }, // 14: 13 vehículos
  { board: 'MJCCC.MJFBKKAAFB..LHFEEELH.DDI...GGI', min: 16 }, // 15: 13 vehículos
  { board: 'MJCCC.MJFBKKAAFB..L.FEEEL..DDI.HHGGI', min: 17 }, // 16: 13 vehículos
  { board: 'MJCCC.MJ.BKKAAFB.EL.F..EL.FDDI.HHGGI', min: 18 }, // 17: 13 vehículos
  { board: 'MJCCC.MJ.BKKAAFBGEL.F.GEL.FDDI.HH..I', min: 19 }, // 18: 13 vehículos
  { board: 'MJ.CCCMJ.BKKAAFBGEL.F.GEL.FDDI.HH..I', min: 20 }, // 19: 13 vehículos
  { board: 'MM..IDH..GIDHAAGI.LLKE..CFKEJJCFBB..', min: 21 }, // 20: 13 vehículos
  { board: 'LHH..FLDDG.FAAKGOJCCK.OJ.IEEMM.INNBB', min: 22 }, // 21: 15 vehículos
  { board: 'K.GGMEKCCFMEAAJF.IBBJ..I.HDDLL.HOONN', min: 23 }, // 22: 15 vehículos
  { board: 'HKFIIJHKFBLJ.AABLN.EECCNOOM...DDM.GG', min: 24 }, // 23: 15 vehículos
  { board: '.KFIIJ.KFBLJHAABLNHEECCNOOM...DDM.GG', min: 25 }, // 24: 15 vehículos
  { board: 'MMC.I...CGIDHAAGIDH.KELL.FKEJJ.FBBNN', min: 26 }, // 25: 14 vehículos
  { board: 'MMC.ID..CGIDHAAGIDH.KELL.FKEJJ.FBBNN', min: 27 }, // 26: 14 vehículos
  { board: 'MMCGID..CGIDHAA.I.H.KELL.FKEJJ.FBBNN', min: 28 }, // 27: 14 vehículos
  { board: 'IIIK.NHDDKFNHAA.F...MMF.GJCBBEGJCLLE', min: 29 }, // 28: 14 vehículos
  { board: 'IIIK.NHDDKFNH.AAF...MMF.GJCBBEGJCLLE', min: 30 }, // 29: 14 vehículos
  { board: 'IIIK.NHDDKFNH.AAF..JMMF.GJCBBEG.CLLE', min: 31 }, // 30: 14 vehículos
  { board: 'IIIK..HDDKF.H.AAFN.JMMFNGJCBBEG.CLLE', min: 32 }, // 31: 14 vehículos
  { board: 'GHHJJCGMMBFCGAABF.NNEIF...EIDD.KKLL.', min: 32 }, // 32: 14 vehículos
  { board: 'J.LDKKJ.LDC..AADCFIIBEEF..B..H..GGGH', min: 33 }, // 33: 12 vehículos
  { board: 'KKFD.H..FD.H.AAD..J.IIICJ.GG.CJ.EEBB', min: 33 }, // 34: 11 vehículos
  { board: 'J.LDKKJ.LDC.AA.DCFIIBEEF..B..H..GGGH', min: 34 }, // 35: 12 vehículos
  { board: 'KKFD.H..FD.HJAAD..J.IIICJGG..C..EEBB', min: 34 }, // 36: 11 vehículos
  { board: 'I.HHH.I..C.JAA.C.J..EEEJ..GDFF..GDBB', min: 35 }, // 37: 10 vehículos
  { board: '.......BBB.J.AAC.JIGGC.JI.FHEEDDFH..', min: 35 }, // 38: 10 vehículos
  { board: 'I..HHHI..C.JAA.C.J..EEEJ..GDFFBBGD..', min: 36 }, // 39: 10 vehículos
  { board: 'I.....IBBB.JAA.C.J.GGC.J..FHEEDDFH..', min: 37 }, // 40: 10 vehículos
];

export const LEVELS = BOARDS.map((l, i) => ({ ...l, tier: Math.floor(i / LEVELS_PER_TIER) }));

/** Estrellas: 3 con la solución más corta, 2 si sobran pocos movimientos, 1 al terminar. */
export const starsFor = (moves, min) => {
  if (moves <= min) return 3;
  if (moves <= Math.ceil(min * 1.5) + 1) return 2;
  return 1;
};
