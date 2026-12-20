// El croupier: personaje «Suit» del Ultimate Modular Characters Pack de Quaternius (CC0, dominio público),
// vestido de croupier en Blender (scripts/croupier/build.py) y exportado a croupier.glb (comprimido con meshopt).
// La animación de reposo viene del modelo; los brazos se colocan encima con cinemática inversa de dos huesos
// para que la mano llegue justo a cada carta o ficha. Mientras el modelo carga, las manos son invisibles
// (las cartas se mueven igual).
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const MODEL_URL = new URL('./croupier.glb', import.meta.url).href;

// Dónde va: detrás de la mesa, con los hombros a esta altura sobre el tapete.
const ROOT_Z = -0.62;
const SHOULDER_Y = 0.38;
const SCALE = 1.08;

const UP = new THREE.Vector3(0, 1, 0);
const DOWN = new THREE.Vector3(0, -1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const v = () => new THREE.Vector3();
const q = () => new THREE.Quaternion();
const tmp = { a: v(), b: v(), c: v(), d: v(), e: v(), qa: q(), qb: q(), qc: q() };

/** Gira un hueso en coordenadas del mundo (premultiplica `delta`) con peso `w`. */
const rotateWorld = (bone, delta, w = 1) => {
  const world = bone.getWorldQuaternion(tmp.qa);
  const target = tmp.qb.copy(delta).multiply(world);
  const parentInv = bone.parent.getWorldQuaternion(tmp.qc).invert();
  bone.quaternion.slerp(parentInv.multiply(target), w);
  bone.updateMatrixWorld(true);
};

/** Gira `bone` para que su hijo `child` quede en la dirección `dir` (mundo). */
const aimBone = (bone, child, dir, w) => {
  const from = bone.getWorldPosition(tmp.a);
  const cur = child.getWorldPosition(tmp.b).sub(from).normalize();
  rotateWorld(bone, new THREE.Quaternion().setFromUnitVectors(cur, dir), w);
};

export const createCroupier = (scene, { onReady } = {}) => {
  const arm = (side, suffix) => ({
    side,
    suffix,
    target: new THREE.Vector3(side * 0.17, 0.04, -0.33),
    pos: new THREE.Vector3(side * 0.17, 0.04, -0.33),
    speed: 10,
    carry: null,
    bones: null,
    upper: 0.24,
    fore: 0.3,
    hand: 0.12,
  });
  // R = el brazo del lado del zapato (derecha de la pantalla), que es el izquierdo del croupier.
  const arms = { R: arm(1, 'L'), L: arm(-1, 'R') };
  const state = { root: null, mixer: null, actions: {}, bones: {}, lean: 0, look: new THREE.Vector3(0, 0.35, 0.8), ik: 1, ikTarget: 1, ready: false, disposed: false };

  const shoulder = (a, out = new THREE.Vector3()) => {
    if (a.bones) return a.bones.upper.getWorldPosition(out);
    return out.set(a.side * 0.2, SHOULDER_Y, ROOT_Z + 0.1);
  };
  const reachLen = (a) => (a.upper + a.fore) * 0.97 + a.hand * 0.6;

  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(MODEL_URL, (gltf) => {
    if (state.disposed) return;
    const root = gltf.scene;
    root.scale.setScalar(SCALE);
    root.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; }
    });
    const bone = (n) => root.getObjectByName(n);
    root.updateMatrixWorld(true);
    const sh = bone('UpperArmL').getWorldPosition(v());
    root.position.set(0, SHOULDER_Y - sh.y, ROOT_Z);
    scene.add(root);
    root.updateMatrixWorld(true);

    state.mixer = new THREE.AnimationMixer(root);
    for (const clip of gltf.animations) state.actions[clip.name] = state.mixer.clipAction(clip);
    const idle = state.actions.Idle_Neutral || state.actions.Idle;
    idle?.play();
    state.idle = idle;
    state.bones = { spine: bone('Abdomen'), chest: bone('Chest'), neck: bone('Neck'), head: bone('Head') };
    for (const a of Object.values(arms)) {
      const s = a.suffix;
      a.bones = {
        upper: bone(`UpperArm${s}`), lower: bone(`LowerArm${s}`), wrist: bone(`Wrist${s}`),
        tip: bone(`Middle2${s}`), index: bone(`Index2${s}`), pinky: bone(`Pinky2${s}`),
      };
      const p = (b) => b.getWorldPosition(v());
      a.upper = p(a.bones.upper).distanceTo(p(a.bones.lower));
      a.fore = p(a.bones.lower).distanceTo(p(a.bones.wrist));
      a.hand = p(a.bones.wrist).distanceTo(p(a.bones.tip));
    }
    // Los huesos que se tocan a mano vuelven cada fotograma a su pose antes de la animación
    // (si la animación no los mueve, los giros se irían sumando).
    state.touched = [state.bones.spine, state.bones.neck, state.bones.head];
    for (const a of Object.values(arms)) state.touched.push(...Object.values(a.bones));
    state.rest = state.touched.map((b) => [b.quaternion.clone(), b.position.clone(), b.scale.clone()]);
    state.root = root;
    state.ready = true;
    onReady?.();
  });

  /** Coloca el brazo para que el centro de la mano quede en `a.pos`, con la palma hacia abajo. */
  const solveArm = (a, w) => {
    const b = a.bones;
    const S = b.upper.getWorldPosition(tmp.c);
    // Dirección de la mano: hacia delante, desde el hombro, algo inclinada hacia abajo.
    const handDir = tmp.d.subVectors(a.pos, S).setY(0);
    if (handDir.lengthSq() < 1e-6) handDir.set(0, 0, 1);
    handDir.normalize().addScaledVector(DOWN, 0.18).normalize();
    const W = tmp.e.copy(a.pos).addScaledVector(handDir, -a.hand * 0.55);
    const dir = v().subVectors(W, S);
    const dist = THREE.MathUtils.clamp(dir.length(), 0.05, a.upper + a.fore - 0.001);
    dir.normalize();
    const cosA = (a.upper * a.upper + dist * dist - a.fore * a.fore) / (2 * a.upper * dist);
    const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    const pole = v().set(a.side * 0.7, -1, -0.5);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const E = v().copy(S).addScaledVector(dir, a.upper * cosA).addScaledVector(pole, a.upper * sinA);
    aimBone(b.upper, b.lower, E.clone().sub(S).normalize(), w);
    const Ereal = b.lower.getWorldPosition(v());
    const Wreal = v().copy(S).addScaledVector(dir, dist);
    aimBone(b.lower, b.wrist, Wreal.sub(Ereal).normalize(), w);
    aimBone(b.wrist, b.tip, handDir.clone(), w);
    // Palma hacia abajo: el eje índice-meñique, horizontal.
    const side = b.index.getWorldPosition(v()).sub(b.pinky.getWorldPosition(v()));
    side.addScaledVector(handDir, -side.dot(handDir)).normalize();
    const want = v().crossVectors(handDir, UP).normalize().multiplyScalar(-a.side);
    if (side.lengthSq() > 0.5) rotateWorld(b.wrist, new THREE.Quaternion().setFromUnitVectors(side, want), w);
  };

  /** Punto de la mano donde se sujeta una carta o una ficha. */
  const holdPoint = (a, out) => {
    if (!a.bones) return out.copy(a.pos);
    const w = a.bones.wrist.getWorldPosition(tmp.a);
    const t = a.bones.tip.getWorldPosition(tmp.b);
    return out.copy(w).lerp(t, 0.6).add(tmp.c.set(0, -0.018, 0));
  };

  const update = (dt, { lean, look, busy, time }) => {
    for (const a of Object.values(arms)) {
      const idle = !busy ? Math.max(0, Math.sin(time * 2.3 + a.side)) * 0.006 : 0;
      const tgt = tmp.a.copy(a.target);
      tgt.y += idle;
      a.pos.lerp(tgt, 1 - Math.exp(-dt * a.speed));
    }
    if (!state.ready) {
      for (const a of Object.values(arms)) if (a.carry) a.carry.position.copy(a.pos);
      return;
    }
    state.touched.forEach((b, i) => {
      const [rq, rp, rs] = state.rest[i];
      b.quaternion.copy(rq); b.position.copy(rp); b.scale.copy(rs);
    });
    state.mixer.update(dt);
    // Las manos del modelo son grandes para su estilo: un poco más pequeñas.
    for (const a of Object.values(arms)) a.bones.wrist.scale.multiplyScalar(0.8);
    state.ik += (state.ikTarget - state.ik) * (1 - Math.exp(-dt * 6));
    const root = state.root;
    root.updateMatrixWorld(true);
    // Se inclina hacia la mesa para llegar lejos y mira hacia donde trabaja.
    state.lean += (lean - state.lean) * (1 - Math.exp(-dt * 6));
    rotateWorld(state.bones.spine, new THREE.Quaternion().setFromAxisAngle(X_AXIS, state.lean));
    state.look.lerp(look, 1 - Math.exp(-dt * 4));
    const head = state.bones.head;
    const hp = head.getWorldPosition(v());
    const d = v().subVectors(state.look, hp);
    const yaw = THREE.MathUtils.clamp(Math.atan2(d.x, d.z), -0.8, 0.8);
    const pitch = THREE.MathUtils.clamp(Math.atan2(-d.y, Math.hypot(d.x, d.z)), -0.3, 0.75) - state.lean;
    rotateWorld(state.bones.neck, new THREE.Quaternion().setFromAxisAngle(UP, yaw * 0.4), 1);
    rotateWorld(head, new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch * 0.8, yaw * 0.6, 0, 'YXZ')), 1);
    for (const a of Object.values(arms)) {
      solveArm(a, state.ik);
      if (a.carry) {
        holdPoint(a, a.carry.position);
        a.carry.rotation.y = Math.atan2(a.pos.x - shoulder(a, tmp.d).x, 1) * 0.6;
      }
    }
  };

  /** Saluda con la mano (cuando el jugador hace blackjack). */
  const wave = () => {
    const act = state.actions.Wave;
    if (!act || !state.idle) return;
    state.ikTarget = 0;
    act.reset().setLoop(THREE.LoopOnce, 1);
    act.clampWhenFinished = false;
    act.crossFadeFrom(state.idle, 0.25, false).play();
    const back = () => {
      state.mixer.removeEventListener('finished', back);
      state.idle.reset().crossFadeFrom(act, 0.3, false).play();
      state.ikTarget = 1;
    };
    state.mixer.addEventListener('finished', back);
  };

  return {
    arms,
    shoulder,
    reachLen,
    update,
    wave,
    get ready() { return state.ready; },
    dispose() {
      state.disposed = true;
      state.mixer?.stopAllAction();
      state.root?.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach((m) => m.dispose()); } });
    },
  };
};
