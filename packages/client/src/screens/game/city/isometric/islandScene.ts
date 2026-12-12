import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CITIES, COASTLINE, ISLAND, LAKE, RIVERS, ROADS, roadPoints, type MapPoint } from '@muchomoney/core';
import { coastalWater, escarpment, meadowTexture, worldPoint } from './landscape';
import { routePaint } from './routePaint';
import { Scenery, onLand } from './scenery';
import { placeIslandLabel, placeParcelLabel, type LabelRect } from './labelLayout';
import { islandPickMeshes, visibleIslandPickMeshes } from './picking';
import { ISLAND_MARKER_COLORS } from './markers';
import { ISOMETRIC_KM_PER_UNIT, pointAlongRoute, scenerySeed, type IslandModel, type IslandRoute } from './isometricModel';

const UNIT = ISOMETRIC_KM_PER_UNIT;
const PALETTE = { water: '#40b8c5', road: '#677584', curb: '#fff2ca', roof: '#c87952', wall: '#f1dec1',
  leaf: '#398459', cream: '#fff8d9' };
const modifiedGesture = (event: MouseEvent) => event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
let libraryPromise: Promise<THREE.Group> | null = null;
function loadLibrary(): Promise<THREE.Group> {
  libraryPromise ??= new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}isometric/library.glb`).then(gltf => gltf.scene).catch(error => {
    libraryPromise = null;
    throw error;
  });
  return libraryPromise;
}

interface Actor { object: THREE.Object3D; route: IslandRoute; phase: number; speed: number }
export interface SceneCallbacks {
  selected: (cellId: string) => void;
  inspect: (cellId: string | null) => void;
  doubleClick: (cellId: string) => void;
  assets: (status: 'loading' | 'ready' | 'failed') => void;
  lost: () => void;
}
export interface IslandSceneState {
  model: IslandModel;
  selectedId: string | null;
  referenceId: string | null;
  colors: ReadonlyMap<string, string>;
  economicLayer: boolean;
  frozen: boolean;
  grid: boolean;
  hideRivals: boolean;
  supplyRoutes?: boolean;
}

/** One owned renderer per mounted board. Reuses the static island and a compact, material-merged Blender kit. */
export class IslandScene {
  readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-8, 8, 6, -6, .1, 150);
  private readonly controls: OrbitControls;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly staticWorld = new THREE.Group();
  private readonly dynamic = new THREE.Group();
  private readonly pickables = new THREE.Group();
  private pickMeshes: THREE.Mesh[] = [];
  private readonly routeGroup = new THREE.Group();
  private readonly overlay = new THREE.Group();
  private readonly ghost = new THREE.Group();
  private readonly generatedGeometries = new Set<THREE.BufferGeometry>();
  private readonly generatedMaterials = new Set<THREE.Material>();
  private readonly generatedTextures = new Set<THREE.Texture>();
  private readonly materials = new Map<string, THREE.MeshStandardMaterial>();
  private readonly templates = new Map<string, THREE.Group>();
  private readonly boxes = new THREE.BoxGeometry(1, 1, 1);
  private readonly cylinders = new THREE.CylinderGeometry(1, 1, 1, 12);
  private readonly cones = new THREE.ConeGeometry(1, 1, 6);
  private readonly cellPlane = new THREE.PlaneGeometry(.985, .985);
  private readonly selection: THREE.LineLoop;
  private readonly inspection: THREE.LineLoop;
  private readonly reference: THREE.LineLoop;
  private readonly observer: ResizeObserver;
  private readonly visibility: IntersectionObserver | null;
  private readonly canvas: HTMLCanvasElement;
  private readonly callbacks: SceneCallbacks;
  private readonly label: HTMLElement;
  private state: IslandSceneState | null = null;
  private actors: Actor[] = [];
  private pedestrians: Actor[] = [];
  private ambient: Actor[] = [];
  private tide = { value: 0 };
  private overview = false;
  private renderingCamera = false;
  private lastDraw = 0;
  private hovered: string | null = null;
  private disposed = false;
  private contextLost = false;
  private inView = true;
  private needsRender = true;
  private frame = 0;
  private lastTime = 0;
  private clock = 0;
  private modelKey = '';
  private routesKey = '';
  private coloredKey = '';
  private initialized = false;
  private kitLoaded = false;
  private ghostKey = '';
  private readonly activePointers = new Set<number>();
  private pointerStart: { id: number; x: number; y: number } | null = null;
  private width = 1;
  private height = 1;
  private viewSpan = 12;
  private rotation = Math.PI / 4;
  private readonly events: Array<[EventTarget, string, EventListener]> = [];

  constructor(canvas: HTMLCanvasElement, label: HTMLElement, callbacks: SceneCallbacks, private readonly cityLabels?: HTMLElement) {
    this.canvas = canvas; this.callbacks = callbacks; this.label = label;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.shadowMap.enabled = true;
    // Moving actors are illustrative. Bake only scenery and built sites, once per model change.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene.background = new THREE.Color('#267d9e');
    this.scene.add(new THREE.HemisphereLight('#fff8e9', '#acc6de', 1.53));
    const sun = new THREE.DirectionalLight('#fff4da', 2.15);
    sun.position.set(-11, 16, 5); sun.castShadow = true;
    const resolution = this.canvas.parentElement!.getBoundingClientRect().width < 500 ? 1024 : 2048;
    sun.shadow.mapSize.set(resolution, resolution);
    sun.shadow.camera.left = -15; sun.shadow.camera.right = 15;
    sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -16;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 55;
    sun.shadow.normalBias = .008; sun.shadow.bias = -.00015;
    this.scene.add(sun);
    this.scene.add(this.staticWorld, this.dynamic, this.pickables, this.overlay, this.routeGroup, this.ghost);
    this.generatedGeometries.add(this.boxes); this.generatedGeometries.add(this.cylinders);
    this.generatedGeometries.add(this.cones); this.generatedGeometries.add(this.cellPlane);
    this.selection = this.outline(ISLAND_MARKER_COLORS.selected, .98, .09);
    this.inspection = this.outline(ISLAND_MARKER_COLORS.hover, .89, .10);
    this.reference = this.outline(ISLAND_MARKER_COLORS.reference, .97, .105);
    this.scene.add(this.selection, this.inspection, this.reference);
    this.selection.visible = this.inspection.visible = this.reference.visible = false;
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableRotate = false;
    this.controls.enableDamping = false;
    this.controls.screenSpacePanning = false;
    this.controls.zoomSpeed = .7;
    this.controls.minZoom = .55; this.controls.maxZoom = 7.5;
    this.controls.zoomToCursor = true;
    this.raycaster.layers.enable(1);
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
    this.controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };
    this.controls.addEventListener('change', () => {
      if (!this.renderingCamera) this.overview = false;
      this.needsRender = true;
    });
    this.buildIsland();
    this.setCamera(new THREE.Vector3(), this.viewSpan);
    this.on(canvas, 'pointerdown', event => {
      const e = event as PointerEvent;
      this.activePointers.add(e.pointerId);
      // OrbitControls still owns every gesture. Only a single primary contact may become a click.
      this.pointerStart = this.activePointers.size === 1 && e.isPrimary && e.button === 0 && e.buttons === 1 && !modifiedGesture(e)
        ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
    });
    this.on(canvas, 'pointerup', event => {
      const e = event as PointerEvent, start = this.pointerStart;
      this.activePointers.delete(e.pointerId);
      if (!start || start.id !== e.pointerId) return;
      this.pointerStart = null;
      if (this.activePointers.size || !e.isPrimary || e.button !== 0 || modifiedGesture(e)
        || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5) return;
      const id = this.hit(e.clientX, e.clientY);
      if (id) callbacks.selected(id);
    });
    this.on(canvas, 'pointermove', event => {
      const e = event as PointerEvent, start = this.pointerStart;
      // Once panning (or chording buttons), returning to the starting point cannot restore a click.
      if (start?.id === e.pointerId && (e.buttons !== 1 || modifiedGesture(e)
        || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 5)) this.pointerStart = null;
      if (e.buttons) return;
      this.inspect(this.hit(e.clientX, e.clientY));
    });
    this.on(canvas, 'pointerleave', () => this.inspect(null));
    const cancelPointer = (event: Event) => {
      const id = (event as PointerEvent).pointerId, active = this.activePointers.delete(id);
      if (this.pointerStart?.id === id) this.pointerStart = null;
      // The usual capture release follows pointerup; it must not erase an ordinary completed hover.
      if (active || event.type === 'pointercancel') this.inspect(null);
    };
    this.on(canvas, 'pointercancel', cancelPointer);
    this.on(canvas, 'lostpointercapture', cancelPointer);
    this.on(canvas, 'dblclick', event => {
      const e = event as MouseEvent;
      if (e.button !== 0 || modifiedGesture(e)) return;
      const id = this.hit(e.clientX, e.clientY);
      if (id) callbacks.doubleClick(id);
    });
    this.on(canvas, 'contextmenu', event => event.preventDefault());
    this.on(canvas, 'webglcontextlost', event => { event.preventDefault(); this.contextLost = true; callbacks.lost(); });
    this.on(document, 'visibilitychange', () => { this.lastTime = 0; this.needsRender = true; });
    this.observer = new ResizeObserver(() => this.resize()); this.observer.observe(canvas.parentElement!);
    this.visibility = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(entries => {
      this.inView = entries[0]?.isIntersecting ?? true; this.lastTime = 0; this.needsRender = true;
    });
    this.visibility?.observe(canvas);
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
    callbacks.assets('loading');
    void this.loadKit();
  }

  private on(target: EventTarget, name: string, listener: EventListener) {
    target.addEventListener(name, listener); this.events.push([target, name, listener]);
  }
  private mat(color: string, metalness = 0, roughness = .83): THREE.MeshStandardMaterial {
    const key = `${color}:${metalness}:${roughness}`;
    let material = this.materials.get(key);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color, metalness, roughness });
      this.materials.set(key, material); this.generatedMaterials.add(material);
    }
    return material;
  }
  private box(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color: string) {
    const mesh = new THREE.Mesh(this.boxes, this.mat(color));
    mesh.position.set(x, y + h / 2, z); mesh.scale.set(w, h, d); mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh); return mesh;
  }
  private outline(color: string, side: number, height: number) {
    const r = side / 2;
    const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-r, height, -r), new THREE.Vector3(r, height, -r), new THREE.Vector3(r, height, r), new THREE.Vector3(-r, height, r)]);
    const material = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1, depthTest: false });
    this.generatedGeometries.add(geometry); this.generatedMaterials.add(material);
    const line = new THREE.LineLoop(geometry, material); line.renderOrder = 10;
    // The usual 1 px WebGL line vanishes at island scale. A thin backed rim remains visible over roofs.
    const addRim = (width: number, tint: string, order: number) => {
      const strip = new THREE.MeshBasicMaterial({ color: tint, transparent: true, depthTest: false, depthWrite: false });
      this.generatedMaterials.add(strip);
      for (const sign of [-1, 1]) for (const horizontal of [true, false]) {
        const part = new THREE.Mesh(this.boxes, strip);
        part.position.set(horizontal ? 0 : r * sign, height, horizontal ? r * sign : 0);
        part.scale.set(horizontal ? side + width : width, .004, horizontal ? width : side + width);
        part.renderOrder = order; line.add(part);
      }
    };
    addRim(.061, '#fff8db', 8); addRim(.036, color, 9); return line;
  }
  private shape(points: readonly MapPoint[]) {
    const shape = new THREE.Shape();
    points.forEach((p, i) => { const v = worldPoint(p); if (i) shape.lineTo(v.x, -v.z); else shape.moveTo(v.x, -v.z); });
    shape.closePath(); return shape;
  }
  private land(points: readonly MapPoint[], lake = false) {
    const shape = this.shape(points);
    if (lake) { const hole = this.shape([...LAKE].reverse()); shape.holes.push(hole); }
    const geometry = new THREE.ShapeGeometry(shape);
    geometry.rotateX(-Math.PI / 2); geometry.translate(0, .025, 0);
    const texture = meadowTexture();
    this.generatedTextures.add(texture);
    const green = new THREE.MeshStandardMaterial({ map: texture });
    this.generatedMaterials.add(green); this.generatedGeometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, green); mesh.receiveShadow = true; this.staticWorld.add(mesh);
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide });
    this.generatedMaterials.add(material);
    const cliff = (outline: readonly MapPoint[], inward = false) => {
      const wall = escarpment(outline, inward);
      this.generatedGeometries.add(wall); this.staticWorld.add(new THREE.Mesh(wall, material));
    };
    cliff(points);
    if (lake) cliff(LAKE, true);
  }
  private line(points: readonly MapPoint[], color: string, height: number, dashed = false, parent: THREE.Object3D = this.staticWorld) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points.map(p => worldPoint(p, height)));
    const material = dashed ? new THREE.LineDashedMaterial({ color, dashSize: .1, gapSize: .1, transparent: true, opacity: .85 })
      : new THREE.LineBasicMaterial({ color, transparent: true, opacity: .8 });
    this.generatedGeometries.add(geometry); this.generatedMaterials.add(material);
    const line = new THREE.Line(geometry, material); if (dashed) line.computeLineDistances();
    parent.add(line); return line;
  }
  private ribbon(points: readonly MapPoint[], width: number, color: string, height: number, parent: THREE.Object3D = this.staticWorld) {
    if (points.length < 2) return;
    const positions: number[] = [];
    for (let i = 1; i < points.length; i++) {
      const a = worldPoint(points[i - 1], height), b = worldPoint(points[i], height), v = b.clone().sub(a);
      if (v.lengthSq() === 0) continue;
      const side = new THREE.Vector3(-v.z, 0, v.x).normalize().multiplyScalar(width / 2);
      const aa = a.clone().add(side), ab = a.clone().sub(side), ba = b.clone().add(side), bb = b.clone().sub(side);
      for (const p of [aa, ba, ab, ab, ba, bb]) positions.push(p.x, p.y, p.z);
    }
    const geometry = new THREE.BufferGeometry(); geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.computeVertexNormals();
    this.generatedGeometries.add(geometry);
    const mesh = new THREE.Mesh(geometry, this.mat(color)); mesh.receiveShadow = true; parent.add(mesh); return mesh;
  }
  private buildIsland() {
    const { sea, shore, time } = coastalWater();
    this.generatedGeometries.add(sea.geometry); this.generatedMaterials.add(sea.material);
    this.generatedTextures.add(shore); this.staticWorld.add(sea); this.tide = time;
    this.land(COASTLINE, true); this.land(ISLAND);
    for (const river of RIVERS) {
      this.ribbon(river, .21, '#d7c58c', .031);
      this.ribbon(river, .16, PALETTE.water, .035);
    }
    for (const road of ROADS) {
      const points = roadPoints(road);
      if (road.kind === 'sea') { this.line(points, '#dbe9cb', -.29, true); continue; }
      const width = road.kind === 'highway' ? .13 : road.kind === 'mountain' ? .065 : .085;
      this.ribbon(points, width + .05, PALETTE.curb, .038);
      this.ribbon(points, width, PALETTE.road, .043);
      if (road.kind !== 'mountain') this.line(points, '#e7e6c8', .049, true);
    }
    // All non-interactive road segments of a material can share a single draw call.
    const roads = new Map<THREE.Material, THREE.Mesh[]>();
    for (const mesh of this.staticWorld.children) {
      if (!(mesh instanceof THREE.Mesh) || !mesh.geometry.attributes.position || mesh.geometry.attributes.uv || mesh.geometry.attributes.color) continue;
      const parts = roads.get(mesh.material) ?? []; parts.push(mesh); roads.set(mesh.material, parts);
    }
    for (const [material, parts] of roads) {
      if (parts.length < 2) continue;
      const merged = mergeGeometries(parts.map(mesh => mesh.geometry));
      if (!merged) continue;
      for (const mesh of parts) {
        this.staticWorld.remove(mesh); this.generatedGeometries.delete(mesh.geometry); mesh.geometry.dispose();
      }
      this.generatedGeometries.add(merged);
      const strip = new THREE.Mesh(merged, material); strip.receiveShadow = true; this.staticWorld.add(strip);
    }
  }

  private async loadKit() {
    try {
      const library = await loadLibrary();
      if (this.disposed) return;
      library.updateMatrixWorld(true);
      library.traverse(node => {
        if (!node.name.startsWith('asset_')) return;
        const inverse = node.matrixWorld.clone().invert();
        const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
        node.traverse(child => {
          if (!(child instanceof THREE.Mesh) || child instanceof THREE.SkinnedMesh) return;
          const materials = Array.isArray(child.material) ? child.material : [child.material];
          // glTF exports a mesh primitive per material. Keep unusual multi-material exports intact.
          if (materials.length !== 1) return;
          let geometry = child.geometry.clone();
          geometry.applyMatrix4(inverse.clone().multiply(child.matrixWorld));
          if (geometry.index) { const original = geometry; geometry = geometry.toNonIndexed(); original.dispose(); }
          for (const attribute of Object.keys(geometry.attributes)) if (!['position', 'normal', 'color'].includes(attribute)) geometry.deleteAttribute(attribute);
          // The Blender palette is carried by COLOR_0. Keep it through material batching.
          if (!geometry.attributes.color) geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(geometry.attributes.position.count * 3).fill(1), 3));
          if (!geometry.attributes.normal) geometry.computeVertexNormals();
          const list = byMaterial.get(materials[0]) ?? []; list.push(geometry); byMaterial.set(materials[0], list);
        });
        if (!byMaterial.size) return;
        const group = new THREE.Group(); group.name = node.name;
        for (const [sourceMaterial, geometries] of byMaterial) {
          const merged = mergeGeometries(geometries, false);
          geometries.forEach(geometry => geometry.dispose());
          if (!merged) continue;
          this.generatedGeometries.add(merged);
          const material = sourceMaterial.clone(); this.generatedMaterials.add(material);
          if (material instanceof THREE.MeshStandardMaterial) { material.roughness = Math.max(.4, material.roughness); }
          const mesh = new THREE.Mesh(merged, material); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
        }
        this.templates.set(node.name, group);
      });
      this.kitLoaded = this.templates.size > 0;
      this.modelKey = ''; this.routesKey = ''; this.ghostKey = '';
      if (this.state) this.update(this.state);
      this.callbacks.assets(this.kitLoaded ? 'ready' : 'failed');
    } catch {
      if (!this.disposed) this.callbacks.assets('failed');
    }
  }
  private asset(name: string, color?: string): THREE.Group {
    const template = this.templates.get(`asset_${name}`);
    if (!template) return this.fallbackAsset(name, color);
    const clone = template.clone(true);
    clone.traverse(child => {
      if (!(child instanceof THREE.Mesh)) return;
      child.castShadow = child.receiveShadow = true;
      const material = child.material;
      if (color && !Array.isArray(material) && material.name.startsWith('company_accent')) child.material = this.mat(color, .08, .6);
    });
    return clone;
  }
  private fallbackAsset(name: string, color = PALETTE.roof): THREE.Group {
    const group = new THREE.Group();
    if (name === 'tree') {
      this.box(group, 0, 0, 0, .06, .3, .06, '#847054');
      const crown = new THREE.Mesh(this.cones, this.mat(PALETTE.leaf)); crown.position.y = .37; crown.scale.set(.18, .5, .18); crown.castShadow = true; group.add(crown);
    } else if (name === 'person') {
      this.box(group, 0, 0, 0, .035, .075, .025, color); this.box(group, 0, .075, 0, .03, .025, .03, PALETTE.wall);
    } else if (name === 'truck') {
      this.box(group, 0, .025, -.035, .10, .09, .19, PALETTE.cream); this.box(group, 0, .025, .09, .1, .07, .07, color);
      this.box(group, 0, .045, .13, .078, .035, .004, '#3b666b');
    } else if (name === 'boat') {
      this.box(group, 0, -.04, 0, .22, .12, .55, color); this.box(group, 0, .08, -.15, .16, .14, .18, PALETTE.wall);
    } else if (name === 'construction') {
      for (const x of [-.3, .3]) for (const z of [-.25, .25]) this.box(group, x, 0, z, .025, .5, .025, '#d3a54e');
      this.box(group, 0, .49, -.25, .64, .02, .025, '#d3a54e'); this.box(group, 0, .49, .25, .64, .02, .025, '#d3a54e');
      this.box(group, .35, 0, .3, .04, 1, .04, '#caa541'); this.box(group, .12, .97, .3, .65, .035, .035, '#caa541');
    } else if (name.startsWith('extension')) {
      this.box(group, 0, 0, 0, .26, .28, .6, PALETTE.wall); this.box(group, 0, .28, 0, .3, .035, .64, color);
    } else {
      const small = name === 'house';
      this.box(group, 0, 0, 0, small ? .5 : .64, small ? .4 : .32, .52, PALETTE.wall);
      this.box(group, 0, small ? .4 : .32, 0, small ? .56 : .7, .05, .6, color);
      for (const x of [-.2, -.07, .07, .2]) this.box(group, x, .15, .265, .075, .09, .015, '#638d91');
      if (name.includes('energy_drinks') || name.includes('yogurts') || name.includes('oil')) for (const x of [-.23, .23]) {
        const tank = new THREE.Mesh(this.cylinders, this.mat('#c4d0c9', .3)); tank.position.set(x, .3, -.18); tank.scale.set(.1, .6, .1); tank.castShadow = true; group.add(tank);
      }
      if (name.includes('crypto')) this.box(group, .1, .37, 0, .3, .35, .3, '#7a958e');
    }
    return group;
  }

  private rebuildBuildings(model: IslandModel) {
    this.pickMeshes = [];
    this.clearGroup(this.dynamic); this.clearGroup(this.pickables); this.pedestrians = []; this.ambient = [];
    const pickerMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    this.generatedMaterials.add(pickerMaterial);
    pickerMaterial.userData.transient = true;
    for (const cell of model.cells) {
      const pick = new THREE.Mesh(this.cellPlane, pickerMaterial); pick.rotation.x = -Math.PI / 2;
      // Only the raycaster enables layer 1. Suppress one empty draw call per parcel.
      pick.layers.set(1);
      pick.position.copy(worldPoint(cell, .055)); pick.userData.cellId = cell.id; this.pickables.add(pick);
    }
    const details = new Scenery();
    const ownedCells = new Set(model.ownedLand.map(land => land.cellId));
    for (const land of model.ownedLand) {
      const cell = model.cells.find(cell => cell.id === land.cellId); if (!cell) continue;
      details.foundation(cell, .98);
      const claim = new THREE.Group(); claim.position.copy(worldPoint(cell));
      // Solid painted curbs persist when the grid is hidden. Selection/reference sit outside/inside them.
      for (const z of [-.465, .465]) this.box(claim, 0, .055, z, .96, .018, .03, land.color);
      for (const x of [-.465, .465]) this.box(claim, x, .055, 0, .03, .018, .90, land.color);
      this.ownershipFlag(claim, land.color);
      claim.traverse(child => { child.userData.cellId = cell.id; });
      this.dynamic.add(claim);
    }
    for (const factory of model.factories) {
      const group = new THREE.Group(); group.position.copy(worldPoint(factory.point, .04)); group.userData.cellId = factory.cellId;
      if (!ownedCells.has(factory.cellId)) details.foundation(factory.point, .97);
      if (!this.state?.hideRivals || factory.mine) details.works(factory.point, factory.constructing || factory.pendingExtension);
      this.box(group, 0, -.023, 0, .9, .04, .88, '#d4c8ae');
      const building = this.asset(`factory_${factory.sectorId}`, factory.color);
      // Every plant's footprint remains inside its parcel; existing factory objects never move when expanded.
      const size = factory.incubator ? .74 : .93;
      building.scale.set(size, size * 1.16, size); building.position.set(-.018, .017, -.028); group.add(building);
      if (factory.extensionRatio > .01) {
        const module = this.asset(['energy_drinks', 'yogurts'].includes(factory.sectorId) ? 'extension_tanks' : 'extension_warehouse', factory.color);
        const width = .35 + .5 * factory.extensionRatio;
        module.position.set(.434 - .12 * width, .017, -.036);
        module.scale.set(width, 1 + .5 * factory.extensionRatio, 1.18); group.add(module);
      }
      if (factory.constructing || factory.pendingExtension) {
        const construction = this.asset('construction', '#dfad48');
        if (!factory.constructing) { construction.position.set(.30, .01, 0); construction.scale.set(.55, .8, .85); }
        group.add(construction);
      }
      for (let i = 0; i < (factory.stockPallets ?? 0); i++) {
        this.box(group, -.27 + i * .1, .015, .38, .075, .045, .075, '#bb9762');
        this.box(group, -.27 + i * .1, .06, .38, .065, .065, .065, '#dfc28c');
      }
      // Legacy views without a land ledger still identify the plant; network land has one shared flag.
      if (!ownedCells.has(factory.cellId)) this.ownershipFlag(group, factory.color);
      group.traverse(child => { child.userData.cellId = factory.cellId; });
      if (this.state?.hideRivals && !factory.mine) group.traverse(child => {
        if (child instanceof THREE.Mesh) child.visible = false;
      });
      this.dynamic.add(group);
      // The same two workers per visible plant are decorative; their count does not reveal production plans.
      if (!factory.constructing && !(this.state?.hideRivals && !factory.mine)) for (let i = 0; i < 2; i++) {
        const person = this.asset('person', i ? '#867454' : '#657b79'); person.scale.setScalar(.9); this.dynamic.add(person);
        const points = [{ x: factory.point.x - 29, y: factory.point.y + 29 }, { x: factory.point.x + 26, y: factory.point.y + 29 }];
        this.pedestrians.push({ object: person, route: { id: `person:${factory.id}:${i}`, color: factory.color, points, kind: 'truck', indicative: true },
          phase: scenerySeed(`${factory.id}:${i}`), speed: .035 });
      }
    }
    for (const site of model.sites) {
      const group = new THREE.Group(); group.position.copy(worldPoint(site.point, .02));
      details.foundation(site.point, .83);
      const building = this.asset(`site_${site.commodityId}`, site.color); group.add(building);
      if (site.constructing) { const construction = this.asset('construction'); construction.scale.setScalar(.9); group.add(construction); }
      if (!site.companyId) {
        this.box(group, -.285, 0, .245, .025, .27, .025, '#815e39');
        this.box(group, -.285, .18, .245, .165, .11, .025, '#f5cb6b');
      }
      if (site.dormant) this.box(group, 0, .04, .36, .7, .035, .02, '#b49c76');
      if (site.cellId) group.traverse(child => { child.userData.cellId = site.cellId; });
      this.dynamic.add(group);
    }
    details.coast(); this.scenery(model, details); details.install(this.dynamic);
    this.pickMeshes = islandPickMeshes([this.pickables, this.dynamic]);
    this.excludeMovingShadows(this.pedestrians);
    this.excludeMovingShadows(this.ambient);
    this.renderer.shadowMap.needsUpdate = true;
  }

  private ownershipFlag(parent: THREE.Object3D, color: string) {
    this.box(parent, -.39, .03, .36, .085, .045, .085, PALETTE.cream);
    this.box(parent, -.39, .075, .36, .02, .68, .02, '#58665b');
    // A substantial two-sided banner stays legible from every camera rotation.
    this.box(parent, -.235, .53, .36, .31, .19, .018, PALETTE.cream);
    this.box(parent, -.235, .55, .36, .28, .15, .022, color);
  }

  private scenery(model: IslandModel, details: Scenery) {
    const ownedCells = new Set(model.ownedLand.map(land => land.cellId));
    // Keep purchased lots clear of decorative buildings/trees, so an empty property reads as an empty lot.
    const blocked = [...model.factories.map(f => f.point), ...model.sites.map(s => s.point),
      ...model.cells.filter(cell => ownedCells.has(cell.id))];
    const free = (p: MapPoint, radius: number) => !blocked.some(b => Math.hypot(b.x - p.x, b.y - p.y) < radius);
    const trees: THREE.Matrix4[] = [], pines: THREE.Matrix4[] = [], houses: THREE.Matrix4[] = [], civic: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();
    const place = (p: MapPoint, scale: number, angle: number, group: THREE.Matrix4[]) => {
      dummy.position.copy(worldPoint(p, .03)); dummy.rotation.set(0, angle, 0);
      dummy.scale.setScalar(scale); dummy.updateMatrix(); group.push(dummy.matrix.clone());
    };
    for (const cell of model.cells) {
      if (cell.city || cell.deposit || ownedCells.has(cell.id) || !free(cell, 60)) continue;
      if (cell.terrain === 'mountain' && !this.nearRoad(cell, .16)) {
        details.mountain(cell, cell.id); continue;
      }
      if (cell.y >= 900 && cell.x < 710 && scenerySeed(`farm-${cell.id}`) < .58 && !this.nearRoad(cell, .5)
        && [-26, 26].every(dx => [-26, 26].every(dy => onLand({ x: cell.x + dx, y: cell.y + dy })))) {
        details.field(cell, cell.q % 3 !== 0); continue;
      }
      const alpine = cell.x > 640 || cell.y < 225;
      const n = Math.round(2 + scenerySeed(`grove-${cell.id}`) * (alpine ? 8 : 5));
      for (let i = 0; i < n; i++) {
        const x = cell.x + (scenerySeed(`x${i}-${cell.id}`) - .5) * 63;
        const y = cell.y + (scenerySeed(`y${i}-${cell.id}`) - .5) * 63;
        const point = { x, y };
        if (!onLand(point) || !free(point, 55) || this.nearRoad(point, .18)) continue;
        const tall = scenerySeed(`species-${i}-${cell.id}`) < (alpine ? .88 : .43);
        const scale = 1.02 + scenerySeed(`size-${i}-${cell.id}`) * (tall ? 1.52 : 1.09);
        place(point, scale, i * 2.4, tall ? pines : trees);
      }
    }
    for (const city of Object.values(CITIES)) {
      const centre = model.cells.find(cell => cell.city === city.id);
      if (centre && !ownedCells.has(centre.id) && free(centre, 48)) place(centre, 1.54, 0, civic);
      const capital = city.id === 'capital';
      for (let i = 0; i < (capital ? 26 : 16); i++) {
        const angle = 2.4 * i, radius = 30 + Math.sqrt(i) * 13;
        const p = { x: city.x + Math.cos(angle) * radius, y: city.y + Math.sin(angle) * radius };
        if (!onLand(p) || !free(p, 57) || this.nearRoad(p, .12)
          || (centre && Math.hypot(p.x - centre.x, p.y - centre.y) < 33)) continue;
        if (i % 3 === 0 || (capital && i % 2 === 0)) details.tower(p, i, capital);
        else place(p, 1.03 + (i % 3) * .17, (i % 4) * Math.PI / 2, houses);
      }
    }
    this.instances('tree', trees); this.instances('tree_pine', pines);
    this.instances('house', houses); this.instances('civic', civic);
    const port = this.asset('port'); port.position.copy(worldPoint({ x: 76, y: 625 }, -.072)); port.rotation.y = -Math.PI / 2;
    port.scale.set(1.35, 1.56, 1.38); details.foundation({ x: 76, y: 625 }, .84);
    this.dynamic.add(port);
    // Moored boats are scenery. Vehicles on selected economic routes are built separately.
    const boat = this.asset('boat', '#577e83'); boat.position.copy(worldPoint({ x: 29, y: 645 }, -.342)); boat.rotation.y = .2; boat.scale.setScalar(1.78);
    this.dynamic.add(boat);
    // A fixed handful of local vehicles gives the island life even with economic layers off.
    // Their count, timing, and paths depend only on public geography, never economic quantities.
    ROADS.filter(road => road.kind === 'highway').slice(0, 5).forEach((road, i) => {
      const vehicle = this.asset('truck', ['#d9aa67', '#82a6a2', '#a98172'][i % 3]); vehicle.scale.setScalar(.8); this.dynamic.add(vehicle);
      this.ambient.push({ object: vehicle, route: { id: `ambient:${i}`, points: roadPoints(road), color: '#8a9880', kind: 'truck', indicative: true }, phase: scenerySeed(`ambient:${i}`), speed: .012 });
    });
  }
  private nearRoad(p: MapPoint, radius: number) {
    for (const road of ROADS) {
      if (road.kind === 'sea') continue;
      const pts = roadPoints(road);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i], dx = b.x - a.x, dy = b.y - a.y;
        const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
        if (Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy) < radius * UNIT) return true;
      }
    }
    return false;
  }
  private instances(name: string, transforms: THREE.Matrix4[]) {
    if (!transforms.length) return;
    const template = this.templates.get(`asset_${name}`) ?? this.fallbackAsset(name);
    template.updateMatrixWorld(true);
    template.traverse(child => {
      if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) return;
      const instances = new THREE.InstancedMesh(child.geometry, child.material, transforms.length);
      for (let i = 0; i < transforms.length; i++) {
        instances.setMatrixAt(i, transforms[i].clone().multiply(child.matrixWorld));
        if (name.startsWith('tree')) {
          const tint = new THREE.Color(['#a8ffd7', '#b6e786', '#83edbc', '#8af0dd'][i % 4]);
          instances.setColorAt(i, tint.multiplyScalar(1.35));
        }
      }
      instances.castShadow = instances.receiveShadow = true;
      instances.instanceMatrix.needsUpdate = true; this.dynamic.add(instances);
    });
  }

  private rebuildRoutes(routes: IslandRoute[]) {
    this.clearGroup(this.routeGroup); this.actors = [];
    for (const mesh of routePaint(routes, Boolean(this.state?.supplyRoutes))) this.routeGroup.add(mesh);
    for (const route of routes) {
      if (route.track && route.kind === 'truck') {
        const track = this.ribbon(route.points, .065, '#b5ac8b', .056, this.routeGroup);
        if (track) {
          const gravel = new THREE.MeshStandardMaterial({ color: '#b5ac8b', roughness: 1, transparent: true, opacity: .58, depthWrite: false });
          gravel.userData.transient = true; this.generatedMaterials.add(gravel);
          track.material = gravel; track.geometry.userData.transient = true;
        }
      }
      const actor = route.kind === 'digital' ? new THREE.Group() : this.asset(route.kind, route.color);
      if (route.kind === 'digital') {
        const packet = new THREE.Mesh(this.boxes, this.mat(route.color, .2, .25)); packet.scale.set(.07, .07, .07); packet.rotation.z = Math.PI / 4; actor.add(packet);
      }
      actor.scale.setScalar(route.kind === 'boat' ? .8 : .85);
      this.routeGroup.add(actor);
      this.actors.push({ object: actor, route, phase: scenerySeed(route.id), speed: .035 });
    }
    this.excludeMovingShadows(this.actors);
  }
  private rebuildOverlay() {
    this.clearGroup(this.overlay);
    if (!this.state) return;
    const tilesByColor = new Map<string, THREE.Matrix4[]>();
    const gridPoints: THREE.Vector3[] = [];
    const dummy = new THREE.Object3D();
    const owners = new Map(this.state.model.ownedLand.map(land => [land.cellId, land.color]));
    const economicLayer = this.state.economicLayer;
    for (const cell of this.state.model.cells) {
      // Ownership tint stays beneath roads and buildings. Economic lenses keep their original colours.
      const p = worldPoint(cell, economicLayer ? .045 : .03);
      const color = economicLayer ? this.state.colors.get(cell.id) : owners.get(cell.id);
      if (color) {
        dummy.position.copy(p); dummy.rotation.set(-Math.PI / 2, 0, 0); dummy.updateMatrix();
        const tiles = tilesByColor.get(color) ?? []; tiles.push(dummy.matrix.clone()); tilesByColor.set(color, tiles);
      }
      if (this.state.grid) {
        const corners = [[-.495, -.495], [.495, -.495], [.495, .495], [-.495, .495]];
        for (let i = 0; i < 4; i++) for (const corner of [corners[i], corners[(i + 1) % 4]]) gridPoints.push(new THREE.Vector3(p.x + corner[0], .053, p.z + corner[1]));
      }
    }
    for (const [color, tiles] of tilesByColor) {
      const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: economicLayer ? .6 : .32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
      material.userData.transient = true; this.generatedMaterials.add(material);
      const mesh = new THREE.InstancedMesh(this.cellPlane, material, tiles.length);
      tiles.forEach((matrix, i) => mesh.setMatrixAt(i, matrix)); this.overlay.add(mesh);
    }
    if (gridPoints.length) {
      const geometry = new THREE.BufferGeometry().setFromPoints(gridPoints);
      const material = new THREE.LineBasicMaterial({ color: '#5f795e', transparent: true, opacity: .2, depthWrite: false });
      geometry.userData.transient = material.userData.transient = true;
      this.generatedGeometries.add(geometry); this.generatedMaterials.add(material);
      this.overlay.add(new THREE.LineSegments(geometry, material));
    }
  }
  update(next: IslandSceneState) {
    if (this.disposed) return;
    const previousSelected = this.state?.selectedId;
    this.state = next;
    const key = JSON.stringify([next.model.factories, next.model.sites, next.model.ownedLand, next.hideRivals, this.kitLoaded]);
    if (key !== this.modelKey) { this.modelKey = key; this.rebuildBuildings(next.model); }
    const routesKey = JSON.stringify([next.model.routes, next.supplyRoutes, this.kitLoaded]);
    if (routesKey !== this.routesKey) { this.routesKey = routesKey; this.rebuildRoutes(next.model.routes); }
    const colorsKey = JSON.stringify([[...next.colors], next.economicLayer, next.grid, next.model.ownedLand]);
    if (colorsKey !== this.coloredKey) { this.coloredKey = colorsKey; this.rebuildOverlay(); }
    this.placeOutline(this.selection, next.selectedId);
    this.placeOutline(this.reference, next.referenceId && next.referenceId !== next.selectedId ? next.referenceId : null);
    if (!this.initialized && next.model.cells.length) {
      this.initialized = true;
      this.fit();
    } else if (next.selectedId && next.selectedId !== previousSelected) {
      const cell = next.model.cells.find(cell => cell.id === next.selectedId);
      const projected = cell && worldPoint(cell).project(this.camera);
      if (projected && (Math.abs(projected.x) > .95 || Math.abs(projected.y) > .93)) this.panTo(next.selectedId);
    }
    this.needsRender = true;
  }
  private placeOutline(line: THREE.LineLoop, id: string | null) {
    const cell = id && this.state?.model.cells.find(cell => cell.id === id);
    line.visible = Boolean(cell); if (cell) line.position.copy(worldPoint(cell));
  }
  private inspect(id: string | null) {
    if (id === this.hovered && (id !== null || !this.inspection.visible)) return;
    if (id === null) { this.clearInspection(); return; }
    this.hovered = id; this.placeOutline(this.inspection, id); this.callbacks.inspect(id); this.needsRender = true;
  }
  /** Placement can draw an outline without setting hovered; always clear both inspection channels. */
  clearInspection() {
    this.hovered = null; this.ghostKey = '';
    this.placeOutline(this.inspection, null); this.callbacks.inspect(null); this.needsRender = true;
  }
  hit(clientX: number, clientY: number): string | null {
    const rect = this.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) return null;
    this.pointer.set((clientX - rect.left) / rect.width * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(visibleIslandPickMeshes(this.pickMeshes), false);
    return hits.find(hit => typeof hit.object.userData.cellId === 'string')?.object.userData.cellId ?? null;
  }
  preview(cellId: string | null, activityKey: string | null) {
    const key = `${cellId}:${activityKey}:${this.kitLoaded}`;
    const cell = this.state?.model.cells.find(cell => cell.id === cellId);
    if (!cell || !activityKey) {
      this.clearGroup(this.ghost); this.clearInspection(); return;
    }
    if (key === this.ghostKey) return;
    this.ghostKey = key; this.clearGroup(this.ghost);
    this.placeOutline(this.inspection, null); this.needsRender = true;
    let assetName: string | null = null;
    if (activityKey.startsWith('launch:')) assetName = `factory_${activityKey.slice(7)}`;
    if (activityKey.startsWith('product:')) {
      const factory = this.state?.model.factories.find(factory => factory.id === activityKey.slice(8) && factory.mine);
      if (factory) assetName = `factory_${factory.sectorId}`;
    }
    if (activityKey.startsWith('supply:')) assetName = `site_${activityKey.split(':').at(-1)}`;
    if (!assetName) return;
    const object = this.asset(assetName);
    object.traverse(child => {
      if (!(child instanceof THREE.Mesh)) return;
      const material = new THREE.MeshStandardMaterial({ color: '#8bbda0', transparent: true, opacity: .5, depthWrite: false });
      material.userData.transient = true;
      this.generatedMaterials.add(material); child.material = material; child.castShadow = false;
    });
    object.position.copy(worldPoint(cell, .08)); this.ghost.add(object);
    this.placeOutline(this.inspection, cell.id); this.needsRender = true;
  }
  private get pitch() {
    return THREE.MathUtils.degToRad(this.width < this.height ? 48 : this.width / this.height > 1.65 ? 32 : 39);
  }
  private setCamera(target: THREE.Vector3, span: number, zoom = 1, overview = false) {
    this.viewSpan = span;
    this.overview = overview;
    this.controls.target.copy(target);
    this.camera.position.copy(target).add(new THREE.Vector3(Math.sin(this.rotation) * 42, Math.tan(this.pitch) * 42, Math.cos(this.rotation) * 42));
    this.camera.zoom = zoom;
    this.renderingCamera = true;
    this.controls.update(); this.renderingCamera = false;
    this.projectCamera();
  }
  /** Keyboard navigation shifts the map without changing the user's viewing scale. */
  panTo(cellId: string) {
    const cell = this.state?.model.cells.find(cell => cell.id === cellId);
    if (cell) this.setCamera(worldPoint(cell), this.viewSpan, this.camera.zoom);
  }
  focus(cellId: string | null) {
    const cell = cellId && this.state?.model.cells.find(cell => cell.id === cellId);
    if (cell) this.setCamera(worldPoint(cell, .13), this.width < this.height ? 3.9 : 3.25);
  }
  /** Fit actual land and offshore sites in projected space. Portrait preserves the long north/south axis. */
  fit() {
    const portrait = this.width < this.height;
    this.rotation = THREE.MathUtils.degToRad(portrait ? 18 : 58);
    const sin = Math.sin(this.rotation), cos = Math.cos(this.rotation), pitch = Math.sin(this.pitch);
    const points = [...COASTLINE, ...ISLAND, ...(this.state?.model.sites.map(s => s.point) ?? [])];
    const box = new THREE.Box2();
    for (const point of points) {
      const { x, z } = worldPoint(point);
      box.expandByPoint(new THREE.Vector2(x * cos - z * sin, (x * sin + z * cos) * pitch));
    }
    const size = box.getSize(new THREE.Vector2()), center = box.getCenter(new THREE.Vector2());
    const availableHeight = Math.max(this.height * .6, this.height - (this.width <= 560 ? 111 : 20));
    const span = Math.max((size.x + 1.65) * this.height / this.width, (size.y + 1.2) * this.height / availableHeight);
    const depth = center.y / pitch;
    this.setCamera(new THREE.Vector3(center.x * cos + depth * sin, .14, depth * cos - center.x * sin), span, 1, true);
  }
  zoom(direction: number) {
    this.overview = false;
    this.camera.zoom = THREE.MathUtils.clamp(this.camera.zoom * (direction > 0 ? 1.35 : 1 / 1.35), this.controls.minZoom, this.controls.maxZoom);
    this.camera.updateProjectionMatrix(); this.needsRender = true;
  }
  rotate() { this.rotation += Math.PI / 2; this.setCamera(this.controls.target.clone(), this.viewSpan, this.camera.zoom); }
  private resize() {
    if (this.disposed) return;
    const rect = this.canvas.parentElement!.getBoundingClientRect();
    this.width = Math.max(1, rect.width); this.height = Math.max(1, rect.height);
    this.renderer.setSize(this.width, this.height, false);
    if (this.overview) this.fit();
    else this.setCamera(this.controls.target.clone(), this.viewSpan, this.camera.zoom);
  }
  private projectCamera() {
    const aspect = this.width / this.height;
    this.camera.left = -this.viewSpan * aspect / 2; this.camera.right = this.viewSpan * aspect / 2;
    this.camera.top = this.viewSpan / 2; this.camera.bottom = -this.viewSpan / 2;
    this.camera.updateProjectionMatrix(); this.camera.updateMatrixWorld(); this.needsRender = true;
  }
  private excludeMovingShadows(actors: Actor[]) {
    for (const actor of actors) actor.object.traverse(child => { child.castShadow = false; });
  }
  private moveActors(actors: Actor[], seconds: number, pedestrians = false) {
    for (const actor of actors) {
      let progress = (seconds * actor.speed + actor.phase) % 1;
      if (pedestrians) progress = progress < .5 ? progress * 2 : (1 - progress) * 2;
      const at = pointAlongRoute(actor.route.points, progress); if (!at) continue;
      const y = actor.route.kind === 'boat' ? -.29 : actor.route.kind === 'digital' ? .52 : .07;
      actor.object.position.copy(worldPoint(at.point, y)); actor.object.rotation.y = at.angle;
      if (pedestrians && (seconds * actor.speed + actor.phase) % 1 > .5) actor.object.rotation.y += Math.PI;
    }
  }
  private tick = (now: number) => {
    if (this.disposed) return;
    this.frame = requestAnimationFrame(this.tick);
    if (this.contextLost || !this.inView || document.hidden) { this.lastTime = 0; return; }
    const delta = this.lastTime ? Math.min(.08, (now - this.lastTime) / 1000) : 0; this.lastTime = now;
    const moving = this.state && !this.state.frozen;
    if (moving) this.clock += delta;
    if (this.needsRender || (moving && now - this.lastDraw >= 1000 / 30 - 1)) {
      this.lastDraw = now;
      this.moveActors(this.actors, this.clock); this.moveActors(this.pedestrians, this.clock, true); this.moveActors(this.ambient, this.clock);
      this.tide.value = this.clock;
      // Vehicles move continuously; DOM labels only need layout after a camera/content change.
      if (this.needsRender) this.positionLabels();
      this.renderer.render(this.scene, this.camera); this.needsRender = false;
    }
  };
  private positionLabels() {
    this.camera.updateMatrixWorld(true);
    const obstacles: LabelRect[] = [];
    const stage = this.canvas.parentElement;
    if (stage) {
      const bounds = stage.getBoundingClientRect();
      for (const control of stage.querySelectorAll<HTMLElement>('.iso-camera-tools, .iso-view-tools, .iso-focus, .iso-scene-tools, .iso-map-hint, .iso-asset-status, .iso-placement')) {
        const rect = control.getBoundingClientRect();
        obstacles.push({ x: rect.left - bounds.left - 4, y: rect.top - bounds.top - 4, width: rect.width + 8, height: rect.height + 8 });
      }
    }
    const viewport = { width: this.width, height: this.height };
    const screenUnit = this.height * this.camera.zoom / this.viewSpan;
    const projectParcel = (id: string | null | undefined, element?: HTMLElement | null) => {
      if (!element) return;
      const cell = this.state?.model.cells.find(cell => cell.id === id);
      element.style.visibility = 'hidden';
      if (!cell) return;
      const p = worldPoint(cell, .12).project(this.camera);
      const x = (p.x * .5 + .5) * this.width, y = (-p.y * .5 + .5) * this.height;
      if (p.z > 1 || x < 0 || y < 0 || x > this.width || y > this.height) return;
      const unit = Math.min(screenUnit, this.height * .45);
      const building = this.state?.model.factories.some(factory => factory.cellId === id && (factory.constructing || factory.pendingExtension));
      const above = building ? 1.07 : .78;
      const occupied = { x: x - .69 * unit, y: y - above * unit, width: 1.38 * unit, height: (above + .53) * unit };
      const rect = placeParcelLabel(occupied, { width: element.offsetWidth, height: element.offsetHeight }, viewport, obstacles);
      obstacles.push(occupied);
      if (!rect) return;
      element.style.transform = `translate(${Math.round(rect.x)}px, ${Math.round(rect.y)}px)`;
      element.style.visibility = 'visible';
      obstacles.push({ x: rect.x - 3, y: rect.y - 3, width: rect.width + 6, height: rect.height + 6 });
    };
    // Do not cover the short ferry between B13 and the capital with the islet's own tag.
    for (const route of this.state?.model.routes ?? []) {
      if (route.kind !== 'boat') continue;
      const segment = pointAlongRoute(route.points, .5);
      if (!segment) continue;
      const p = worldPoint(segment.point, -.23).project(this.camera);
      obstacles.push({ x: (p.x * .5 + .5) * this.width - 6, y: (-p.y * .5 + .5) * this.height - 6, width: 12, height: 12 });
    }
    projectParcel(this.state?.selectedId, this.label);
    projectParcel(this.state?.referenceId, stage?.querySelector<HTMLElement>('.iso-reference-label'));
    // Keep public markers off the factories even if the overlap solver must omit a city name.
    for (const plant of this.state?.model.factories ?? []) {
      if (this.state?.hideRivals && !plant.mine) continue;
      const p = worldPoint(plant.point, .15).project(this.camera);
      obstacles.push({ x: (p.x * .5 + .5) * this.width - screenUnit * .54,
        y: (-p.y * .5 + .5) * this.height - screenUnit * .58, width: screenUnit * 1.08, height: screenUnit });
    }
    const labels = Object.values(CITIES).flatMap(city => {
      const element = this.cityLabels?.querySelector<HTMLElement>(`[data-iso-city="${city.id}"]`);
      if (!element) return [];
      const p = worldPoint(city, .24).project(this.camera);
      const x = (p.x * .5 + .5) * this.width, y = (-p.y * .5 + .5) * this.height;
      return [{ element, x, y, z: p.z, sales: element.dataset.isoSales === 'true', width: element.offsetWidth, height: element.offsetHeight }];
    }).sort((a, b) => Number(b.sales) - Number(a.sales)
      || Math.hypot(a.x - this.width / 2, a.y - this.height / 2) - Math.hypot(b.x - this.width / 2, b.y - this.height / 2));
    let shown = 0;
    for (const item of labels) {
      const eligible = item.z < 1 && shown < (this.width < 500 ? 1 : 5)
        && (item.sales || this.viewSpan / this.camera.zoom > 10);
      const rect = eligible ? placeIslandLabel(item, item, { width: this.width, height: this.height }, obstacles) : null;
      item.element.style.visibility = rect ? 'visible' : 'hidden';
      if (rect) {
        item.element.style.transform = `translate(${Math.round(rect.x)}px, ${Math.round(rect.y)}px)`;
        obstacles.push({ x: rect.x - 3, y: rect.y - 3, width: rect.width + 6, height: rect.height + 6 });
        shown++;
      }
    }
  }
  private clearGroup(group: THREE.Group) {
    group.traverse(object => {
      if (object instanceof THREE.InstancedMesh) object.dispose();
      if (!(object instanceof THREE.Mesh || object instanceof THREE.Line)) return;
      if (object.geometry.userData.transient) { object.geometry.dispose(); this.generatedGeometries.delete(object.geometry); }
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
        if (material.userData.transient) { material.dispose(); this.generatedMaterials.delete(material); }
      }
    });
    group.clear();
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true; cancelAnimationFrame(this.frame); this.observer.disconnect(); this.visibility?.disconnect();
    for (const [target, name, listener] of this.events) target.removeEventListener(name, listener);
    this.controls.dispose();
    this.scene.traverse(object => {
      if (object instanceof THREE.InstancedMesh) object.dispose();
      // WebGLRenderer.dispose does not own this shadow render target.
      if (object instanceof THREE.DirectionalLight) object.shadow.dispose();
    });
    for (const geometry of this.generatedGeometries) geometry.dispose();
    for (const material of this.generatedMaterials) material.dispose();
    for (const texture of this.generatedTextures) texture.dispose();
    // React StrictMode immediately remounts on this same canvas. Releasing GPU resources is sufficient;
    // forceContextLoss would also invalidate the replacement renderer's shared browser context.
    this.pickMeshes = []; this.scene.clear(); this.templates.clear(); this.renderer.dispose();
  }
}
