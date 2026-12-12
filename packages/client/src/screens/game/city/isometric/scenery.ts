import * as THREE from 'three';
import { COASTLINE, ISLAND, LAKE, type MapPoint } from '@muchomoney/core';
import { worldPoint } from './landscape';
import { scenerySeed } from './isometricModel';

const inside = (p: MapPoint, polygon: readonly MapPoint[]) => {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) result = !result;
  }
  return result;
};
export const onLand = (p: MapPoint) => (inside(p, COASTLINE) && !inside(p, LAKE)) || inside(p, ISLAND);

/** Local detail kit. One draw call per primitive type, independent of the number of parcels.
 *  Everything is scenery (no userData.cellId). The original land and models own picking. */
export class Scenery {
  private readonly transforms = new Map<THREE.BufferGeometry, Array<{ matrix: THREE.Matrix4; color: string }>>();
  private readonly block = new THREE.BoxGeometry();
  private readonly cylinder = new THREE.CylinderGeometry(1, 1, 1, 10);
  private readonly crag = new THREE.DodecahedronGeometry(1);
  private readonly peak = new THREE.ConeGeometry(1, 1, 6);
  private readonly dummy = new THREE.Object3D();

  private add(geometry: THREE.BufferGeometry, color: string, x: number, y: number, z: number,
    w: number, h: number, d: number, angle = 0) {
    this.dummy.position.set(x, y, z); this.dummy.scale.set(w, h, d);
    this.dummy.rotation.set(0, angle, 0); this.dummy.updateMatrix();
    const parts = this.transforms.get(geometry) ?? [];
    parts.push({ matrix: this.dummy.matrix.clone(), color });
    this.transforms.set(geometry, parts);
  }
  install(group: THREE.Group) {
    const material = new THREE.MeshStandardMaterial({ roughness: .88, flatShading: true });
    material.userData.transient = true;
    for (const [geometry, parts] of this.transforms) {
      geometry.userData.transient = true;
      const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
      parts.forEach(({ matrix, color }, index) => {
        mesh.setMatrixAt(index, matrix); mesh.setColorAt(index, new THREE.Color(color));
      });
      mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
    }
  }

  /** Selective landings support coastal facilities even when the exact deposit is offshore. */
  foundation(point: MapPoint, size: number) {
    if ([-1, 1].every(s => [-1, 1].every(t => onLand({ x: point.x + 37 * s, y: point.y + 37 * t })))) return;
    const { x, z } = worldPoint(point);
    this.add(this.block, '#bda274', x, -.042, z, size, .115, size);
    this.add(this.block, '#635450', x, -.113, z, size * .96, .047, size * .96);
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (i || j) {
      this.add(this.cylinder, '#574240', x + i * size * .432, -.238, z + j * size * .432, .037, .28, .037);
      this.add(this.cylinder, '#847a61', x + i * size * .432, -.313, z + j * size * .432, .05, .06, .05);
    }
  }

  mountain(point: MapPoint, id: string) {
    const { x, z } = worldPoint(point);
    const height = .54 + scenerySeed(`rocky-${id}`) * .64;
    const ox = x + .08, oz = z - .12;
    this.add(this.crag, '#617861', x, .065, z, .49, .19, .48, .3);
    for (let i = 0; i < 3; i++) {
      const px = ox + [0, -.26, .12][i], pz = oz + [0, .13, .32][i];
      const h = height * [1, .61, .48][i], w = [.39, .29, .26][i];
      this.add(this.peak, ['#85766b', '#a28f7b', '#837f74'][i], px, h * .5, pz, w, h, w, i);
      if (h > .64) this.add(this.peak, '#fff6db', px, h * .875, pz, w * .27, h * .25, w * .27, i);
    }
  }

  field(point: MapPoint, grain: boolean) {
    const { x, z } = worldPoint(point);
    this.add(this.block, grain ? '#c0984b' : '#688644', x, .03, z, .68, .01, .66);
    for (let i = -3; i <= 3; i++) {
      this.add(this.block, grain ? '#e5c054' : '#a9bd52', x + .094 * i, .044, z, .062, .026, .62);
    }
  }

  tower(point: MapPoint, index: number, capital: boolean) {
    const { x, z } = worldPoint(point), levels = 2 + index % (capital ? 5 : 3);
    const wall = ['#e1c096', '#e4e6d6', '#d2d7cd', '#f0d7b6'][index % 4];
    this.add(this.block, wall, x, levels * .05 + .03, z, .19, levels * .1, .21);
    for (let j = 0; j < levels; j++) this.add(this.block, '#497381', x, j * .1 + .095, z, .194, .053, .214);
    this.add(this.block, wall, x, levels * .1 + .032, z, .205, .031, .227);
    this.add(this.block, '#706856', x - .03, levels * .1 + .065, z, .076, .036, .09);
  }

  /** Quay markings and a crane silhouette stay separate from the stock pallets and flag. */
  works(point: MapPoint, building: boolean) {
    const { x, z } = worldPoint(point);
    this.add(this.block, '#6d7978', x + .295, .062, z + .348, .29, .01, .16);
    for (let j = 0; j < 5; j++) {
      this.add(this.block, '#f9d56a', x + .185 + j * .054, .069, z + .33, .013, .006, .099, -.34);
    }
    for (let j = 0; j < 3; j++) {
      this.add(this.block, '#999886', x - .38, .073, z - .28 + j * .14, .09, .052, .105);
      this.add(this.block, '#bfbca6', x - .38, .1, z - .28 + j * .14, .09, .016, .106);
    }
    if (!building) return;
    const yellow = '#f9af26';
    this.add(this.block, yellow, x + .365, .47, z - .31, .06, .87, .06);
    this.add(this.block, yellow, x + .114, .9, z - .31, .705, .05, .059);
    this.add(this.block, '#5e5647', x + .411, .91, z - .31, .126, .088, .09);
    this.add(this.block, '#31494c', x + .311, .836, z - .31, .079, .091, .069);
    this.add(this.cylinder, '#56452d', x - .195, .744, z - .31, .008, .29, .008);
    this.add(this.block, yellow, x - .195, .593, z - .31, .077, .042, .046);
  }

  coast() {
    // A few reef clusters follow the coastline normals, leaving the harbour entrance clear.
    COASTLINE.forEach((point, index) => {
      if (index % 3 || Math.abs(point.y - 600) < 70) return;
      const { x, z } = worldPoint(point);
      const next = worldPoint(COASTLINE[(index + 1) % COASTLINE.length]);
      const bearing = Math.atan2(x - next.x, next.z - z);
      for (let j = 0; j < 4; j++) {
        const radius = .065 + scenerySeed(`reef-${index}-${j}`) * .085;
        const theta = bearing + j * .48 - .65;
        const offset = .37 + scenerySeed(`shoal-${j}-${index}`) * .32;
        this.add(this.crag, j % 2 ? '#937d66' : '#776c63', x + Math.cos(theta) * offset,
          -.332, z + Math.sin(theta) * offset, radius, radius * 1.25, radius * .85, theta);
      }
    });
    // Striped lighthouse on a rocky spur at the mouth of the gulf.
    const { x, z } = worldPoint({ x: 27, y: 965 });
    this.add(this.crag, '#7e705f', x, -.255, z, .39, .29, .37);
    this.add(this.crag, '#a08c74', x - .23, -.28, z + .17, .2, .19, .18);
    this.add(this.crag, '#675e53', x + .29, -.318, z - .15, .16, .15, .12);
    this.add(this.cylinder, '#625555', x, .016, z, .166, .076, .166);
    for (let i = 0; i < 4; i++) {
      const r = .113 - i * .009;
      this.add(this.cylinder, i % 2 ? '#eee5ce' : '#c84935', x, .112 + .12 * i, z, r, .12, r);
    }
    this.add(this.cylinder, '#384246', x, .54, z, .122, .036, .122);
    this.add(this.cylinder, '#ffe690', x, .608, z, .069, .103, .069);
    this.add(this.peak, '#b43621', x, .71, z, .126, .122, .126);
  }
}
