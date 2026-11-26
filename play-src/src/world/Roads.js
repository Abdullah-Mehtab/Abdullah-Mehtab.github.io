// ABOUTME: Builds the visible driving routes and junction markings for /play.
// ABOUTME: Keeps roads visual-only so decorative route geometry cannot block the car.
import * as THREE from 'three';
import { applyEveningShading } from './EveningLight.js';
import { roadPaths, roadSegments } from './worldData.js';
import { mergeStaticMeshesInGroup } from './StaticBatching.js';

const ROAD_SURFACE_PRIORITY = {
  ring: 0,
  avenue: 1,
  street: 2,
  plaza: 3,
  security: 3,
  dirt: 2,
  bridge: 4
};

const FOUNDATION_ROAD_DRAW_RANK = {
  'farm-service': 10,
  'security-spur': 20,
  'campus-boulevard': 70,
  'coastal-loop': 90
};
const FOUNDATION_TERRAIN_COLLIDER_Y = 0.04;
const FOUNDATION_ROAD_BASE_Y = 0.066;
const FOUNDATION_ROAD_LAYER_STEP = 0.00016;
const FOUNDATION_ROAD_EDGE_OFFSET_Y = -0.00004;
const FOUNDATION_ROAD_LINE_OFFSET_Y = 0.00008;
const FOUNDATION_ROAD_MARK_OFFSET_Y = 0.00012;
const FOUNDATION_ROAD_RENDER_BASE = 1;
const FOUNDATION_ROAD_RENDER_STEP = 0.08;
const FOUNDATION_ROAD_CENTER_MARK_RENDER_ORDER = 2.1;

export class Roads {
  constructor(world) {
    this.world = world;
    this.segments = roadSegments;
    this.materialCache = new Map();
    this.detailDummy = new THREE.Object3D();
    this.surfaceSegments = createRoadSurfaceSegments(roadPaths);
    this.roadGroup = new THREE.Group();
    this.roadGroup.name = 'ROAD_Network';
  }

  build() {
    this.world.scene.add(this.roadGroup);
    this.addFoundationRoadGeometry();
    mergeStaticMeshesInGroup(this.roadGroup, {
      namePrefix: 'ROAD_batch',
      shouldSkip: (object) => object.isInstancedMesh,
      getBatchLabel: (object) => object.userData?.batchLabel
    });
    this.applyQuality();
  }

  applyQuality() {
    const simplifyRoadLayers = this.world.landscapeQuality === 'low';
    for (const mesh of this.roadGroup.children) {
      if (!mesh.isMesh) continue;
      if (isLowTierRoadLayer(mesh)) {
        mesh.visible = !simplifyRoadLayers;
      }
    }
  }

  addFoundationRoadGeometry() {
    const orderedPaths = [...roadPaths].sort(compareFoundationRoadDrawOrder);
    const centerMarks = [];
    let edgeMarks = 0;
    let throughPriorityPaths = 0;
    let minRoadY = Infinity;
    let maxRoadY = -Infinity;

    for (let index = 0; index < orderedPaths.length; index += 1) {
      const path = orderedPaths[index];
      const surfaceY = FOUNDATION_ROAD_BASE_Y + index * FOUNDATION_ROAD_LAYER_STEP;
      const edgeY = surfaceY + FOUNDATION_ROAD_EDGE_OFFSET_Y;
      const lineY = surfaceY + FOUNDATION_ROAD_LINE_OFFSET_Y;
      const markY = surfaceY + FOUNDATION_ROAD_MARK_OFFSET_Y;
      const renderBase = FOUNDATION_ROAD_RENDER_BASE + index * FOUNDATION_ROAD_RENDER_STEP;
      const edgeWidth = path.width + foundationRoadShoulderWidth(path) * 2;
      minRoadY = Math.min(minRoadY, edgeY);
      maxRoadY = Math.max(maxRoadY, markY);

      const edge = new THREE.Mesh(
        createPathRibbonGeometry(path.points, edgeWidth, path.closed, edgeY, 12),
        this.foundationRoadMaterialFromColor(foundationRoadEdgeColor(path), 1, renderBase)
      );
      edge.name = `ROAD_${path.id}_foundation_edge`;
      this.tagRoadMesh(edge, path, 'foundation_edge');
      edge.renderOrder = renderBase;
      edge.receiveShadow = true;
      this.roadGroup.add(edge);

      const surface = new THREE.Mesh(
        createPathRibbonGeometry(path.points, path.width, path.closed, surfaceY, 12),
        this.foundationRoadMaterialFromColor(foundationRoadSurfaceColor(path), 1, renderBase + 1)
      );
      surface.name = `ROAD_${path.id}_foundation_surface`;
      this.tagRoadMesh(surface, path, 'foundation_surface');
      surface.renderOrder = renderBase + 1;
      surface.receiveShadow = true;
      this.roadGroup.add(surface);

      if (path.hierarchy !== 'bridge') {
        edgeMarks += this.addFoundationLaneEdgeLines(path, lineY, renderBase + 2);
      }
      centerMarks.push(...createFoundationCenterMarkSpecs(path, markY));
      if (foundationRoadRank(path) >= 70) throughPriorityPaths += 1;
    }

    this.addFoundationCenterMarkInstances(centerMarks);
    this.roadGroup.userData.foundationFusedLayers = 0;
    this.roadGroup.userData.foundationGeometryLayers = orderedPaths.length;
    this.roadGroup.userData.foundationFullWidthPaths = roadPaths.length;
    this.roadGroup.userData.foundationRoadPolishMarks = centerMarks.length + edgeMarks;
    this.roadGroup.userData.foundationThroughRoadPriority = throughPriorityPaths;
    this.roadGroup.userData.foundationTexturePixelsPerUnit = 0;
    this.roadGroup.userData.foundationMinRoadY = Number(minRoadY.toFixed(5));
    this.roadGroup.userData.foundationMaxRoadY = Number(maxRoadY.toFixed(5));
    this.roadGroup.userData.foundationRoadHeightAboveCollider = Number((maxRoadY - FOUNDATION_TERRAIN_COLLIDER_Y).toFixed(5));
  }

  addFoundationLaneEdgeLines(path, y, renderOrder) {
    const material = this.foundationRoadMaterialFromColor(foundationRoadEdgeMarkColor(path), 0.34, renderOrder);
    const offset = path.width * 0.5 - 0.28;
    const lineWidth = path.hierarchy === 'avenue' ? 0.095 : 0.075;
    let count = 0;
    for (const side of [-1, 1]) {
      const line = new THREE.Mesh(
        createPathRibbonGeometry(path.points, lineWidth, path.closed, y, 12, offset * side),
        material
      );
      line.name = `ROAD_${path.id}_foundation_lane_edge_${side > 0 ? 'right' : 'left'}`;
      this.tagRoadMesh(line, path, 'foundation_lane_edge');
      line.renderOrder = renderOrder;
      line.receiveShadow = false;
      this.roadGroup.add(line);
      count += 1;
    }
    return count;
  }

  addFoundationCenterMarkInstances(specs) {
    if (!specs.length) return;
    const material = this.foundationRoadMaterialFromColor('#d9dccf', 0.48, FOUNDATION_ROAD_CENTER_MARK_RENDER_ORDER, true);
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.rotateX(-Math.PI / 2);
    applyWhiteVertexColors(geometry);
    const mesh = new THREE.InstancedMesh(geometry, material, specs.length);
    mesh.name = 'ROAD_Foundation_Center_Marks';
    mesh.renderOrder = FOUNDATION_ROAD_CENTER_MARK_RENDER_ORDER;
    mesh.frustumCulled = false;
    mesh.userData.batchLabel = 'foundation_center_marks';
    mesh.userData.roadPart = 'foundation_center_marks';
    const color = new THREE.Color();
    for (let index = 0; index < specs.length; index += 1) {
      const spec = specs[index];
      this.detailDummy.position.set(spec.x, spec.y, spec.z);
      this.detailDummy.rotation.set(0, spec.rotation, 0);
      this.detailDummy.scale.set(spec.width, 1, spec.length);
      this.detailDummy.updateMatrix();
      mesh.setMatrixAt(index, this.detailDummy.matrix);
      mesh.setColorAt(index, color.set(spec.color));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.roadGroup.add(mesh);
  }

  tagRoadMesh(mesh, path, part) {
    mesh.userData.batchLabel = `${path.hierarchy}_${part}`;
    mesh.userData.roadPathId = path.id;
    mesh.userData.roadHierarchy = path.hierarchy;
    mesh.userData.roadPart = part;
    return mesh;
  }

  foundationRoadMaterialFromColor(color, opacity, renderOrder, vertexColors = false) {
    const cacheKey = `foundation-road:${color}:${opacity}:${renderOrder}:${vertexColors ? 1 : 0}`;
    if (this.materialCache.has(cacheKey)) return this.materialCache.get(cacheKey);
    const material = applyEveningShading(new THREE.MeshLambertMaterial({
      color: new THREE.Color(color),
      transparent: opacity < 1,
      opacity,
      depthWrite: false,
      depthTest: true,
      side: THREE.DoubleSide,
      vertexColors
    }));
    material.polygonOffset = false;
    this.materialCache.set(cacheKey, material);
    return material;
  }

  getSurfaceAt(x, z, margin = 0.9) {
    let best = null;
    for (const segment of this.surfaceSegments) {
      const dx = x - segment.cx;
      const dz = z - segment.cz;
      const localX = Math.cos(segment.rotation) * dx - Math.sin(segment.rotation) * dz;
      const localZ = Math.sin(segment.rotation) * dx + Math.cos(segment.rotation) * dz;
      const halfWidth = segment.width / 2 + margin;
      const halfLength = segment.length / 2 + margin;
      if (Math.abs(localX) > halfWidth || Math.abs(localZ) > halfLength) continue;
      const lateral = Math.abs(localX) / Math.max(0.001, halfWidth);
      const longitudinal = Math.abs(localZ) / Math.max(0.001, halfLength);
      const score = segment.priority - lateral * 0.18 - longitudinal * 0.04;
      if (!best || score > best.score) {
        best = { score, path: segment.path };
      }
    }
    return best?.path || null;
  }
}

function isLowTierRoadLayer(mesh) {
  return /^ROAD_batch_.*_(curb|verge|lane_edge|center_mark)_\d+$/.test(mesh.name || '');
}

function applyWhiteVertexColors(geometry) {
  if (geometry.getAttribute('color')) return;
  const position = geometry.getAttribute('position');
  if (!position) return;
  const colors = new Float32Array(position.count * 3);
  colors.fill(1);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

function makePathCurve(points, closed) {
  const vectors = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(vectors, closed, 'centripetal', 0.35);
  curve.arcLengthDivisions = Math.max(64, points.length * 18);
  curve.updateArcLengths();
  return curve;
}

function createRoadSurfaceSegments(paths) {
  return paths.flatMap((path) => {
    const segments = [];
    const limit = path.closed ? path.points.length : path.points.length - 1;
    for (let index = 0; index < limit; index += 1) {
      const a = path.points[index];
      const b = path.points[(index + 1) % path.points.length];
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const length = Math.hypot(dx, dz);
      segments.push({
        path,
        cx: (a[0] + b[0]) / 2,
        cz: (a[1] + b[1]) / 2,
        width: path.width,
        length: length + path.width * 0.64,
        rotation: Math.atan2(dx, dz),
        priority: ROAD_SURFACE_PRIORITY[path.hierarchy] ?? 1
      });
    }
    return segments;
  });
}

function compareFoundationRoadDrawOrder(a, b) {
  const rankDifference = foundationRoadRank(a) - foundationRoadRank(b);
  if (rankDifference !== 0) return rankDifference;
  if (a.width !== b.width) return a.width - b.width;
  return (ROAD_SURFACE_PRIORITY[a.hierarchy] ?? 1) - (ROAD_SURFACE_PRIORITY[b.hierarchy] ?? 1);
}

function foundationRoadRank(path) {
  return FOUNDATION_ROAD_DRAW_RANK[path.id] || 50;
}

function foundationRoadShoulderWidth(path) {
  if (path.hierarchy === 'dirt') return 0.42;
  if (path.hierarchy === 'bridge') return 0.34;
  if (path.hierarchy === 'security' || path.hierarchy === 'stunt') return 0.36;
  return 0.44;
}

function createFoundationCenterMarkSpecs(path, y) {
  const curve = makePathCurve(path.points, path.closed);
  const totalLength = curve.getLength();
  const spacing = path.hierarchy === 'dirt' ? 16.5 : path.hierarchy === 'bridge' ? 12.5 : path.hierarchy === 'security' ? 11.5 : 14.5;
  const dashLength = path.hierarchy === 'security' ? 1.9 : path.hierarchy === 'dirt' ? 1.55 : 2.15;
  const dashWidth = path.hierarchy === 'avenue' ? 0.16 : 0.13;
  const specs = [];
  for (let distance = path.width * 1.6; distance < totalLength - path.width * 1.6; distance += spacing) {
    const t = distance / totalLength;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t);
    specs.push({
      x: point.x,
      y,
      z: point.z,
      rotation: Math.atan2(tangent.x, tangent.z),
      width: dashWidth,
      length: dashLength,
      color: foundationRoadMarkColor(path)
    });
  }
  return specs;
}

function foundationRoadSurfaceColor(path) {
  if (path.hierarchy === 'dirt') return '#755032';
  if (path.hierarchy === 'security') return '#0c2830';
  if (path.hierarchy === 'bridge') return '#263b41';
  if (path.hierarchy === 'stunt') return '#2d1c19';
  return '#111813';
}

function foundationRoadEdgeColor(path) {
  if (path.hierarchy === 'dirt') return '#9b7446';
  if (path.hierarchy === 'security') return '#153f47';
  if (path.hierarchy === 'bridge') return '#365158';
  if (path.hierarchy === 'stunt') return '#503028';
  return '#263128';
}

function foundationRoadMarkColor(path) {
  if (path.hierarchy === 'security') return '#7fe9ff';
  if (path.hierarchy === 'stunt') return '#ffb17c';
  if (path.hierarchy === 'bridge') return '#d4ecef';
  if (path.hierarchy === 'plaza') return '#d6d0bd';
  return '#d9dccf';
}

function foundationRoadEdgeMarkColor(path) {
  if (path.hierarchy === 'security') return '#59c8df';
  if (path.hierarchy === 'stunt') return '#d98661';
  if (path.hierarchy === 'plaza') return '#b9b39f';
  return '#aeb5a6';
}

function createPathRibbonGeometry(points, width, closed, y, samplesPerSegment = 8, offset = 0) {
  const curve = makePathCurve(points, closed);
  const divisions = Math.max(12, (closed ? points.length : points.length - 1) * samplesPerSegment);
  const vertexCount = (divisions + 1) * 2;
  const vertices = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const indices = [];
  let previous = null;
  let accumulated = 0;

  for (let i = 0; i <= divisions; i += 1) {
    const t = i / divisions;
    const point = curve.getPointAt(t);
    const tangent = curve.getTangentAt(t).normalize();
    const rightX = tangent.z;
    const rightZ = -tangent.x;
    const centerX = point.x + rightX * offset;
    const centerZ = point.z + rightZ * offset;

    if (previous) {
      accumulated += Math.hypot(centerX - previous.x, centerZ - previous.z);
    }
    previous = { x: centerX, z: centerZ };

    const left = i * 2;
    const right = left + 1;
    writeRibbonVertex(vertices, left, centerX - rightX * width * 0.5, y, centerZ - rightZ * width * 0.5);
    writeRibbonVertex(vertices, right, centerX + rightX * width * 0.5, y, centerZ + rightZ * width * 0.5);
    uvs[left * 2] = accumulated / 9;
    uvs[left * 2 + 1] = 0;
    uvs[right * 2] = accumulated / 9;
    uvs[right * 2 + 1] = 1;

    if (i < divisions) {
      indices.push(left, left + 2, right, right, left + 2, right + 2);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function writeRibbonVertex(vertices, index, x, y, z) {
  const cursor = index * 3;
  vertices[cursor] = x;
  vertices[cursor + 1] = y;
  vertices[cursor + 2] = z;
}

function stripe(value, center, halfWidth) {
  return 1 - smoothstep(halfWidth * 0.45, halfWidth, Math.abs(value - center));
}

function smoothstep(edge0, edge1, value) {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
