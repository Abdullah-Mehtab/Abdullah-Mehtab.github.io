// ABOUTME: Loads the island built in Blender: one terrain that is both the picture and the collision shape, plus its roads.
// ABOUTME: Answers what the ground is at any point: its height, how sandy it is, and which road runs there.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import islandUrl from '../../assets/models/world/island.glb?url';
import { applyEveningShading } from './EveningLight.js';

// Base colours of the ground before light. The terrain's own data picks between them.
const GROUND_COLOURS = {
  grassDeep: 0x35633a,
  grassLight: 0x6f8f3e,
  grassDry: 0xa39a52,
  earth: 0x6b5a40,
  sandDry: 0xd9b98a,
  sandWet: 0x8f755c
};

// The grass colour at a point, as shader code shared by the ground and by the grass blades that stand on it, so
// a blade is always the colour of the ground under it.
// Where a point of the island falls in a texture made from the terrain's grid of points. Each point of the grid is
// one texel, and a texel's value sits at its centre: reading at p / span + 0.5 instead would find the height a
// little further out than p, half a metre at 100 m from the middle, which floats grass on any slope.
export const TERRAIN_UV_GLSL = `
vec2 terrainUv( vec2 p, float span, float grid ) {
	return ( p / span + 0.5 ) * ( grid - 1.0 ) / grid + 0.5 / grid;
}
`;

export const GROUND_COLOUR_GLSL = `
uniform vec3 u_grassDeep;
uniform vec3 u_grassLight;
uniform vec3 u_grassDry;
float groundHash( vec2 p ) {
	vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
	p3 += dot( p3, p3.yzx + 33.33 );
	return fract( ( p3.x + p3.y ) * p3.z );
}
float groundNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( groundHash( i ), groundHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( groundHash( i + vec2( 0.0, 1.0 ) ), groundHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
// Broad patches of deeper and lighter green, with drier ground showing through here and there.
vec3 groundGrassColour( vec2 p, float richness ) {
	float broad = groundNoise( p * 0.045 );
	float mid = groundNoise( p * 0.31 + 17.0 );
	vec3 grass = mix( u_grassDeep, u_grassLight, smoothstep( 0.3, 0.7, broad * 0.6 + richness * 0.4 ) );
	return mix( grass, u_grassDry, smoothstep( 0.7, 0.95, mid ) * 0.22 );
}
`;

// How strongly each road layer is pulled towards the camera in the depth buffer. The layers lie exactly on the
// terrain, at the same height, so nothing floats and nothing sinks; this alone decides which one is drawn.
const ROAD_LAYER_PULL = { shoulder: -2, surface: -4, marks: -6 };
// Sea bed deeper than this under the surface, in metres, is drawn in blocks of this many cells a side.
const SEA_BED_COARSE_BELOW = 1.6;
const SEA_BED_BLOCK = 4;

export async function loadIslandModel() {
  const gltf = await new GLTFLoader().loadAsync(islandUrl);
  return gltf.scene;
}

export class Island {
  constructor(world, model) {
    this.world = world;
    this.model = model;
    this.roads = [];
  }

  build() {
    const ground = this.model.getObjectByName('ground');
    if (!ground?.geometry) throw new Error('The island model has no terrain named "ground".');
    this.readTerrain(ground);
    this.coarsenDeepSeaBed(ground);
    this.dressGround(ground);

    this.roadGroup = new THREE.Group();
    this.roadGroup.name = 'roads';
    const roadMeshes = [];
    this.model.traverse((object) => {
      if (object.isMesh && object.name.startsWith('road_')) roadMeshes.push(object);
    });
    if (!roadMeshes.length) throw new Error('The island model has no roads.');
    for (const mesh of roadMeshes) this.dressRoad(mesh);
    if (!this.roads.length) throw new Error('No road in the island model carries a centre line.');

    this.world.scene.add(ground, this.roadGroup);
    this.world.physics.createFixedTrimesh([0, 0, 0], ground.geometry.attributes.position.array, ground.geometry.index.array, {
      debugName: 'ground_collider',
      visualName: 'ground',
      friction: 1.08,
      restitution: 0.01
    });
  }

  // The terrain is a square grid. Its heights and its data are copied into plain arrays so the game can ask about
  // any point without touching the mesh.
  readTerrain(ground) {
    const { grid, span, water_y: waterY } = ground.userData;
    const position = ground.geometry.attributes.position;
    const data = ground.geometry.attributes.color;
    if (!grid || !span || position.count !== grid * grid) {
      throw new Error(`The terrain is not the ${grid} by ${grid} grid its own properties describe (${position.count} points).`);
    }
    if (!data || data.itemSize !== 4) throw new Error('The terrain carries no four-channel data attribute.');
    if (!Number.isFinite(waterY)) throw new Error('The terrain does not say where sea level is.');
    this.grid = grid;
    this.span = span;
    this.waterY = waterY;
    this.heights = new Float32Array(grid * grid);
    this.sand = new Float32Array(grid * grid);
    this.data = new Uint8Array(grid * grid * 4);
    const cell = span / (grid - 1);
    for (let index = 0; index < position.count; index += 1) {
      const column = Math.round((position.getX(index) + span / 2) / cell);
      const row = Math.round((position.getZ(index) + span / 2) / cell);
      this.heights[row * grid + column] = position.getY(index);
      this.sand[row * grid + column] = data.getX(index);
      const at = (row * grid + column) * 4;
      this.data[at] = Math.round(data.getX(index) * 255);
      this.data[at + 1] = Math.round(data.getY(index) * 255);
      this.data[at + 2] = Math.round(data.getZ(index) * 255);
      this.data[at + 3] = Math.round(data.getW(index) * 255);
    }
    // The shader reads the data under its own name; "color" would make three tint the ground with it.
    ground.geometry.setAttribute('terrain', data);
    ground.geometry.deleteAttribute('color');
  }

  // Far out under deep water the sea bed is nearly flat and seen only as a tint through the water, so it does not
  // need a triangle pair every 2 m. Wherever a whole block of cells lies below that depth, its triangles are
  // replaced by one pair spanning the block. The points stay, because the height and data grids are read from them.
  coarsenDeepSeaBed(ground) {
    const position = ground.geometry.attributes.position;
    const index = ground.geometry.index.array;
    const grid = this.grid;
    const cell = this.span / (grid - 1);
    const blocksPerSide = Math.floor((grid - 1) / SEA_BED_BLOCK);
    const deepest = this.waterY - SEA_BED_COARSE_BELOW;
    const rowOf = (vertex) => Math.round((position.getZ(vertex) + this.span / 2) / cell);
    const columnOf = (vertex) => Math.round((position.getX(vertex) + this.span / 2) / cell);

    // Which blocks lie wholly under deep water, and the point that sits at each grid crossing.
    const isDeep = new Uint8Array(blocksPerSide * blocksPerSide).fill(1);
    const pointAt = new Int32Array(grid * grid).fill(-1);
    for (let vertex = 0; vertex < position.count; vertex += 1) pointAt[rowOf(vertex) * grid + columnOf(vertex)] = vertex;
    for (let row = 0; row < grid; row += 1) {
      for (let column = 0; column < grid; column += 1) {
        if (this.heights[row * grid + column] < deepest) continue;
        // A point on a block's edge belongs to every block it touches.
        for (const blockRow of new Set([Math.floor(row / SEA_BED_BLOCK), Math.floor((row - 1) / SEA_BED_BLOCK)])) {
          for (const blockColumn of new Set([Math.floor(column / SEA_BED_BLOCK), Math.floor((column - 1) / SEA_BED_BLOCK)])) {
            if (blockRow >= 0 && blockColumn >= 0 && blockRow < blocksPerSide && blockColumn < blocksPerSide) isDeep[blockRow * blocksPerSide + blockColumn] = 0;
          }
        }
      }
    }

    const kept = [];
    for (let at = 0; at < index.length; at += 3) {
      const corners = [index[at], index[at + 1], index[at + 2]];
      // The cell a triangle lies in is the one its middle falls in.
      const row = Math.floor(corners.reduce((sum, vertex) => sum + rowOf(vertex), 0) / 3);
      const column = Math.floor(corners.reduce((sum, vertex) => sum + columnOf(vertex), 0) / 3);
      const blockRow = Math.floor(row / SEA_BED_BLOCK);
      const blockColumn = Math.floor(column / SEA_BED_BLOCK);
      if (blockRow < blocksPerSide && blockColumn < blocksPerSide && isDeep[blockRow * blocksPerSide + blockColumn]) continue;
      kept.push(...corners);
    }
    for (let blockRow = 0; blockRow < blocksPerSide; blockRow += 1) {
      for (let blockColumn = 0; blockColumn < blocksPerSide; blockColumn += 1) {
        if (!isDeep[blockRow * blocksPerSide + blockColumn]) continue;
        const row = blockRow * SEA_BED_BLOCK;
        const column = blockColumn * SEA_BED_BLOCK;
        const a = pointAt[row * grid + column];
        const b = pointAt[(row + SEA_BED_BLOCK) * grid + column];
        const c = pointAt[(row + SEA_BED_BLOCK) * grid + column + SEA_BED_BLOCK];
        const d = pointAt[row * grid + column + SEA_BED_BLOCK];
        // Wound so the faces look up: with z growing down the rows and x along the columns, that is a, b, c.
        kept.push(a, b, c, a, c, d);
        // Where the neighbour keeps its fine cells, its points along the shared side do not lie exactly on the
        // straight edge of this block. Thin triangles close that hairline, wound both ways so they hide it
        // from above and below.
        const sides = [[-1, 0, (step) => [row, column + step]], [1, 0, (step) => [row + SEA_BED_BLOCK, column + step]],
          [0, -1, (step) => [row + step, column]], [0, 1, (step) => [row + step, column + SEA_BED_BLOCK]]];
        for (const [rowStep, columnStep, along] of sides) {
          const besideRow = blockRow + rowStep;
          const besideColumn = blockColumn + columnStep;
          if (besideRow < 0 || besideColumn < 0 || besideRow >= blocksPerSide || besideColumn >= blocksPerSide) continue;
          if (isDeep[besideRow * blocksPerSide + besideColumn]) continue;
          const edge = [];
          for (let step = 0; step <= SEA_BED_BLOCK; step += 1) {
            const [r, c] = along(step);
            edge.push(pointAt[r * grid + c]);
          }
          for (let step = 1; step < SEA_BED_BLOCK; step += 1) {
            kept.push(edge[0], edge[step], edge[step + 1], edge[0], edge[step + 1], edge[step]);
          }
        }
      }
    }
    ground.geometry.setIndex(kept);
  }

  dressGround(ground) {
    const material = new THREE.MeshLambertMaterial({ color: 0xffffff });
    material.name = 'ground';
    const colours = Object.fromEntries(Object.entries(GROUND_COLOURS).map(([name, hex]) => [`u_${name}`, { value: new THREE.Color(hex) }]));
    this.groundColourUniforms = colours;
    // Where grass blades stand: the centre of their patch and its half width. The grass sets these. Under the
    // blades the ground is drawn darker, as the earth between them; with no blades it shows the grass colour.
    this.grassCover = { u_grassCentre: { value: new THREE.Vector2() }, u_grassReach: { value: 0 } };
    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, colours, this.grassCover);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 terrain;\nvarying vec4 vTerrain;\nvarying vec2 vGroundPosition;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTerrain = terrain;\nvGroundPosition = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
varying vec4 vTerrain;
varying vec2 vGroundPosition;
uniform vec3 u_earth;
uniform vec3 u_sandDry;
uniform vec3 u_sandWet;
uniform vec2 u_grassCentre;
uniform float u_grassReach;
${GROUND_COLOUR_GLSL}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
	float groundMid = groundNoise( vGroundPosition * 0.31 + 17.0 );
	float groundFine = groundNoise( vGroundPosition * 2.3 + 5.0 );
	// Under the blades the ground is darker than the grass colour; beyond them it is the grass colour, so the
	// edge of the bladed patch cannot be seen.
	float groundUnderBlades = u_grassReach > 0.0 ? 1.0 - smoothstep( 0.7, 0.98, length( vGroundPosition - u_grassCentre ) / u_grassReach ) : 0.0;
	vec3 groundGrass = groundGrassColour( vGroundPosition, vTerrain.g ) * mix( 1.0, 0.78, groundUnderBlades ) * ( 0.94 + groundFine * 0.12 );
	// Worn earth in a narrow, uneven strip beside the roads.
	float groundWorn = smoothstep( 0.3, 0.85, vTerrain.a * ( 0.6 + groundMid * 0.8 ) );
	groundGrass = mix( groundGrass, u_earth * ( 0.9 + groundFine * 0.2 ), groundWorn * 0.6 );
	// Sand takes over towards the coast along a ragged edge, and darkens where the sea wets it.
	float groundSandAmount = smoothstep( 0.4, 0.6, vTerrain.r + ( groundMid - 0.5 ) * 0.3 );
	vec3 groundSand = mix( u_sandDry, u_sandWet, smoothstep( 0.15, 0.85, vTerrain.b ) ) * ( 0.95 + groundFine * 0.1 );
	diffuseColor.rgb = mix( groundGrass, groundSand, groundSandAmount );`);
    };
    material.customProgramCacheKey = () => 'island-ground';
    ground.material = applyEveningShading(material);
    ground.receiveShadow = true;
    ground.castShadow = false;
  }

  dressRoad(mesh) {
    const layer = mesh.name.split('_').pop();
    if (!(layer in ROAD_LAYER_PULL)) throw new Error(`The road mesh "${mesh.name}" is not a shoulder, a surface or marks.`);
    const material = new THREE.MeshLambertMaterial({ color: mesh.material.color.clone(), side: THREE.DoubleSide });
    material.name = mesh.material.name;
    material.polygonOffset = true;
    // The dirt track is drawn under the paved roads where they meet.
    const pull = ROAD_LAYER_PULL[layer] + (mesh.userData.paved ? 0 : 1);
    material.polygonOffsetFactor = pull;
    material.polygonOffsetUnits = pull;
    mesh.material = applyEveningShading(material);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    this.roadGroup.add(mesh);

    if (layer !== 'surface') return;
    const { road_id: id, hierarchy, width, closed, centerline } = mesh.userData;
    if (!id || !Array.isArray(centerline) || centerline.length < 4) {
      throw new Error(`The road surface "${mesh.name}" carries no centre line.`);
    }
    this.roads.push({ id, name: id, hierarchy, width, closed: Boolean(closed), points: Float32Array.from(centerline) });
  }

  // Height of the ground at a point, read from the same grid the picture and the collider are made of.
  heightAt(x, z) {
    return this.sample(this.heights, x, z, this.heights[0]);
  }

  // 0 on grass, 1 on sand.
  sandAt(x, z) {
    return this.sample(this.sand, x, z, 0);
  }

  // How deep the sea is at a point. Zero or less on dry land.
  // The line round the island where the sea is this deep (0 is the waterline; below 0 is up the beach), as
  // points walked round the middle. Each is found by halving the stretch of a ray that holds the crossing.
  outlineAtDepth(depth, count = 96) {
    const points = [];
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2;
      const dx = Math.cos(angle);
      const dz = Math.sin(angle);
      // Walked in from the open sea, so the first land met is the coast. Halving the whole ray would take the
      // lagoon inland for the sea wherever a probe happened to land in it.
      let outside = this.span / 2;
      while (outside > 2 && this.depthAt(dx * (outside - 2), dz * (outside - 2)) >= depth) outside -= 2;
      let inside = outside - 2;
      for (let step = 0; step < 12; step += 1) {
        const middle = (inside + outside) / 2;
        if (this.depthAt(dx * middle, dz * middle) < depth) inside = middle;
        else outside = middle;
      }
      points.push([dx * inside, dz * inside]);
    }
    return points;
  }

  // The waterline of the water the island encloses, as points walked round its middle, or null if it encloses
  // none. Enclosed water is water over ground with no sand in it: the sand channel is 1 wherever the sea reaches.
  // One body of water is assumed, which is what the island has.
  inlandWaterOutline(count = 48) {
    const cell = this.span / (this.grid - 1);
    let sumX = 0;
    let sumZ = 0;
    let wet = 0;
    for (let row = 0; row < this.grid; row += 1) {
      for (let column = 0; column < this.grid; column += 1) {
        const x = column * cell - this.span / 2;
        const z = row * cell - this.span / 2;
        if (this.depthAt(x, z) > 0 && this.sandAt(x, z) < 0.5) { sumX += x; sumZ += z; wet += 1; }
      }
    }
    if (!wet) return null;
    const middle = [sumX / wet, sumZ / wet];
    const points = [];
    for (let index = 0; index < count; index += 1) {
      const angle = (index / count) * Math.PI * 2;
      let reach = 0;
      while (reach < 80 && this.depthAt(middle[0] + Math.cos(angle) * (reach + 0.5), middle[1] + Math.sin(angle) * (reach + 0.5)) > 0) reach += 0.5;
      points.push([middle[0] + Math.cos(angle) * reach, middle[1] + Math.sin(angle) * reach]);
    }
    return points;
  }

  depthAt(x, z) {
    return this.waterY - this.heightAt(x, z);
  }

  sample(values, x, z, outside) {
    const cell = this.span / (this.grid - 1);
    const fx = (x + this.span / 2) / cell;
    const fz = (z + this.span / 2) / cell;
    if (fx < 0 || fz < 0 || fx > this.grid - 1 || fz > this.grid - 1) return outside;
    const column = Math.min(this.grid - 2, Math.floor(fx));
    const row = Math.min(this.grid - 2, Math.floor(fz));
    const tx = fx - column;
    const tz = fz - row;
    const at = (r, c) => values[r * this.grid + c];
    // Each grid square is two triangles split along the diagonal from this corner to the far one, as in the mesh.
    return tz >= tx
      ? at(row, column) + (at(row + 1, column) - at(row, column)) * tz + (at(row + 1, column + 1) - at(row + 1, column)) * tx
      : at(row, column) + (at(row, column + 1) - at(row, column)) * tx + (at(row + 1, column + 1) - at(row, column + 1)) * tz;
  }

  // The road whose surface covers a point, widened by a margin, or null. Measured against the same centre line
  // the road mesh was built from.
  roadAt(x, z, margin = 0) {
    let best = null;
    let bestDistance = Infinity;
    for (const road of this.roads) {
      const reach = road.width / 2 + margin;
      const points = road.points;
      const count = points.length / 2;
      const segments = road.closed ? count : count - 1;
      for (let index = 0; index < segments; index += 1) {
        const ax = points[index * 2];
        const az = points[index * 2 + 1];
        const next = (index + 1) % count;
        const bx = points[next * 2] - ax;
        const bz = points[next * 2 + 1] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1)));
        const distance = Math.hypot(x - ax - bx * t, z - az - bz * t);
        if (distance <= reach && distance - road.width / 2 < bestDistance) {
          bestDistance = distance - road.width / 2;
          best = road;
        }
      }
    }
    return best;
  }

  // The nearest point in a road's right-hand lane, and the heading along the road there that is closest to the
  // heading asked for. Null when no road is within reach.
  roadPoseNear(x, z, heading, reach = 40) {
    let best = null;
    for (const road of this.roads) {
      if (road.hierarchy === 'dirt') continue;
      const points = road.points;
      const count = points.length / 2;
      const segments = road.closed ? count : count - 1;
      for (let index = 0; index < segments; index += 1) {
        const ax = points[index * 2];
        const az = points[index * 2 + 1];
        const next = (index + 1) % count;
        const bx = points[next * 2] - ax;
        const bz = points[next * 2 + 1] - az;
        const length = Math.hypot(bx, bz) || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (length * length)));
        const px = ax + bx * t;
        const pz = az + bz * t;
        const distance = Math.hypot(x - px, z - pz);
        if (distance > reach || (best && distance >= best.distance)) continue;
        // Keep clear of where another road joins, so the car is not put in the mouth of a junction.
        if (this.roads.some((other) => other !== road && this.distanceToRoad(other, px, pz) < other.width / 2 + road.width)) continue;
        let along = Math.atan2(bx, bz);
        if (Math.cos(along - heading) < 0) along += Math.PI;
        const lane = road.width / 4;
        best = { distance, x: px + Math.cos(along) * lane, z: pz - Math.sin(along) * lane, heading: along };
      }
    }
    return best;
  }

  distanceToRoad(road, x, z) {
    let nearest = Infinity;
    const points = road.points;
    for (let index = 0; index < points.length; index += 2) nearest = Math.min(nearest, Math.hypot(x - points[index], z - points[index + 1]));
    return nearest;
  }

  // A texture of the terrain's heights in metres, for the sea and the grass to read, so the shoreline is wherever the
  // terrain meets sea level. Half floats hold every height the island has to a few millimetres; eight bits spread
  // over the whole range would grow coarser with every metre the land rises, and move the waterline with it.
  getHeightTexture() {
    if (this.heightTexture) return this.heightTexture;
    let low = Infinity;
    for (const height of this.heights) low = Math.min(low, height);
    const halves = new Uint16Array(this.grid * this.grid);
    for (let index = 0; index < halves.length; index += 1) halves[index] = THREE.DataUtils.toHalfFloat(this.heights[index]);
    const texture = new THREE.DataTexture(halves, this.grid, this.grid, THREE.RedFormat, THREE.HalfFloatType);
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    this.heightTexture = { texture, low, span: this.span, grid: this.grid };
    return this.heightTexture;
  }

  // A texture of the terrain's data: red is sand, green is grass richness, blue is wetness, alpha is nearness to a road.
  getDataTexture() {
    if (this.dataTexture) return this.dataTexture;
    this.dataTexture = new THREE.DataTexture(this.data, this.grid, this.grid, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.dataTexture.magFilter = THREE.LinearFilter;
    this.dataTexture.minFilter = THREE.LinearFilter;
    this.dataTexture.needsUpdate = true;
    return this.dataTexture;
  }
}
