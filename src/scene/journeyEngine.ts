import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  JOURNEY_CHAPTERS,
  type JourneyChapter,
  type StorySpot,
} from '../data/portfolio';
import {
  createCloud,
  createStageDiorama,
  type StageDioramaHandle,
} from './models';
import { createTraveler } from './traveler';
import {
  createContactShadowTexture,
  createDynamicSkyTexture,
  createWoodTexture,
  type DynamicSkyTexture,
} from './textures';

export interface HotspotScreenPos {
  id: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
  discovered: boolean;
}

export interface JourneyCallbacks {
  onStageChange: (
    chapter: JourneyChapter,
    greeting: string,
    discoveredIds: string[]
  ) => void;
  onSpotDiscover: (
    spot: StorySpot,
    discoveredIds: string[],
    justCompletedStage: boolean
  ) => void;
  onHotspotsPos: (spots: HotspotScreenPos[]) => void;
  onSpeech: (text: string) => void;
  onHeadScreenPos: (x: number, y: number, visible: boolean) => void;
  onWave: () => void;
  onJump: () => void;
  onWebGLContextLost?: () => void;
  onWebGLContextRestored?: () => void;
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

type CharacterAction = 'idle' | 'wave' | 'cheer' | 'spin';

const _skyTop = new THREE.Color();
const _skyBottom = new THREE.Color();
const _fogCol = new THREE.Color();
const _sunCol = new THREE.Color();
const _targetSkyTop = new THREE.Color();
const _targetSkyBottom = new THREE.Color();
const _targetFog = new THREE.Color();
const _targetSun = new THREE.Color();
const _headWorld = new THREE.Vector3();
const _spotWorld = new THREE.Vector3();

interface StoryGemEntry {
  spot: StorySpot;
  stageIdx: number;
  gem: THREE.Mesh;
  hitSphere: THREE.Mesh;
  ring: THREE.Mesh;
  baseY: number;
  popTimer: number;
}

const SUN_HEIGHTS = [5.2, 4.7, 3.8, 0.8, 2.3, 3.4, 5.4, 1.35];

function disposeSceneResources(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry) geometries.add(mesh.geometry);
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of list) {
      if (!mat) continue;
      materials.add(mat);
      for (const value of Object.values(mat)) {
        if (value && (value as THREE.Texture).isTexture) {
          textures.add(value as THREE.Texture);
        }
      }
    }
  });

  textures.forEach((t) => t.dispose());
  materials.forEach((m) => m.dispose());
  geometries.forEach((g) => g.dispose());
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class JourneyEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  private dynamicSky: DynamicSkyTexture;
  private fog: THREE.FogExp2;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private sunDisc: THREE.Mesh;
  private sunDiscMat: THREE.MeshBasicMaterial;
  private sunHaloMat: THREE.MeshBasicMaterial;
  private sunDiscTargetY = 5.2;
  private sunDiscTargetX = 7.6;
  private targetHaloOpacity = 0.22;
  private targetSunIntensity = 1.55;
  private targetHemiIntensity = 0.65;
  private targetRimIntensity = 0.58;
  private targetCharX = -1.35;
  private targetCharZ = 1.35;
  private targetCamZ = 10.2;
  private targetCamBaseY = 3.1;
  private targetLookY = 1.55;
  private traveler: ReturnType<typeof createTraveler>;
  private worldStage = new THREE.Group();
  private dioramas: StageDioramaHandle[] = [];
  private storyGems: StoryGemEntry[] = [];
  private storyGemsByStage = new Map<number, StoryGemEntry[]>();
  private discoveredByStage = new Map<number, Set<string>>();
  private viewW = 320;
  private viewH = 320;
  private gemGeo = new THREE.OctahedronGeometry(0.18, 0);
  private gemHitGeo = new THREE.SphereGeometry(0.55, 8, 8);
  private gemRingGeo = new THREE.RingGeometry(0.22, 0.29, 20);
  private gemGoldMat = new THREE.MeshStandardMaterial({
    color: '#ffd43b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.72,
  });
  private gemFoundMat = new THREE.MeshStandardMaterial({
    color: '#38d9a9',
    emissive: '#0f8b7c',
    emissiveIntensity: 0.55,
    roughness: 0.25,
    metalness: 0.45,
  });
  private gemRingMat = new THREE.MeshBasicMaterial({
    color: '#ffd43b',
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  private gemHitMat = new THREE.MeshBasicMaterial({ visible: false });
  private clouds: THREE.Group[] = [];
  private cloudMaterials: THREE.MeshStandardMaterial[] = [];
  private targetCloudColor = new THREE.Color('#fffcf5');
  private ambientMotes: THREE.Mesh[] = [];
  private particles: Particle[] = [];
  private particleGeo = new THREE.OctahedronGeometry(0.14, 0);
  private particleMat = new THREE.MeshStandardMaterial({
    color: '#ffd43b',
    emissive: '#f59e0b',
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.65,
  });

  private currentStageIdx = 0;
  private stagePopProgress = 1;
  private currentGrowth = 0;
  private targetGrowth = 0;
  private greetingCursor = 0;
  private interactionCounter = 0;

  private orbitYaw = 0;
  private targetOrbitYaw = 0;
  private isDragging = false;
  private dragStartX = 0;
  private dragStartYaw = 0;
  private charFacingTarget = 0.18;
  private charFacingCurrent = 0.18;

  private charAction: CharacterAction = 'wave';
  private actionTimer = 1.7;
  private playerY = 0;
  private playerVelY = 0;
  private isGrounded = true;
  private spinAngle = 0;
  private blinkTimer = 2.6;
  private blinkAmount = 0;
  private pointerNDC = { x: 0, y: 0 };
  private headYaw = 0;
  private headPitch = 0;
  private lastHeadX = -999;
  private lastHeadY = -999;
  private lastHotspotKey = '';
  private lastWheelStep = 0;

  private raycaster = new THREE.Raycaster();
  private pointer = new THREE.Vector2();
  private pointerDownPos = { x: 0, y: 0 };
  private callbacks: JourneyCallbacks;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(
    container: HTMLElement,
    initialStageIndex: number,
    callbacks: JourneyCallbacks,
    initialDiscoveredIds: string[] = []
  ) {
    this.container = container;
    this.callbacks = callbacks;
    const savedDiscoveredSet = new Set(initialDiscoveredIds);
    this.currentStageIdx = THREE.MathUtils.clamp(
      initialStageIndex - 1,
      0,
      JOURNEY_CHAPTERS.length - 1
    );
    this.targetGrowth = this.currentStageIdx / (JOURNEY_CHAPTERS.length - 1);
    this.currentGrowth = this.targetGrowth;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    this.viewW = width;
    this.viewH = height;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.dynamicSky = createDynamicSkyTexture();
    this.disposables.push(this.dynamicSky.texture);
    this.scene.background = this.dynamicSky.texture;

    const initialChapter = JOURNEY_CHAPTERS[this.currentStageIdx];
    _skyTop.set(initialChapter.skyTop);
    _skyBottom.set(initialChapter.skyBottom);
    _fogCol.set(initialChapter.fogColor);
    _sunCol.set(initialChapter.sunColor);
    _targetSkyTop.copy(_skyTop);
    _targetSkyBottom.copy(_skyBottom);
    _targetFog.copy(_fogCol);
    _targetSun.copy(_sunCol);
    this.dynamicSky.update(_skyTop, _skyBottom);

    this.fog = new THREE.FogExp2(initialChapter.fogColor, 0.011);
    this.scene.fog = this.fog;

    // Studio environment reflections via RoomEnvironment on every device
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = envTarget.texture;
    this.disposables.push(envTarget);
    roomEnv.dispose();
    pmrem.dispose();

    // Balanced storybook cinema lens framing the entire handcrafted miniature diorama
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.2, 120);
    this.camera.position.set(0.0, 3.1, 10.2);
    this.camera.lookAt(0.15, 1.55, -0.35);

    // Distant glowing horizon sun/moon disc shifting height & warmth per life stage
    this.sunDiscTargetY = SUN_HEIGHTS[this.currentStageIdx] ?? 3.4;
    const sunGeo = new THREE.SphereGeometry(2.35, 24, 24);
    this.sunDiscMat = new THREE.MeshBasicMaterial({
      color: initialChapter.sunColor,
      fog: false,
    });
    this.sunDisc = new THREE.Mesh(sunGeo, this.sunDiscMat);
    this.sunDisc.position.set(7.6, this.sunDiscTargetY, -28);
    const haloGeo = new THREE.SphereGeometry(3.55, 24, 24);
    this.sunHaloMat = new THREE.MeshBasicMaterial({
      color: initialChapter.sunColor,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
    });
    const halo = new THREE.Mesh(haloGeo, this.sunHaloMat);
    this.sunDisc.add(halo);
    this.scene.add(this.sunDisc);
    this.disposables.push(sunGeo, this.sunDiscMat, haloGeo, this.sunHaloMat);

    // Balanced warm/cool studio lighting rig (smoothly shifts to crisp moonlit night on Stage 7!)
    const isNightStage =
      JOURNEY_CHAPTERS[this.currentStageIdx]?.id === 'projects-showcase';
    this.targetSunIntensity = isNightStage ? 0.92 : 1.55;
    this.targetHemiIntensity = isNightStage ? 0.42 : 0.65;
    this.targetRimIntensity = isNightStage ? 0.72 : 0.58;
    this.sunDiscTargetX = isNightStage ? 14.2 : 7.6;
    this.targetHaloOpacity = isNightStage ? 0.12 : 0.22;
    this.targetCharX = isNightStage ? 0.0 : -1.35;
    this.targetCharZ = isNightStage ? 3.65 : 1.35;
    this.targetCamZ = isNightStage ? 20.4 : 10.2;
    this.targetCamBaseY = isNightStage ? 5.65 : 3.1;
    this.targetLookY = isNightStage ? 2.1 : 1.55;
    this.sunDisc.position.x = this.sunDiscTargetX;
    this.sunHaloMat.opacity = this.targetHaloOpacity;
    this.camera.position.set(0.0, this.targetCamBaseY, this.targetCamZ);

    this.hemiLight = new THREE.HemisphereLight('#d6ecff', '#a88a64', this.targetHemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(initialChapter.sunColor, this.targetSunIntensity);
    this.sunLight.position.set(14, 22, 16);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(1024, 1024);
      this.sunLight.shadow.camera.left = -10;
      this.sunLight.shadow.camera.right = 10;
      this.sunLight.shadow.camera.top = 10;
      this.sunLight.shadow.camera.bottom = -10;
      this.sunLight.shadow.camera.near = 4;
      this.sunLight.shadow.camera.far = 55;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight('#ffb58a', this.targetRimIntensity);
    this.rimLight.position.set(-14, 9, -12);
    this.scene.add(this.rimLight);

    // Procedural textures
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const woodTex = createWoodTexture(maxAniso);
    const shadowTex = createContactShadowTexture();
    this.disposables.push(woodTex, shadowTex);

    // Shared pivot group so dragging rotates the diorama & character cleanly together
    this.scene.add(this.worldStage);

    // Build all 5 bespoke miniature stage dioramas + glowing clickable story beacons
    this.disposables.push(
      this.gemGeo,
      this.gemHitGeo,
      this.gemRingGeo,
      this.gemGoldMat,
      this.gemFoundMat,
      this.gemRingMat,
      this.gemHitMat
    );

    JOURNEY_CHAPTERS.forEach((chapter, idx) => {
      const diorama = createStageDiorama(chapter.index, woodTex, maxAniso);
      const isActive = idx === this.currentStageIdx;
      diorama.group.visible = isActive;
      diorama.group.position.y = isActive ? 0 : -3.5;
      diorama.group.scale.setScalar(isActive ? 1.0 : 0.85);
      this.worldStage.add(diorama.group);
      this.dioramas.push(diorama);

      const stageDiscovered = new Set<string>();
      const stageGems: StoryGemEntry[] = [];
      for (const spot of chapter.storySpots) {
        const isAlreadyFound = savedDiscoveredSet.has(spot.id);
        if (isAlreadyFound) {
          stageDiscovered.add(spot.id);
        }
        const gem = new THREE.Mesh(
          this.gemGeo,
          isAlreadyFound ? this.gemFoundMat : this.gemGoldMat
        );
        gem.position.set(spot.anchor[0], spot.anchor[1], spot.anchor[2]);
        const ring = new THREE.Mesh(this.gemRingGeo, this.gemRingMat);
        ring.position.set(spot.anchor[0], spot.anchor[1] - 0.16, spot.anchor[2]);
        ring.rotation.x = -Math.PI / 2;
        ring.visible = !isAlreadyFound;
        const hitSphere = new THREE.Mesh(this.gemHitGeo, this.gemHitMat);
        hitSphere.position.set(spot.anchor[0], spot.anchor[1], spot.anchor[2]);
        diorama.group.add(gem, ring, hitSphere);
        const entry: StoryGemEntry = {
          spot,
          stageIdx: idx,
          gem,
          hitSphere,
          ring,
          baseY: spot.anchor[1],
          popTimer: 0,
        };
        this.storyGems.push(entry);
        stageGems.push(entry);
      }
      this.storyGemsByStage.set(idx, stageGems);
      this.discoveredByStage.set(idx, stageDiscovered);
    });

    // Soft floating clouds & gentle ambient golden motes framing the miniature diorama
    this.buildSkyDetails();

    // Growing interactive child-to-adult character facing YOU
    this.traveler = createTraveler(shadowTex);
    this.traveler.group.position.set(this.targetCharX, 0.04, this.targetCharZ);
    this.traveler.applyGrowth(this.currentGrowth);
    this.worldStage.add(this.traveler.group);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();

    const initialFound = Array.from(
      this.discoveredByStage.get(this.currentStageIdx) ?? []
    );
    this.callbacks.onStageChange(
      initialChapter,
      initialChapter.greetings[0],
      initialFound
    );
  }

  private buildSkyDetails() {
    const cloudCoords: [number, number, number][] = [
      [-8.5, 4.8, -10.5],
      [8.2, 5.4, -12.0],
      [-0.8, 6.2, -14.5],
      [-7.2, -2.0, -9.5],
      [7.8, -1.6, -11.0],
    ];
    cloudCoords.forEach(([x, y, z], i) => {
      const cloud = createCloud(i);
      cloud.scale.setScalar(i >= 3 ? 0.65 : 0.85);
      cloud.position.set(x, y, z);
      cloud.userData.baseX = x;
      cloud.userData.baseY = y;
      cloud.userData.speed = 0.45 + (i % 3) * 0.18;
      this.scene.add(cloud);
      this.clouds.push(cloud);
      cloud.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat && !this.cloudMaterials.includes(mat)) {
            this.cloudMaterials.push(mat);
          }
        }
      });
    });
    if (JOURNEY_CHAPTERS[this.currentStageIdx]?.id === 'projects-showcase') {
      this.targetCloudColor.set('#263a5c');
      for (const cMat of this.cloudMaterials) {
        cMat.color.copy(this.targetCloudColor);
      }
    }

    // Soft glowing floating ambient motes / twilight stars around the diorama
    const moteGeo = new THREE.OctahedronGeometry(0.1, 0);
    const moteMat = new THREE.MeshStandardMaterial({
      color: '#fff3bf',
      emissive: '#ffd43b',
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    this.disposables.push(moteGeo, moteMat);

    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const radius = 5.4 + (i % 3) * 1.0;
      const y = 0.75 + (i % 5) * 0.85;
      const mote = new THREE.Mesh(moteGeo, moteMat);
      mote.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius - 1.2);
      mote.userData.baseY = y;
      mote.userData.phase = i * 0.9;
      this.scene.add(mote);
      this.ambientMotes.push(mote);
    }
  }

  private spawnBurst(pos: THREE.Vector3, count = 12) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, this.particleMat);
      mesh.position.copy(pos);
      const angle = (i / count) * Math.PI * 2;
      const speed = 2.0 + Math.random() * 2.2;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        2.6 + Math.random() * 2.2,
        Math.sin(angle) * speed
      );
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: 0, maxLife: 0.72 });
    }
  }

  public clearDiscovered() {
    for (const key of this.discoveredByStage.keys()) {
      this.discoveredByStage.set(key, new Set());
    }
    for (const entry of this.storyGems) {
      entry.gem.material = this.gemGoldMat;
      entry.ring.visible = true;
    }
    this.lastHotspotKey = '';
  }

  public goToStage(stageNumber: number) {
    const nextIdx = THREE.MathUtils.clamp(
      stageNumber - 1,
      0,
      JOURNEY_CHAPTERS.length - 1
    );
    if (nextIdx === this.currentStageIdx) {
      this.triggerWave();
      return;
    }

    this.dioramas[this.currentStageIdx].group.visible = false;
    this.currentStageIdx = nextIdx;
    this.stagePopProgress = 0;

    const active = this.dioramas[nextIdx].group;
    active.visible = true;
    active.position.y = -2.2;
    active.rotation.y = 0.32;
    active.scale.setScalar(0.8);

    const ch = JOURNEY_CHAPTERS[nextIdx];
    this.sunDiscTargetY = SUN_HEIGHTS[nextIdx] ?? 3.4;
    const isNightStage = JOURNEY_CHAPTERS[nextIdx]?.id === 'projects-showcase';
    this.targetSunIntensity = isNightStage ? 0.92 : 1.55;
    this.targetHemiIntensity = isNightStage ? 0.42 : 0.65;
    this.targetRimIntensity = isNightStage ? 0.72 : 0.58;
    this.sunDiscTargetX = isNightStage ? 14.2 : 7.6;
    this.targetHaloOpacity = isNightStage ? 0.12 : 0.22;
    this.targetCharX = isNightStage ? 0.0 : -1.35;
    this.targetCharZ = isNightStage ? 3.65 : 1.35;
    this.targetCamZ = isNightStage ? 20.4 : 10.2;
    this.targetCamBaseY = isNightStage ? 5.65 : 3.1;
    this.targetLookY = isNightStage ? 2.1 : 1.55;
    this.targetCloudColor.set(isNightStage ? '#263a5c' : '#fffcf5');
    this.targetGrowth = nextIdx / (JOURNEY_CHAPTERS.length - 1);
    _targetSkyTop.set(ch.skyTop);
    _targetSkyBottom.set(ch.skyBottom);
    _targetFog.set(ch.fogColor);
    _targetSun.set(ch.sunColor);

    this.triggerJump();
    this.charAction = 'wave';
    this.actionTimer = 1.65;
    this.spawnBurst(
      new THREE.Vector3(
        this.traveler.group.position.x,
        1.35,
        this.traveler.group.position.z
      ),
      14
    );

    this.greetingCursor = 0;
    this.targetOrbitYaw = 0;
    this.charFacingTarget = 0.18;
    this.lastHotspotKey = '';
    const found = Array.from(this.discoveredByStage.get(nextIdx) ?? []);
    this.callbacks.onStageChange(ch, ch.greetings[0], found);
  }

  public triggerSpot(spotId: string) {
    const entry = this.storyGems.find(
      (g) => g.stageIdx === this.currentStageIdx && g.spot.id === spotId
    );
    if (!entry) return;

    const foundSet = this.discoveredByStage.get(this.currentStageIdx) ?? new Set();
    const wasNew = !foundSet.has(spotId);
    foundSet.add(spotId);
    this.discoveredByStage.set(this.currentStageIdx, foundSet);

    entry.gem.material = this.gemFoundMat;
    entry.ring.visible = false;
    entry.popTimer = 0.55;

    // Sparkle burst right out of the clicked 3D prop!
    entry.gem.getWorldPosition(_spotWorld);
    this.spawnBurst(_spotWorld, 14);

    // Turn character gently toward the discovered object!
    const dx = entry.spot.anchor[0] - this.traveler.group.position.x;
    const dz = entry.spot.anchor[2] - this.traveler.group.position.z;
    this.charFacingTarget = THREE.MathUtils.clamp(
      Math.atan2(dx, dz) * 0.52,
      -0.85,
      0.95
    );

    if (entry.spot.reaction === 'cheer') {
      this.charAction = 'cheer';
      this.actionTimer = 1.45;
      if (this.isGrounded) {
        this.playerVelY = 5.4;
        this.isGrounded = false;
      }
      this.callbacks.onJump();
    } else if (entry.spot.reaction === 'spin') {
      this.charAction = 'spin';
      this.actionTimer = 0.85;
      if (this.isGrounded) {
        this.playerVelY = 5.2;
        this.isGrounded = false;
      }
      this.callbacks.onJump();
    } else {
      this.charAction = 'wave';
      this.actionTimer = 1.75;
      this.callbacks.onWave();
    }

    const total = JOURNEY_CHAPTERS[this.currentStageIdx].storySpots.length;
    const justCompleted = wasNew && foundSet.size === total;
    if (justCompleted) {
      this.spawnBurst(
        new THREE.Vector3(
          this.traveler.group.position.x,
          1.7,
          this.traveler.group.position.z
        ),
        20
      );
    }

    this.lastHotspotKey = '';
    this.callbacks.onSpotDiscover(
      entry.spot,
      Array.from(foundSet),
      justCompleted
    );
    this.callbacks.onSpeech(entry.spot.beats[0] ?? '');
  }

  public triggerBeatPulse(reaction: 'wave' | 'cheer' | 'spin' = 'wave') {
    if (reaction === 'cheer') {
      this.charAction = 'cheer';
      this.actionTimer = 1.0;
      if (this.isGrounded) {
        this.playerVelY = 4.2;
        this.isGrounded = false;
      }
    } else if (reaction === 'spin') {
      this.charAction = 'spin';
      this.actionTimer = 0.7;
    } else {
      this.charAction = 'wave';
      this.actionTimer = 1.1;
    }
  }

  public triggerWave() {
    this.charAction = 'wave';
    this.actionTimer = 1.75;
    this.callbacks.onWave();
    const ch = JOURNEY_CHAPTERS[this.currentStageIdx];
    this.greetingCursor = (this.greetingCursor + 1) % ch.greetings.length;
    this.callbacks.onSpeech(ch.greetings[this.greetingCursor]);
  }

  public triggerJump() {
    if (this.isGrounded) {
      this.playerVelY = 6.2;
      this.isGrounded = false;
    }
    this.charAction = 'cheer';
    this.actionTimer = 1.1;
    this.callbacks.onJump();
  }

  public triggerCharacterInteraction() {
    this.interactionCounter++;
    const mod = this.interactionCounter % 3;
    const ch = JOURNEY_CHAPTERS[this.currentStageIdx];
    this.greetingCursor = (this.greetingCursor + 1) % ch.greetings.length;
    this.callbacks.onSpeech(ch.greetings[this.greetingCursor]);

    if (mod === 0) {
      this.charAction = 'wave';
      this.actionTimer = 1.8;
      this.callbacks.onWave();
    } else if (mod === 1) {
      this.charAction = 'spin';
      this.actionTimer = 0.85;
      if (this.isGrounded) {
        this.playerVelY = 5.8;
        this.isGrounded = false;
      }
      this.spawnBurst(
        new THREE.Vector3(
          this.traveler.group.position.x,
          1.5,
          this.traveler.group.position.z
        ),
        10
      );
      this.callbacks.onJump();
    } else {
      this.charAction = 'cheer';
      this.actionTimer = 1.35;
      if (this.isGrounded) {
        this.playerVelY = 5.2;
        this.isGrounded = false;
      }
      this.callbacks.onWave();
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, {
      passive: false,
    });
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.viewW = width;
    this.viewH = height;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerMove = (event: PointerEvent) => {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = THREE.MathUtils.clamp(
      ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1,
      -1,
      1
    );
    this.pointerNDC.y = THREE.MathUtils.clamp(
      -(((event.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1),
      -1,
      1
    );
    if (this.isDragging) {
      if (event.buttons === 0) {
        this.isDragging = false;
        return;
      }
      const dx = event.clientX - this.dragStartX;
      this.targetOrbitYaw = THREE.MathUtils.clamp(
        this.dragStartYaw + dx * 0.0055,
        -1.05,
        1.05
      );
    }
  };

  private handleKeyDown = (event: KeyboardEvent) => {
    if (
      event.code === 'ArrowDown' ||
      event.code === 'ArrowRight' ||
      event.code === 'KeyS'
    ) {
      event.preventDefault();
      if (this.currentStageIdx < JOURNEY_CHAPTERS.length - 1) {
        this.goToStage(this.currentStageIdx + 2);
      }
    } else if (
      event.code === 'ArrowUp' ||
      event.code === 'ArrowLeft' ||
      event.code === 'KeyW'
    ) {
      event.preventDefault();
      if (this.currentStageIdx > 0) {
        this.goToStage(this.currentStageIdx);
      }
    } else if (event.code === 'Space') {
      event.preventDefault();
      this.triggerJump();
    }
  };

  private handleWheel = (event: WheelEvent) => {
    event.preventDefault();
    const now = performance.now();
    if (now - this.lastWheelStep < 520 || Math.abs(event.deltaY) < 18) return;
    this.lastWheelStep = now;
    if (event.deltaY > 0 && this.currentStageIdx < JOURNEY_CHAPTERS.length - 1) {
      this.goToStage(this.currentStageIdx + 2);
    } else if (event.deltaY < 0 && this.currentStageIdx > 0) {
      this.goToStage(this.currentStageIdx);
    }
  };

  private handlePointerDown = (event: PointerEvent) => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
    this.isDragging = true;
    this.dragStartX = event.clientX;
    this.dragStartYaw = this.targetOrbitYaw;
  };

  private handlePointerUp = (event: PointerEvent) => {
    this.isDragging = false;
    const moveDist = Math.hypot(
      event.clientX - this.pointerDownPos.x,
      event.clientY - this.pointerDownPos.y
    );
    if (moveDist > 8) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // Check glowing 3D story beacons first!
    const stageHits = this.storyGems.filter(
      (g) => g.stageIdx === this.currentStageIdx
    );
    const hitMeshes = stageHits.map((g) => g.hitSphere);
    const gemHits = this.raycaster.intersectObjects(hitMeshes, false);
    if (gemHits.length > 0) {
      const hit = stageHits.find((g) => g.hitSphere === gemHits[0].object);
      if (hit) {
        this.triggerSpot(hit.spot.id);
        return;
      }
    }

    const charHits = this.raycaster.intersectObject(this.traveler.hitProxy, false);
    if (charHits.length > 0) {
      this.triggerCharacterInteraction();
      return;
    }

    const activeDiorama = this.dioramas[this.currentStageIdx];
    const lmHits = this.raycaster.intersectObject(activeDiorama.hitProxy, false);
    if (lmHits.length > 0) {
      this.triggerCharacterInteraction();
    }
  };

  private handleContextLost = (event: Event) => {
    event.preventDefault();
    this.callbacks.onWebGLContextLost?.();
  };

  private handleContextRestored = () => {
    this.callbacks.onWebGLContextRestored?.();
  };

  private startLoop() {
    this.clock.start();
    const afterDraw = (cb: () => void) => {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush?.();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();

      this.update(dt, elapsed);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private update(dt: number, elapsed: number) {
    // 1. Crossfade sky, fog, and sun temperature smoothly per stage
    const colorRate = 1 - Math.exp(-3.4 * dt);
    _skyTop.lerp(_targetSkyTop, colorRate);
    _skyBottom.lerp(_targetSkyBottom, colorRate);
    _fogCol.lerp(_targetFog, colorRate);
    _sunCol.lerp(_targetSun, colorRate);
    this.dynamicSky.update(_skyTop, _skyBottom);
    this.fog.color.copy(_fogCol);
    this.sunLight.color.copy(_sunCol);
    this.sunDiscMat.color.copy(_sunCol);
    this.sunHaloMat.color.copy(_sunCol);
    this.sunLight.intensity = THREE.MathUtils.damp(
      this.sunLight.intensity,
      this.targetSunIntensity,
      3.2,
      dt
    );
    this.hemiLight.intensity = THREE.MathUtils.damp(
      this.hemiLight.intensity,
      this.targetHemiIntensity,
      3.2,
      dt
    );
    this.rimLight.intensity = THREE.MathUtils.damp(
      this.rimLight.intensity,
      this.targetRimIntensity,
      3.2,
      dt
    );
    this.sunDisc.position.y = THREE.MathUtils.damp(
      this.sunDisc.position.y,
      this.sunDiscTargetY,
      2.6,
      dt
    );
    this.sunDisc.position.x = THREE.MathUtils.damp(
      this.sunDisc.position.x,
      this.sunDiscTargetX,
      2.6,
      dt
    );
    this.sunHaloMat.opacity = THREE.MathUtils.damp(
      this.sunHaloMat.opacity,
      this.targetHaloOpacity,
      2.6,
      dt
    );
    for (const cMat of this.cloudMaterials) {
      cMat.color.lerp(this.targetCloudColor, colorRate);
    }

    // 2. Smooth spring pop + subtle turn-in for active miniature diorama
    const activeDiorama = this.dioramas[this.currentStageIdx];
    if (this.stagePopProgress < 1) {
      this.stagePopProgress = Math.min(1, this.stagePopProgress + dt * 2.1);
      const ease = 1 - Math.pow(1 - this.stagePopProgress, 3);
      activeDiorama.group.position.y = THREE.MathUtils.lerp(-2.2, 0, ease);
      activeDiorama.group.rotation.y = THREE.MathUtils.lerp(0.32, 0, ease);
      activeDiorama.group.scale.setScalar(THREE.MathUtils.lerp(0.84, 1.0, ease));
    } else {
      activeDiorama.group.position.y = Math.sin(elapsed * 0.9) * 0.08;
    }

    // Keep character anchored smoothly onto the floating miniature stage & wide aisle!
    // On portrait screens, center the character instead of clipping the left-edge stage offset.
    const portraitFactor = THREE.MathUtils.clamp(
      (1.05 - this.camera.aspect) / 0.55,
      0,
      1
    );
    const effectiveCharX =
      this.targetCharX * (1 - portraitFactor * 0.88);
    const lookX = THREE.MathUtils.lerp(0.08, effectiveCharX, portraitFactor);
    const stageFloatY = activeDiorama.group.position.y;
    this.traveler.group.position.x = THREE.MathUtils.damp(
      this.traveler.group.position.x,
      effectiveCharX,
      4.5,
      dt
    );
    this.traveler.group.position.z = THREE.MathUtils.damp(
      this.traveler.group.position.z,
      this.targetCharZ,
      4.5,
      dt
    );
    this.traveler.group.position.y = stageFloatY + 0.04;

    // 3. Smoothly grow character from little child -> today right before the viewer's eyes
    this.currentGrowth = THREE.MathUtils.damp(
      this.currentGrowth,
      this.targetGrowth,
      4.5,
      dt
    );
    this.traveler.applyGrowth(this.currentGrowth);

    // 4. Jump physics
    if (!this.isGrounded || this.playerY > 0) {
      this.playerVelY -= 17 * dt;
      this.playerY += this.playerVelY * dt;
      if (this.playerY <= 0) {
        this.playerY = 0;
        this.playerVelY = 0;
        this.isGrounded = true;
      }
    }

    // 5. Character interactive poses
    if (this.actionTimer > 0) {
      this.actionTimer -= dt;
      if (this.actionTimer <= 0) {
        this.charAction = 'idle';
      }
    }

    if (this.charAction === 'wave') {
      this.traveler.rightArm.rotation.z = THREE.MathUtils.damp(
        this.traveler.rightArm.rotation.z,
        2.62 + Math.sin(elapsed * 13) * 0.3,
        14,
        dt
      );
      this.traveler.rightArm.rotation.x = THREE.MathUtils.damp(
        this.traveler.rightArm.rotation.x,
        -0.35,
        12,
        dt
      );
      this.traveler.leftArm.rotation.z = THREE.MathUtils.damp(
        this.traveler.leftArm.rotation.z,
        -0.2,
        10,
        dt
      );
      this.traveler.body.position.y =
        Math.abs(Math.sin(elapsed * 5.2)) * 0.08 + this.playerY;
      this.spinAngle = THREE.MathUtils.damp(this.spinAngle, 0, 10, dt);
    } else if (this.charAction === 'cheer') {
      this.traveler.rightArm.rotation.z = THREE.MathUtils.damp(
        this.traveler.rightArm.rotation.z,
        2.5 + Math.sin(elapsed * 12) * 0.14,
        14,
        dt
      );
      this.traveler.leftArm.rotation.z = THREE.MathUtils.damp(
        this.traveler.leftArm.rotation.z,
        -2.5 - Math.sin(elapsed * 12) * 0.14,
        14,
        dt
      );
      this.traveler.body.position.y = this.playerY + 0.05;
      this.spinAngle = THREE.MathUtils.damp(this.spinAngle, 0, 10, dt);
    } else if (this.charAction === 'spin') {
      this.spinAngle += dt * 7.8;
      this.traveler.rightArm.rotation.z = THREE.MathUtils.damp(
        this.traveler.rightArm.rotation.z,
        1.5,
        12,
        dt
      );
      this.traveler.leftArm.rotation.z = THREE.MathUtils.damp(
        this.traveler.leftArm.rotation.z,
        -1.5,
        12,
        dt
      );
      this.traveler.body.position.y = this.playerY;
    } else {
      this.traveler.rightArm.rotation.z = THREE.MathUtils.damp(
        this.traveler.rightArm.rotation.z,
        0.16 + Math.sin(elapsed * 2.2) * 0.06,
        8,
        dt
      );
      this.traveler.rightArm.rotation.x = THREE.MathUtils.damp(
        this.traveler.rightArm.rotation.x,
        0,
        8,
        dt
      );
      this.traveler.leftArm.rotation.z = THREE.MathUtils.damp(
        this.traveler.leftArm.rotation.z,
        -0.16 - Math.sin(elapsed * 2.2) * 0.06,
        8,
        dt
      );
      this.traveler.body.position.y = Math.sin(elapsed * 2.5) * 0.05 + this.playerY;
      this.spinAngle = THREE.MathUtils.damp(this.spinAngle, 0, 10, dt);
    }
    this.traveler.updateAnimation(dt, elapsed, this.charAction, this.playerY);

    // Smoothly orbit the entire miniature stage when dragging!
    this.orbitYaw = THREE.MathUtils.damp(
      this.orbitYaw,
      this.targetOrbitYaw,
      6.0,
      dt
    );
    this.worldStage.rotation.y = this.orbitYaw;

    this.charFacingCurrent = THREE.MathUtils.damp(
      this.charFacingCurrent,
      this.charFacingTarget,
      6.5,
      dt
    );
    this.traveler.group.rotation.y = this.spinAngle + this.charFacingCurrent;
    const shadowScale = THREE.MathUtils.clamp(
      THREE.MathUtils.lerp(0.85, 1.25, this.currentGrowth) - this.playerY * 0.15,
      0.45,
      1.3
    );
    this.traveler.shadow.scale.setScalar(shadowScale);

    // 6. Head tracking toward audience cursor
    const targetHeadYaw = THREE.MathUtils.clamp(this.pointerNDC.x * 0.42, -0.45, 0.45);
    const targetHeadPitch = THREE.MathUtils.clamp(-this.pointerNDC.y * 0.22, -0.24, 0.24);
    this.headYaw = THREE.MathUtils.damp(this.headYaw, targetHeadYaw, 7.5, dt);
    this.headPitch = THREE.MathUtils.damp(this.headPitch, targetHeadPitch, 7.5, dt);
    this.traveler.headGroup.rotation.y = this.headYaw;
    this.traveler.headGroup.rotation.x = this.headPitch;

    // 7. Periodic eye blinking
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkAmount = 1;
      this.blinkTimer = 2.6 + Math.random() * 2.4;
    } else if (this.blinkAmount > 0) {
      this.blinkAmount = Math.max(0, this.blinkAmount - dt * 8.5);
    }
    const eyeScaleY = 1 - Math.sin(this.blinkAmount * Math.PI) * 0.88;
    this.traveler.leftEye.scale.y = Math.max(0.12, eyeScaleY);
    this.traveler.rightEye.scale.y = Math.max(0.12, eyeScaleY);

    // Joyful eyebrow lift during interactive actions
    const browTargetY =
      this.charAction === 'wave' ||
      this.charAction === 'cheer' ||
      this.charAction === 'spin'
        ? 0.468
        : 0.435;
    this.traveler.leftBrow.position.y = THREE.MathUtils.damp(
      this.traveler.leftBrow.position.y,
      browTargetY,
      12,
      dt
    );
    this.traveler.rightBrow.position.y = THREE.MathUtils.damp(
      this.traveler.rightBrow.position.y,
      browTargetY,
      12,
      dt
    );

    // 8. Animate active diorama props (pinwheel, plane, keycap, sculpture, campfire, smoke/steam)
    for (const part of activeDiorama.animatedParts) {
      if (part.kind === 'spinZ') part.obj.rotation.z += dt * part.speed;
      else if (part.kind === 'spinY') part.obj.rotation.y += dt * part.speed;
      else if (part.kind === 'orbit') {
        part.obj.rotation.y = elapsed * part.speed + part.phase;
        part.obj.position.y =
          part.baseY + Math.sin(elapsed * 2 + part.phase) * 0.16;
      } else if (part.kind === 'bob') {
        part.obj.position.y =
          part.baseY + Math.sin(elapsed * part.speed + part.phase) * 0.14;
      } else if (part.kind === 'pulse') {
        const s = 0.9 + Math.sin(elapsed * part.speed) * 0.15;
        part.obj.scale.set(s, 0.92 + Math.cos(elapsed * 7) * 0.2, s);
      } else if (part.kind === 'rise') {
        const cycle = (elapsed * part.speed + part.phase * 0.35) % 1;
        part.obj.position.y = part.baseY + cycle * 0.85;
        const puffScale = Math.max(0.01, Math.sin(cycle * Math.PI) * 1.18);
        part.obj.scale.setScalar(puffScale);
      } else if (part.kind === 'shuttle') {
        part.obj.position.x = Math.sin(elapsed * part.speed + part.phase) * 0.42;
      }
    }

    // 8b. Warm practical diorama point lights (desk lamp & flickering campfire)
    for (const wl of activeDiorama.warmLights) {
      if (wl.flicker) {
        const wave =
          Math.sin(elapsed * 9.5) * 0.18 + Math.sin(elapsed * 15.2) * 0.1;
        wl.light.intensity = Math.max(0.6, wl.baseIntensity + wave);
      }
    }

    // 9. Drift clouds & glowing ambient motes
    for (const cloud of this.clouds) {
      cloud.position.x =
        cloud.userData.baseX + Math.sin(elapsed * 0.12 * cloud.userData.speed) * 3.8;
    }
    for (const mote of this.ambientMotes) {
      mote.rotation.y = elapsed * 1.4 + mote.userData.phase;
      mote.position.y =
        mote.userData.baseY + Math.sin(elapsed * 1.6 + mote.userData.phase) * 0.35;
    }

    // 10. Sparkle bursts
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= 9.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      const ratio = 1 - p.life / p.maxLife;
      p.mesh.scale.setScalar(ratio);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
    }

    // 11. Subtle inviting parallax around the hero diorama (wider framing on Stage 7!)
    this.camera.position.x = THREE.MathUtils.damp(
      this.camera.position.x,
      lookX + this.pointerNDC.x * 0.65 * (1 - portraitFactor * 0.5),
      3.5,
      dt
    );
    this.camera.position.y = THREE.MathUtils.damp(
      this.camera.position.y,
      this.targetCamBaseY + this.pointerNDC.y * 0.32,
      3.5,
      dt
    );
    this.camera.position.z = THREE.MathUtils.damp(
      this.camera.position.z,
      this.targetCamZ * (1 + portraitFactor * 0.3),
      3.5,
      dt
    );
    this.camera.lookAt(lookX, this.targetLookY, -0.45);

    // 11b. Animate & project active stage 3D story beacons into interactive screen pins
    const activeGems = this.storyGemsByStage.get(this.currentStageIdx) ?? [];
    const foundSet = this.discoveredByStage.get(this.currentStageIdx) ?? new Set();
    const projectedSpots: HotspotScreenPos[] = [];
    for (let i = 0; i < activeGems.length; i++) {
      const entry = activeGems[i];
      entry.gem.rotation.y = elapsed * 2.2 + i * 1.4;
      const bob = Math.sin(elapsed * 2.8 + i * 1.7) * 0.08;
      entry.gem.position.y = entry.baseY + bob;
      entry.ring.position.y = entry.baseY - 0.16;
      const ringPulse = 0.88 + Math.sin(elapsed * 3.5 + i) * 0.18;
      entry.ring.scale.setScalar(ringPulse);

      if (entry.popTimer > 0) {
        entry.popTimer = Math.max(0, entry.popTimer - dt);
        const popScale = 1 + Math.sin((entry.popTimer / 0.55) * Math.PI) * 0.85;
        entry.gem.scale.setScalar(popScale);
      } else {
        entry.gem.scale.setScalar(1);
      }

      // Project from fixed baseY so idle gem bobbing stays in WebGL without churning React DOM pins
      _spotWorld.set(
        entry.gem.position.x,
        entry.baseY + 0.34,
        entry.gem.position.z
      );
      if (entry.gem.parent) {
        entry.gem.parent.localToWorld(_spotWorld);
      }
      _spotWorld.project(this.camera);
      projectedSpots.push({
        id: entry.spot.id,
        label: entry.spot.label,
        x: ((_spotWorld.x + 1) / 2) * this.viewW,
        y: ((-_spotWorld.y + 1) / 2) * this.viewH,
        visible: _spotWorld.z < 1,
        discovered: foundSet.has(entry.spot.id),
      });
    }
    const spotKey = projectedSpots
      .map(
        (s) =>
          `${s.id}:${Math.round(s.x / 2)}:${Math.round(s.y / 2)}:${s.discovered ? 1 : 0}`
      )
      .join('|');
    if (spotKey !== this.lastHotspotKey) {
      this.lastHotspotKey = spotKey;
      this.callbacks.onHotspotsPos(projectedSpots);
    }

    // 12. Project head position (accounting for stage orbit!) to 2D screen coords
    this.traveler.headAnchor.getWorldPosition(_headWorld);
    _headWorld.project(this.camera);
    const sx = ((_headWorld.x + 1) / 2) * this.viewW;
    const sy = ((-_headWorld.y + 1) / 2) * this.viewH;
    if (Math.abs(sx - this.lastHeadX) > 1.5 || Math.abs(sy - this.lastHeadY) > 1.5) {
      this.lastHeadX = sx;
      this.lastHeadY = sy;
      this.callbacks.onHeadScreenPos(sx, sy, _headWorld.z < 1);
    }
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener(
      'pointerdown',
      this.handlePointerDown
    );
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    disposeSceneResources(this.scene);
    this.traveler.dispose();
    this.particleGeo.dispose();
    this.particleMat.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
