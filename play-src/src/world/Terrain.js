// ABOUTME: Builds the procedural toy-island terrain used by /play.
// ABOUTME: Replaces the old authored island GLB while keeping a stable visible driving floor.
import * as THREE from 'three';
import { ISLAND_RADIUS, roadSegments } from './worldData.js';
import { getIslandCoastPoints, makeIslandBandGeometry, makeIslandGeometry, pseudoRandom, WATER_Y } from './WorldMaterials.js';

export class Terrain {
  constructor(world) {
    this.world = world;
    this.reliefDummy = new THREE.Object3D();
  }

  build() {
    this.addBeachBase();
    this.addGrassPlateau();
    this.addCoastalEdges();
    this.addPhysicsFloor();
  }

  addBeachBase() {
    const beach = new THREE.Mesh(makeIslandGeometry(ISLAND_RADIUS, 156, 1.02), this.world.materials.sand);
    beach.name = 'ToyIslandBeachBase';
    beach.position.y = 0.025;
    beach.receiveShadow = true;
    this.world.scene.add(beach);

    const wetEdge = new THREE.Mesh(
      makeIslandBandGeometry(ISLAND_RADIUS, 0.985, 1.055, 156),
      this.world.materials.wetSandBlend
    );
    wetEdge.name = 'ToyIslandWetEdge';
    wetEdge.position.y = 0.042;
    wetEdge.renderOrder = 2;
    this.world.scene.add(wetEdge);
  }

  addGrassPlateau() {
    const grass = new THREE.Mesh(makeIslandGeometry(ISLAND_RADIUS, 156, 0.93), this.world.materials.ground);
    grass.name = 'ToyIslandGrassPlateau';
    grass.position.y = 0.062;
    grass.receiveShadow = true;
    this.world.scene.add(grass);

    const feather = new THREE.Mesh(
      makeIslandBandGeometry(ISLAND_RADIUS, 0.865, 0.955, 156),
      this.world.materials.grassSandBlend
    );
    feather.name = 'ToyIslandGrassToBeachFeather';
    feather.position.y = 0.078;
    feather.renderOrder = 3;
    this.world.scene.add(feather);
  }

  addFlatDetailInstances(name, specs, material, y) {
    const mesh = new THREE.InstancedMesh(createHorizontalPlaneGeometry(), material, specs.length);
    mesh.name = name;
    mesh.renderOrder = 38;
    specs.forEach((spec, index) => {
      this.reliefDummy.position.set(spec.x, y, spec.z);
      this.reliefDummy.rotation.set(0, spec.rotation, 0);
      this.reliefDummy.scale.set(spec.width, 1, spec.length);
      this.reliefDummy.updateMatrix();
      mesh.setMatrixAt(index, this.reliefDummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  }

  addCoastalEdges() {
    const cliff = new THREE.Mesh(
      makeIslandBandGeometry(ISLAND_RADIUS, 1.025, 1.052, 156),
      this.world.materials.shoreCliff
    );
    cliff.name = 'ToyIslandLowCliffEdge';
    cliff.position.y = WATER_Y + 0.33;
    cliff.receiveShadow = true;
    this.world.scene.add(cliff);
    this.addShorelineFoamBreaks();
  }

  addShorelineFoamBreaks() {
    const coastPoints = getIslandCoastPoints(ISLAND_RADIUS, 1.012, 156);
    const specs = [];
    for (let i = 0; i < 72; i += 1) {
      const angle = (i / 72) * Math.PI * 2;
      const pointIndex = Math.round((angle / (Math.PI * 2)) * coastPoints.length) % coastPoints.length;
      const [x, z] = coastPoints[pointIndex];
      if (isNearRoad(x, z, 3.8) && i % 3 !== 0) continue;
      const jitter = pseudoRandom(i * 9.73) - 0.5;
      specs.push({
        x,
        z,
        rotation: angle + Math.PI * 0.5 + jitter * 0.42,
        width: 0.08 + pseudoRandom(i * 13.1) * 0.08,
        length: 1.8 + pseudoRandom(i * 17.7) * 2.2
      });
    }
    const material = this.world.materials.foam.clone();
    material.opacity = 0.22;
    material.side = THREE.DoubleSide;
    material.polygonOffset = true;
    material.polygonOffsetFactor = -42;
    material.polygonOffsetUnits = -42;
    const mesh = this.addFlatDetailInstances('ToyIslandShorelineFoamBreaks', specs, material, 0.118);
    this.world.scene.add(mesh);
  }

  addPhysicsFloor() {
    const { vertices, indices } = makeIslandTopColliderMesh(ISLAND_RADIUS, 1.01, 112, 0.04);
    this.world.physics.createFixedTrimesh([0, 0, 0], vertices, indices, {
      debugName: 'ToyIslandTerrainCollider',
      visualName: 'ToyIslandBeachBase',
      friction: 1.08,
      restitution: 0.01
    });
  }
}

function makeIslandTopColliderMesh(radius, scale, segments, topY) {
  const points = getIslandCoastPoints(radius, scale, segments);
  const vertices = new Float32Array((1 + points.length) * 3);
  writeVertex(vertices, 0, 0, topY, 0);

  for (let i = 0; i < points.length; i += 1) {
    const [x, z] = points[i];
    writeVertex(vertices, 1 + i, x, topY, z);
  }

  const indices = new Uint32Array(points.length * 3);
  let cursor = 0;
  for (let i = 0; i < points.length; i += 1) {
    const next = (i + 1) % points.length;
    indices[cursor++] = 0;
    indices[cursor++] = 1 + next;
    indices[cursor++] = 1 + i;
  }
  return { vertices, indices };
}

function writeVertex(vertices, index, x, y, z) {
  const cursor = index * 3;
  vertices[cursor] = x;
  vertices[cursor + 1] = y;
  vertices[cursor + 2] = z;
}

function createHorizontalPlaneGeometry() {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    -0.5, 0, -0.5,
    0.5, 0, -0.5,
    0.5, 0, 0.5,
    -0.5, 0, 0.5
  ]), 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([
    0, 0,
    1, 0,
    1, 1,
    0, 1
  ]), 2));
  geometry.setIndex([0, 2, 1, 0, 3, 2]);
  geometry.computeVertexNormals();
  return geometry;
}

function isNearRoad(x, z, margin) {
  return roadSegments.some(([cx, cz, width, length, rotation]) => {
    const dx = x - cx;
    const dz = z - cz;
    const localX = Math.cos(rotation) * dx - Math.sin(rotation) * dz;
    const localZ = Math.sin(rotation) * dx + Math.cos(rotation) * dz;
    return Math.abs(localX) <= width / 2 + margin && Math.abs(localZ) <= length / 2 + margin;
  });
}
