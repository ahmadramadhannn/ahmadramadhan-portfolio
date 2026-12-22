import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type TravelerAction = 'idle' | 'wave' | 'cheer' | 'spin';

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
  headAnchor: THREE.Object3D;
  hitProxy: THREE.Mesh;
  shadow: THREE.Mesh;
  applyGrowth: (progress: number) => void;
  updateAnimation: (
    dt: number,
    elapsed: number,
    action: TravelerAction,
    jumpY: number
  ) => void;
  dispose: () => void;
}

type Vec3 = readonly [number, number, number];

const JACKET_STOPS = [
  '#f5b82e', // Childhood · sunny marigold
  '#e45f3f', // Elementary · warm coral
  '#239768', // SMP · varsity emerald
  '#128b85', // SMK · maker teal
  '#2f59a8', // University · studio cobalt
  '#c87819', // Today · explorer amber
  '#d45538', // Projects · terracotta night
  '#e07a2f', // Thank You · sunrise apricot
].map((c) => new THREE.Color(c));

const SLEEVE_STOPS = [
  '#fff1d6',
  '#f9e4bd',
  '#fff4e0',
  '#d8f0ea',
  '#d7e3f7',
  '#c56d15',
  '#28344d',
  '#fff0d4',
].map((c) => new THREE.Color(c));

const PACK_STOPS = [
  '#d94e36',
  '#2456a8',
  '#355c47',
  '#2d3038',
  '#0f7c72',
  '#2b404e',
  '#1d4b5e',
  '#b84a2f',
].map((c) => new THREE.Color(c));

const SHOE_STOPS = [
  '#e2523a',
  '#2563eb',
  '#f5b700',
  '#20b2aa',
  '#e86a3d',
  '#e85d3f',
  '#f59e0b',
  '#d95336',
].map((c) => new THREE.Color(c));

const _color = new THREE.Color();
const _blushChild = new THREE.Color('#ef7d73');
const _blushAdult = new THREE.Color('#e89a8d');

function sampleStops(stops: THREE.Color[], t: number, out: THREE.Color) {
  const scaled = THREE.MathUtils.clamp(t, 0, 1) * (stops.length - 1);
  const idx = Math.floor(scaled);
  const next = Math.min(idx + 1, stops.length - 1);
  return out.copy(stops[idx]).lerp(stops[next], scaled - idx);
}

function createEyeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const sclera = ctx.createRadialGradient(58, 52, 8, 64, 64, 64);
  sclera.addColorStop(0, '#ffffff');
  sclera.addColorStop(1, '#efe3d2');
  ctx.fillStyle = sclera;
  ctx.fillRect(0, 0, 128, 128);

  const iris = ctx.createRadialGradient(60, 72, 8, 64, 64, 49);
  iris.addColorStop(0, '#6b3f25');
  iris.addColorStop(0.55, '#352015');
  iris.addColorStop(1, '#17100d');
  ctx.fillStyle = iris;
  ctx.beginPath();
  ctx.arc(64, 65, 49, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(232, 156, 72, 0.5)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(64, 66, 37, Math.PI * 0.12, Math.PI * 0.88);
  ctx.stroke();

  ctx.fillStyle = '#120b09';
  ctx.beginPath();
  ctx.arc(64, 62, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(47, 44, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.beginPath();
  ctx.arc(82, 84, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(58, 34, 23, 0.55)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(64, 66, 59, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrowGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.058, -0.004, 0),
    new THREE.Vector3(0, 0.014, 0.004),
    new THREE.Vector3(0.058, 0, 0),
  ]);
  return new THREE.TubeGeometry(curve, 12, 0.0125, 6, false);
}

function createHairLockGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 14, 10);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = (y + 1) * 0.5;
    const width = 0.36 + 0.64 * t;
    pos.setXYZ(i, x * width + Math.sin(t * Math.PI) * 0.1, y, z * (0.58 + 0.42 * t));
  }
  geo.computeVertexNormals();
  return geo;
}

function createVisorGeometry(): THREE.BufferGeometry {
  const cols = 14;
  const rows = 4;
  const positions: number[] = [];

  const point = (u: number, v: number, yOff: number): [number, number, number] => [
    u * 0.255 * (1 - 0.15 * v),
    yOff - 0.028 * v + 0.04 * u * u,
    0.33 + v * 0.36 - 0.09 * u * u,
  ];
  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => positions.push(...a, ...b, ...c);
  const pushQuad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
    flip = false
  ) => {
    if (flip) {
      pushTri(a, c, b);
      pushTri(a, d, c);
    } else {
      pushTri(a, b, c);
      pushTri(a, c, d);
    }
  };

  for (let y = 0; y < rows; y++) {
    const v0 = y / rows;
    const v1 = (y + 1) / rows;
    for (let x = 0; x < cols; x++) {
      const u0 = (x / cols) * 2 - 1;
      const u1 = ((x + 1) / cols) * 2 - 1;
      pushQuad(
        point(u0, v0, 0.018),
        point(u1, v0, 0.018),
        point(u1, v1, 0.018),
        point(u0, v1, 0.018),
        true
      );
      pushQuad(
        point(u0, v0, -0.018),
        point(u1, v0, -0.018),
        point(u1, v1, -0.018),
        point(u0, v1, -0.018)
      );
    }
  }

  for (let x = 0; x < cols; x++) {
    const u0 = (x / cols) * 2 - 1;
    const u1 = ((x + 1) / cols) * 2 - 1;
    pushQuad(point(u0, 1, -0.018), point(u1, 1, -0.018), point(u1, 1, 0.018), point(u0, 1, 0.018));
  }
  for (let y = 0; y < rows; y++) {
    const v0 = y / rows;
    const v1 = (y + 1) / rows;
    pushQuad(point(-1, v0, -0.018), point(-1, v1, -0.018), point(-1, v1, 0.018), point(-1, v0, 0.018), true);
    pushQuad(point(1, v0, -0.018), point(1, v1, -0.018), point(1, v1, 0.018), point(1, v0, 0.018));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createTraveler(shadowTex: THREE.Texture): TravelerRig {
  const ownedGeometries = new Set<THREE.BufferGeometry>();
  const ownedMaterials = new Set<THREE.Material>();
  const geoCache = new Map<string, THREE.BufferGeometry>();

  const ownGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    ownedGeometries.add(g);
    return g;
  };
  const cachedGeo = (key: string, make: () => THREE.BufferGeometry) => {
    let g = geoCache.get(key);
    if (!g) {
      g = ownGeo(make());
      geoCache.set(key, g);
    }
    return g;
  };
  const makeMat = (
    color: THREE.ColorRepresentation,
    roughness = 0.75,
    metalness = 0.03,
    emissive?: THREE.ColorRepresentation,
    emissiveIntensity = 0
  ) => {
    const m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive: emissive ? new THREE.Color(emissive) : new THREE.Color(0),
      emissiveIntensity,
    });
    ownedMaterials.add(m);
    return m;
  };

  const sphere = cachedGeo('sphere', () => new THREE.SphereGeometry(1, 20, 14));
  const sphereLow = cachedGeo('sphereLow', () => new THREE.SphereGeometry(1, 12, 10));
  const lockGeo = cachedGeo('hairLock', createHairLockGeometry);
  const browGeo = ownGeo(createBrowGeometry());
  const visorGeo = ownGeo(createVisorGeometry());
  const circleGeo = cachedGeo('circle', () => new THREE.CircleGeometry(1, 28));

  const rounded = (w: number, h: number, d: number, r: number, seg = 3) =>
    cachedGeo(`rb:${w}:${h}:${d}:${r}:${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, r));
  const torus = (r: number, tube: number, arc = Math.PI * 2, rad = 8, tub = 28) =>
    cachedGeo(`t:${r}:${tube}:${arc}:${rad}:${tub}`, () => new THREE.TorusGeometry(r, tube, rad, tub, arc));
  const capsule = (r: number, len: number) =>
    cachedGeo(`c:${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 6, 14));

  const skinMat = makeMat('#f3c2a0', 0.6, 0.02);
  const blushMat = makeMat('#ef7d73', 0.88, 0);
  const hairMat = makeMat('#2d1d16', 0.64, 0.03);
  const hairSheenMat = makeMat('#4f3223', 0.56, 0.04);
  const jacketMat = makeMat('#f5b82e', 0.78, 0.02);
  const sleeveMat = makeMat('#fff1d6', 0.8, 0.02);
  const trimMat = makeMat('#fff3dc', 0.8, 0.02);
  const pantsMat = makeMat('#2c3b4e', 0.86, 0.02);
  const shoeMat = makeMat('#e2523a', 0.58, 0.05);
  const packMat = makeMat('#d94e36', 0.78, 0.04);
  const strapMat = makeMat('#4a352b', 0.84, 0.03);
  const brassMat = makeMat('#e9b949', 0.27, 0.82);
  const badgeMat = makeMat('#28c7b5', 0.3, 0.2, '#0f8b7c', 0.25);
  const capMat = makeMat('#2456a8', 0.72, 0.04);
  const brimMat = makeMat('#16346b', 0.75, 0.04);
  const headphoneMat = makeMat('#25272d', 0.4, 0.32);
  const glassesMat = makeMat('#4b3124', 0.36, 0.25);
  const smileMat = makeMat('#4a241c', 0.52, 0);
  const openMouthMat = makeMat('#5d2422', 0.65, 0);

  const eyeTexture = createEyeTexture();
  const eyeMat = makeMat('#ffffff', 0.14, 0.04);
  eyeMat.map = eyeTexture;

  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  ownedMaterials.add(shadowMat);
  const shadowGeo = ownGeo(new THREE.PlaneGeometry(1.85, 1.85));
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  group.add(shadow);

  const addMesh = (
    parent: THREE.Object3D,
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: Vec3 = [0, 0, 0],
    scale: Vec3 = [1, 1, 1],
    rotation: Vec3 = [0, 0, 0],
    castShadow = true
  ) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.scale.set(scale[0], scale[1], scale[2]);
    mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };

  const mergeStaticChildren = (root: THREE.Object3D) => {
    const buckets = new Map<
      THREE.Material,
      { geometries: THREE.BufferGeometry[]; cast: boolean }
    >();
    for (const child of [...root.children]) {
      if (!(child as THREE.Mesh).isMesh) continue;
      const mesh = child as THREE.Mesh;
      mesh.updateMatrix();
      const material = mesh.material as THREE.Material;

      let geo = mesh.geometry.index
        ? mesh.geometry.toNonIndexed()
        : mesh.geometry.clone();
      for (const name of Object.keys(geo.attributes)) {
        if (name !== 'position' && name !== 'normal' && name !== 'uv') {
          geo.deleteAttribute(name);
        }
      }
      if (!geo.getAttribute('normal')) geo.computeVertexNormals();
      if (!geo.getAttribute('uv')) {
        geo.setAttribute(
          'uv',
          new THREE.BufferAttribute(
            new Float32Array(geo.getAttribute('position').count * 2),
            2
          )
        );
      }
      geo.applyMatrix4(mesh.matrix);

      let bucket = buckets.get(material);
      if (!bucket) {
        bucket = { geometries: [], cast: false };
        buckets.set(material, bucket);
      }
      bucket.geometries.push(geo);
      bucket.cast = bucket.cast || mesh.castShadow;
      root.remove(mesh);
    }

    for (const [material, bucket] of buckets) {
      const merged = ownGeo(mergeGeometries(bucket.geometries, false)!);
      for (const g of bucket.geometries) g.dispose();
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = bucket.cast;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  };

  // Lower body: hip pivots scale vertically while shoe bottoms stay planted at y = 0.
  const makeLeg = (side: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.16, 0.68, 0);

    addMesh(pivot, cachedGeo('legPants', () => new THREE.CylinderGeometry(0.105, 0.088, 0.4, 14)), pantsMat, [0, -0.28, 0]);
    addMesh(pivot, torus(0.091, 0.021, Math.PI * 2, 8, 18), trimMat, [0, -0.46, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    addMesh(pivot, rounded(0.228, 0.06, 0.365, 0.026), trimMat, [0, -0.65, 0.055]);
    addMesh(pivot, rounded(0.205, 0.125, 0.3, 0.05), shoeMat, [0, -0.565, 0.06]);
    addMesh(pivot, sphere, trimMat, [0, -0.575, 0.19], [0.102, 0.055, 0.095]);
    addMesh(pivot, rounded(0.11, 0.018, 0.025, 0.008, 2), trimMat, [0, -0.498, 0.055], [1, 1, 1], [-0.2, 0, 0], false);
    addMesh(pivot, rounded(0.11, 0.018, 0.025, 0.008, 2), trimMat, [0, -0.5, 0.105], [1, 1, 1], [-0.12, 0, 0], false);
    addMesh(pivot, rounded(0.035, 0.07, 0.03, 0.012, 2), shoeMat, [0, -0.58, -0.115], [1, 1, 1], [0, 0, 0], false);

    mergeStaticChildren(pivot);
    body.add(pivot);
    return pivot;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Upper body shifts with leg growth so shoulders and head rise naturally.
  const upperBody = new THREE.Group();
  body.add(upperBody);

  const torsoProfile = [
    new THREE.Vector2(0, 0.625),
    new THREE.Vector2(0.235, 0.625),
    new THREE.Vector2(0.255, 0.675),
    new THREE.Vector2(0.266, 0.82),
    new THREE.Vector2(0.29, 1.0),
    new THREE.Vector2(0.278, 1.13),
    new THREE.Vector2(0.215, 1.205),
    new THREE.Vector2(0.135, 1.23),
    new THREE.Vector2(0, 1.23),
  ];
  addMesh(
    upperBody,
    cachedGeo('jacketLathe', () => new THREE.LatheGeometry(torsoProfile, 28)),
    jacketMat,
    [0, 0, 0],
    [1, 1, 0.78]
  );
  addMesh(upperBody, cachedGeo('neck', () => new THREE.CylinderGeometry(0.115, 0.13, 0.13, 16)), skinMat, [0, 1.235, 0]);
  addMesh(upperBody, cachedGeo('waistBand', () => new THREE.CylinderGeometry(0.25, 0.25, 0.085, 24)), pantsMat, [0, 0.635, 0], [1, 1, 0.78]);

  // Collar, hem, placket, pockets, and hood roll.
  addMesh(upperBody, torus(0.25, 0.026, Math.PI * 2, 8, 28), trimMat, [0, 0.66, 0], [1, 1.15, 0.78], [Math.PI / 2, 0, 0]);
  addMesh(upperBody, rounded(0.11, 0.155, 0.04, 0.018), trimMat, [-0.088, 1.17, 0.2], [1, 1, 1], [-0.15, 0.12, 0.48]);
  addMesh(upperBody, rounded(0.11, 0.155, 0.04, 0.018), trimMat, [0.088, 1.17, 0.2], [1, 1, 1], [-0.15, -0.12, -0.48]);
  addMesh(upperBody, sphere, jacketMat, [0, 1.205, -0.185], [0.24, 0.11, 0.135]);
  addMesh(upperBody, rounded(0.025, 0.45, 0.026, 0.01, 2), brassMat, [0, 0.915, 0.216], [1, 1, 1], [0, 0, 0], false);
  addMesh(upperBody, rounded(0.032, 0.055, 0.025, 0.008, 2), brassMat, [0.014, 1.0, 0.234], [1, 1, 1], [0, 0, 0.25], false);
  addMesh(upperBody, rounded(0.12, 0.04, 0.034, 0.016), trimMat, [-0.14, 0.81, 0.202], [1, 1, 1], [0, -0.18, 0.16], false);
  addMesh(upperBody, rounded(0.12, 0.04, 0.034, 0.016), trimMat, [0.14, 0.81, 0.202], [1, 1, 1], [0, 0.18, -0.16], false);
  addMesh(upperBody, sphereLow, brassMat, [-0.14, 0.8, 0.222], [0.012, 0.012, 0.012], [0, 0, 0], false);
  addMesh(upperBody, sphereLow, brassMat, [0.14, 0.8, 0.222], [0.012, 0.012, 0.012], [0, 0, 0], false);

  // Backpack body, contrasting flap/pouch, front straps and brass adjusters.
  addMesh(upperBody, rounded(0.46, 0.5, 0.23, 0.09, 4), packMat, [0, 0.93, -0.31]);
  addMesh(upperBody, rounded(0.46, 0.135, 0.24, 0.05, 3), shoeMat, [0, 1.11, -0.315]);
  addMesh(upperBody, rounded(0.33, 0.21, 0.08, 0.035, 3), shoeMat, [0, 0.86, -0.435]);

  for (const side of [-1, 1]) {
    const strapCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.18, 1.2, -0.16),
      new THREE.Vector3(side * 0.235, 1.225, -0.01),
      new THREE.Vector3(side * 0.235, 1.12, 0.165),
      new THREE.Vector3(side * 0.23, 0.98, 0.215),
      new THREE.Vector3(side * 0.21, 0.81, 0.19),
    ]);
    addMesh(
      upperBody,
      cachedGeo(`strap:${side}`, () => new THREE.TubeGeometry(strapCurve, 20, 0.024, 8, false)),
      strapMat
    );
    addMesh(upperBody, rounded(0.055, 0.045, 0.03, 0.01, 2), brassMat, [side * 0.23, 0.99, 0.235], [1, 1, 1], [0, side * 0.18, 0], false);
  }

  // Chest compass: static enamel dial + spinning brass ring/needle.
  const badgePos: Vec3 = [-0.135, 1.045, 0.222];
  addMesh(upperBody, cachedGeo('badgeDisc', () => new THREE.CylinderGeometry(0.035, 0.035, 0.014, 18)), badgeMat, badgePos, [1, 1, 1], [Math.PI / 2, 0, 0], false);
  const compassDial = new THREE.Group();
  compassDial.position.set(badgePos[0], badgePos[1], badgePos[2] + 0.01);
  addMesh(compassDial, torus(0.045, 0.009, Math.PI * 2, 8, 24), brassMat, [0, 0, 0], [1, 1, 1], [0, 0, 0], false);
  addMesh(compassDial, cachedGeo('needle', () => new THREE.OctahedronGeometry(0.028, 0)), brassMat, [0, 0, 0.004], [0.5, 1.3, 0.3], [0, 0, 0.35], false);
  mergeStaticChildren(compassDial);
  upperBody.add(compassDial);

  addMesh(upperBody, sphereLow, badgeMat, [0.135, 1.11, 0.222], [0.022, 0.022, 0.012], [0, 0, 0], false);

  mergeStaticChildren(upperBody);

  // Roll-top sketch tube / bedroll for later chapters.
  const rollGroup = new THREE.Group();
  rollGroup.position.set(0, 1.22, -0.33);
  addMesh(rollGroup, cachedGeo('rollBody', () => new THREE.CylinderGeometry(0.08, 0.08, 0.5, 14)), trimMat, [0, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
  addMesh(rollGroup, torus(0.081, 0.012, Math.PI * 2, 6, 16), brassMat, [-0.17, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0], false);
  addMesh(rollGroup, torus(0.081, 0.012, Math.PI * 2, 6, 16), brassMat, [0.17, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0], false);
  mergeStaticChildren(rollGroup);
  upperBody.add(rollGroup);

  // Knit scarf with an independently swaying tail.
  const scarfGroup = new THREE.Group();
  scarfGroup.position.set(0, 1.205, 0);
  addMesh(scarfGroup, torus(0.232, 0.06, Math.PI * 2, 10, 28), trimMat, [0, 0, -0.01], [1, 1.12, 1], [Math.PI / 2, 0, 0]);
  addMesh(scarfGroup, sphereLow, trimMat, [-0.11, -0.055, 0.225], [0.072, 0.064, 0.06]);
  const scarfTail = new THREE.Group();
  scarfTail.position.set(-0.115, -0.065, 0.232);
  addMesh(scarfTail, rounded(0.105, 0.29, 0.042, 0.018), trimMat, [0, -0.14, 0]);
  for (const fx of [-0.032, 0, 0.032]) {
    addMesh(scarfTail, rounded(0.018, 0.045, 0.03, 0.007, 2), trimMat, [fx, -0.3, 0], [1, 1, 1], [0, 0, 0], false);
  }
  mergeStaticChildren(scarfTail);
  scarfGroup.add(scarfTail);
  mergeStaticChildren(scarfGroup);
  upperBody.add(scarfGroup);

  // Articulated shoulders + forearms + sculpted hands with thumbs.
  const makeArm = (side: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.315, 1.1, 0);

    addMesh(shoulder, sphere, sleeveMat, [0, -0.025, 0], [0.112, 0.105, 0.108]);
    addMesh(shoulder, capsule(0.088, 0.19), sleeveMat, [0, -0.155, 0]);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.275, 0);
    addMesh(forearm, capsule(0.08, 0.16), sleeveMat, [0, -0.1, 0]);
    addMesh(forearm, torus(0.078, 0.021, Math.PI * 2, 8, 18), trimMat, [0, -0.19, 0], [1, 1, 1], [Math.PI / 2, 0, 0]);
    addMesh(forearm, sphere, skinMat, [0, -0.265, 0.005], [0.08, 0.088, 0.073]);
    addMesh(forearm, sphereLow, skinMat, [-side * 0.064, -0.245, 0.028], [0.033, 0.05, 0.032], [0, 0, -side * 0.45]);

    mergeStaticChildren(forearm);
    shoulder.add(forearm);
    mergeStaticChildren(shoulder);
    upperBody.add(shoulder);
    return { shoulder, forearm };
  };
  const left = makeArm(-1);
  const right = makeArm(1);
  const leftArm = left.shoulder;
  const rightArm = right.shoulder;
  const leftForearm = left.forearm;
  const rightForearm = right.forearm;

  // Sculpted head: modern rounded-square collectible proportions.
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0);
  upperBody.add(headGroup);

  addMesh(headGroup, rounded(0.68, 0.63, 0.58, 0.225, 5), skinMat, [0, 0.34, 0], [1.04, 1, 0.98]);
  addMesh(headGroup, sphereLow, skinMat, [-0.345, 0.32, -0.005], [0.072, 0.092, 0.058]);
  addMesh(headGroup, sphereLow, skinMat, [0.345, 0.32, -0.005], [0.072, 0.092, 0.058]);
  addMesh(headGroup, sphereLow, skinMat, [0, 0.285, 0.287], [0.034, 0.029, 0.03], [0, 0, 0], false);

  addMesh(headGroup, sphereLow, blushMat, [-0.345, 0.32, 0.043], [0.03, 0.05, 0.018], [0, 0, 0], false);
  addMesh(headGroup, sphereLow, blushMat, [0.345, 0.32, 0.043], [0.03, 0.05, 0.018], [0, 0, 0], false);
  addMesh(headGroup, sphere, blushMat, [-0.2, 0.238, 0.261], [0.056, 0.03, 0.016], [0, -0.32, 0], false);
  addMesh(headGroup, sphere, blushMat, [0.2, 0.238, 0.261], [0.056, 0.03, 0.016], [0, 0.32, 0], false);

  // Layered espresso hair volume + tapered side-swept locks.
  addMesh(headGroup, rounded(0.745, 0.56, 0.56, 0.22, 4), hairMat, [0, 0.455, -0.065]);
  addMesh(headGroup, sphere, hairMat, [0, 0.63, -0.015], [0.375, 0.175, 0.345]);

  const bangPivot: Vec3 = [0, 0.46, 0.285];
  const bangsGroup = new THREE.Group();
  bangsGroup.position.set(...bangPivot);
  const bangs: Array<[Vec3, Vec3, Vec3]> = [
    [[-0.255, 0.6, 0.235], [0.085, 0.135, 0.06], [0.1, 0.1, 0.42]],
    [[-0.17, 0.62, 0.274], [0.092, 0.15, 0.055], [-0.06, -0.05, -0.2]],
    [[-0.06, 0.625, 0.287], [0.095, 0.152, 0.052], [-0.08, -0.04, -0.36]],
    [[0.055, 0.622, 0.286], [0.092, 0.148, 0.05], [-0.06, 0.03, -0.47]],
    [[0.168, 0.605, 0.272], [0.088, 0.14, 0.052], [0.04, 0.08, -0.56]],
    [[0.25, 0.585, 0.235], [0.078, 0.125, 0.055], [0.12, 0.15, -0.4]],
  ];
  for (const [pos, scale, rot] of bangs) {
    addMesh(bangsGroup, lockGeo, hairMat, [pos[0] - bangPivot[0], pos[1] - bangPivot[1], pos[2] - bangPivot[2]], scale, rot);
  }
  for (const [pos, scale, rot] of [
    [[-0.1, 0.655, 0.314], [0.025, 0.095, 0.018], [-0.05, 0, -0.36]],
    [[0.08, 0.648, 0.312], [0.022, 0.085, 0.016], [-0.05, 0, -0.5]],
  ] as Array<[Vec3, Vec3, Vec3]>) {
    addMesh(bangsGroup, lockGeo, hairSheenMat, [pos[0] - bangPivot[0], pos[1] - bangPivot[1], pos[2] - bangPivot[2]], scale, rot, false);
  }
  mergeStaticChildren(bangsGroup);
  headGroup.add(bangsGroup);

  for (const side of [-1, 1]) {
    addMesh(headGroup, lockGeo, hairMat, [side * 0.305, 0.485, 0.145], [0.068, 0.135, 0.055], [0.08, side * 0.45, side * 0.14]);
    addMesh(headGroup, lockGeo, hairMat, [side * 0.325, 0.55, -0.04], [0.075, 0.15, 0.065], [0, side * 1.15, side * 0.08]);
  }

  mergeStaticChildren(headGroup);

  const tuftGroup = new THREE.Group();
  tuftGroup.position.set(0.02, 0.735, 0.01);
  addMesh(tuftGroup, lockGeo, hairMat, [0, 0.075, 0], [0.065, 0.12, 0.055], [0.15, 0, -0.38]);
  addMesh(tuftGroup, lockGeo, hairMat, [-0.055, 0.045, -0.01], [0.052, 0.095, 0.05], [0.1, 0, 0.35]);
  mergeStaticChildren(tuftGroup);
  headGroup.add(tuftGroup);

  const leftEye = new THREE.Group();
  leftEye.position.set(-0.128, 0.325, 0.284);
  addMesh(leftEye, circleGeo, eyeMat, [0, 0, 0], [0.066, 0.079, 1], [0, -0.1, 0], false).receiveShadow = false;
  const rightEye = new THREE.Group();
  rightEye.position.set(0.128, 0.325, 0.284);
  addMesh(rightEye, circleGeo, eyeMat, [0, 0, 0], [0.066, 0.079, 1], [0, 0.1, 0], false).receiveShadow = false;
  headGroup.add(leftEye, rightEye);

  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.125, 0.435, 0.283);
  leftBrow.rotation.z = 0.06;
  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.125, 0.435, 0.283);
  rightBrow.rotation.z = -0.06;
  headGroup.add(leftBrow, rightBrow);

  const mouthGroup = new THREE.Group();
  mouthGroup.position.set(0, 0.22, 0.284);
  addMesh(mouthGroup, torus(0.064, 0.012, Math.PI, 8, 20), smileMat, [0, 0.012, 0], [1, 1, 1], [0, 0, Math.PI], false);
  const openMouth = addMesh(mouthGroup, sphereLow, openMouthMat, [0, -0.008, -0.001], [0.047, 0.032, 0.012], [0, 0, 0], false);
  openMouth.visible = false;
  headGroup.add(mouthGroup);

  // Childhood curved-visor camp cap with compass patch.
  const capGroup = new THREE.Group();
  capGroup.position.set(0, 0.585, 0);
  capGroup.rotation.set(0, 0, -0.05);
  addMesh(capGroup, cachedGeo('capCrown', () => new THREE.SphereGeometry(0.375, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)), capMat, [0, 0, -0.015], [1.06, 0.86, 1.04]);
  addMesh(capGroup, visorGeo, brimMat, [0, 0.005, 0], [1, 1, 1], [0, 0, 0]);
  addMesh(capGroup, sphereLow, brassMat, [0, 0.32, -0.015], [0.032, 0.022, 0.032], [0, 0, 0], false);
  addMesh(capGroup, rounded(0.115, 0.09, 0.022, 0.025, 3), trimMat, [0, 0.11, 0.352], [1, 1, 1], [-0.1, 0, 0], false);
  addMesh(capGroup, cachedGeo('capStar', () => new THREE.OctahedronGeometry(0.03, 0)), brassMat, [0, 0.11, 0.365], [0.8, 1.1, 0.35], [0, 0, 0], false);
  mergeStaticChildren(capGroup);
  headGroup.add(capGroup);

  // Coding-era over-ear studio headphones following the crown silhouette.
  const headphones = new THREE.Group();
  headphones.position.set(0, 0.32, 0);
  const hpCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.375, 0, 0),
    new THREE.Vector3(-0.405, 0.31, 0),
    new THREE.Vector3(-0.22, 0.49, 0),
    new THREE.Vector3(0, 0.525, 0),
    new THREE.Vector3(0.22, 0.49, 0),
    new THREE.Vector3(0.405, 0.31, 0),
    new THREE.Vector3(0.375, 0, 0),
  ]);
  addMesh(headphones, cachedGeo('hpBand', () => new THREE.TubeGeometry(hpCurve, 30, 0.025, 8, false)), headphoneMat);
  for (const side of [-1, 1]) {
    addMesh(headphones, cachedGeo('hpCup', () => new THREE.CylinderGeometry(0.105, 0.105, 0.075, 20)), headphoneMat, [side * 0.37, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2]);
    addMesh(headphones, cachedGeo('hpRing', () => new THREE.TorusGeometry(0.078, 0.011, 6, 20)), brassMat, [side * 0.412, 0, 0], [1, 1, 1], [0, Math.PI / 2, 0], false);
    addMesh(headphones, cachedGeo('hpAccent', () => new THREE.CylinderGeometry(0.07, 0.07, 0.082, 18)), badgeMat, [side * 0.375, 0, 0], [1, 1, 1], [0, 0, Math.PI / 2], false);
  }
  mergeStaticChildren(headphones);
  headGroup.add(headphones);

  // Round tortoise-shell glasses with bridge and temple arms.
  const glasses = new THREE.Group();
  glasses.position.set(0, 0.325, 0.292);
  addMesh(glasses, torus(0.087, 0.0105, Math.PI * 2, 6, 28), glassesMat, [-0.128, 0, 0.012], [1, 1.12, 1], [0, -0.08, 0], false);
  addMesh(glasses, torus(0.087, 0.0105, Math.PI * 2, 6, 28), glassesMat, [0.128, 0, 0.012], [1, 1.12, 1], [0, 0.08, 0], false);
  addMesh(glasses, rounded(0.075, 0.014, 0.014, 0.006, 2), glassesMat, [0, 0.014, 0.014], [1, 1, 1], [0, 0, 0], false);
  addMesh(glasses, cachedGeo('temple', () => new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8)), glassesMat, [-0.22, 0.012, -0.09], [1, 1, 1], [Math.PI / 2, 0, 0], false);
  addMesh(glasses, cachedGeo('temple', () => new THREE.CylinderGeometry(0.008, 0.008, 0.22, 8)), glassesMat, [0.22, 0.012, -0.09], [1, 1, 1], [Math.PI / 2, 0, 0], false);
  mergeStaticChildren(glasses);
  headGroup.add(glasses);

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0, 1.0, 0);
  headGroup.add(headAnchor);

  const hitProxy = new THREE.Mesh(
    cachedGeo('hitProxy', () => new THREE.CylinderGeometry(0.95, 0.95, 3.0, 10)),
    (() => {
      const m = new THREE.MeshBasicMaterial({ visible: false });
      ownedMaterials.add(m);
      return m;
    })()
  );
  hitProxy.position.y = 1.5;
  hitProxy.userData.isTraveler = true;
  group.add(hitProxy);

  let baseBodyScale = 0.96;
  let lastGrowth = -1;

  const applyGrowth = (rawProgress: number) => {
    const p = THREE.MathUtils.clamp(rawProgress, 0, 1);
    if (Math.abs(p - lastGrowth) < 0.0004) return;
    lastGrowth = p;

    baseBodyScale = THREE.MathUtils.lerp(0.96, 1.28, p);
    body.scale.setScalar(baseBodyScale);

    const headRatio = THREE.MathUtils.lerp(1.18, 0.98, p);
    const legStretch = THREE.MathUtils.lerp(0.8, 1.16, p);
    headGroup.scale.setScalar(headRatio);
    leftLeg.scale.set(1, legStretch, 1);
    rightLeg.scale.set(1, legStretch, 1);
    leftLeg.position.y = 0.68 * legStretch;
    rightLeg.position.y = 0.68 * legStretch;
    upperBody.position.y = 0.68 * (legStretch - 1);

    jacketMat.color.copy(sampleStops(JACKET_STOPS, p, _color));
    sleeveMat.color.copy(sampleStops(SLEEVE_STOPS, p, _color));
    packMat.color.copy(sampleStops(PACK_STOPS, p, _color));
    shoeMat.color.copy(sampleStops(SHOE_STOPS, p, _color));
    blushMat.color.copy(_blushChild).lerp(_blushAdult, p);

    const capOut = 1 - THREE.MathUtils.smoothstep(p, 0.25, 0.37);
    capGroup.visible = capOut > 0.03;
    capGroup.scale.setScalar(Math.max(0.01, capOut));
    bangsGroup.scale.set(1 - 0.05 * capOut, 1 - 0.5 * capOut, 1);

    const hpScale =
      THREE.MathUtils.smoothstep(p, 0.33, 0.42) *
      (1 - THREE.MathUtils.smoothstep(p, 0.53, 0.62));
    headphones.visible = hpScale > 0.03;
    headphones.scale.setScalar(Math.max(0.01, hpScale));

    const glassesScale = THREE.MathUtils.smoothstep(p, 0.44, 0.53);
    glasses.visible = glassesScale > 0.03;
    glasses.scale.setScalar(Math.max(0.01, glassesScale));

    const scarfScale = THREE.MathUtils.smoothstep(p, 0.63, 0.74);
    scarfGroup.visible = scarfScale > 0.03;
    scarfGroup.scale.setScalar(Math.max(0.01, scarfScale));

    const rollScale = THREE.MathUtils.smoothstep(p, 0.73, 0.84);
    rollGroup.visible = rollScale > 0.03;
    rollGroup.scale.setScalar(Math.max(0.01, rollScale));

    const tuftScale = Math.max(0.25, 1 - capOut * 0.8 - hpScale * 0.55);
    tuftGroup.scale.setScalar(tuftScale);
  };

  applyGrowth(0);

  const updateAnimation = (
    dt: number,
    elapsed: number,
    action: TravelerAction,
    jumpY: number
  ) => {
    const airFactor = THREE.MathUtils.clamp(jumpY / 1.1, 0, 1);
    const legSwing =
      action === 'cheer'
        ? Math.sin(elapsed * 11) * 0.22
        : Math.sin(elapsed * 2.4) * 0.025;

    leftLeg.rotation.x = THREE.MathUtils.damp(
      leftLeg.rotation.x,
      airFactor * -0.32 + (airFactor < 0.05 ? legSwing : 0),
      10,
      dt
    );
    rightLeg.rotation.x = THREE.MathUtils.damp(
      rightLeg.rotation.x,
      airFactor * 0.24 - (airFactor < 0.05 ? legSwing : 0),
      10,
      dt
    );
    leftLeg.rotation.z = THREE.MathUtils.damp(leftLeg.rotation.z, -0.035, 8, dt);
    rightLeg.rotation.z = THREE.MathUtils.damp(rightLeg.rotation.z, 0.035, 8, dt);

    if (action === 'wave') {
      rightForearm.rotation.z = THREE.MathUtils.damp(
        rightForearm.rotation.z,
        Math.sin(elapsed * 13) * 0.38,
        18,
        dt
      );
      rightForearm.rotation.x = THREE.MathUtils.damp(rightForearm.rotation.x, -0.22, 12, dt);
      leftForearm.rotation.z = THREE.MathUtils.damp(leftForearm.rotation.z, -0.08, 10, dt);
      leftForearm.rotation.x = THREE.MathUtils.damp(leftForearm.rotation.x, -0.18, 10, dt);
    } else if (action === 'cheer') {
      rightForearm.rotation.z = THREE.MathUtils.damp(rightForearm.rotation.z, 0.14, 12, dt);
      leftForearm.rotation.z = THREE.MathUtils.damp(leftForearm.rotation.z, -0.14, 12, dt);
      rightForearm.rotation.x = THREE.MathUtils.damp(rightForearm.rotation.x, -0.5, 12, dt);
      leftForearm.rotation.x = THREE.MathUtils.damp(leftForearm.rotation.x, -0.5, 12, dt);
    } else if (action === 'spin') {
      rightForearm.rotation.z = THREE.MathUtils.damp(rightForearm.rotation.z, 0.28, 12, dt);
      leftForearm.rotation.z = THREE.MathUtils.damp(leftForearm.rotation.z, -0.28, 12, dt);
      rightForearm.rotation.x = THREE.MathUtils.damp(rightForearm.rotation.x, -0.25, 12, dt);
      leftForearm.rotation.x = THREE.MathUtils.damp(leftForearm.rotation.x, -0.25, 12, dt);
    } else {
      rightForearm.rotation.z = THREE.MathUtils.damp(rightForearm.rotation.z, 0.04, 8, dt);
      leftForearm.rotation.z = THREE.MathUtils.damp(leftForearm.rotation.z, -0.04, 8, dt);
      rightForearm.rotation.x = THREE.MathUtils.damp(
        rightForearm.rotation.x,
        -0.2 + Math.sin(elapsed * 2.5) * 0.04,
        8,
        dt
      );
      leftForearm.rotation.x = THREE.MathUtils.damp(
        leftForearm.rotation.x,
        -0.18 - Math.sin(elapsed * 2.5) * 0.04,
        8,
        dt
      );
    }

    const breath = Math.sin(elapsed * 2.7) * 0.01;
    upperBody.scale.set(1 + breath * 0.4, 1 + breath, 1 + breath * 0.4);

    const stretch = THREE.MathUtils.clamp(jumpY * 0.055, 0, 0.075) + breath * 0.6;
    body.scale.set(
      baseBodyScale * (1 - stretch * 0.55),
      baseBodyScale * (1 + stretch),
      baseBodyScale * (1 - stretch * 0.55)
    );

    const headTiltTarget =
      action === 'wave'
        ? Math.sin(elapsed * 4.2) * 0.075
        : action === 'cheer'
          ? -0.07
          : Math.sin(elapsed * 1.2) * 0.018;
    headGroup.rotation.z = THREE.MathUtils.damp(headGroup.rotation.z, headTiltTarget, 8, dt);

    scarfTail.rotation.x = -0.14 + Math.sin(elapsed * 3.1) * 0.09 + airFactor * 0.35;
    scarfTail.rotation.z = Math.sin(elapsed * 2.2 + 0.7) * 0.07;

    tuftGroup.rotation.z =
      Math.sin(elapsed * 3.4) * 0.045 +
      (action === 'spin' ? 0.18 : action === 'cheer' ? -0.1 : 0);

    compassDial.rotation.z =
      action === 'spin' ? elapsed * 9 : Math.sin(elapsed * 1.4) * 0.38;

    const stageFloat = THREE.MathUtils.clamp(lastGrowth, 0, 1) * (JACKET_STOPS.length - 1);
    const nightGlow = Math.exp(-Math.pow((stageFloat - 6) / 0.7, 2));
    const actionBoost = action === 'cheer' || action === 'wave' ? 0.16 : 0;
    badgeMat.emissiveIntensity =
      0.2 + nightGlow * 0.75 + actionBoost + Math.sin(elapsed * 3) * 0.04;

    openMouth.visible = action === 'cheer' || (action === 'wave' && Math.sin(elapsed * 6) > 0.55);
    const mouthScale = action === 'cheer' ? 1.18 : action === 'wave' ? 1.08 : 1;
    mouthGroup.scale.set(mouthScale, action === 'cheer' ? 1.12 : 1, 1);
  };

  const dispose = () => {
    ownedGeometries.forEach((g) => g.dispose());
    ownedMaterials.forEach((m) => m.dispose());
    eyeTexture.dispose();
    ownedGeometries.clear();
    ownedMaterials.clear();
    geoCache.clear();
  };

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
    headAnchor,
    hitProxy,
    shadow,
    applyGrowth,
    updateAnimation,
    dispose,
  };
}
