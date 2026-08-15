/**
 * Generate a 3D map-pin GLB: hair-thin metallic stick + glossy sphere head
 * + soft shadow disc at the base. Y-up, tip at Y=0, model height ~1.0.
 */

const SEG = 32;
const STICK_RINGS = 6;
const HEAD_RINGS = 24;
const SHADOW_RINGS = 3;

const STICK_RADIUS = 0.035;
const STICK_TOP = 0.62;
const HEAD_CENTER = 0.62 + 0.30;
const HEAD_RADIUS = 0.30;
const SHADOW_RADIUS = 0.22;

function buildPinGLB(r, g, b) {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];
  let vc = 0;

  // ── Shadow disc at base (dark, transparent-edged) ──────────────
  const shadowCenter = vc++;
  positions.push(0, 0.001, 0);
  normals.push(0, 1, 0);
  colors.push(0, 0, 0, 0.35);

  const shadowStart = vc;
  for (let ring = 1; ring <= SHADOW_RINGS; ring++) {
    const t = ring / SHADOW_RINGS;
    const rad = SHADOW_RADIUS * t;
    const alpha = 0.3 * (1 - t * t);
    for (let seg = 0; seg <= SEG; seg++) {
      const theta = (seg / SEG) * Math.PI * 2;
      positions.push(Math.cos(theta) * rad, 0.001, Math.sin(theta) * rad);
      normals.push(0, 1, 0);
      colors.push(0, 0, 0, alpha);
      vc++;
    }
  }
  // Shadow triangles: center fan + rings
  for (let seg = 0; seg < SEG; seg++) {
    indices.push(shadowCenter, shadowStart + seg, shadowStart + seg + 1);
  }
  for (let ring = 0; ring < SHADOW_RINGS - 1; ring++) {
    for (let seg = 0; seg < SEG; seg++) {
      const a = shadowStart + ring * (SEG + 1) + seg;
      const bv = a + SEG + 1;
      indices.push(a, bv, a + 1);
      indices.push(a + 1, bv, bv + 1);
    }
  }

  // ── Stick (hair-thin metallic cylinder) ────────────────────────
  const stickStart = vc;
  for (let ring = 0; ring <= STICK_RINGS; ring++) {
    const t = ring / STICK_RINGS;
    const y = t * STICK_TOP;
    // Taper: thin point at bottom, wider near head
    const rad = STICK_RADIUS * (0.15 + 0.85 * t);

    for (let seg = 0; seg <= SEG; seg++) {
      const theta = (seg / SEG) * Math.PI * 2;
      const nx = Math.cos(theta);
      const nz = Math.sin(theta);
      positions.push(nx * rad, y, nz * rad);
      normals.push(nx, 0, nz);

      // Nickel grey stick with metallic specular
      const nickel = 0.55 + 0.15 * t;
      const highlight = Math.pow(Math.max(0, nx * 0.7 + 0.7), 6) * 0.25;
      const sr = Math.min(1, nickel + highlight);
      colors.push(sr * 0.85, sr * 0.83, sr * 0.80, 1);
      vc++;
    }
  }
  for (let ring = 0; ring < STICK_RINGS; ring++) {
    for (let seg = 0; seg < SEG; seg++) {
      const a = stickStart + ring * (SEG + 1) + seg;
      const bv = a + SEG + 1;
      indices.push(a, bv, a + 1);
      indices.push(a + 1, bv, bv + 1);
    }
  }

  // ── Sphere head (glowing from inside, like a lamp) ──────────────
  const headStart = vc;

  for (let lat = 0; lat <= HEAD_RINGS; lat++) {
    const phi = (lat / HEAD_RINGS) * Math.PI;
    const sinPhi = Math.sin(phi);
    const cosPhi = Math.cos(phi);
    const y = HEAD_CENTER + HEAD_RADIUS * cosPhi;

    for (let seg = 0; seg <= SEG; seg++) {
      const theta = (seg / SEG) * Math.PI * 2;
      const nx = sinPhi * Math.cos(theta);
      const ny = cosPhi;
      const nz = sinPhi * Math.sin(theta);

      positions.push(HEAD_RADIUS * nx, y, HEAD_RADIUS * nz);
      normals.push(nx, ny, nz);

      // Inner glow: brightest at the face (center), dimmer at edges (rim)
      // Fresnel-like: edges darker = looks like light comes from inside
      const viewDot = Math.abs(nz);  // fake view direction = +Z
      const fresnel = Math.pow(viewDot, 0.6);
      const glow = 0.5 + 0.5 * fresnel;

      // Specular hotspot (top-right)
      const lx = 0.3, ly = 0.8, lz = 0.5;
      const ll = Math.sqrt(lx * lx + ly * ly + lz * lz);
      const spec = Math.pow(Math.max(0, (nx * lx + ny * ly + nz * lz) / ll), 16) * 0.4;

      // Saturated color + white spec = glowing lamp
      const cr = Math.min(1, r * glow * 1.3 + spec);
      const cg = Math.min(1, g * glow * 1.3 + spec);
      const cb = Math.min(1, b * glow * 1.3 + spec);
      colors.push(cr, cg, cb, 1);
      vc++;
    }
  }
  for (let lat = 0; lat < HEAD_RINGS; lat++) {
    for (let seg = 0; seg < SEG; seg++) {
      const a = headStart + lat * (SEG + 1) + seg;
      const bv = a + SEG + 1;
      indices.push(a, bv, a + 1);
      indices.push(a + 1, bv, bv + 1);
    }
  }

  return packGLB(
    new Float32Array(positions),
    new Float32Array(normals),
    new Float32Array(colors),
    new Uint16Array(indices)
  );
}

function packGLB(positions, normals, colors, indices) {
  const posBytes = positions.buffer.byteLength;
  const normBytes = normals.buffer.byteLength;
  const colorBytes = colors.buffer.byteLength;
  const idxBytes = indices.buffer.byteLength;
  const totalBufferBytes = posBytes + normBytes + colorBytes + idxBytes;
  const padded = (totalBufferBytes + 3) & ~3;

  const vertexCount = positions.length / 3;
  const indexCount = indices.length;

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (let i = 0; i < positions.length; i += 3) {
    minX = Math.min(minX, positions[i]);
    minY = Math.min(minY, positions[i + 1]);
    minZ = Math.min(minZ, positions[i + 2]);
    maxX = Math.max(maxX, positions[i]);
    maxY = Math.max(maxY, positions[i + 1]);
    maxZ = Math.max(maxZ, positions[i + 2]);
  }

  const gltf = {
    asset: { version: "2.0", generator: "mc-cesium" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{
      primitives: [{
        attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 },
        indices: 3,
        mode: 4,
      }],
    }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: vertexCount, type: "VEC3", min: [minX, minY, minZ], max: [maxX, maxY, maxZ] },
      { bufferView: 1, componentType: 5126, count: vertexCount, type: "VEC3" },
      { bufferView: 2, componentType: 5126, count: vertexCount, type: "VEC4" },
      { bufferView: 3, componentType: 5123, count: indexCount, type: "SCALAR" },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBytes, target: 34962 },
      { buffer: 0, byteOffset: posBytes, byteLength: normBytes, target: 34962 },
      { buffer: 0, byteOffset: posBytes + normBytes, byteLength: colorBytes, target: 34962 },
      { buffer: 0, byteOffset: posBytes + normBytes + colorBytes, byteLength: idxBytes, target: 34963 },
    ],
    buffers: [{ byteLength: padded }],
  };

  const jsonStr = JSON.stringify(gltf);
  const jsonBytes = new TextEncoder().encode(jsonStr);
  const jsonPad = (4 - (jsonBytes.length % 4)) % 4;
  const jsonChunkLen = jsonBytes.length + jsonPad;

  const glbLen = 12 + 8 + jsonChunkLen + 8 + padded;
  const glb = new ArrayBuffer(glbLen);
  const view = new DataView(glb);
  const u8 = new Uint8Array(glb);

  view.setUint32(0, 0x46546C67, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, glbLen, true);

  view.setUint32(12, jsonChunkLen, true);
  view.setUint32(16, 0x4E4F534A, true);
  u8.set(jsonBytes, 20);
  for (let i = 0; i < jsonPad; i++) u8[20 + jsonBytes.length + i] = 0x20;

  const binOffset = 20 + jsonChunkLen;
  view.setUint32(binOffset, padded, true);
  view.setUint32(binOffset + 4, 0x004E4942, true);
  const binStart = binOffset + 8;
  u8.set(new Uint8Array(positions.buffer), binStart);
  u8.set(new Uint8Array(normals.buffer), binStart + posBytes);
  u8.set(new Uint8Array(colors.buffer), binStart + posBytes + normBytes);
  u8.set(new Uint8Array(indices.buffer), binStart + posBytes + normBytes + colorBytes);

  return glb;
}

function hexToRGB(hex) {
  hex = hex.replace("#", "");
  return [
    parseInt(hex.substring(0, 2), 16) / 255,
    parseInt(hex.substring(2, 4), 16) / 255,
    parseInt(hex.substring(4, 6), 16) / 255,
  ];
}

export function createTeardropGLB(colorHex) {
  const [r, g, b] = hexToRGB(colorHex);
  return buildPinGLB(r, g, b);
}

export function createTeardropURL(colorHex) {
  const glb = createTeardropGLB(colorHex);
  const blob = new Blob([glb], { type: "model/gltf-binary" });
  return URL.createObjectURL(blob);
}
