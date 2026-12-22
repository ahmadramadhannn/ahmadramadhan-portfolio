import * as THREE from 'three';
import {
  createAwningStripeTexture,
  createBlockLetterTexture,
  createChalkboardTexture,
  createCodeScreenTexture,
  createCompassFloorTexture,
  createEaselArtTexture,
  createExhibitionFloorTexture,
  createPlayRugTexture,
  createPoolGlowTexture,
  createPosterTexture,
  createRetroComputerTexture,
  createSignTexture,
} from './textures';

export interface TravelerRig {
  group: THREE.Group;
  body: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftEye: THREE.Object3D;
  rightEye: THREE.Object3D;
  leftBrow: THREE.Object3D;
  rightBrow: THREE.Object3D;
  hitProxy: THREE.Mesh;
  shadow: THREE.Mesh;
  applyGrowth: (progress: number) => void;
}

export interface StageDioramaHandle {
  group: THREE.Group;
  animatedParts: Array<{
    obj: THREE.Object3D;
    kind: 'spinY' | 'spinZ' | 'bob' | 'orbit' | 'pulse' | 'rise' | 'shuttle';
    speed: number;
    baseY: number;
    phase: number;
  }>;
  warmLights: Array<{
    light: THREE.PointLight;
    baseIntensity: number;
    flicker: boolean;
  }>;
  hitProxy: THREE.Mesh;
}

function makeMat(
  color: THREE.ColorRepresentation,
  roughness = 0.72,
  metalness = 0.04,
  emissive?: THREE.ColorRepresentation,
  emissiveIntensity = 0
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0x000000),
    emissiveIntensity,
  });
}

function setShadow(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    let shouldCast = cast;
    if (shouldCast) {
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const isBasic = Boolean((mat as THREE.MeshBasicMaterial | undefined)?.isMeshBasicMaterial);
      const isPlane = mesh.geometry?.type === 'PlaneGeometry';
      const emissiveIntensity =
        (mat as THREE.MeshStandardMaterial | undefined)?.emissiveIntensity ?? 0;
      if (isBasic || isPlane || emissiveIntensity >= 0.7) {
        shouldCast = false;
      }
    }
    mesh.castShadow = shouldCast;
    mesh.receiveShadow = receive;
  });
}

const SHIRT_STOPS = [
  new THREE.Color('#f4b41a'), // Stage 1 · Little child: sunny marigold
  new THREE.Color('#e25c3e'), // Stage 2 · Elementary (SDN JMT 4): warm coral
  new THREE.Color('#1f9d68'), // Stage 3 · Junior high (SMP 336): bright emerald
  new THREE.Color('#128577'), // Stage 4 · High school (SMK Ciputat): joyful teal
  new THREE.Color('#2b528c'), // Stage 5 · University (UNPAM): studio cobalt
  new THREE.Color('#c8760b'), // Stage 6 · Today: golden-amber explorer coat
  new THREE.Color('#d95f2e'), // Stage 7 · Projects showcase: warm terracotta-amber
];

const PACK_STOPS = [
  new THREE.Color('#d95236'),
  new THREE.Color('#2456a8'),
  new THREE.Color('#355c47'),
  new THREE.Color('#342e2a'),
  new THREE.Color('#0e7c6f'),
  new THREE.Color('#2b404e'),
  new THREE.Color('#1d4b5e'),
];

const _tmpColor = new THREE.Color();

function sampleStop(
  stops: THREE.Color[],
  t: number,
  out: THREE.Color
): THREE.Color {
  const scaled = THREE.MathUtils.clamp(t, 0, 1) * (stops.length - 1);
  const idx = Math.floor(scaled);
  const next = Math.min(idx + 1, stops.length - 1);
  return out.copy(stops[idx]).lerp(stops[next], scaled - idx);
}

// Handcrafted Pixar/Nintendo-inspired growing figurine with layered clothing, glossy catchlight eyes, eyebrows, ears & evolving outfits!
export function createTraveler(shadowTex: THREE.Texture): TravelerRig {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const skinMat = makeMat('#f2bd96', 0.62, 0.02);
  const hoodieMat = makeMat('#f4b41a', 0.88, 0.02);
  const trimCreamMat = makeMat('#fff5e1', 0.86, 0.02);
  const pantsMat = makeMat('#2b4052', 0.9, 0.02);
  const soleMat = makeMat('#fff7e6', 0.72, 0.04);
  const shoeAccentMat = makeMat('#d95236', 0.65, 0.05);
  const hairMat = makeMat('#3a2517', 0.78, 0.05);
  const packMat = makeMat('#d95236', 0.82, 0.05);
  const brassMat = makeMat('#e8b238', 0.26, 0.86);
  const eyeMat = new THREE.MeshPhysicalMaterial({
    color: '#1e1612',
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const capMat = makeMat('#2456a8', 0.74, 0.05);
  const headphoneMat = makeMat('#262120', 0.35, 0.48);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  // Legs with cuffed trousers + detailed rounded sneakers
  const makeLeg = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 0.58, 0);

    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.1, 0.42, 12),
      pantsMat
    );
    leg.position.y = -0.21;
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.1, 0.024, 6, 14),
      trimCreamMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.4;

    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.065, 0.36),
      soleMat
    );
    sole.position.set(0, -0.54, 0.07);
    const upper = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.095, 0.14, 5, 10),
      shoeAccentMat
    );
    upper.rotation.x = Math.PI / 2;
    upper.position.set(0, -0.47, 0.08);
    const toeCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.092, 10, 8),
      soleMat
    );
    toeCap.scale.set(1.05, 0.75, 0.85);
    toeCap.position.set(0, -0.49, 0.21);

    pivot.add(leg, cuff, sole, upper, toeCap);
    return pivot;
  };
  const leftLeg = makeLeg(-0.165);
  const rightLeg = makeLeg(0.165);
  body.add(leftLeg, rightLeg);

  // Layered torso (jacket/hoodie + bottom hem + front pocket + subtle lapel pin)
  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.295, 0.36, 8, 18),
    hoodieMat
  );
  torso.position.y = 0.88;
  body.add(torso);

  const hem = new THREE.Mesh(
    new THREE.TorusGeometry(0.26, 0.045, 8, 20),
    trimCreamMat
  );
  hem.rotation.x = Math.PI / 2;
  hem.position.y = 0.62;
  body.add(hem);

  // Front kangaroo pocket
  const pocket = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.17, 0.08),
    hoodieMat
  );
  pocket.position.set(0, 0.77, 0.25);
  body.add(pocket);

  // Hoodie drawstring accents & brass zipper line
  const zip = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.44, 0.04),
    brassMat
  );
  zip.position.set(0, 0.96, 0.28);
  body.add(zip);

  // Draped hood behind shoulders
  const hoodBack = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 10),
    hoodieMat
  );
  hoodBack.scale.set(1.2, 0.7, 0.8);
  hoodBack.position.set(0, 1.19, -0.18);
  body.add(hoodBack);

  // Golden lapel compass pin (visible on adult coat!)
  const pin = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.052, 0),
    brassMat
  );
  pin.position.set(0.16, 1.04, 0.285);
  body.add(pin);

  // Cozy knit scarf (young maker & today)
  const scarf = new THREE.Group();
  const scarfLoop = new THREE.Mesh(
    new THREE.TorusGeometry(0.235, 0.068, 10, 22),
    trimCreamMat
  );
  scarfLoop.rotation.x = Math.PI / 2;
  scarfLoop.position.y = 1.2;
  const scarfTail = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.34, 0.05),
    trimCreamMat
  );
  scarfTail.position.set(-0.14, 1.04, 0.24);
  scarfTail.rotation.z = -0.18;
  scarfTail.rotation.x = -0.18;
  scarf.add(scarfLoop, scarfTail);
  body.add(scarf);

  // Detailed studio headphones resting on neck (teen coding era!)
  const headphones = new THREE.Group();
  headphones.position.set(0, 1.23, 0.03);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.235, 0.028, 8, 20, Math.PI),
    headphoneMat
  );
  band.rotation.x = Math.PI / 2;
  band.rotation.z = Math.PI;
  const cupL = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.088, 0.08, 14),
    makeMat('#f5b700', 0.3, 0.55)
  );
  cupL.rotation.z = Math.PI / 2;
  cupL.position.set(-0.225, -0.02, 0.09);
  const cupR = cupL.clone();
  cupR.position.x = 0.225;
  headphones.add(band, cupL, cupR);
  body.add(headphones);

  // Detailed Explorer Backpack with front zip pouch, brass buckles & blanket roll
  const pack = new THREE.Group();
  pack.position.set(0, 0.92, -0.3);
  const packBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.46, 0.24),
    packMat
  );
  const packPouch = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.22, 0.08),
    packMat
  );
  packPouch.position.set(0, -0.07, -0.14);
  const packBuckleL = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.07, 0.04),
    brassMat
  );
  packBuckleL.position.set(-0.11, 0.09, -0.14);
  const packBuckleR = packBuckleL.clone();
  packBuckleR.position.x = 0.11;
  pack.add(packBody, packPouch, packBuckleL, packBuckleR);
  body.add(pack);

  const roll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 0.48, 12),
    makeMat('#f5b700', 0.72, 0.04)
  );
  roll.rotation.z = Math.PI / 2;
  roll.position.set(0, 1.2, -0.32);
  body.add(roll);

  // Expressive arms with cream sleeve cuffs & sculpted hands
  const makeArm = (x: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(x, 1.13, 0);
    const arm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.088, 0.3, 6, 12),
      hoodieMat
    );
    arm.position.y = -0.18;
    const cuff = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.022, 6, 14),
      trimCreamMat
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.33;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.098, 12, 10), skinMat);
    hand.position.y = -0.41;
    pivot.add(arm, cuff, hand);
    return pivot;
  };
  const leftArm = makeArm(-0.375);
  const rightArm = makeArm(0.375);
  body.add(leftArm, rightArm);

  // Expressive Head Group (larger ratio when little child!)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0);
  body.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 20), skinMat);
  head.position.y = 0.32;
  headGroup.add(head);

  // Cute rounded ears
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), skinMat);
  earL.position.set(-0.31, 0.31, -0.02);
  const earR = earL.clone();
  earR.position.x = 0.31;
  headGroup.add(earL, earR);

  // Tiny soft nose button
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), skinMat);
  nose.scale.set(1.0, 0.85, 1.1);
  nose.position.set(0, 0.29, 0.318);
  headGroup.add(nose);

  // Multi-layered sculpted hair volume (crown + side locks + front sweep + joyful tuft!)
  const hairCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.34, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCrown.position.set(0, 0.34, -0.025);
  hairCrown.rotation.x = -0.22;
  const hairFront = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 12, 10),
    hairMat
  );
  hairFront.scale.set(1.45, 0.6, 0.7);
  hairFront.position.set(-0.08, 0.57, 0.19);
  hairFront.rotation.z = 0.22;
  const sideL = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), hairMat);
  sideL.scale.set(0.7, 1.1, 1.0);
  sideL.position.set(-0.28, 0.41, 0.05);
  const sideR = sideL.clone();
  sideR.position.x = 0.28;
  const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 10), hairMat);
  tuft.position.set(0.08, 0.68, 0.14);
  tuft.rotation.set(0.55, 0, -0.25);
  headGroup.add(hairCrown, hairFront, sideL, sideR, tuft);

  // Playful stitched kid cap with button (Childhood -> School)
  const capGroup = new THREE.Group();
  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.352, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    capMat
  );
  capCrown.position.y = 0.36;
  const brim = new THREE.Mesh(
    new THREE.BoxGeometry(0.39, 0.045, 0.25),
    capMat
  );
  brim.position.set(0, 0.38, 0.29);
  brim.rotation.x = 0.12;
  const capButton = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    makeMat('#f5b700', 0.4, 0.2)
  );
  capButton.position.set(0, 0.71, 0);
  capGroup.add(capCrown, brim, capButton);
  headGroup.add(capGroup);

  // Expressive glossy eyes WITH white sparkle catchlights!
  const makeEye = (x: number) => {
    const eGroup = new THREE.Group();
    eGroup.position.set(x, 0.34, 0.275);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), eyeMat);
    const shine = new THREE.Mesh(
      new THREE.SphereGeometry(0.017, 8, 8),
      catchlightMat
    );
    shine.position.set(0.016, 0.018, 0.038);
    eGroup.add(pupil, shine);
    return eGroup;
  };
  const leftEye = makeEye(-0.115);
  const rightEye = makeEye(0.115);
  headGroup.add(leftEye, rightEye);

  // Soft expressive eyebrows that lift when happy!
  const leftBrow = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.024, 0.025),
    hairMat
  );
  leftBrow.position.set(-0.115, 0.435, 0.282);
  leftBrow.rotation.z = 0.08;
  const rightBrow = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.024, 0.025),
    hairMat
  );
  rightBrow.position.set(0.115, 0.435, 0.282);
  rightBrow.rotation.z = -0.08;
  headGroup.add(leftBrow, rightBrow);

  // Rosy cheeks
  const cheekMat = makeMat('#f28478', 0.78, 0);
  const leftCheek = new THREE.Mesh(
    new THREE.SphereGeometry(0.052, 10, 8),
    cheekMat
  );
  leftCheek.scale.set(1.25, 0.65, 0.38);
  leftCheek.position.set(-0.18, 0.25, 0.255);
  const rightCheek = leftCheek.clone();
  rightCheek.position.x = 0.18;
  headGroup.add(leftCheek, rightCheek);

  // Warm joyful smile curve
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.072, 0.016, 8, 16, Math.PI),
    eyeMat
  );
  smile.position.set(0, 0.23, 0.298);
  smile.rotation.z = Math.PI;
  headGroup.add(smile);

  setShadow(body, true, false);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.95, 0.95, 2.7, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.y = 1.35;
  hitProxy.userData.isTraveler = true;
  group.add(hitProxy);

  const applyGrowth = (rawProgress: number) => {
    const p = THREE.MathUtils.clamp(rawProgress, 0, 1);
    const overallScale = THREE.MathUtils.lerp(0.84, 1.24, p);
    const headRatio = THREE.MathUtils.lerp(1.34, 0.98, p);
    const legStretch = THREE.MathUtils.lerp(0.76, 1.18, p);

    body.scale.setScalar(overallScale);
    headGroup.scale.setScalar(headRatio);
    leftLeg.scale.set(1, legStretch, 1);
    rightLeg.scale.set(1, legStretch, 1);

    hoodieMat.color.copy(sampleStop(SHIRT_STOPS, p, _tmpColor));
    packMat.color.copy(sampleStop(PACK_STOPS, p, _tmpColor));

    const capAlpha = 1 - THREE.MathUtils.smoothstep(p, 0.28, 0.45);
    capGroup.visible = capAlpha > 0.05;
    capGroup.scale.setScalar(THREE.MathUtils.lerp(0.6, 1.0, capAlpha));

    const hpIn = THREE.MathUtils.smoothstep(p, 0.36, 0.48);
    const hpOut = 1 - THREE.MathUtils.smoothstep(p, 0.66, 0.78);
    const hpScale = hpIn * hpOut;
    headphones.visible = hpScale > 0.05;
    headphones.scale.setScalar(Math.max(0.01, hpScale));

    const scarfScale = THREE.MathUtils.smoothstep(p, 0.62, 0.8);
    scarf.visible = scarfScale > 0.05;
    scarf.scale.setScalar(Math.max(0.01, scarfScale));

    const rollScale = THREE.MathUtils.smoothstep(p, 0.75, 0.92);
    roll.visible = rollScale > 0.05;
    roll.scale.setScalar(Math.max(0.01, rollScale));

    pin.visible = p > 0.78;
    const cheekScale = THREE.MathUtils.lerp(1.25, 0.68, p);
    leftCheek.scale.set(1.25 * cheekScale, 0.65 * cheekScale, 0.38);
    rightCheek.scale.set(1.25 * cheekScale, 0.65 * cheekScale, 0.38);
    shadow.scale.setScalar(THREE.MathUtils.lerp(0.95, 1.32, p));
  };

  applyGrowth(0);
  return {
    group,
    body,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    hitProxy,
    shadow,
    applyGrowth,
  };
}

function createPottedPlant(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.23, 0.52, 16),
    makeMat('#d2704a', 0.72, 0.04)
  );
  pot.position.y = 0.26;
  const potRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.045, 8, 18),
    makeMat('#c4623e', 0.68, 0.04)
  );
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.51;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.29, 0.29, 0.04, 14),
    makeMat('#423020', 0.95, 0.0)
  );
  soil.position.y = 0.5;
  g.add(pot, potRim, soil);

  const leafColors = ['#337f4f', '#42965d', '#2b6e43'];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      makeMat(leafColors[i % 3], 0.68, 0.02)
    );
    leaf.scale.set(0.68, 1.48, 0.28);
    leaf.position.set(
      Math.cos(a) * 0.24,
      0.86 + (i % 2) * 0.16,
      Math.sin(a) * 0.24
    );
    leaf.rotation.z = -Math.cos(a) * 0.48;
    leaf.rotation.x = Math.sin(a) * 0.48;
    g.add(leaf);
  }
  g.scale.setScalar(scale);
  return g;
}

function createSunflower(): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 1.42, 8),
    makeMat('#4c8f4c', 0.82, 0.0)
  );
  stem.position.y = 0.71;
  const leafL = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 8, 6),
    makeMat('#5ca455', 0.78, 0.0)
  );
  leafL.scale.set(1.4, 0.35, 0.7);
  leafL.position.set(-0.2, 0.65, 0);
  leafL.rotation.z = 0.4;
  const leafR = leafL.clone();
  leafR.position.set(0.2, 0.88, 0);
  leafR.rotation.z = -0.4;
  const center = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.11, 12),
    makeMat('#52331c', 0.9, 0.0)
  );
  center.rotation.x = Math.PI / 2;
  center.position.set(0, 1.42, 0.04);
  const petals = new THREE.Mesh(
    new THREE.TorusGeometry(0.27, 0.11, 8, 16),
    makeMat('#ffd43b', 0.52, 0.02)
  );
  petals.position.set(0, 1.42, 0.0);
  g.add(stem, leafL, leafR, center, petals);
  return g;
}

// Richly detailed stepped two-tone diorama pedestal with satin brass trim
function buildPedestal(
  group: THREE.Group,
  topColor: string,
  rimColor: string,
  underColor: string,
  topTex?: THREE.Texture,
  radius = 4.9
) {
  const brassRimMat = makeMat('#dfad44', 0.28, 0.84);
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.16, radius + 0.06, 0.48, 56),
    makeMat(rimColor, 0.72, 0.06)
  );
  rim.position.y = -0.24;

  const brassRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius + 0.12, 0.055, 10, 64),
    brassRimMat
  );
  brassRing.rotation.x = Math.PI / 2;
  brassRing.position.y = -0.01;

  const step = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.15, radius - 0.6, 0.35, 48),
    makeMat(underColor, 0.88, 0.02)
  );
  step.position.y = -0.64;

  const tip = new THREE.Mesh(
    new THREE.CylinderGeometry(radius - 0.6, radius - 1.9, 0.62, 36),
    makeMat(underColor, 0.92, 0.01)
  );
  tip.position.y = -1.1;

  const topMat = topTex
    ? new THREE.MeshStandardMaterial({
        map: topTex,
        roughness: 0.84,
        metalness: 0.02,
      })
    : makeMat(topColor, 0.84, 0.02);
  const top = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.08, 56),
    topMat
  );
  top.position.y = -0.01;

  group.add(tip, step, rim, top, brassRing);
}

export function createStageDiorama(
  index: number,
  woodTex: THREE.Texture,
  maxAnisotropy: number
): StageDioramaHandle {
  const group = new THREE.Group();
  const animatedParts: StageDioramaHandle['animatedParts'] = [];
  const warmLights: StageDioramaHandle['warmLights'] = [];

  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.76,
    metalness: 0.04,
  });
  const brassMat = makeMat('#e6b23a', 0.25, 0.85);

  // Reusable painted wooden milestone signpost placed inside each diorama ("show don't tell")
  const createMilestoneSign = (
    line1: string,
    line2: string,
    bg: string,
    fg: string,
    accent: string,
    postH = 1.05
  ) => {
    const signGroup = new THREE.Group();
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.068, postH, 8),
      woodMat
    );
    post.position.y = postH / 2;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), brassMat);
    cap.position.y = postH + 0.02;
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.76, 0.68, 0.1),
      woodMat
    );
    plaque.position.y = postH - 0.12;
    const faceTex = createSignTexture(line1, line2, bg, fg, accent, maxAnisotropy);
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(1.66, 0.6),
      new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.62 })
    );
    face.position.set(0, postH - 0.12, 0.056);
    signGroup.add(post, cap, plaque, face);
    return signGroup;
  };

  if (index === 1) {
    // Stage 1: Cozy Childhood Playroom & Backyard Cottage Diorama
    const rugTex = createPlayRugTexture(maxAnisotropy);
    buildPedestal(group, '#e6c28e', '#b67d47', '#6f4b2b', undefined, 4.9);

    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(3.25, 3.25, 0.045, 48),
      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.92 })
    );
    rug.position.set(-0.5, 0.02, 0.6);
    group.add(rug);

    // Cottage with stone chimney + smoking puff + flower window box + doormat
    const cottage = new THREE.Group();
    cottage.position.set(1.85, 0.02, -0.75);
    cottage.rotation.y = -0.38;

    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 1.55, 1.9),
      makeMat('#fff3dc', 0.85, 0.02)
    );
    walls.position.y = 0.78;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(2.08, 1.25, 4),
      makeMat('#d95236', 0.68, 0.05)
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.15;
    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.95, 0.4),
      makeMat('#b8a798', 0.9, 0.02)
    );
    chimney.position.set(0.62, 2.25, -0.45);
    const smoke1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 8),
      makeMat('#fffaf0', 0.95, 0)
    );
    smoke1.position.set(0.62, 2.95, -0.45);
    const smoke2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      makeMat('#fffaf0', 0.95, 0)
    );
    smoke2.position.set(0.75, 3.3, -0.45);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.88, 0.09), woodMat);
    door.position.set(-0.22, 0.44, 0.96);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), brassMat);
    knob.position.set(-0.04, 0.44, 1.02);
    const mat = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.04, 0.42),
      makeMat('#d9883a', 0.92, 0)
    );
    mat.position.set(-0.22, 0.02, 1.25);

    const winFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.52, 0.1),
      woodMat
    );
    winFrame.position.set(0.58, 0.92, 0.95);
    const winGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.4, 0.12),
      makeMat('#ffd86e', 0.2, 0.1, '#ffb703', 0.72)
    );
    winGlass.position.set(0.58, 0.92, 0.95);
    const flowerBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.18, 0.22),
      woodMat
    );
    flowerBox.position.set(0.58, 0.58, 1.05);

    cottage.add(
      walls,
      roof,
      chimney,
      smoke1,
      smoke2,
      door,
      knob,
      mat,
      winFrame,
      winGlass,
      flowerBox
    );
    group.add(cottage);
    animatedParts.push({
      obj: smoke1,
      kind: 'rise',
      speed: 0.75,
      baseY: 2.9,
      phase: 0,
    });
    animatedParts.push({
      obj: smoke2,
      kind: 'rise',
      speed: 0.75,
      baseY: 3.1,
      phase: 1.5,
    });

    // Curved picket fence WITH horizontal rails
    for (let i = -5; i <= 5; i++) {
      const a = i * 0.2 - Math.PI / 2;
      const fx = Math.cos(a) * 4.35;
      const fz = Math.sin(a) * 4.35;
      const picket = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.95, 0.08),
        makeMat('#fff4dc', 0.82, 0.02)
      );
      picket.position.set(fx, 0.48, fz);
      picket.rotation.y = -a + Math.PI / 2;
      group.add(picket);
    }
    const rail = new THREE.Mesh(
      new THREE.TorusGeometry(4.32, 0.055, 6, 36, 2.0),
      makeMat('#f2e2c4', 0.85, 0.02)
    );
    rail.rotation.x = Math.PI / 2;
    rail.rotation.z = -2.57;
    rail.position.y = 0.65;
    group.add(rail);

    // Lettered A, B, C wooden toy blocks!
    const makeABC = (letter: string, bg: string, size: number) => {
      const tex = createBlockLetterTexture(letter, bg, maxAnisotropy);
      return new THREE.Mesh(
        new THREE.BoxGeometry(size, size, size),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.62 })
      );
    };
    const bA = makeABC('A', '#0f8b7c', 0.62);
    bA.position.set(-3.0, 0.31, -0.35);
    bA.rotation.y = 0.25;
    const bB = makeABC('B', '#e68a00', 0.54);
    bB.position.set(-2.96, 0.89, -0.32);
    bB.rotation.y = -0.32;
    const bC = makeABC('C', '#d95236', 0.48);
    bC.position.set(0.35, 0.24, 2.1);
    bC.rotation.y = 0.45;
    group.add(bA, bB, bC);

    // Cute red toy car with bright brass headlights
    const car = new THREE.Group();
    car.position.set(2.35, 0.27, 1.9);
    car.rotation.y = -0.62;
    const bodyCar = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.36, 0.62),
      makeMat('#e2523a', 0.42, 0.15)
    );
    const cab = new THREE.Mesh(
      new THREE.BoxGeometry(0.64, 0.32, 0.56),
      makeMat('#fff4dc', 0.55, 0.05)
    );
    cab.position.set(-0.08, 0.3, 0);
    const hlL = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      makeMat('#ffe680', 0.2, 0.4, '#ffd43b', 0.6)
    );
    hlL.position.set(0.58, 0.04, 0.18);
    const hlR = hlL.clone();
    hlR.position.z = -0.18;
    for (const wx of [-0.36, 0.36]) {
      for (const wz of [-0.34, 0.34]) {
        const w = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.16, 0.1, 14),
          makeMat('#2a1f18', 0.68, 0.1)
        );
        w.rotation.x = Math.PI / 2;
        w.position.set(wx, -0.1, wz);
        car.add(w);
      }
    }
    car.add(bodyCar, cab, hlL, hlR);
    group.add(car);

    // Spinning pinwheel
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.05, 1.95, 8),
      woodMat
    );
    stick.position.set(-1.35, 0.98, -2.5);
    group.add(stick);
    const wheel = new THREE.Group();
    wheel.position.set(-1.35, 1.92, -2.42);
    const bladeColors = ['#e85d3f', '#f5b700', '#0f8b7c', '#fff3dc'];
    for (let i = 0; i < 4; i++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.54, 0.19, 0.04),
        makeMat(bladeColors[i], 0.42, 0.05)
      );
      blade.position.set(
        Math.cos((i * Math.PI) / 2) * 0.28,
        Math.sin((i * Math.PI) / 2) * 0.28,
        0
      );
      blade.rotation.z = (i * Math.PI) / 2 + 0.3;
      wheel.add(blade);
    }
    const hub = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), brassMat);
    wheel.add(hub);
    group.add(wheel);
    animatedParts.push({
      obj: wheel,
      kind: 'spinZ',
      speed: 2.3,
      baseY: 1.92,
      phase: 0,
    });

    const sf1 = createSunflower();
    sf1.position.set(-3.75, 0, -1.75);
    const sf2 = createSunflower();
    sf2.position.set(3.75, 0, -1.65);
    sf2.rotation.y = -0.3;
    group.add(sf1, sf2);

    // Ahmad's very first computer at age 6: chunky retro beige CRT on a little wooden stool!
    const crtGroup = new THREE.Group();
    crtGroup.position.set(0.25, 0.02, 0.55);
    crtGroup.rotation.y = -0.22;
    const stoolTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.1, 0.78),
      woodMat
    );
    stoolTop.position.y = 0.62;
    crtGroup.add(stoolTop);
    for (const sx of [-0.46, 0.46]) {
      for (const sz of [-0.28, 0.28]) {
        const sLeg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.045, 0.04, 0.62, 8),
          woodMat
        );
        sLeg.position.set(sx, 0.31, sz);
        crtGroup.add(sLeg);
      }
    }
    const crtBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.62, 0.56),
      makeMat('#ebe2cd', 0.62, 0.05)
    );
    crtBody.position.set(0, 0.98, -0.08);
    const crtTex = createRetroComputerTexture(maxAnisotropy);
    const crtScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.6, 0.44),
      new THREE.MeshStandardMaterial({
        map: crtTex,
        emissive: new THREE.Color('#38d9a9'),
        emissiveMap: crtTex,
        emissiveIntensity: 0.62,
        roughness: 0.22,
      })
    );
    crtScreen.position.set(0, 0.99, 0.206);
    const miniKb = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.055, 0.24),
      makeMat('#ded3b8', 0.65, 0.04)
    );
    miniKb.position.set(0, 0.7, 0.24);
    crtGroup.add(crtBody, crtScreen, miniKb);
    group.add(crtGroup);

    // Diegetic wooden signpost showing where Ahmad's story starts
    const sign1 = createMilestoneSign(
      'BINTARO',
      'BORN DEC 3, 2000',
      '#fff4dc',
      '#2a1f18',
      '#e68a00',
      1.35
    );
    sign1.position.set(-2.65, 0.02, 1.85);
    sign1.rotation.y = 0.34;
    group.add(sign1);
  } else if (index === 2) {
    // Stage 2: Schoolyard & Sketchbook Discovery Deck
    buildPedestal(group, '#d9a96c', '#9e6d39', '#614122', woodTex, 4.9);

    // Chalkboard with chalk tray, colored chalk sticks & eraser
    const boardTex = createChalkboardTexture(maxAnisotropy);
    const boardGroup = new THREE.Group();
    boardGroup.position.set(1.85, 0.02, -0.95);
    boardGroup.rotation.y = -0.35;
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(2.78, 1.96, 0.16),
      woodMat
    );
    frame.position.y = 1.65;
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(2.46, 1.68),
      new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.85 })
    );
    board.position.set(0, 1.65, 0.09);
    const tray = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.08, 0.22),
      woodMat
    );
    tray.position.set(0, 0.68, 0.14);
    const chalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.28, 6),
      makeMat('#ffe066', 0.9, 0)
    );
    chalk.rotation.z = Math.PI / 2;
    chalk.position.set(-0.6, 0.74, 0.16);
    const eraser = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.09, 0.12),
      makeMat('#d95236', 0.88, 0)
    );
    eraser.position.set(0.65, 0.74, 0.15);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 0.14), woodMat);
    legL.position.set(-1.15, 0.55, 0);
    const legR = legL.clone();
    legR.position.x = 1.15;
    boardGroup.add(frame, board, tray, chalk, eraser, legL, legR);
    group.add(boardGroup);

    // Textbooks with visible cream pages & gold spine stripes!
    const books = [
      { w: 1.8, h: 0.36, d: 1.24, c: '#0f8b7c', r: 0.12 },
      { w: 1.6, h: 0.32, d: 1.12, c: '#e05739', r: -0.22 },
      { w: 1.42, h: 0.3, d: 1.0, c: '#2563eb', r: 0.18 },
    ];
    let by = 0.02;
    for (const bd of books) {
      const bGroup = new THREE.Group();
      const cover = new THREE.Mesh(
        new THREE.BoxGeometry(bd.w, bd.h, bd.d),
        makeMat(bd.c, 0.68, 0.05)
      );
      const pages = new THREE.Mesh(
        new THREE.BoxGeometry(bd.w - 0.12, bd.h - 0.08, bd.d - 0.1),
        makeMat('#fff6e0', 0.9, 0)
      );
      pages.position.x = 0.08;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, bd.h + 0.01, bd.d + 0.01),
        brassMat
      );
      stripe.position.x = -bd.w * 0.35;
      bGroup.add(cover, pages, stripe);
      bGroup.position.set(-2.85, by + bd.h / 2, -0.95);
      bGroup.rotation.y = bd.r;
      group.add(bGroup);
      by += bd.h;
    }

    // Tilted classroom globe on top of the book stack!
    const globeStand = new THREE.Group();
    globeStand.position.set(-2.85, by + 0.02, -0.95);
    const gBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16),
      brassMat
    );
    const gArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.46, 0.032, 8, 24, Math.PI),
      brassMat
    );
    gArc.rotation.z = -Math.PI / 2;
    gArc.position.y = 0.56;
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.39, 20, 16),
      makeMat('#3c99b5', 0.45, 0.08)
    );
    sphere.position.y = 0.56;
    globeStand.add(gBase, gArc, sphere);
    group.add(globeStand);
    animatedParts.push({
      obj: sphere,
      kind: 'spinY',
      speed: 0.65,
      baseY: 0.56,
      phase: 0,
    });

    // Giant yellow pencil with silver ferrule & pink eraser
    const pencil = new THREE.Group();
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 2.25, 6),
      makeMat('#f5b700', 0.5, 0.05)
    );
    const woodCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.4, 6),
      makeMat('#f2c09d', 0.78, 0.02)
    );
    woodCone.position.y = 1.32;
    const lead = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.14, 6),
      makeMat('#2a1f18', 0.5, 0.1)
    );
    lead.position.y = 1.48;
    const ferrule = new THREE.Mesh(
      new THREE.CylinderGeometry(0.124, 0.124, 0.16, 12),
      makeMat('#d0d5dd', 0.25, 0.85)
    );
    ferrule.position.y = -1.16;
    const eraserTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.118, 0.118, 0.22, 10),
      makeMat('#f08a7e', 0.85, 0.02)
    );
    eraserTop.position.y = -1.34;
    pencil.add(shaft, woodCone, lead, ferrule, eraserTop);
    pencil.position.set(3.45, 1.35, 0.4);
    pencil.rotation.z = 0.32;
    group.add(pencil);

    // Checkered soccer ball
    const ball = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.38, 1),
      makeMat('#ffffff', 0.38, 0.05)
    );
    ball.position.set(1.2, 0.38, 2.05);
    const stripe = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.05, 6, 14),
      makeMat('#2a1f18', 0.58, 0.05)
    );
    stripe.position.copy(ball.position);
    stripe.rotation.x = 0.5;
    group.add(ball, stripe);

    const plant = createPottedPlant(0.95);
    plant.position.set(-3.25, 0.02, 1.35);
    group.add(plant);

    // Diegetic signpost showing Ahmad's Elementary School
    const sign2 = createMilestoneSign(
      'SDN JMT 4',
      'ELEMENTARY SCHOOL',
      '#fff6e0',
      '#2a1f18',
      '#0f8b7c',
      1.25
    );
    sign2.position.set(-2.6, 0.02, 2.0);
    sign2.rotation.y = 0.32;
    group.add(sign2);

    // Orbiting paper airplane
    const planePivot = new THREE.Group();
    planePivot.position.set(0.3, 3.65, -0.5);
    const plane = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.78, 3),
      makeMat('#ffffff', 0.4, 0.05)
    );
    plane.rotation.set(Math.PI / 2, 0, Math.PI / 2);
    plane.position.set(2.25, 0, 0);
    planePivot.add(plane);
    group.add(planePivot);
    animatedParts.push({
      obj: planePivot,
      kind: 'orbit',
      speed: 0.95,
      baseY: 3.65,
      phase: 0.5,
    });
  } else if (index === 3) {
    // Stage 3: SMP PGRI 336 Pondok Betung — Sunlit Courtyard & Basketball Deck
    buildPedestal(group, '#95c48c', '#c97e4c', '#5b4534', undefined, 4.9);

    const court = new THREE.Mesh(
      new THREE.CylinderGeometry(3.25, 3.25, 0.045, 44),
      makeMat('#d98d59', 0.85, 0.02)
    );
    court.position.set(0.15, 0.02, 0.25);
    const courtRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.04, 6, 36),
      makeMat('#fff4dc', 0.8, 0)
    );
    courtRing.rotation.x = Math.PI / 2;
    courtRing.position.set(0.15, 0.05, 0.25);
    group.add(court, courtRing);

    // Cozy timber schoolyard pergola frame with draped glowing amber bulb
    const pergola = new THREE.Group();
    pergola.position.set(1.55, 0.02, -1.6);
    pergola.rotation.y = -0.26;
    for (const px of [-1.45, 1.45]) {
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 2.7, 0.18),
        woodMat
      );
      post.position.set(px, 1.35, 0);
      pergola.add(post);
    }
    for (let i = -2; i <= 2; i++) {
      const beam = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.14, 1.45),
        woodMat
      );
      beam.position.set(i * 0.65, 2.75, 0);
      pergola.add(beam);
    }
    const crossBeam = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.18, 0.2),
      woodMat
    );
    crossBeam.position.set(0, 2.66, 0);
    const pLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 10),
      makeMat('#ffe58f', 0.22, 0, '#ff9f1c', 1.0)
    );
    pLantern.position.set(0, 2.25, 0.1);
    pergola.add(crossBeam, pLantern);
    group.add(pergola);
    animatedParts.push({
      obj: pLantern,
      kind: 'bob',
      speed: 1.8,
      baseY: 2.25,
      phase: 0.4,
    });

    // Campus study table with stacked notebooks & coffee cup
    const table = new THREE.Group();
    table.position.set(1.55, 0.02, -0.55);
    table.rotation.y = -0.26;
    const tTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.12, 0.95),
      woodMat
    );
    tTop.position.y = 0.85;
    table.add(tTop);
    for (const tx of [-0.78, 0.78]) {
      const leg = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.85, 0.72),
        makeMat('#2f4858', 0.5, 0.45)
      );
      leg.position.set(tx, 0.425, 0);
      table.add(leg);
    }
    const nb1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.1, 0.5),
      makeMat('#1d6f8a', 0.65, 0.05)
    );
    nb1.position.set(-0.35, 0.96, 0);
    nb1.rotation.y = 0.15;
    const nb2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.08, 0.46),
      makeMat('#fff3dc', 0.82, 0)
    );
    nb2.position.set(0.38, 0.95, 0.06);
    nb2.rotation.y = -0.18;
    const trophy = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.24, 0),
      makeMat('#ffd43b', 0.2, 0.86, '#f59e0b', 0.35)
    );
    trophy.position.set(0, 1.38, -0.1);
    table.add(nb1, nb2, trophy);
    group.add(table);
    animatedParts.push({
      obj: trophy,
      kind: 'spinY',
      speed: 1.4,
      baseY: 1.38,
      phase: 0,
    });

    // Mini courtyard basketball hoop + bouncing orange basketball!
    const hoop = new THREE.Group();
    hoop.position.set(3.25, 0.02, 0.65);
    hoop.rotation.y = -1.2;
    const hPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 2.7, 10),
      makeMat('#2f4858', 0.45, 0.65)
    );
    hPole.position.y = 1.35;
    const backboard = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.78, 0.08),
      makeMat('#fffaf0', 0.6, 0.05)
    );
    backboard.position.set(0, 2.42, 0.12);
    const bSquare = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.32, 0.09),
      makeMat('#d95236', 0.55, 0.05)
    );
    bSquare.position.set(0, 2.34, 0.13);
    const rimHoop = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.032, 8, 20),
      makeMat('#e85d3f', 0.35, 0.45)
    );
    rimHoop.rotation.x = Math.PI / 2;
    rimHoop.position.set(0, 2.15, 0.38);
    hoop.add(hPole, backboard, bSquare, rimHoop);
    group.add(hoop);

    const bball = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 14),
      makeMat('#e86a29', 0.55, 0.04)
    );
    bball.position.set(1.55, 0.3, 1.85);
    group.add(bball);
    animatedParts.push({
      obj: bball,
      kind: 'bob',
      speed: 3.1,
      baseY: 0.42,
      phase: 0.2,
    });

    const pLeft = createPottedPlant(0.95);
    pLeft.position.set(-3.15, 0.02, -0.75);
    const pBack = createPottedPlant(0.85);
    pBack.position.set(-1.35, 0.02, -2.45);
    group.add(pLeft, pBack);

    // Diegetic schoolyard signpost for SMP PGRI 336 Pondok Betung
    const sign3 = createMilestoneSign(
      'SMP PGRI 336',
      'PONDOK BETUNG',
      '#effaf4',
      '#1e3528',
      '#1f9d68',
      1.3
    );
    sign3.position.set(-2.55, 0.02, 2.0);
    sign3.rotation.y = 0.34;
    group.add(sign3);
  } else if (index === 4) {
    // Stage 4: SMK Informatika Ciputat — Cozy First-Code Twilight Desk Diorama
    const screenTex = createCodeScreenTexture(maxAnisotropy);
    const posterTex = createPosterTexture(maxAnisotropy);
    buildPedestal(group, '#4a382e', '#2d221c', '#201915', undefined, 4.9);

    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(3.25, 3.25, 0.045, 42),
      makeMat('#276864', 0.95, 0.0)
    );
    rug.position.set(-0.2, 0.02, 0.5);
    group.add(rug);

    // Cozy studio corner wall with framed golden sunset poster & string fairy lights!
    const wallGroup = new THREE.Group();
    wallGroup.position.set(1.15, 0, -2.4);
    wallGroup.rotation.y = -0.22;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 3.65, 0.22),
      makeMat('#3c3047', 0.88, 0.02)
    );
    wall.position.y = 1.825;
    const posterFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 1.48, 0.08),
      woodMat
    );
    posterFrame.position.set(-1.35, 2.0, 0.14);
    const poster = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 1.32),
      new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.78 })
    );
    poster.position.set(-1.35, 2.0, 0.19);
    wallGroup.add(wall, posterFrame, poster);

    // Draped warm glowing amber fairy bulbs along the top wall!
    for (let i = -4; i <= 4; i++) {
      const fx = i * 0.62;
      const fy = 3.42 - (1 - Math.abs(i) / 4) * 0.18;
      const bulb = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 8),
        makeMat('#ffe58f', 0.2, 0, '#ffa940', 1.0)
      );
      bulb.position.set(fx, fy, 0.18);
      wallGroup.add(bulb);
    }

    // Glowing school banner plaque mounted clearly above the monitor
    const smkTex = createSignTexture(
      'SMK INFORMATIKA',
      'CIPUTAT',
      '#1e2e36',
      '#fff8e8',
      '#ffd43b',
      maxAnisotropy
    );
    const smkFrame = new THREE.Mesh(
      new THREE.BoxGeometry(2.58, 0.88, 0.08),
      brassMat
    );
    smkFrame.position.set(1.05, 2.8, 0.14);
    const smkFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.44, 0.76),
      new THREE.MeshStandardMaterial({
        map: smkTex,
        emissive: new THREE.Color('#20c997'),
        emissiveMap: smkTex,
        emissiveIntensity: 0.3,
        roughness: 0.5,
      })
    );
    smkFace.position.set(1.05, 2.8, 0.19);
    wallGroup.add(smkFrame, smkFace);
    group.add(wallGroup);

    // Wide coding desk + monitor + keyboard + mouse + steaming mug + brass lamp
    const desk = new THREE.Group();
    desk.position.set(1.75, 0.02, -0.5);
    desk.rotation.y = -0.35;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.16, 1.45), woodMat);
    top.position.y = 1.05;
    desk.add(top);

    for (const lx of [-1.25, 1.25]) {
      for (const lz of [-0.55, 0.55]) {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.05, 1.05, 8),
          makeMat('#253137', 0.4, 0.72)
        );
        leg.position.set(lx, 0.52, lz);
        desk.add(leg);
      }
    }

    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.45, 0.16),
      makeMat('#232931', 0.35, 0.75)
    );
    stand.position.set(-0.18, 1.35, -0.32);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(1.78, 1.16, 0.12),
      makeMat('#1c2026', 0.4, 0.5)
    );
    frame.position.set(-0.18, 1.98, -0.28);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.58, 0.96),
      new THREE.MeshStandardMaterial({
        map: screenTex,
        emissive: new THREE.Color('#20c997'),
        emissiveMap: screenTex,
        emissiveIntensity: 0.72,
        roughness: 0.2,
      })
    );
    screen.position.set(-0.18, 1.98, -0.21);

    // Compact mechanical keyboard
    const kb = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.06, 0.36),
      makeMat('#23272e', 0.55, 0.3)
    );
    kb.position.set(-0.18, 1.16, 0.26);
    const keyRow = new THREE.Mesh(
      new THREE.BoxGeometry(0.84, 0.04, 0.26),
      makeMat('#e8ecf2', 0.65, 0.1)
    );
    keyRow.position.set(-0.18, 1.19, 0.26);
    desk.add(stand, frame, screen, kb, keyRow);

    // Articulating brass lamp + REAL local warm PointLight casting amber glow!
    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.038, 0.95, 8),
      brassMat
    );
    arm.position.set(-1.1, 1.56, -0.15);
    arm.rotation.z = -0.28;
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.36, 12),
      makeMat('#f59e0b', 0.35, 0.55, '#f59e0b', 0.68)
    );
    shade.position.set(-0.9, 2.02, -0.1);
    shade.rotation.z = -0.58;
    const lampLight = new THREE.PointLight('#ffbd59', 1.8, 7.5, 2);
    lampLight.position.set(-0.75, 1.85, 0.1);
    desk.add(arm, shade, lampLight);
    warmLights.push({ light: lampLight, baseIntensity: 1.8, flicker: false });

    // Steaming ceramic coffee mug
    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.2, 0.42, 14),
      makeMat('#fff3dc', 0.35, 0.08)
    );
    mug.position.set(0.95, 1.32, 0.18);
    const coffee = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 12),
      makeMat('#4b2e19', 0.2, 0.1)
    );
    coffee.rotation.x = -Math.PI / 2;
    coffee.position.set(0.95, 1.535, 0.18);
    const steam = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      makeMat('#fffaf0', 0.95, 0)
    );
    steam.position.set(0.95, 1.72, 0.18);
    desk.add(mug, coffee, steam);
    animatedParts.push({
      obj: steam,
      kind: 'rise',
      speed: 0.9,
      baseY: 1.65,
      phase: 0.2,
    });
    group.add(desk);

    // Floating golden keycap
    const keycap = new THREE.Mesh(
      new THREE.BoxGeometry(0.54, 0.32, 0.54),
      makeMat('#f5b700', 0.42, 0.2, '#f59e0b', 0.35)
    );
    keycap.position.set(3.0, 2.95, -0.35);
    group.add(keycap);
    animatedParts.push({
      obj: keycap,
      kind: 'bob',
      speed: 2.1,
      baseY: 2.95,
      phase: 0.4,
    });

    // Warm floor lamp post
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 2.85, 8),
      makeMat('#2f4858', 0.45, 0.65)
    );
    post.position.set(-3.2, 1.42, -1.0);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 14, 12),
      makeMat('#ffe08a', 0.25, 0.05, '#ff9f1c', 1.0)
    );
    bulb.position.set(-3.2, 2.95, -1.0);
    group.add(post, bulb);

    const plant = createPottedPlant(0.95);
    plant.position.set(-3.0, 0.02, 1.35);
    group.add(plant);
  } else if (index === 5) {
    // Stage 5: University of Pamulang — Modern Creative Design Studio Diorama
    buildPedestal(group, '#f2e9da', '#c8b698', '#8a7a62', undefined, 4.9);

    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(3.05, 3.05, 0.05, 42),
      woodMat
    );
    deck.position.set(0.2, 0.02, -0.3);
    group.add(deck);

    // Warm slatted architectural wood backdrop behind studio arch
    for (let i = -3; i <= 3; i++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 2.6, 0.12),
        woodMat
      );
      slat.position.set(1.75 + i * 0.42, 1.3, -2.15);
      slat.rotation.y = -0.22;
      group.add(slat);
    }

    // Cobalt studio archway + brass collar + floating geodesic icosahedron & tilted orbital ring!
    const archGroup = new THREE.Group();
    archGroup.position.set(1.85, 0.02, -0.8);
    archGroup.rotation.y = -0.3;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.2, 14, 40, Math.PI),
      makeMat('#2563eb', 0.42, 0.28)
    );
    arch.position.y = 0.05;
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.85, 1.15, 20),
      makeMat('#fffaf0', 0.72, 0.05)
    );
    plinth.position.y = 0.58;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.7, 0.045, 8, 28),
      brassMat
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 1.14;
    const sculpture = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.6, 0),
      makeMat('#f5b700', 0.18, 0.88, '#f59e0b', 0.3)
    );
    sculpture.position.y = 2.02;
    const orbitRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.03, 8, 32),
      brassMat
    );
    orbitRing.rotation.x = 1.15;
    orbitRing.position.y = 2.02;
    archGroup.add(arch, plinth, collar, sculpture, orbitRing);
    group.add(archGroup);
    animatedParts.push({
      obj: sculpture,
      kind: 'spinY',
      speed: 1.0,
      baseY: 2.02,
      phase: 0,
    });
    animatedParts.push({
      obj: sculpture,
      kind: 'bob',
      speed: 1.6,
      baseY: 2.02,
      phase: 0.4,
    });
    animatedParts.push({
      obj: orbitRing,
      kind: 'spinZ',
      speed: 0.85,
      baseY: 2.02,
      phase: 0,
    });

    // Two painted studio easels with wooden ledges
    const makeEasel = (variant: 0 | 1, x: number, z: number, ry: number) => {
      const e = new THREE.Group();
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.95, 0.08), woodMat);
      legL.position.set(-0.36, 0.95, 0);
      legL.rotation.z = -0.14;
      const legR = legL.clone();
      legR.position.x = 0.36;
      legR.rotation.z = 0.14;
      const ledge = new THREE.Mesh(
        new THREE.BoxGeometry(1.44, 0.08, 0.18),
        woodMat
      );
      ledge.position.set(0, 0.92, 0.14);
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.36, 0.98, 0.08),
        makeMat('#fffaf0', 0.85, 0.02)
      );
      board.position.set(0, 1.38, 0.05);
      board.rotation.x = -0.12;
      const art = new THREE.Mesh(
        new THREE.PlaneGeometry(1.24, 0.86),
        new THREE.MeshStandardMaterial({
          map: createEaselArtTexture(variant, maxAnisotropy),
          roughness: 0.72,
        })
      );
      art.position.set(0, 1.38, 0.1);
      art.rotation.x = -0.12;
      e.add(legL, legR, ledge, board, art);
      e.position.set(x, 0.02, z);
      e.rotation.y = ry;
      return e;
    };
    group.add(makeEasel(0, -3.1, -0.75, 0.48));
    group.add(makeEasel(1, 3.45, 1.15, -0.68));

    for (const [lx, ly, lz, ph] of [
      [-1.0, 3.2, -2.0, 0.3],
      [3.15, 3.4, -2.1, 1.9],
    ] as const) {
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 14, 12),
        makeMat('#ffe291', 0.35, 0.05, '#f59e0b', 0.78)
      );
      lantern.position.set(lx, ly, lz);
      group.add(lantern);
      animatedParts.push({
        obj: lantern,
        kind: 'bob',
        speed: 1.7,
        baseY: ly,
        phase: ph,
      });
    }

    const p1 = createPottedPlant(1.1);
    p1.position.set(-2.95, 0.02, 1.45);
    group.add(p1);

    // Diegetic campus signpost showing University of Pamulang
    const sign4 = createMilestoneSign(
      'UNPAM',
      'COMPUTER SCIENCE',
      '#eef3fc',
      '#1e2f4f',
      '#2563eb',
      1.3
    );
    sign4.position.set(-2.5, 0.02, 2.05);
    sign4.rotation.y = 0.34;
    group.add(sign4);
  } else if (index === 6) {
    // Stage 6: Today — Sunlit Golden Sandstone Compass Overlook
    const compassTex = createCompassFloorTexture(maxAnisotropy);
    buildPedestal(group, '#e8cfa0', '#c49852', '#7a5d32', compassTex, 4.9);

    // Curved sandstone parapet posts framing the horizon overlook
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.24 - Math.PI / 2;
      const px = Math.cos(a) * 4.45;
      const pz = Math.sin(a) * 4.45;
      const post = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.72, 0.28),
        makeMat('#f3e3c3', 0.85, 0.02)
      );
      post.position.set(px, 0.36, pz);
      post.rotation.y = -a;
      group.add(post);
    }

    // Golden welcome archway & double-ring celestial beacon star
    const archGroup = new THREE.Group();
    archGroup.position.set(1.85, 0.02, -0.85);
    archGroup.rotation.y = -0.32;
    const archL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.25, 3.0, 14),
      brassMat
    );
    archL.position.set(-1.38, 1.5, 0);
    const archR = archL.clone();
    archR.position.x = 1.38;
    const crown = new THREE.Mesh(
      new THREE.TorusGeometry(1.38, 0.17, 12, 36, Math.PI),
      makeMat('#e68a00', 0.25, 0.78, '#f59e0b', 0.25)
    );
    crown.position.y = 2.98;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.56, 0),
      makeMat('#ffe066', 0.16, 0.88, '#f59e0b', 0.65)
    );
    star.position.y = 2.45;
    const starHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.032, 8, 30),
      brassMat
    );
    starHalo.rotation.x = 1.1;
    starHalo.position.y = 2.45;
    archGroup.add(archL, archR, crown, star, starHalo);
    group.add(archGroup);
    animatedParts.push({
      obj: star,
      kind: 'spinY',
      speed: 1.25,
      baseY: 2.45,
      phase: 0,
    });
    animatedParts.push({
      obj: star,
      kind: 'bob',
      speed: 1.7,
      baseY: 2.45,
      phase: 0.8,
    });
    animatedParts.push({
      obj: starHalo,
      kind: 'spinZ',
      speed: -0.9,
      baseY: 2.45,
      phase: 0,
    });

    // Warm crackling campfire ringed by smooth river stones + REAL flickering PointLight!
    const fireGroup = new THREE.Group();
    fireGroup.position.set(0.6, 0.02, 1.9);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.18, 0),
        makeMat('#8f8273', 0.92, 0.02)
      );
      stone.scale.y = 0.6;
      stone.position.set(Math.cos(a) * 0.56, 0.08, Math.sin(a) * 0.56);
      fireGroup.add(stone);
    }
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.09, 0.92, 8),
        woodMat
      );
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i * Math.PI) / 3;
      log.position.y = 0.09;
      fireGroup.add(log);
    }
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.3, 0.74, 7),
      makeMat('#ff7a2f', 0.28, 0.0, '#ff6d00', 1.0)
    );
    flame.position.y = 0.44;
    const fireLight = new THREE.PointLight('#ff9b42', 2.2, 8.5, 2);
    fireLight.position.set(0, 0.85, 0);
    fireGroup.add(flame, fireLight);
    group.add(fireGroup);
    animatedParts.push({
      obj: flame,
      kind: 'pulse',
      speed: 5.5,
      baseY: 0.44,
      phase: 0,
    });
    warmLights.push({ light: fireLight, baseIntensity: 2.2, flicker: true });

    // Brass stargazing telescope with lens rim
    const tripod = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 1.15, 3, 1, true),
      makeMat('#2f4858', 0.4, 0.7)
    );
    tripod.position.set(3.15, 0.58, 0.85);
    const scope = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.16, 1.28, 14),
      brassMat
    );
    scope.rotation.z = -1.0;
    scope.rotation.y = 0.45;
    scope.position.set(3.28, 1.28, 0.8);
    group.add(tripod, scope);

    // Warm overlook lantern post & cozy slatted park bench
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 2.55, 8),
      makeMat('#2f4858', 0.45, 0.65)
    );
    post.position.set(-3.15, 1.28, -1.0);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 14, 12),
      makeMat('#ffe28a', 0.25, 0.05, '#ff9f1c', 0.95)
    );
    bulb.position.set(-3.15, 2.65, -1.0);
    group.add(post, bulb);

    const bench = new THREE.Group();
    bench.position.set(-2.85, 0.02, 1.15);
    bench.rotation.y = 0.42;
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.12, 0.48),
      woodMat
    );
    seat.position.y = 0.5;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.42, 0.08),
      woodMat
    );
    back.position.set(0, 0.82, -0.2);
    back.rotation.x = -0.15;
    const legL = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.5, 0.42),
      makeMat('#2f4858', 0.5, 0.5)
    );
    legL.position.set(-0.55, 0.25, 0);
    const legR = legL.clone();
    legR.position.x = 0.55;
    bench.add(seat, back, legL, legR);
    group.add(bench);

    // Diegetic overlook signpost showing Ahmad's lifelong learning mindset
    const sign5 = createMilestoneSign(
      'ALWAYS',
      'LEARNING →',
      '#fff5dc',
      '#2a1f18',
      '#d97706',
      1.3
    );
    sign5.position.set(-2.55, 0.02, 2.15);
    sign5.rotation.y = 0.32;
    group.add(sign5);
  } else if (index === 7) {
    // Stage 7: Moonlit Night Maker Plaza — Spacious 14-Exhibit Symmetrical Amphitheater (7+7)!
    const floorTex = createExhibitionFloorTexture(maxAnisotropy);
    const awningTex = createAwningStripeTexture(maxAnisotropy);
    buildPedestal(group, '#1d2738', '#141c29', '#0c121c', floorTex, 9.75);

    const darkSteelMat = makeMat('#1f2c3f', 0.36, 0.72);
    const charcoalPlinthMat = makeMat('#1a2333', 0.55, 0.35);
    const glowAmberMat = makeMat('#ffe399', 0.18, 0.05, '#ffaa22', 1.25);
    const glowTealMat = makeMat('#7bf5db', 0.22, 0.05, '#19b39d', 0.85);
    const glowCoralMat = makeMat('#ffb39e', 0.22, 0.05, '#e85d3f', 0.9);
    const glowSageMat = makeMat('#b8e6a3', 0.22, 0.05, '#5ca341', 0.9);

    // Helper: sleek angled brass-backed museum plaque that never clips curved plinth walls
    const makeFramedPlaque = (
      line1: string,
      line2: string,
      accentHex: string,
      width: number,
      height: number,
      emissiveHex: string
    ) => {
      const tex = createSignTexture(
        line1,
        line2,
        '#111d33',
        '#fff8e8',
        accentHex,
        maxAnisotropy
      );
      const wrap = new THREE.Group();
      const backing = new THREE.Mesh(
        new THREE.BoxGeometry(width + 0.08, height + 0.08, 0.06),
        brassMat
      );
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(width, height),
        new THREE.MeshStandardMaterial({
          map: tex,
          emissive: new THREE.Color(emissiveHex),
          emissiveMap: tex,
          emissiveIntensity: 0.32,
          roughness: 0.42,
        })
      );
      face.position.z = 0.036;
      wrap.add(backing, face);
      return wrap;
    };

    // Recessed glowing brass & teal exhibition rings spanning the wider terrazzo deck
    const outerTrim = new THREE.Mesh(
      new THREE.TorusGeometry(9.6, 0.045, 8, 88),
      glowAmberMat
    );
    outerTrim.rotation.x = Math.PI / 2;
    outerTrim.position.y = 0.04;
    const innerTrim = new THREE.Mesh(
      new THREE.TorusGeometry(5.65, 0.028, 8, 76),
      glowTealMat
    );
    innerTrim.rotation.x = Math.PI / 2;
    innerTrim.position.y = 0.032;
    group.add(outerTrim, innerTrim);

    // Wide open steel-and-timber exhibition colonnade framing all 14 exhibits
    const pavilion = new THREE.Group();
    const arcRadius = 8.7;
    const centerZ = -1.05;
    const angles = [-2.6, -2.19, -1.78, -1.37, -0.96];
    for (let i = 0; i < angles.length; i++) {
      const a = angles[i];
      const cx = Math.cos(a) * arcRadius;
      const cz = Math.sin(a) * arcRadius + centerZ;

      const col = new THREE.Group();
      col.position.set(cx, 0.02, cz);
      col.rotation.y = -a + Math.PI / 2;

      const foot = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.18, 12),
        brassMat
      );
      foot.position.y = 0.09;
      const shaft = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 3.55, 0.18),
        darkSteelMat
      );
      shaft.position.y = 1.88;
      const timberInlay = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 3.05, 0.22),
        woodMat
      );
      timberInlay.position.y = 1.88;
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.12, 0.28),
        brassMat
      );
      cap.position.y = 3.68;
      col.add(foot, shaft, timberInlay, cap);
      pavilion.add(col);
    }

    // Sweeping curved overhead exhibition fascia & illuminated canopy strip
    const fascia = new THREE.Mesh(
      new THREE.TorusGeometry(arcRadius, 0.14, 10, 48, 1.72),
      darkSteelMat
    );
    fascia.rotation.x = Math.PI / 2;
    fascia.rotation.z = -2.64;
    fascia.position.set(0, 3.74, centerZ);
    const fasciaGlow = new THREE.Mesh(
      new THREE.TorusGeometry(arcRadius - 0.12, 0.036, 8, 48, 1.72),
      glowAmberMat
    );
    fasciaGlow.rotation.x = Math.PI / 2;
    fasciaGlow.rotation.z = -2.64;
    fasciaGlow.position.set(0, 3.62, centerZ);
    pavilion.add(fascia, fasciaGlow);

    // Warm hanging lantern globes evenly spaced beneath the wide arch
    for (let i = 0; i < 4; i++) {
      const a = -2.36 + i * 0.39;
      const lx = Math.cos(a) * (arcRadius - 0.2);
      const lz = Math.sin(a) * (arcRadius - 0.2) + centerZ;
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.015, 0.015, 0.44, 6),
        brassMat
      );
      cord.position.set(lx, 3.45, lz);
      const globe = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 12, 10),
        glowAmberMat
      );
      globe.position.set(lx, 3.2, lz);
      pavilion.add(cord, globe);
    }

    // Hero signboard perched cleanly ABOVE the fascia with zero beam overlap!
    const heroSignTex = createSignTexture(
      'PROJECT PLAZA',
      'BUILT WITH CURIOSITY',
      '#111d33',
      '#fff8e8',
      '#f5b700',
      maxAnisotropy
    );
    const signBoard = new THREE.Group();
    signBoard.position.set(0, 4.46, -9.4);
    const signPostL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.045, 0.45, 8),
      brassMat
    );
    signPostL.position.set(-1.1, -0.58, 0);
    const signPostR = signPostL.clone();
    signPostR.position.x = 1.1;
    const signFrame = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 0.96, 0.14),
      brassMat
    );
    const signFace = new THREE.Mesh(
      new THREE.PlaneGeometry(3.22, 0.8),
      new THREE.MeshStandardMaterial({
        map: heroSignTex,
        emissive: new THREE.Color('#f59e0b'),
        emissiveMap: heroSignTex,
        emissiveIntensity: 0.44,
        roughness: 0.36,
      })
    );
    signFace.position.z = 0.078;
    signBoard.add(signPostL, signPostR, signFrame, signFace);
    pavilion.add(signBoard);
    group.add(pavilion);

    // Two broad overhead plaza lights replace 10 per-exhibit PointLights (~80% fewer fragment shader light loops)
    const plazaWarmLight = new THREE.PointLight('#ffd28a', 2.1, 22, 1.2);
    plazaWarmLight.position.set(-4.2, 5.2, 0.8);
    const plazaCoolLight = new THREE.PointLight('#7fe6dc', 1.8, 22, 1.2);
    plazaCoolLight.position.set(4.2, 5.2, 0.8);
    group.add(plazaWarmLight, plazaCoolLight);
    warmLights.push(
      { light: plazaWarmLight, baseIntensity: 2.1, flicker: false },
      { light: plazaCoolLight, baseIntensity: 1.8, flicker: false }
    );

    // Cached offscreen radial gradient texture shared by zero-cost additive floor glow pools
    const poolGlowTex = createPoolGlowTexture();
    const poolGeo = new THREE.PlaneGeometry(3.4, 3.4);
    const poolMatCache = new Map<string, THREE.MeshBasicMaterial>();
    const addGlowPool = (parent: THREE.Object3D, colorHex: string, scale = 1) => {
      let mat = poolMatCache.get(colorHex);
      if (!mat) {
        mat = new THREE.MeshBasicMaterial({
          map: poolGlowTex,
          color: colorHex,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        poolMatCache.set(colorHex, mat);
      }
      const pool = new THREE.Mesh(poolGeo, mat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.03;
      pool.scale.setScalar(scale);
      parent.add(pool);
    };

    // Subtle floating night-market lantern orbs framed strictly on the outer flanks
    const orbCoords: [number, number, number][] = [
      [-9.05, 3.25, -1.15],
      [-8.2, 4.05, -4.55],
      [8.2, 4.05, -4.45],
      [9.05, 3.15, -1.05],
    ];
    orbCoords.forEach(([ox, oy, oz], i) => {
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 10, 8),
        i % 2 === 0 ? glowAmberMat : glowTealMat
      );
      orb.position.set(ox, oy, oz);
      group.add(orb);
      animatedParts.push({
        obj: orb,
        kind: 'bob',
        speed: 1.4 + (i % 2) * 0.28,
        baseY: oy,
        phase: i * 1.1,
      });
    });

    // ------------------------------------------------------------------
    // EXHIBIT 1 (Front Outer Left): TOGETHER MOVE LAZY — Moving Folders Plinth
    // ------------------------------------------------------------------
    const movePed = new THREE.Group();
    movePed.position.set(-7.45, 0.02, 2.05);
    movePed.rotation.y = 0.58;
    const mCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.96, 0.96, 8),
      charcoalPlinthMat
    );
    mCol.position.y = 0.48;
    const mRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.036, 8, 28),
      glowAmberMat
    );
    mRim.rotation.x = Math.PI / 2;
    mRim.position.y = 0.96;

    const trayL = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.56), woodMat);
    trayL.position.set(-0.44, 1.1, 0);
    const trayR = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.56), woodMat);
    trayR.position.set(0.44, 1.1, 0);
    const railBar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.92, 8),
      brassMat
    );
    railBar.rotation.z = Math.PI / 2;
    railBar.position.set(0, 1.16, 0);
    movePed.add(mCol, mRim, trayL, trayR, railBar);

    const folderColors = ['#0f8b7c', '#e68a00', '#d95f2e'];
    folderColors.forEach((fc, idx) => {
      const f = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.34, 0.42),
        makeMat(fc, 0.52, 0.05)
      );
      f.position.set(0.32 + idx * 0.12, 1.32, 0);
      f.rotation.z = -0.14;
      movePed.add(f);
    });
    const movingFolder1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.34, 0.42),
      makeMat('#0f8b7c', 0.45, 0.08)
    );
    movingFolder1.position.set(-0.08, 1.48, -0.04);
    movingFolder1.rotation.z = -0.22;
    const movingFolder2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.32, 0.4),
      makeMat('#f5b700', 0.45, 0.08)
    );
    movingFolder2.position.set(-0.34, 1.38, 0.04);
    movingFolder2.rotation.z = -0.18;
    movePed.add(movingFolder1, movingFolder2);

    const mPlaque = makeFramedPlaque(
      'TOGETHER MOVE',
      'FILE MOVER TOOL',
      '#f5b700',
      1.18,
      0.38,
      '#f59e0b'
    );
    mPlaque.position.set(0, 0.48, 0.99);
    mPlaque.rotation.x = -0.14;
    addGlowPool(movePed, '#ffca6b', 1.0);
    movePed.add(mPlaque);
    group.add(movePed);
    animatedParts.push({
      obj: movingFolder1,
      kind: 'bob',
      speed: 2.0,
      baseY: 1.48,
      phase: 0.2,
    });
    animatedParts.push({
      obj: movingFolder2,
      kind: 'bob',
      speed: 2.0,
      baseY: 1.38,
      phase: 1.3,
    });

    // ------------------------------------------------------------------
    // EXHIBIT 2 (Back Mid-Left): 3D JOURNEY — Floating Mini-Island in Gimbal
    // ------------------------------------------------------------------
    const islandPed = new THREE.Group();
    islandPed.position.set(-5.15, 0.02, -3.05);
    islandPed.rotation.y = 0.4;
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.76, 0.88, 1.24, 8),
      charcoalPlinthMat
    );
    pedBase.position.y = 0.62;
    const pedRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.04, 8, 28),
      glowTealMat
    );
    pedRim.rotation.x = Math.PI / 2;
    pedRim.position.y = 1.24;

    const miniWorld = new THREE.Group();
    miniWorld.position.y = 2.15;
    const earthCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.46, 0.55, 8),
      makeMat('#8f623c', 0.88, 0.02)
    );
    earthCone.rotation.x = Math.PI;
    earthCone.position.y = -0.26;
    const grassTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.46, 0.14, 16),
      makeMat('#52b768', 0.72, 0.04)
    );
    grassTop.position.y = 0.06;
    const miniHouse = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.2, 0.22),
      makeMat('#fff4dc', 0.75, 0.02)
    );
    miniHouse.position.set(-0.08, 0.22, 0.02);
    const miniRoof = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.18, 4),
      makeMat('#e25c3e', 0.65, 0.04)
    );
    miniRoof.rotation.y = Math.PI / 4;
    miniRoof.position.set(-0.08, 0.4, 0.02);
    const miniPine = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.34, 7),
      makeMat('#1f8a5e', 0.78, 0.02)
    );
    miniPine.position.set(0.18, 0.28, -0.08);
    const gimbal = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.032, 8, 36),
      brassMat
    );
    gimbal.rotation.x = 1.08;
    miniWorld.add(earthCone, grassTop, miniHouse, miniRoof, miniPine, gimbal);

    const jPlaque = makeFramedPlaque(
      '3D JOURNEY',
      'THREE.JS + REACT',
      '#38d9a9',
      1.08,
      0.36,
      '#20c997'
    );
    jPlaque.position.set(0, 0.56, 0.89);
    jPlaque.rotation.x = -0.14;
    addGlowPool(islandPed, '#59d9c8', 1.0);
    islandPed.add(pedBase, pedRim, miniWorld, jPlaque);
    group.add(islandPed);
    animatedParts.push({
      obj: miniWorld,
      kind: 'spinY',
      speed: 0.9,
      baseY: 2.15,
      phase: 0,
    });
    animatedParts.push({
      obj: miniWorld,
      kind: 'bob',
      speed: 1.55,
      baseY: 2.15,
      phase: 0.5,
    });

    // ------------------------------------------------------------------
    // EXHIBIT 3 (Back Outer Left): BISA KATERING — Warm Night Booth
    // ------------------------------------------------------------------
    const kiosk = new THREE.Group();
    kiosk.position.set(-7.55, 0.02, -1.35);
    kiosk.rotation.y = 0.58;

    const kBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.02, 0.14, 1.2),
      charcoalPlinthMat
    );
    kBase.position.y = 0.07;
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(1.86, 0.86, 1.02),
      woodMat
    );
    counter.position.y = 0.56;
    const counterTop = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.09, 1.15),
      makeMat('#fff4dc', 0.42, 0.06)
    );
    counterTop.position.y = 1.02;
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(1.84, 0.055, 0.05),
      glowAmberMat
    );
    strip.position.set(0, 0.94, 0.52);

    for (const px of [-0.86, 0.86]) {
      for (const pz of [-0.45, 0.45]) {
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.032, 0.036, 1.38, 10),
          brassMat
        );
        pole.position.set(px, 1.72, pz);
        kiosk.add(pole);
      }
    }

    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(2.14, 0.12, 1.44),
      new THREE.MeshStandardMaterial({
        map: awningTex,
        roughness: 0.78,
      })
    );
    awning.position.set(0, 2.42, 0.04);
    awning.rotation.x = 0.18;
    const awningTrim = new THREE.Mesh(
      new THREE.BoxGeometry(2.16, 0.05, 0.05),
      brassMat
    );
    awningTrim.position.set(0, 2.26, 0.74);

    const dishBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.32, 0.08, 18),
      brassMat
    );
    dishBase.position.set(-0.34, 1.1, 0.04);
    const cloche = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      brassMat
    );
    cloche.position.set(-0.34, 1.14, 0.04);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), brassMat);
    knob.position.set(-0.34, 1.48, 0.04);

    const kSteam1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 8, 8),
      makeMat('#fffaf0', 0.95, 0)
    );
    kSteam1.position.set(-0.34, 1.65, 0.04);
    const kSteam2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 8, 8),
      makeMat('#fffaf0', 0.95, 0)
    );
    kSteam2.position.set(-0.28, 1.85, 0.02);

    for (let bi = 0; bi < 3; bi++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.11, 0.38),
        makeMat(bi % 2 === 0 ? '#d95f2e' : '#f5b700', 0.6, 0.06)
      );
      box.position.set(0.42, 1.12 + bi * 0.115, -0.08);
      box.rotation.y = (bi - 1) * 0.08;
      kiosk.add(box);
    }
    const bowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.12, 0.11, 14),
      makeMat('#fffaf0', 0.35, 0.06)
    );
    bowl.position.set(0.46, 1.12, 0.3);
    const greens = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 10, 8),
      makeMat('#4b9c59', 0.72, 0.02)
    );
    greens.scale.y = 0.52;
    greens.position.set(0.46, 1.19, 0.3);

    const catPlaque = makeFramedPlaque(
      'BISA KATERING',
      'WEB APP · GITHUB',
      '#f5b700',
      1.38,
      0.46,
      '#f59e0b'
    );
    catPlaque.position.set(0, 0.54, 0.55);

    const kioskBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 10, 8),
      glowAmberMat
    );
    kioskBulb.position.set(0, 2.22, 0.1);
    addGlowPool(kiosk, '#ffca6b', 1.25);

    kiosk.add(
      kBase,
      counter,
      counterTop,
      strip,
      awning,
      awningTrim,
      dishBase,
      cloche,
      knob,
      kSteam1,
      kSteam2,
      bowl,
      greens,
      catPlaque,
      kioskBulb
    );
    group.add(kiosk);
    animatedParts.push({
      obj: kSteam1,
      kind: 'rise',
      speed: 0.85,
      baseY: 1.56,
      phase: 0,
    });
    animatedParts.push({
      obj: kSteam2,
      kind: 'rise',
      speed: 0.85,
      baseY: 1.68,
      phase: 1.6,
    });

    // ------------------------------------------------------------------
    // EXHIBIT 4 (Front Inner Left): FIMO — CLI Project Finder Plinth
    // ------------------------------------------------------------------
    const fimoPed = new THREE.Group();
    fimoPed.position.set(-5.05, 0.02, 1.15);
    fimoPed.rotation.y = 0.4;
    const fCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.9, 0.92, 8),
      charcoalPlinthMat
    );
    fCol.position.y = 0.46;
    const fRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.8, 0.036, 8, 28),
      glowAmberMat
    );
    fRim.rotation.x = Math.PI / 2;
    fRim.position.y = 0.92;

    // Miniature oak card-catalog drawer with colorful build-system divider tabs
    const catalogBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.24, 0.5),
      woodMat
    );
    catalogBox.position.set(-0.2, 1.05, 0.05);
    const pullKnob = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 10, 8),
      brassMat
    );
    pullKnob.position.set(-0.2, 1.05, 0.32);
    const tabColors = ['#e68a00', '#0f8b7c', '#d95236', '#5ca341'];
    tabColors.forEach((color, idx) => {
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.22, 0.04),
        makeMat('#fff4dc', 0.65, 0.02)
      );
      card.position.set(-0.2, 1.2 + (idx % 2) * 0.02, -0.1 + idx * 0.09);
      const tab = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.08, 0.042),
        makeMat(color, 0.4, 0.06)
      );
      tab.position.set(-0.34 + idx * 0.09, 1.33, -0.1 + idx * 0.09);
      fimoPed.add(card, tab);
    });

    // Sleek tilted mini CLI terminal screen beside the catalog box
    const termFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.34, 0.05),
      darkSteelMat
    );
    termFrame.position.set(0.32, 1.15, -0.05);
    termFrame.rotation.y = -0.26;
    termFrame.rotation.x = -0.2;
    const termGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.04, 0.06),
      glowTealMat
    );
    termGlow.position.set(0.32, 1.2, -0.02);
    termGlow.rotation.y = -0.26;
    termGlow.rotation.x = -0.2;
    const termCursor = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.035, 0.06),
      glowAmberMat
    );
    termCursor.position.set(0.24, 1.11, 0.0);
    termCursor.rotation.y = -0.26;
    termCursor.rotation.x = -0.2;

    // Floating brass compass beacon gently spinning above the catalog
    const finderDiamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.16, 0),
      makeMat('#ffd43b', 0.2, 0.85, '#f59e0b', 0.55)
    );
    finderDiamond.position.set(0, 1.66, 0.02);

    const fPlaque = makeFramedPlaque(
      'FIMO',
      'CLI PROJECT FINDER',
      '#f5b700',
      1.16,
      0.38,
      '#f59e0b'
    );
    fPlaque.position.set(0, 0.46, 0.94);
    fPlaque.rotation.x = -0.14;
    addGlowPool(fimoPed, '#ffca6b', 0.95);

    fimoPed.add(
      fCol,
      fRim,
      catalogBox,
      pullKnob,
      termFrame,
      termGlow,
      termCursor,
      finderDiamond,
      fPlaque
    );
    group.add(fimoPed);
    animatedParts.push({
      obj: finderDiamond,
      kind: 'spinY',
      speed: 1.2,
      baseY: 1.66,
      phase: 0.3,
    });
    animatedParts.push({
      obj: finderDiamond,
      kind: 'bob',
      speed: 1.85,
      baseY: 1.66,
      phase: 1.1,
    });

    // ------------------------------------------------------------------
    // FRONT INNER LEFT: GAME TOGETHER — Cozy Multiplayer Duo Island Plinth
    // ------------------------------------------------------------------
    const gamePed = new THREE.Group();
    gamePed.position.set(-2.55, 0.02, 0.5);
    gamePed.rotation.y = 0.2;
    const gCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.94, 0.96, 8),
      charcoalPlinthMat
    );
    gCol.position.y = 0.48;
    const gRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.036, 8, 28),
      glowCoralMat
    );
    gRim.rotation.x = Math.PI / 2;
    gRim.position.y = 0.96;

    // Warm miniature meadow island board resting on the pedestal
    const gameSlab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.66, 0.7, 0.12, 14),
      makeMat('#78bd5c', 0.78, 0.02)
    );
    gameSlab.position.y = 1.03;
    const soilLip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.7, 0.64, 0.06, 14),
      makeMat('#b07246', 0.84, 0.02)
    );
    soilLip.position.y = 0.98;
    const stepTileA = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.24),
      makeMat('#e68a00', 0.6, 0.04)
    );
    stepTileA.position.set(-0.2, 1.1, 0.18);
    const stepTileB = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.24),
      makeMat('#fff4dc', 0.65, 0.02)
    );
    stepTileB.position.set(0.2, 1.1, 0.18);
    const miniBridge = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.035, 8, 16, Math.PI),
      woodMat
    );
    miniBridge.position.set(0, 1.09, -0.24);

    // Two joyful miniature players standing side by side
    const makeMiniPlayer = (shirtColor: string, hatColor: string, xPos: number) => {
      const p = new THREE.Group();
      p.position.set(xPos, 1.11, -0.02);
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.11, 0.24, 10),
        makeMat(shirtColor, 0.55, 0.06)
      );
      torso.position.y = 0.12;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.105, 12, 10),
        makeMat('#ffdec2', 0.62, 0.02)
      );
      head.position.y = 0.31;
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.108, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        makeMat(hatColor, 0.52, 0.08)
      );
      cap.position.y = 0.34;
      p.add(torso, head, cap);
      return p;
    };
    const playerOne = makeMiniPlayer('#0f8b7c', '#e68a00', -0.2);
    const playerTwo = makeMiniPlayer('#d95f2e', '#5ca341', 0.2);

    // Gently spinning golden star beacon hovering above the pair
    const duoStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.145, 0),
      makeMat('#ffe066', 0.18, 0.55, '#f59e0b', 0.72)
    );
    duoStar.position.set(0, 1.76, -0.02);

    const gPlaque = makeFramedPlaque(
      'GAME TOGETHER',
      'MULTIPLAYER 3D',
      '#ff9b80',
      1.24,
      0.38,
      '#d95f2e'
    );
    gPlaque.position.set(0, 0.48, 0.97);
    gPlaque.rotation.x = -0.14;
    addGlowPool(gamePed, '#ff9b80', 1.0);

    gamePed.add(
      gCol,
      gRim,
      soilLip,
      gameSlab,
      stepTileA,
      stepTileB,
      miniBridge,
      playerOne,
      playerTwo,
      duoStar,
      gPlaque
    );
    group.add(gamePed);
    animatedParts.push({
      obj: duoStar,
      kind: 'spinY',
      speed: 1.25,
      baseY: 1.76,
      phase: 0.2,
    });
    animatedParts.push({
      obj: duoStar,
      kind: 'bob',
      speed: 1.9,
      baseY: 1.76,
      phase: 0.8,
    });
    animatedParts.push({
      obj: playerOne,
      kind: 'bob',
      speed: 2.3,
      baseY: 1.11,
      phase: 0.0,
    });
    animatedParts.push({
      obj: playerTwo,
      kind: 'bob',
      speed: 2.3,
      baseY: 1.11,
      phase: 1.4,
    });

    // ------------------------------------------------------------------
    // BACK INNER LEFT: CLAIMTRACE — Source-Tracing Pinboard Plinth
    // ------------------------------------------------------------------
    const claimPed = new THREE.Group();
    claimPed.position.set(-2.6, 0.02, -4.15);
    claimPed.rotation.y = 0.2;
    const ctCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.94, 1.12, 8),
      charcoalPlinthMat
    );
    ctCol.position.y = 0.56;
    const ctRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.038, 8, 28),
      glowCoralMat
    );
    ctRim.rotation.x = Math.PI / 2;
    ctRim.position.y = 1.12;

    // Upright oak-framed citation pinboard with 3 linked cream source cards
    const pinBoardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.16, 0.78, 0.08),
      woodMat
    );
    pinBoardFrame.position.set(0, 1.56, -0.06);
    const pinBoardBacking = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.64, 0.04),
      makeMat('#3f2f24', 0.9, 0.02)
    );
    pinBoardBacking.position.set(0, 1.56, -0.015);
    claimPed.add(pinBoardFrame, pinBoardBacking);

    const cardCoords: [number, number, string][] = [
      [-0.28, 1.69, '#e68a00'],
      [0.28, 1.68, '#0f8b7c'],
      [0.0, 1.4, '#d95236'],
    ];
    cardCoords.forEach(([cx, cy, pinColor]) => {
      const card = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.22, 0.025),
        makeMat('#fff4dc', 0.68, 0.02)
      );
      card.position.set(cx, cy, 0.015);
      const pin = new THREE.Mesh(
        new THREE.SphereGeometry(0.036, 10, 8),
        makeMat(pinColor, 0.3, 0.2, pinColor, 0.65)
      );
      pin.position.set(cx, cy + 0.07, 0.035);
      claimPed.add(card, pin);
    });

    // Glowing linking threads connecting the source cards
    const thread1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.02, 0.02),
      glowAmberMat
    );
    thread1.position.set(-0.14, 1.56, 0.028);
    thread1.rotation.z = -0.78;
    const thread2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.02, 0.02),
      glowCoralMat
    );
    thread2.position.set(0.14, 1.56, 0.028);
    thread2.rotation.z = 0.78;
    claimPed.add(thread1, thread2);

    // Interlocked brass link rings gently bobbing above the citation board
    const linkIcon = new THREE.Group();
    linkIcon.position.set(0, 2.24, 0.0);
    const linkA = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.034, 10, 24),
      brassMat
    );
    linkA.position.x = -0.08;
    linkA.rotation.y = 0.45;
    const linkB = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.034, 10, 24),
      glowCoralMat
    );
    linkB.position.x = 0.08;
    linkB.rotation.x = Math.PI / 2 - 0.35;
    linkIcon.add(linkA, linkB);

    const ctPlaque = makeFramedPlaque(
      'CLAIMTRACE',
      'SOURCE TRACER',
      '#ff8e72',
      1.18,
      0.38,
      '#d95236'
    );
    ctPlaque.position.set(0, 0.56, 0.97);
    ctPlaque.rotation.x = -0.14;
    addGlowPool(claimPed, '#ff9b80', 1.0);

    claimPed.add(ctCol, ctRim, linkIcon, ctPlaque);
    group.add(claimPed);
    animatedParts.push({
      obj: linkIcon,
      kind: 'spinY',
      speed: 0.95,
      baseY: 2.24,
      phase: 0.2,
    });
    animatedParts.push({
      obj: linkIcon,
      kind: 'bob',
      speed: 1.65,
      baseY: 2.24,
      phase: 0.7,
    });

    // ------------------------------------------------------------------
    // BACK CENTER HERO: NATIONAL LIBRARY MULTIMEDIA — Reading Booth & Timer
    // ------------------------------------------------------------------
    const libPed = new THREE.Group();
    libPed.position.set(0.0, 0.02, -4.55);
    libPed.rotation.y = 0.0;
    const lbCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.98, 1.24, 8),
      charcoalPlinthMat
    );
    lbCol.position.y = 0.62;
    const lbRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.04, 8, 28),
      glowSageMat
    );
    lbRim.rotation.x = Math.PI / 2;
    lbRim.position.y = 1.24;

    // Cozy oak reading carrel / desk booth
    const boothTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.09, 0.8),
      woodMat
    );
    boothTop.position.set(0, 1.29, 0.02);
    const boothBack = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.72, 0.07),
      woodMat
    );
    boothBack.position.set(0, 1.65, -0.35);
    const boothSideL = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.56, 0.74),
      woodMat
    );
    boothSideL.position.set(-0.63, 1.57, 0.0);
    const boothSideR = boothSideL.clone();
    boothSideR.position.x = 0.63;

    // Library multimedia monitor showing 3 simple session-timer bars
    const monStand = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.16, 0.12),
      darkSteelMat
    );
    monStand.position.set(0.04, 1.42, -0.18);
    const monBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.48, 0.055),
      darkSteelMat
    );
    monBody.position.set(0.04, 1.68, -0.16);
    const timerBarG = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.28, 0.015),
      makeMat('#5ca341', 0.35, 0.05, '#5ca341', 0.5)
    );
    timerBarG.position.set(-0.16, 1.68, -0.126);
    const timerBarY = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.28, 0.015),
      makeMat('#f5b700', 0.35, 0.05, '#f59e0b', 0.5)
    );
    timerBarY.position.set(0.04, 1.68, -0.126);
    const timerBarR = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.28, 0.015),
      makeMat('#d95f2e', 0.35, 0.05, '#d95f2e', 0.5)
    );
    timerBarR.position.set(0.24, 1.68, -0.126);

    // Classic glowing banker reading lamp & miniature stack of library books
    const lampStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.04, 0.26, 8),
      brassMat
    );
    lampStem.position.set(-0.44, 1.46, 0.06);
    const lampShade = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.09, 0.14),
      glowSageMat
    );
    lampShade.position.set(-0.44, 1.6, 0.06);

    const bookColors = ['#0f8b7c', '#d95f2e', '#f5b700'];
    bookColors.forEach((bc, bi) => {
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.065, 0.18),
        makeMat(bc, 0.65, 0.04)
      );
      book.position.set(0.42, 1.37 + bi * 0.068, 0.16);
      book.rotation.y = (bi - 1) * 0.14;
      libPed.add(book);
    });

    // Floating spinning brass hourglass timer hovering cleanly above the booth
    const hourGlass = new THREE.Group();
    hourGlass.position.set(0, 2.5, 0.02);
    const hgTop = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.18, 10),
      makeMat('#ffe399', 0.2, 0.35, '#f59e0b', 0.55)
    );
    hgTop.rotation.x = Math.PI;
    hgTop.position.y = 0.09;
    const hgBot = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.18, 10),
      makeMat('#ffe399', 0.2, 0.35, '#f59e0b', 0.55)
    );
    hgBot.position.y = -0.09;
    const capT = new THREE.Mesh(
      new THREE.CylinderGeometry(0.145, 0.145, 0.035, 12),
      brassMat
    );
    capT.position.y = 0.19;
    const capB = capT.clone();
    capB.position.y = -0.19;
    hourGlass.add(hgTop, hgBot, capT, capB);

    const lbPlaque = makeFramedPlaque(
      'NATIONAL LIBRARY',
      'SESSION TIMER TOOL',
      '#b8e6a3',
      1.36,
      0.38,
      '#5ca341'
    );
    lbPlaque.position.set(0, 0.86, 0.99);
    lbPlaque.rotation.x = -0.14;
    addGlowPool(libPed, '#a8e68c', 1.05);

    libPed.add(
      lbCol,
      lbRim,
      boothTop,
      boothBack,
      boothSideL,
      boothSideR,
      monStand,
      monBody,
      timerBarG,
      timerBarY,
      timerBarR,
      lampStem,
      lampShade,
      hourGlass,
      lbPlaque
    );
    group.add(libPed);
    animatedParts.push({
      obj: hourGlass,
      kind: 'spinY',
      speed: 1.15,
      baseY: 2.5,
      phase: 0.2,
    });
    animatedParts.push({
      obj: hourGlass,
      kind: 'bob',
      speed: 1.75,
      baseY: 2.5,
      phase: 0.8,
    });

    // ------------------------------------------------------------------
    // BACK INNER RIGHT: TACTTITA — Multi-Field Modular Board Plinth
    // ------------------------------------------------------------------
    const tactPed = new THREE.Group();
    tactPed.position.set(2.6, 0.02, -4.15);
    tactPed.rotation.y = -0.2;
    const tcCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.98, 1.22, 8),
      charcoalPlinthMat
    );
    tcCol.position.y = 0.61;
    const tcRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.04, 8, 28),
      glowAmberMat
    );
    tcRim.rotation.x = Math.PI / 2;
    tcRim.position.y = 1.22;

    // Unified dark slate & brass frame holding 4 colorful interchangeable field panels
    const boardGroup = new THREE.Group();
    boardGroup.position.set(0, 1.82, -0.02);
    boardGroup.rotation.x = -0.1;
    const boardSlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.92, 0.08),
      darkSteelMat
    );
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.055, 0.1), brassMat);
    barTop.position.y = 0.47;
    const barBot = barTop.clone();
    barBot.position.y = -0.47;
    const barL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.99, 0.1), brassMat);
    barL.position.x = -0.71;
    const barR = barL.clone();
    barR.position.x = 0.71;
    boardGroup.add(boardSlate, barTop, barBot, barL, barR);

    const fieldDefs: [number, string, number][] = [
      [-0.49, '#d95f2e', 0.18],
      [-0.165, '#0f8b7c', -0.08],
      [0.165, '#e68a00', 0.12],
      [0.49, '#5ca341', -0.14],
    ];
    fieldDefs.forEach(([fx, color, tileY], fi) => {
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(0.285, 0.72, 0.045),
        makeMat(color, 0.56, 0.06)
      );
      panel.position.set(fx, 0, 0.04);
      const tileA = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.16, 0.03),
        makeMat('#fff4dc', 0.65, 0.02)
      );
      tileA.position.set(fx, tileY, 0.072);
      const tileB = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.12, 0.03),
        makeMat('#fff8e8', 0.62, 0.02)
      );
      tileB.position.set(fx, tileY > 0 ? -0.2 : 0.2, 0.072);
      const pinDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.026, 8, 8),
        brassMat
      );
      pinDot.position.set(fx, tileY + 0.06, 0.095);
      boardGroup.add(panel, tileA, tileB, pinDot);
      if (fi < fieldDefs.length - 1) {
        const divider = new THREE.Mesh(
          new THREE.BoxGeometry(0.024, 0.86, 0.085),
          brassMat
        );
        divider.position.set(fx + 0.162, 0, 0.038);
        boardGroup.add(divider);
      }
    });

    // Gently spinning floating multi-field cube cluster above the board
    const swapOrb = new THREE.Group();
    swapOrb.position.set(0, 2.52, 0.02);
    const cubeA = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.14),
      makeMat('#d95f2e', 0.35, 0.12, '#e85d3f', 0.3)
    );
    cubeA.position.set(-0.1, 0, 0);
    const cubeB = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.14, 0.14),
      makeMat('#0f8b7c', 0.35, 0.12, '#20c997', 0.3)
    );
    cubeB.position.set(0.1, 0.06, 0);
    swapOrb.add(cubeA, cubeB);

    const tcPlaque = makeFramedPlaque(
      'TACTTITA',
      'MULTI-FIELD BOARD',
      '#ffd43b',
      1.26,
      0.38,
      '#f59e0b'
    );
    tcPlaque.position.set(0, 0.82, 0.99);
    tcPlaque.rotation.x = -0.14;
    addGlowPool(tactPed, '#ffca6b', 1.05);

    tactPed.add(tcCol, tcRim, boardGroup, swapOrb, tcPlaque);
    group.add(tactPed);
    animatedParts.push({
      obj: swapOrb,
      kind: 'spinY',
      speed: 1.05,
      baseY: 2.52,
      phase: 0.3,
    });
    animatedParts.push({
      obj: swapOrb,
      kind: 'bob',
      speed: 1.75,
      baseY: 2.52,
      phase: 0.9,
    });

    // ------------------------------------------------------------------
    // BACK CENTER-RIGHT: TSGOAST — Abstract Syntax Tree Sculpture Plinth
    // ------------------------------------------------------------------
    const astPed = new THREE.Group();
    astPed.position.set(5.15, 0.02, -3.05);
    astPed.rotation.y = -0.4;
    const aCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.94, 1.12, 8),
      charcoalPlinthMat
    );
    aCol.position.y = 0.56;
    const aRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.038, 8, 28),
      glowSageMat
    );
    aRim.rotation.x = Math.PI / 2;
    aRim.position.y = 1.12;

    // Sculptural branching AST node tree built from brass rods & geometric nodes
    const astTree = new THREE.Group();
    astTree.position.set(0, 1.15, 0);
    const astStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.03, 0.92, 8),
      brassMat
    );
    astStem.position.y = 0.46;
    const rootNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.13, 14, 12),
      makeMat('#e68a00', 0.35, 0.25, '#f59e0b', 0.3)
    );
    rootNode.position.set(0, 0.92, 0);

    const branchL = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8),
      brassMat
    );
    branchL.position.set(-0.2, 0.72, 0);
    branchL.rotation.z = -0.78;
    const branchR = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8),
      brassMat
    );
    branchR.position.set(0.2, 0.72, 0);
    branchR.rotation.z = 0.78;

    const midL = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.18),
      makeMat('#fff4dc', 0.5, 0.08)
    );
    midL.position.set(-0.36, 0.55, 0);
    const midR = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.13, 0),
      makeMat('#0f8b7c', 0.35, 0.22, '#20c997', 0.3)
    );
    midR.position.set(0.36, 0.55, 0);

    const leafSpecs: [number, number, string][] = [
      [-0.5, 0.26, '#0f8b7c'],
      [-0.22, 0.26, '#5ca341'],
      [0.22, 0.26, '#e68a00'],
      [0.5, 0.26, '#fff4dc'],
    ];
    leafSpecs.forEach(([lx, ly, color]) => {
      const twig = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6),
        brassMat
      );
      twig.position.set((lx + (lx < 0 ? -0.36 : 0.36)) / 2, 0.41, 0);
      twig.rotation.z = lx < -0.36 || (lx > 0 && lx < 0.36) ? -0.45 : 0.45;
      const leaf = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 10, 8),
        makeMat(color, 0.42, 0.1)
      );
      leaf.position.set(lx, ly, 0);
      astTree.add(twig, leaf);
    });
    astTree.add(astStem, rootNode, branchL, branchR, midL, midR);

    const aPlaque = makeFramedPlaque(
      'TSGOAST',
      'AST LIBRARY',
      '#b8e6a3',
      1.12,
      0.38,
      '#5ca341'
    );
    aPlaque.position.set(0, 0.56, 0.97);
    aPlaque.rotation.x = -0.14;
    addGlowPool(astPed, '#a8e68c', 1.0);

    astPed.add(aCol, aRim, astTree, aPlaque);
    group.add(astPed);
    animatedParts.push({
      obj: astTree,
      kind: 'spinY',
      speed: 0.72,
      baseY: 1.15,
      phase: 0.4,
    });

    // ------------------------------------------------------------------
    // EXHIBIT 6 (Back Mid-Right): POTI — API Route Inspector Plinth
    // ------------------------------------------------------------------
    const potiPed = new THREE.Group();
    potiPed.position.set(7.55, 0.02, -1.35);
    potiPed.rotation.y = -0.58;
    const pCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.9, 1.06, 8),
      charcoalPlinthMat
    );
    pCol.position.y = 0.53;
    const pRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.8, 0.036, 8, 28),
      glowSageMat
    );
    pRim.rotation.x = Math.PI / 2;
    pRim.position.y = 1.06;

    // Stacked sleek API route cards with glowing status dots
    const routeBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.08, 0.72),
      darkSteelMat
    );
    routeBoard.position.set(0, 1.1, 0);
    const barColors = ['#5ca341', '#f5b700', '#0f8b7c'];
    barColors.forEach((color, idx) => {
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.08, 0.12),
        makeMat('#fff4dc', 0.55, 0.06)
      );
      bar.position.set(0.08, 1.19 + idx * 0.01, -0.18 + idx * 0.18);
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 10, 8),
        makeMat(color, 0.22, 0.1, color, 0.85)
      );
      dot.position.set(-0.37, 1.2 + idx * 0.01, -0.18 + idx * 0.18);
      potiPed.add(bar, dot);
    });

    // Floating brass magnifying loupe gently bobbing over the routes
    const loupe = new THREE.Group();
    loupe.position.set(0.08, 1.66, 0.05);
    const loupeRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.045, 10, 28),
      brassMat
    );
    loupeRim.rotation.x = 0.7;
    const loupeLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.025, 22),
      new THREE.MeshStandardMaterial({
        color: '#b8e6a3',
        transparent: true,
        opacity: 0.42,
        roughness: 0.08,
        metalness: 0.2,
      })
    );
    loupeLens.rotation.x = Math.PI / 2 + 0.7;
    const loupeHandle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 0.34, 10),
      woodMat
    );
    loupeHandle.position.set(0.27, -0.2, 0.2);
    loupeHandle.rotation.z = 0.75;
    loupeHandle.rotation.x = 0.4;
    loupe.add(loupeRim, loupeLens, loupeHandle);

    const pPlaque = makeFramedPlaque(
      'POTI',
      'API ROUTE TOOL',
      '#b8e6a3',
      1.12,
      0.38,
      '#5ca341'
    );
    pPlaque.position.set(0, 0.52, 0.94);
    pPlaque.rotation.x = -0.14;
    addGlowPool(potiPed, '#a8e68c', 0.95);

    potiPed.add(pCol, pRim, routeBoard, loupe, pPlaque);
    group.add(potiPed);
    animatedParts.push({
      obj: loupe,
      kind: 'bob',
      speed: 1.65,
      baseY: 1.66,
      phase: 0.9,
    });
    animatedParts.push({
      obj: loupe,
      kind: 'spinY',
      speed: 0.65,
      baseY: 1.66,
      phase: 0,
    });

    // ------------------------------------------------------------------
    // FRONT CENTER: SAMBUNG — Two Connected Cities & Transit Viaduct Plinth
    // ------------------------------------------------------------------
    const sambungPed = new THREE.Group();
    sambungPed.position.set(0.0, 0.02, 0.25);
    const sbCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.0, 0.96, 12),
      charcoalPlinthMat
    );
    sbCol.position.y = 0.48;
    const sbRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.92, 0.036, 8, 32),
      glowTealMat
    );
    sbRim.rotation.x = Math.PI / 2;
    sbRim.position.y = 0.96;

    // Green province terrain base with a gentle turquoise river running between the two cities
    const sbSoil = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 0.07, 0.88),
      makeMat('#a36c46', 0.84, 0.02)
    );
    sbSoil.position.y = 0.99;
    const sbLawn = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.07, 0.84),
      makeMat('#6eb558', 0.78, 0.02)
    );
    sbLawn.position.y = 1.05;
    const sbRiver = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.025, 0.85),
      makeMat('#36b8c9', 0.24, 0.25, '#199db0', 0.25)
    );
    sbRiver.position.set(0, 1.08, 0);

    // Helper to build a miniature Indonesian city cluster with warm terracotta roofs
    const buildMiniCity = (cx: number, accentHex: string) => {
      const cGroup = new THREE.Group();
      cGroup.position.set(cx, 1.08, 0);
      const blocks: Array<[number, number, number, number, number, string]> = [
        [-0.14, 0.14, -0.16, 0.22, 0.22, '#fff1d6'],
        [0.12, 0.2, -0.1, 0.2, 0.28, '#f7e5c3'],
        [-0.08, 0.11, 0.18, 0.18, 0.18, accentHex],
        [0.16, 0.1, 0.2, 0.16, 0.16, '#fff4dc'],
      ];
      for (const [bx, bh, bz, bw, bd, colHex] of blocks) {
        const bldg = new THREE.Mesh(
          new THREE.BoxGeometry(bw, bh, bd),
          makeMat(colHex, 0.62, 0.04)
        );
        bldg.position.set(bx, bh / 2, bz);
        const roof = new THREE.Mesh(
          new THREE.ConeGeometry(Math.max(bw, bd) * 0.78, 0.12, 4),
          makeMat('#cf593a', 0.68, 0.04)
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.set(bx, bh + 0.055, bz);
        cGroup.add(bldg, roof);
      }
      // Small glowing station canopy facing the elevated line
      const station = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.05, 0.14),
        makeMat('#159c8b', 0.4, 0.18)
      );
      station.position.set(0, 0.22, 0.02);
      const stGlow = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.025, 0.06),
        glowAmberMat
      );
      stGlow.position.set(0, 0.185, 0.02);
      cGroup.add(station, stGlow);
      return cGroup;
    };
    const sbCityA = buildMiniCity(-0.48, '#f7dcc0');
    const sbCityB = buildMiniCity(0.48, '#cfeae3');

    // Tiny green trees dotted along the park banks
    for (const [tx, tz] of [
      [-0.22, -0.32],
      [0.22, -0.32],
      [-0.24, 0.3],
      [0.24, 0.3],
    ]) {
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 8, 8),
        makeMat('#3c8a45', 0.8, 0.02)
      );
      canopy.position.set(tx, 1.15, tz);
      sambungPed.add(canopy);
    }

    // Elevated public transit viaduct linking City A and City B
    const sbViaduct = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.055, 0.16),
      makeMat('#ebe4d6', 0.55, 0.08)
    );
    sbViaduct.position.set(0, 1.48, 0.02);
    const sbTrackGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.32, 0.018, 0.06),
      glowTealMat
    );
    sbTrackGlow.position.set(0, 1.515, 0.02);
    for (const px of [-0.48, 0.0, 0.48]) {
      const pier = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.055, 0.4, 8),
        makeMat('#d8cfc0', 0.65, 0.06)
      );
      pier.position.set(px, 1.28, 0.02);
      sambungPed.add(pier);
    }

    // Miniature sleek commuter train shuttling gently between the two cities
    const sbTrain = new THREE.Group();
    sbTrain.position.set(0, 1.57, 0.02);
    const sbCarBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.11, 0.11),
      makeMat('#fff6e5', 0.35, 0.12)
    );
    const sbCarStripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.39, 0.04, 0.12),
      makeMat('#0f8b7c', 0.35, 0.15)
    );
    sbCarStripe.position.y = -0.015;
    const sbCarWindow = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.036, 0.122),
      glowAmberMat
    );
    sbCarWindow.position.y = 0.025;
    sbTrain.add(sbCarBody, sbCarStripe, sbCarWindow);

    const sbPlaque = makeFramedPlaque(
      'SAMBUNG',
      'PUBLIC TRANSIT GAME',
      '#38d9a9',
      1.26,
      0.38,
      '#20c997'
    );
    sbPlaque.position.set(0, 0.48, 1.04);
    sbPlaque.rotation.x = -0.14;
    addGlowPool(sambungPed, '#59d9c8', 1.15);

    sambungPed.add(
      sbCol,
      sbRim,
      sbSoil,
      sbLawn,
      sbRiver,
      sbCityA,
      sbCityB,
      sbViaduct,
      sbTrackGlow,
      sbTrain,
      sbPlaque
    );
    group.add(sambungPed);
    animatedParts.push({
      obj: sbTrain,
      kind: 'shuttle',
      speed: 0.72,
      baseY: 1.57,
      phase: 0.4,
    });

    // ------------------------------------------------------------------
    // EXHIBIT 7 (Front Inner Right): MUDAH TITIP — Neighborhood Shop Parcel Plinth
    // ------------------------------------------------------------------
    const titipPed = new THREE.Group();
    titipPed.position.set(2.55, 0.02, 0.5);
    titipPed.rotation.y = -0.2;
    const tCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.94, 0.98, 8),
      charcoalPlinthMat
    );
    tCol.position.y = 0.49;
    const tRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.036, 8, 28),
      glowCoralMat
    );
    tRim.rotation.x = Math.PI / 2;
    tRim.position.y = 0.98;

    // Small wooden shop counter top with neat consignment parcels & woven tray
    const shopShelf = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.09, 0.72),
      woodMat
    );
    shopShelf.position.set(0, 1.03, 0);
    const parcel1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.26, 0.34),
      makeMat('#d8a875', 0.78, 0.02)
    );
    parcel1.position.set(-0.28, 1.2, -0.06);
    parcel1.rotation.y = 0.14;
    const tape1 = new THREE.Mesh(
      new THREE.BoxGeometry(0.37, 0.04, 0.08),
      makeMat('#fff3dc', 0.7, 0)
    );
    tape1.position.set(-0.28, 1.33, -0.06);
    tape1.rotation.y = 0.14;

    const parcel2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.2, 0.26),
      makeMat('#c8925e', 0.78, 0.02)
    );
    parcel2.position.set(-0.24, 1.43, -0.06);
    parcel2.rotation.y = -0.18;

    // Woven bamboo tray + pastry domes + tiny brass counter bell
    const trayDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.06, 16),
      makeMat('#d49e5d', 0.85, 0.02)
    );
    trayDisk.position.set(0.26, 1.11, 0.05);
    const snack1 = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 10, 8),
      makeMat('#5fa667', 0.72, 0)
    );
    snack1.position.set(0.2, 1.16, 0.08);
    const snack2 = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 10, 8),
      makeMat('#e68a00', 0.68, 0)
    );
    snack2.position.set(0.33, 1.16, 0.02);

    const shopBell = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 12, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      brassMat
    );
    shopBell.position.set(0.28, 1.075, -0.22);
    const bellPin = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 8),
      brassMat
    );
    bellPin.position.set(0.28, 1.17, -0.22);

    // Floating warm cream consignment tag gently bobbing above the parcels
    const floatingTag = new THREE.Group();
    floatingTag.position.set(0.0, 1.72, 0.02);
    const tagCard = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.34, 0.03),
      makeMat('#fff4dc', 0.7, 0.04)
    );
    tagCard.rotation.z = -0.18;
    const tagDot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10),
      makeMat('#d95236', 0.45, 0.1)
    );
    tagDot.rotation.x = Math.PI / 2;
    tagDot.position.set(-0.02, 0.1, 0);
    floatingTag.add(tagCard, tagDot);

    const tPlaque = makeFramedPlaque(
      'MUDAH TITIP',
      'TITIPAN TOOL',
      '#ff8e72',
      1.18,
      0.38,
      '#d95236'
    );
    tPlaque.position.set(0, 0.49, 0.97);
    tPlaque.rotation.x = -0.14;
    addGlowPool(titipPed, '#ff9b80', 1.0);

    titipPed.add(
      tCol,
      tRim,
      shopShelf,
      parcel1,
      tape1,
      parcel2,
      trayDisk,
      snack1,
      snack2,
      shopBell,
      bellPin,
      floatingTag,
      tPlaque
    );
    group.add(titipPed);
    animatedParts.push({
      obj: floatingTag,
      kind: 'bob',
      speed: 1.75,
      baseY: 1.72,
      phase: 0.6,
    });
    animatedParts.push({
      obj: floatingTag,
      kind: 'spinY',
      speed: 0.75,
      baseY: 1.72,
      phase: 0,
    });

    // ------------------------------------------------------------------
    // EXHIBIT 8 (Back Outer Right): TASK CLEARER — Borrowed Laptop Cleanup Plinth
    // ------------------------------------------------------------------
    const clearPed = new THREE.Group();
    clearPed.position.set(5.05, 0.02, 1.15);
    clearPed.rotation.y = -0.4;
    const cCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.94, 1.0, 8),
      charcoalPlinthMat
    );
    cCol.position.y = 0.5;
    const cRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.036, 8, 28),
      glowTealMat
    );
    cRim.rotation.x = Math.PI / 2;
    cRim.position.y = 1.0;

    // Spotless miniature open matte-silver laptop
    const lapBase = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.055, 0.62),
      makeMat('#d8dee6', 0.35, 0.65)
    );
    lapBase.position.set(-0.08, 1.05, 0.06);
    const lapLid = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.56, 0.045),
      makeMat('#cfd7e0', 0.35, 0.65)
    );
    lapLid.position.set(-0.08, 1.32, -0.24);
    lapLid.rotation.x = -0.22;
    const lapScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.74, 0.44),
      makeMat('#e8fff9', 0.18, 0.05, '#20c997', 0.55)
    );
    lapScreen.position.set(-0.08, 1.32, -0.212);
    lapScreen.rotation.x = -0.22;

    // Tiny brass padlock beside laptop symbolizing clean sign-out
    const lockBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.18, 0.1),
      brassMat
    );
    lockBody.position.set(0.46, 1.12, 0.16);
    const lockShackle = new THREE.Mesh(
      new THREE.TorusGeometry(0.068, 0.02, 8, 16, Math.PI),
      brassMat
    );
    lockShackle.position.set(0.46, 1.22, 0.16);

    // Floating crisp sparkle octahedron representing a freshly wiped computer
    const cleanSpark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 0),
      makeMat('#a3ffe8', 0.16, 0.25, '#20c997', 0.85)
    );
    cleanSpark.position.set(0.02, 1.84, -0.02);

    const cPlaque = makeFramedPlaque(
      'TASK CLEARER',
      'CLEANUP TOOL',
      '#7bf5db',
      1.18,
      0.38,
      '#19b39d'
    );
    cPlaque.position.set(0, 0.5, 0.97);
    cPlaque.rotation.x = -0.14;
    addGlowPool(clearPed, '#59d9c8', 1.0);

    clearPed.add(
      cCol,
      cRim,
      lapBase,
      lapLid,
      lapScreen,
      lockBody,
      lockShackle,
      cleanSpark,
      cPlaque
    );
    group.add(clearPed);
    animatedParts.push({
      obj: cleanSpark,
      kind: 'spinY',
      speed: 1.3,
      baseY: 1.84,
      phase: 0.4,
    });
    animatedParts.push({
      obj: cleanSpark,
      kind: 'bob',
      speed: 1.8,
      baseY: 1.84,
      phase: 1.2,
    });

    // ------------------------------------------------------------------
    // EXHIBIT 9 (Front Outer Right): LARA TICKET — Illuminated Mini Coach Bus Plinth
    // ------------------------------------------------------------------
    const busPed = new THREE.Group();
    busPed.position.set(7.45, 0.02, 2.05);
    busPed.rotation.y = -0.58;
    const bCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.86, 0.96, 0.96, 8),
      charcoalPlinthMat
    );
    bCol.position.y = 0.48;
    const bRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.036, 8, 28),
      glowTealMat
    );
    bRim.rotation.x = Math.PI / 2;
    bRim.position.y = 0.96;

    const bus = new THREE.Group();
    bus.position.set(0, 1.0, 0);
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.46, 0.56),
      makeMat('#fff4dc', 0.45, 0.08)
    );
    chassis.position.y = 0.34;
    const tealStripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.14, 0.58),
      makeMat('#0f8b7c', 0.42, 0.12)
    );
    tealStripe.position.y = 0.24;
    const amberBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.39, 0.05, 0.59),
      makeMat('#e68a00', 0.4, 0.15)
    );
    amberBand.position.y = 0.33;
    const roofAc = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.1, 0.32),
      makeMat('#e8dfd0', 0.55, 0.1)
    );
    roofAc.position.set(-0.08, 0.62, 0);
    const sideWin = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.16, 0.59),
      makeMat('#152236', 0.18, 0.45)
    );
    sideWin.position.set(-0.06, 0.44, 0);
    const frontWin = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.24, 0.46),
      makeMat('#152236', 0.15, 0.45)
    );
    frontWin.position.set(0.67, 0.42, 0);
    const hlMat = makeMat('#ffe8a3', 0.18, 0.2, '#ffb703', 1.1);
    const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), hlMat);
    hl1.position.set(0.69, 0.21, 0.18);
    const hl2 = hl1.clone();
    hl2.position.z = -0.18;
    bus.add(chassis, tealStripe, amberBand, roofAc, sideWin, frontWin, hl1, hl2);
    for (const wx of [-0.4, 0.4]) {
      for (const wz of [-0.28, 0.28]) {
        const wheel = new THREE.Mesh(
          new THREE.CylinderGeometry(0.115, 0.115, 0.08, 14),
          makeMat('#1f2630', 0.72, 0.08)
        );
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.12, wz);
        const hub = new THREE.Mesh(
          new THREE.CylinderGeometry(0.05, 0.05, 0.09, 10),
          brassMat
        );
        hub.rotation.x = Math.PI / 2;
        hub.position.set(wx, 0.12, wz);
        bus.add(wheel, hub);
      }
    }

    const lPlaque = makeFramedPlaque(
      'LARA TICKET',
      'BUS TICKET APP',
      '#38d9a9',
      1.18,
      0.38,
      '#20c997'
    );
    lPlaque.position.set(0, 0.48, 0.99);
    lPlaque.rotation.x = -0.14;
    addGlowPool(busPed, '#59d9c8', 1.05);

    busPed.add(bCol, bRim, bus, lPlaque);
    group.add(busPed);
    animatedParts.push({
      obj: bus,
      kind: 'bob',
      speed: 1.5,
      baseY: 1.0,
      phase: 0.8,
    });

    // Balanced side accent plants tucked cleanly outside the colonnade ends
    const pLeft = createPottedPlant(0.85);
    pLeft.position.set(-8.95, 0.02, -2.55);
    const pRight = createPottedPlant(0.85);
    pRight.position.set(8.95, 0.02, -2.55);
    group.add(pLeft, pRight);
  } else {
    // Stage 8: Sunrise Lantern Terrace — Warm Thank-You, Conclusion & Open Invitation
    buildPedestal(group, '#8bb568', '#d9c5a0', '#b89f78', undefined, 4.9);

    // Curved warm stone terrace path leading toward the tea pavilion
    const stoneMat = makeMat('#efe5d0', 0.82, 0.04);
    for (let i = 0; i < 6; i++) {
      const t = i / 5;
      const step = new THREE.Mesh(
        new THREE.CylinderGeometry(0.46 - t * 0.06, 0.5 - t * 0.06, 0.06, 12),
        stoneMat
      );
      step.position.set(-0.55 + t * 1.45, 0.04, 1.55 - t * 1.9);
      group.add(step);
    }

    // Cozy open wooden Sunrise Tea Pavilion (back-right)
    const pavilion = new THREE.Group();
    pavilion.position.set(1.35, 0.04, -0.7);
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(2.65, 0.14, 2.2),
      makeMat('#a36e43', 0.78, 0.05)
    );
    deck.position.y = 0.07;
    const deckTrim = new THREE.Mesh(
      new THREE.BoxGeometry(2.78, 0.06, 2.34),
      makeMat('#e8dcc4', 0.8, 0.02)
    );
    deckTrim.position.y = 0.03;
    pavilion.add(deck, deckTrim);

    const postGeo = new THREE.CylinderGeometry(0.065, 0.075, 1.95, 10);
    for (const [px, pz] of [
      [-1.08, -0.88],
      [1.08, -0.88],
      [-1.08, 0.88],
      [1.08, 0.88],
    ]) {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, 1.08, pz);
      pavilion.add(post);
    }

    // Gently pitched terracotta roof + satin brass finial
    const roofBase = new THREE.Mesh(
      new THREE.ConeGeometry(2.22, 0.78, 4),
      makeMat('#d26241', 0.68, 0.05)
    );
    roofBase.rotation.y = Math.PI / 4;
    roofBase.scale.set(1.12, 1, 0.94);
    roofBase.position.y = 2.42;
    const roofTrim = new THREE.Mesh(
      new THREE.BoxGeometry(2.75, 0.12, 2.32),
      woodMat
    );
    roofTrim.position.y = 2.06;
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 12, 10),
      brassMat
    );
    finial.position.y = 2.86;
    pavilion.add(roofBase, roofTrim, finial);

    // Suspended warm golden paper lantern under the pavilion roof
    const lanternMat = makeMat('#fff2c2', 0.25, 0.05, '#ffb703', 1.15);
    const lanternCord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.34, 6),
      brassMat
    );
    lanternCord.position.set(0, 1.92, 0);
    const mainLantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      lanternMat
    );
    mainLantern.scale.y = 1.18;
    mainLantern.position.set(0, 1.62, 0);
    const lanternCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.05, 10),
      woodMat
    );
    lanternCap.position.set(0, 1.86, 0);
    pavilion.add(lanternCord, mainLantern, lanternCap);

    // Low wooden tea table with two welcoming ceramic cups
    const teaTable = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.07, 0.62),
      woodMat
    );
    teaTable.position.set(0, 0.44, 0.04);
    const tLegGeo = new THREE.BoxGeometry(0.07, 0.3, 0.07);
    for (const [lx, lz] of [
      [-0.38, -0.22],
      [0.38, -0.22],
      [-0.38, 0.22],
      [0.38, 0.22],
    ]) {
      const leg = new THREE.Mesh(tLegGeo, woodMat);
      leg.position.set(lx, 0.29, 0.04 + lz);
      pavilion.add(leg);
    }
    const cupMatA = makeMat('#fff8eb', 0.35, 0.08);
    const cupMatB = makeMat('#2a9d8f', 0.38, 0.08);
    const cupA = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.05, 0.1, 10),
      cupMatA
    );
    cupA.position.set(-0.2, 0.525, 0.04);
    const cupB = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.05, 0.1, 10),
      cupMatB
    );
    cupB.position.set(0.2, 0.525, 0.08);
    const teapot = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 10),
      makeMat('#e68a00', 0.38, 0.12)
    );
    teapot.scale.y = 0.85;
    teapot.position.set(0, 0.55, -0.06);
    pavilion.add(teaTable, cupA, cupB, teapot);
    group.add(pavilion);

    animatedParts.push({
      obj: mainLantern,
      kind: 'bob',
      speed: 1.4,
      baseY: 1.62,
      phase: 0.2,
    });

    // Warm stone wishing bench overlooking the horizon
    const bench = new THREE.Group();
    bench.position.set(-0.25, 0.04, -1.65);
    bench.rotation.y = 0.22;
    const seat = new THREE.Mesh(
      new THREE.BoxGeometry(1.45, 0.12, 0.48),
      makeMat('#efe3cc', 0.78, 0.04)
    );
    seat.position.y = 0.44;
    const legA = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.42, 0.4),
      makeMat('#c8b698', 0.82, 0.03)
    );
    legA.position.set(-0.5, 0.21, 0);
    const legB = legA.clone();
    legB.position.x = 0.5;
    bench.add(seat, legA, legB);
    group.add(bench);

    // Open guestbook / invitation lectern (front-right)
    const lectern = new THREE.Group();
    lectern.position.set(1.9, 0.04, 1.4);
    lectern.rotation.y = -0.38;
    const lBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.3, 0.1, 12),
      brassMat
    );
    lBase.position.y = 0.05;
    const lStem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 0.82, 10),
      woodMat
    );
    lStem.position.y = 0.48;
    const lDesk = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.06, 0.46),
      woodMat
    );
    lDesk.position.set(0, 0.92, 0.02);
    lDesk.rotation.x = 0.42;
    const bookLeft = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.04, 0.34),
      makeMat('#fffbf2', 0.72, 0.02)
    );
    bookLeft.position.set(-0.14, 0.96, 0.02);
    bookLeft.rotation.x = 0.42;
    const bookRight = bookLeft.clone();
    bookRight.position.x = 0.14;
    const inviteGlow = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 8),
      makeMat('#fff2c2', 0.2, 0.05, '#e68a00', 1.1)
    );
    inviteGlow.position.set(0, 1.18, 0);
    lectern.add(lBase, lStem, lDesk, bookLeft, bookRight, inviteGlow);
    group.add(lectern);
    animatedParts.push({
      obj: inviteGlow,
      kind: 'bob',
      speed: 2.0,
      baseY: 1.18,
      phase: 1.1,
    });

    // Warm wishing lanterns rising gently around the terrace
    const lanternPositions: Array<[number, number, number, number]> = [
      [-1.7, 1.45, -1.9, 0.0],
      [0.2, 1.65, -2.55, 0.45],
      [2.85, 1.35, -1.85, 0.8],
      [-2.35, 1.55, 0.35, 0.25],
    ];
    for (const [lx, ly, lz, phase] of lanternPositions) {
      const floatL = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.08, 0.2, 10),
        makeMat('#ffe8a3', 0.3, 0.05, '#f59e0b', 0.95)
      );
      floatL.position.set(lx, ly, lz);
      group.add(floatL);
      animatedParts.push({
        obj: floatL,
        kind: 'rise',
        speed: 0.14,
        baseY: ly,
        phase,
      });
    }

    // Lush framing trees & warm potted plants
    const buildSimpleTree = (tx: number, tz: number, s: number, foliageHex: string) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0.04, tz);
      tree.scale.setScalar(s);
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.16, 1.05, 8),
        woodMat
      );
      trunk.position.y = 0.52;
      const crownMat = makeMat(foliageHex, 0.82, 0.02);
      const crownMain = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), crownMat);
      crownMain.position.y = 1.35;
      const crownSide = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), crownMat);
      crownSide.position.set(0.36, 1.18, 0.14);
      const crownTop = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), crownMat);
      crownTop.position.set(-0.28, 1.68, -0.1);
      tree.add(trunk, crownMain, crownSide, crownTop);
      return tree;
    };
    const treeL = buildSimpleTree(-2.75, -1.15, 0.92, '#4f9a4b');
    const treeR = buildSimpleTree(3.25, -0.55, 0.86, '#5ea64e');
    const plantA = createPottedPlant(0.75);
    plantA.position.set(-1.35, 0.04, -1.55);
    const plantB = createPottedPlant(0.78);
    plantB.position.set(0.55, 0.04, 1.65);
    group.add(treeL, treeR, plantA, plantB);

    // Friendly farewell signpost
    const farewellSign = createMilestoneSign(
      'THANK YOU',
      'KEEP LEARNING',
      '#fff5dc',
      '#2a1f18',
      '#e68a00',
      1.3
    );
    farewellSign.position.set(-2.5, 0.02, 1.85);
    farewellSign.rotation.y = 0.34;
    group.add(farewellSign);
  }

  setShadow(group, true, true);

  const hitProxy = new THREE.Mesh(
    new THREE.CylinderGeometry(2.3, 2.3, 3.6, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitProxy.position.set(1.85, 1.8, -0.6);
  group.add(hitProxy);

  return { group, animatedParts, warmLights, hitProxy };
}

export function createCloud(seed: number): THREE.Group {
  const g = new THREE.Group();
  const mat = makeMat('#fffcf5', 0.95, 0.0);
  const count = 4 + (seed % 2);
  for (let i = 0; i < count; i++) {
    const r = 1.1 + Math.sin(seed + i * 2) * 0.45;
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), mat);
    puff.position.set(
      (i - (count - 1) / 2) * 1.25,
      Math.abs(Math.cos(i)) * 0.32,
      0
    );
    puff.scale.y = 0.6;
    g.add(puff);
  }
  return g;
}
