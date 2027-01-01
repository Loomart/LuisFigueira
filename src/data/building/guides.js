/**
 * Tutoriales de /construccion. `steps` son los dibujos (src/pages/Building/art/: index, welding y more), uno por paso y en el mismo orden que
 * los textos de guides/<id>.json (un fichero por guía con los cuatro idiomas, que se descarga al abrirla).
 * Título y resumen: `building.guides.<id>`. `level` 1-3; `hours` de trabajo para una obra pequeña, sin esperas; `calc`: calculadora que le toca.
 */
export const GROUPS = ['masonry', 'welding'];
export const GUIDES = [
  { id: 'mortar', group: 'masonry', level: 1, hours: 0.5, calc: 'mix', cover: 'mortarWater', steps: ['mortarMeasure', 'mortarDry', 'mortarWater', 'mortarFold', 'mortarTest', 'mortarTime'] },
  { id: 'concrete', group: 'masonry', level: 1, hours: 1, calc: 'mix', cover: 'concreteLoad', steps: ['concreteMeasure', 'concreteWater', 'concreteLoad', 'concreteSpin', 'concretePour', 'concreteClean'] },
  { id: 'footing', group: 'masonry', level: 3, hours: 8, calc: 'concrete', cover: 'footingRebar', steps: ['footingLines', 'footingTrench', 'footingClean', 'footingRebar', 'footingPour', 'footingCure'] },
  { id: 'wall', group: 'masonry', level: 2, hours: 8, calc: 'wall', cover: 'wallCorners', steps: ['wallLine', 'wallDry', 'wallBed', 'wallLevel', 'wallButter', 'wallCorners', 'wallPlumb', 'wallJoints'] },
  { id: 'render', group: 'masonry', level: 2, hours: 6, calc: 'render', cover: 'renderScreed', steps: ['renderClean', 'renderKey', 'renderGuides', 'renderScreed', 'renderFloat', 'renderCure'] },
  { id: 'slab', group: 'masonry', level: 2, hours: 10, calc: 'concrete', cover: 'slabScreed', steps: ['slabDig', 'slabGravel', 'slabForms', 'slabMesh', 'slabPour', 'slabScreed', 'slabCure'] },
  { id: 'tiles', group: 'masonry', level: 2, hours: 10, calc: 'tiles', cover: 'tilesPlace', steps: ['tilesCheck', 'tilesLayout', 'tilesMix', 'tilesComb', 'tilesPlace', 'tilesEdge', 'tilesGrout'] },
  { id: 'repair', group: 'masonry', level: 1, hours: 1.5, calc: null, cover: 'repairFill', steps: ['repairOpen', 'repairWet', 'repairFill', 'repairFinish'] },
  { id: 'blockWall', group: 'masonry', level: 2, hours: 8, calc: 'wall', cover: 'blockLine', steps: ['blockDry', 'blockBed', 'blockStagger', 'blockLine', 'blockFill', 'blockCap'] },
  { id: 'post', group: 'masonry', level: 1, hours: 2, calc: 'concrete', cover: 'postPour', steps: ['postMark', 'postDig', 'postGravel', 'postPlumb', 'postPour', 'postCure'] },
  { id: 'pointing', group: 'masonry', level: 1, hours: 4, calc: 'mix', cover: 'pointFill', steps: ['pointRake', 'pointClean', 'pointFill', 'pointTool', 'pointCure'] },
  { id: 'anchors', group: 'masonry', level: 1, hours: 0.5, calc: null, cover: 'anchorScrew', steps: ['anchorWall', 'anchorDetect', 'anchorDrill', 'anchorClean', 'anchorPlug', 'anchorScrew'] },
  { id: 'weldPrep', group: 'welding', level: 1, hours: 0.5, calc: 'weld', cover: 'prepGear', steps: ['prepGear', 'prepArea', 'prepMagnet', 'prepClean', 'prepBevel'] },
  { id: 'grinder', group: 'welding', level: 1, hours: 0.5, calc: null, cover: 'grindCut', steps: ['grindGear', 'grindDisc', 'grindClamp', 'grindCut', 'grindAngle', 'grindStop'] },
  { id: 'weldStick', group: 'welding', level: 2, hours: 2, calc: 'weld', cover: 'stickTravel', steps: ['stickSet', 'stickEarth', 'stickTack', 'stickStrike', 'stickTravel', 'stickSlag', 'stickCheck', 'stickPaint'] },
  { id: 'weldMag', group: 'welding', level: 2, hours: 2, calc: 'weld', cover: 'magTravel', steps: ['magSetup', 'magSettings', 'magStickout', 'magTravel', 'magPatches', 'magCheck'] },
  { id: 'weldInox', group: 'welding', level: 3, hours: 2, calc: 'weld', cover: 'inoxFinish', steps: ['inoxRod', 'inoxTools', 'inoxShort', 'inoxCool', 'inoxFinish'] },
  { id: 'weldCast', group: 'welding', level: 3, hours: 3, calc: 'weld', cover: 'castBeads', steps: ['castFind', 'castGroove', 'castWarm', 'castBeads', 'castCool'] },
  { id: 'weldFrame', group: 'welding', level: 2, hours: 3, calc: 'weld', cover: 'frameTack', steps: ['frameCut', 'frameSquare', 'frameDiagonals', 'frameTack', 'frameOrder', 'frameFinish'] },
];
