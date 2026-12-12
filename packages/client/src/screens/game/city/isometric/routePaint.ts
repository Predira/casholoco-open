import * as THREE from 'three';
import type { IslandRoute } from './isometricModel';
import { worldPoint } from './landscape';

/** Two strips shared by all journeys: a pale outline against the asphalt, then the route and arrows.
 *  Coordinates and direction are exactly those of the source segments. No traffic quantities implied. */
export function routePaint(routes: readonly IslandRoute[], supply: boolean) {
  const layers: THREE.Mesh[] = [];
  for (const border of [true, false]) {
    const positions: number[] = [];
    const radius = border ? .077 : .042;
    const visited = new Set<string>();
    for (const route of routes) {
      const dashed = supply || route.indicative;
      const altitude = (route.kind === 'boat' ? -.23 : .085) + (border ? 0 : .004);
      for (let i = 1; i < route.points.length; i++) {
        const a = worldPoint(route.points[i - 1], altitude), b = worldPoint(route.points[i], altitude);
        const key = `${a.x},${a.z},${b.x},${b.z},${route.kind},${dashed}`;
        if (visited.has(key)) continue;
        visited.add(key);
        const direction = b.clone().sub(a), length = direction.length();
        if (length < .001) continue;
        direction.normalize();
        const point = (t: number, side: number) => positions.push(
          a.x + t * direction.x - side * direction.z, altitude, a.z + t * direction.z + side * direction.x);
        const count = dashed ? Math.max(1, Math.round(length / .38)) : 1;
        const step = length / count;
        for (let j = 0; j < count; j++) {
          const start = step * j, end = start + step * (dashed ? .61 : 1);
          point(start, radius); point(end, radius); point(start, -radius);
          point(start, -radius); point(end, radius); point(end, -radius);
        }
        if (length > 1.15) {
          const arrow = length * .59;
          point(arrow - .11, radius + .11); point(arrow + .17 + radius, 0); point(arrow - .11, -radius - .11);
        }
      }
    }
    if (!positions.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const material = new THREE.MeshBasicMaterial({ color: border ? '#fff5db' : supply ? '#054e76' : '#9a392e' });
    geometry.userData.transient = material.userData.transient = true;
    layers.push(new THREE.Mesh(geometry, material));
  }
  return layers;
}
