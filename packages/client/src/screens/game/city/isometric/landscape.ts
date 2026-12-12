import * as THREE from 'three';
import { COASTLINE, ISLAND, LAKE, MAP_HEIGHT, MAP_WIDTH, type MapPoint } from '@muchomoney/core';
import { ISOMETRIC_KM_PER_UNIT as UNIT, scenerySeed } from './isometricModel';

export const worldPoint = (p: MapPoint, height = 0) =>
  new THREE.Vector3((p.x - MAP_WIDTH / 2) / UNIT, height, (p.y - MAP_HEIGHT / 2) / UNIT);

// Store distances once on a local raster. This keeps the coast exact at every rotation without
// a screen-space depth prepass or evaluating all the segments in every fragment every frame.
const RESOLUTION = 384, EXTENT = 24, TEXEL = EXTENT / RESOLUTION, BEACH = 1.8;
let cachedShore: Uint8Array | undefined;
function shoreline() {
  if (cachedShore) return cachedShore;
  const bytes = new Uint8Array(RESOLUTION ** 2).fill(255);
  const clip = (v: number) => THREE.MathUtils.clamp(Math.floor(v / TEXEL + RESOLUTION / 2), 0, RESOLUTION - 1);
  for (const outline of [COASTLINE, ISLAND, LAKE]) {
    const points = outline.map(p => worldPoint(p));
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length], u = b.x - a.x, v = b.z - a.z;
      const x0 = clip(Math.min(a.x, b.x) - BEACH), x1 = clip(Math.max(a.x, b.x) + BEACH);
      const z0 = clip(Math.min(a.z, b.z) - BEACH), z1 = clip(Math.max(a.z, b.z) + BEACH);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const dx = (x + .5) * TEXEL - EXTENT / 2 - a.x, dz = (z + .5) * TEXEL - EXTENT / 2 - a.z;
        const t = THREE.MathUtils.clamp((dx * u + dz * v) / (u * u + v * v || 1), 0, 1);
        const index = z * RESOLUTION + x;
        bytes[index] = Math.min(bytes[index], Math.hypot(dx - t * u, dz - t * v) * 255 / BEACH);
      }
    });
  }
  cachedShore = bytes;
  return bytes;
}

/** Shallow lagoon, two broken lines of foam, and glints perpendicular to the viewing direction.
 *  Colours below are display sRGB. The only time input is the scene's pausable clock. */
export function coastalWater() {
  const shore = new THREE.DataTexture(shoreline(), RESOLUTION, RESOLUTION, THREE.RedFormat);
  shore.magFilter = shore.minFilter = THREE.LinearFilter; shore.needsUpdate = true;
  const time = { value: 0 };
  const shader = new THREE.ShaderMaterial({
    uniforms: { shore: { value: shore }, time },
    vertexShader: `
      varying vec2 ground;
      void main() {
        vec4 p = modelMatrix * vec4(position, 1.);
        ground = p.xz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D shore;
      uniform float time;
      varying vec2 ground;
      void main() {
        vec2 p = ground;
        float surface = sin(p.x*3.2+p.y*2.+time*.55) * sin(p.x*1.7-p.y*2.7-time*.74);
        float d = texture2D(shore,p/${EXTENT.toFixed(1)}+.5).r;
        float depth = smoothstep(.08,1.08,d+.05*surface);
        float shade = sin(p.y*.35+p.x*.18) + sin(p.y*1.35-p.x*.9)*.26;
        vec3 blue = mix(vec3(.13,.51,.65),vec3(.09,.38,.55),.45+.23*shade);
        vec3 c = mix(vec3(.35,.82,.77),blue,depth);
        c += .015*surface;
        vec2 q = (viewMatrix * vec4(p.x,0.,p.y,0.)).xy;
        float crests = q.y*29.+sin(q.x*4.+time*.5)*.8+time*.9;
        float sparkle = sin(q.x*6.+q.y*2.+time*.7) + sin(q.x*2.3-q.y*4.-time*.6);
        float glint = smoothstep(.86,1.,sin(crests))*smoothstep(1.0,1.9,sparkle);
        float waves = d + .022*sin(p.x*14.+p.y*12.+time) + .018*surface;
        float foam = 1.-smoothstep(.114,.17,waves);
        foam += (1.-smoothstep(.003,.026,abs(waves-.23-.035*sin(time*1.6))))*(.37+.31*surface);
        c = mix(c,vec3(.85,1.,.96),clamp(.65*foam+.42*glint,0.,1.));
        gl_FragColor = vec4(c,1.);
      }`,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), shader);
  sea.rotation.x = -Math.PI / 2; sea.position.y = -.34;
  return { sea, shore, time };
}

/** Painted meadow patches in world space with the same atlas on both islands. */
export function meadowTexture() {
  const n = 160, bytes = new Uint8Array(n * n * 4);
  const dry = new THREE.Color('#bace6e'), dark = new THREE.Color('#75b265');
  const sand = new THREE.Color('#efd18a'), highlands = new THREE.Color('#85a578'), color = new THREE.Color();
  const field = shoreline();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    // ShapeGeometry UVs are XY coordinates in the extruder's local plane.
    const x = (i + .5) * EXTENT / n - EXTENT / 2, z = EXTENT / 2 - (j + .5) * EXTENT / n;
    const k = (n - 1 - j + .5) * RESOLUTION / n, l = (i + .5) * RESOLUTION / n;
    const d = field[Math.floor(k) * RESOLUTION + Math.floor(l)] * BEACH / 255;
    const undulation = Math.sin(.86 * x + 1.2 * z) * Math.cos(1.3 * x - .8 * z);
    const variation = scenerySeed(`field-${Math.round(x)}-${Math.round(z)}`);
    color.copy(dark).lerp(dry, .34 + .24 * undulation + .27 * variation + .11 * Math.sin(x * 3 + z * 2));
    color.lerp(highlands, Math.max(0, 1 - Math.hypot(x - 5.2, z + 2.3) / 3.3));
    color.lerp(sand, .8 * (1 - THREE.MathUtils.smoothstep(d, .03, .4)));
    color.convertLinearToSRGB();
    bytes.set([Math.round(color.r * 255), Math.round(color.g * 255), Math.round(color.b * 255), 255], (i + n * j) * 4);
  }
  const texture = new THREE.DataTexture(bytes, n, n);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = texture.minFilter = THREE.LinearFilter; texture.needsUpdate = true;
  texture.repeat.setScalar(1 / EXTENT); texture.offset.setScalar(.5);
  return texture;
}

/** Irregular stepped escarpments, a sand bench and a dark waterline. The lake faces inwards. */
export function escarpment(points: readonly MapPoint[], inward = false) {
  const vertices: number[] = [], colors: number[] = [];
  const ring = points.map(p => worldPoint(p));
  const strata = [[.025, 0, '#9abb66'], [-.035, .063, '#be8c59'], [-.165, .083, '#986848'],
    [-.215, .105, '#f0ce84'], [-.26, .214, '#eabf77'], [-.315, .248, '#906440'], [-.37, .255, '']] as const;
  const slices = ring.map((point, i) => {
    const previous = ring[(i - 1 + ring.length) % ring.length], next = ring[(i + 1) % ring.length];
    const out = new THREE.Vector3(next.z - previous.z, 0, previous.x - next.x).normalize().multiplyScalar(inward ? -1 : 1);
    const width = .77 + scenerySeed(`shelf-${i}`) * .54;
    return strata.map(([y, offset]) => point.clone().addScaledVector(out, width * offset).setY(y));
  });
  for (let i = 0; i < ring.length; i++) {
    const a = slices[i], b = slices[(i + 1) % ring.length];
    for (let j = 0; j < strata.length - 1; j++) {
      const color = new THREE.Color(strata[j][2]).multiplyScalar(.82 + scenerySeed(`rock-${i}-${j}`) * .32);
      for (const p of [a[j], b[j], a[j+1], b[j], b[j+1], a[j+1]]) {
        vertices.push(p.x, p.y, p.z); colors.push(color.r, color.g, color.b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); geometry.computeVertexNormals();
  return geometry;
}
