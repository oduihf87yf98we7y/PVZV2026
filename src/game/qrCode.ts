// Pure TypeScript local QR Code generator (Byte mode, ECC Level L/M, Versions 1..8)
// Zero external APIs or runtime dependencies.

export interface QrMatrixResult {
  size: number;
  modules: boolean[][];
}

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecLen: number): number[] {
  let poly = [1];
  for (let i = 0; i < ecLen; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: number[], ecLen: number): number[] {
  const gen = rsGeneratorPoly(ecLen);
  const res = new Array(data.length + ecLen).fill(0);
  for (let i = 0; i < data.length; i++) res[i] = data[i];
  for (let i = 0; i < data.length; i++) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

interface VersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecPerBlock: number;
  blocks: Array<[number, number]>; // [count, dataPerBlock]
  alignCenters: number[];
}

// Level L specs for versions 1..8 (single or dual block structures per ISO/IEC 18004)
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, ecPerBlock: 7, blocks: [[1, 19]], alignCenters: [] },
  { version: 2, size: 25, dataCodewords: 34, ecPerBlock: 10, blocks: [[1, 34]], alignCenters: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecPerBlock: 15, blocks: [[1, 55]], alignCenters: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecPerBlock: 20, blocks: [[1, 80]], alignCenters: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecPerBlock: 26, blocks: [[1, 108]], alignCenters: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecPerBlock: 18, blocks: [[2, 68]], alignCenters: [6, 34] },
  { version: 7, size: 45, dataCodewords: 156, ecPerBlock: 20, blocks: [[2, 78]], alignCenters: [6, 22, 38] },
  { version: 8, size: 49, dataCodewords: 194, ecPerBlock: 24, blocks: [[2, 97]], alignCenters: [6, 24, 42] },
];

// BCH(15,5) format info for Level L (01) + masks 0..7, pre-XORed with 0x5412
const FORMAT_BITS_L = [
  0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976,
];

function encodeBytes(text: string): number[] {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(text));
  }
  const out: number[] = [];
  for (let i = 0; i < text.length; i++) {
    out.push(text.charCodeAt(i) & 0xff);
  }
  return out;
}

function buildDataCodewords(bytes: number[], spec: VersionSpec): number[] {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >> i) & 1);
    }
  };

  // Mode indicator 0100 (Byte)
  pushBits(0b0100, 4);
  // Character count (8 bits for v1..9)
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const totalBits = spec.dataCodewords * 8;
  const termLen = Math.min(4, totalBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let cw = 0;
    for (let b = 0; b < 8; b++) cw = (cw << 1) | bits[i + b];
    codewords.push(cw);
  }

  let padIdx = 0;
  while (codewords.length < spec.dataCodewords) {
    codewords.push(padIdx % 2 === 0 ? 0xec : 0x11);
    padIdx++;
  }
  return codewords;
}

function interleaveBlocks(codewords: number[], spec: VersionSpec): number[] {
  const dataBlocks: number[][] = [];
  const ecBlocks: number[][] = [];
  let offset = 0;
  for (const [count, len] of spec.blocks) {
    for (let i = 0; i < count; i++) {
      const slice = codewords.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsRemainder(slice, spec.ecPerBlock));
    }
  }

  const result: number[] = [];
  const maxDataLen = Math.max(...dataBlocks.map((b) => b.length));
  for (let col = 0; col < maxDataLen; col++) {
    for (const blk of dataBlocks) {
      if (col < blk.length) result.push(blk[col]);
    }
  }
  for (let col = 0; col < spec.ecPerBlock; col++) {
    for (const blk of ecBlocks) {
      result.push(blk[col]);
    }
  }
  return result;
}

function createEmptyGrid(size: number): { modules: boolean[][]; reserved: boolean[][] } {
  return {
    modules: Array.from({ length: size }, () => Array(size).fill(false)),
    reserved: Array.from({ length: size }, () => Array(size).fill(false)),
  };
}

function setReserved(
  modules: boolean[][],
  reserved: boolean[][],
  r: number,
  c: number,
  val: boolean,
): void {
  if (r < 0 || c < 0 || r >= modules.length || c >= modules.length) return;
  modules[r][c] = val;
  reserved[r][c] = true;
}

function placeFinder(modules: boolean[][], reserved: boolean[][], top: number, left: number): void {
  for (let dr = -1; dr <= 7; dr++) {
    for (let dc = -1; dc <= 7; dc++) {
      const r = top + dr;
      const c = left + dc;
      if (r < 0 || c < 0 || r >= modules.length || c >= modules.length) continue;
      const isDark =
        dr >= 0 &&
        dr <= 6 &&
        dc >= 0 &&
        dc <= 6 &&
        (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
      setReserved(modules, reserved, r, c, isDark);
    }
  }
}

function placeAlignment(modules: boolean[][], reserved: boolean[][], centerR: number, centerC: number): void {
  for (let dr = -2; dr <= 2; dr++) {
    for (let dc = -2; dc <= 2; dc++) {
      const isDark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
      setReserved(modules, reserved, centerR + dr, centerC + dc, isDark);
    }
  }
}

function applyFormatBits(modules: boolean[][], mask: number): void {
  const size = modules.length;
  const bits = FORMAT_BITS_L[mask];
  for (let i = 0; i <= 5; i++) {
    const bit = ((bits >> i) & 1) === 1;
    modules[8][i] = bit;
    modules[size - 1 - i][8] = bit;
  }
  modules[8][7] = ((bits >> 6) & 1) === 1;
  modules[size - 7][8] = ((bits >> 6) & 1) === 1;
  modules[8][8] = ((bits >> 7) & 1) === 1;
  modules[8][size - 8] = ((bits >> 7) & 1) === 1;
  modules[7][8] = ((bits >> 8) & 1) === 1;
  modules[8][size - 7] = ((bits >> 8) & 1) === 1;
  for (let i = 9; i < 15; i++) {
    const bit = ((bits >> i) & 1) === 1;
    modules[14 - i][8] = bit;
    modules[8][size - 15 + i] = bit;
  }
}

function maskPredicate(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0:
      return (r + c) % 2 === 0;
    case 1:
      return r % 2 === 0;
    case 2:
      return c % 3 === 0;
    case 3:
      return (r + c) % 3 === 0;
    case 4:
      return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5:
      return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6:
      return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default:
      return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function computePenalty(modules: boolean[][]): number {
  const n = modules.length;
  let penalty = 0;
  // Rule 1: runs of 5+ same color
  for (let r = 0; r < n; r++) {
    let run = 1;
    for (let c = 1; c < n; c++) {
      if (modules[r][c] === modules[r][c - 1]) {
        run++;
        if (run === 5) penalty += 3;
        else if (run > 5) penalty += 1;
      } else {
        run = 1;
      }
    }
  }
  for (let c = 0; c < n; c++) {
    let run = 1;
    for (let r = 1; r < n; r++) {
      if (modules[r][c] === modules[r - 1][c]) {
        run++;
        if (run === 5) penalty += 3;
        else if (run > 5) penalty += 1;
      } else {
        run = 1;
      }
    }
  }
  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = modules[r][c];
      if (v === modules[r][c + 1] && v === modules[r + 1][c] && v === modules[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }
  return penalty;
}

export function generateQrMatrix(text: string): QrMatrixResult {
  const bytes = encodeBytes(text);
  const spec =
    VERSION_SPECS.find((s) => bytes.length + 2 <= s.dataCodewords) ??
    VERSION_SPECS[VERSION_SPECS.length - 1];
  const clampedBytes = bytes.slice(0, spec.dataCodewords - 2);
  const dataCws = buildDataCodewords(clampedBytes, spec);
  const allCws = interleaveBlocks(dataCws, spec);

  const bits: boolean[] = [];
  for (const cw of allCws) {
    for (let b = 7; b >= 0; b--) {
      bits.push(((cw >> b) & 1) === 1);
    }
  }

  let bestMask = 0;
  let bestPenalty = Infinity;
  let bestModules: boolean[][] | null = null;

  for (let mask = 0; mask < 8; mask++) {
    const { modules, reserved } = createEmptyGrid(spec.size);
    placeFinder(modules, reserved, 0, 0);
    placeFinder(modules, reserved, 0, spec.size - 7);
    placeFinder(modules, reserved, spec.size - 7, 0);

    for (const r of spec.alignCenters) {
      for (const c of spec.alignCenters) {
        if ((r <= 8 && c <= 8) || (r <= 8 && c >= spec.size - 9) || (r >= spec.size - 9 && c <= 8)) {
          continue;
        }
        placeAlignment(modules, reserved, r, c);
      }
    }

    for (let i = 8; i < spec.size - 8; i++) {
      setReserved(modules, reserved, 6, i, i % 2 === 0);
      setReserved(modules, reserved, i, 6, i % 2 === 0);
    }

    // Reserve format areas + dark module
    for (let i = 0; i <= 8; i++) {
      if (!reserved[8][i]) reserved[8][i] = true;
      if (!reserved[i][8]) reserved[i][8] = true;
    }
    for (let i = spec.size - 8; i < spec.size; i++) {
      if (!reserved[8][i]) reserved[8][i] = true;
      if (!reserved[i][8]) reserved[i][8] = true;
    }
    setReserved(modules, reserved, spec.size - 8, 8, true);

    // Zigzag placement
    let bitIdx = 0;
    let upward = true;
    for (let right = spec.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let i = 0; i < spec.size; i++) {
        const r = upward ? spec.size - 1 - i : i;
        for (const c of [right, right - 1]) {
          if (!reserved[r][c]) {
            const rawBit = bitIdx < bits.length ? bits[bitIdx++] : false;
            modules[r][c] = maskPredicate(mask, r, c) ? !rawBit : rawBit;
          }
        }
      }
      upward = !upward;
    }

    applyFormatBits(modules, mask);
    const penalty = computePenalty(modules);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestModules = modules;
    }
  }

  void bestMask;
  return {
    size: spec.size,
    modules: bestModules ?? createEmptyGrid(spec.size).modules,
  };
}

export function buildMobileShareUrls(rawOriginOrUrl: string): {
  playUrl: string;
  installUrl: string;
  isLocalhost: boolean;
} {
  const trimmed = rawOriginOrUrl.trim() || 'http://localhost:3000';
  let normalized = trimmed;
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `http://${normalized}`;
  }
  try {
    const u = new URL(normalized);
    const host = u.hostname.toLowerCase();
    const isLocalhost = host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0';
    const cleanPlay = new URL(u.origin + (u.pathname === '/' ? '/' : u.pathname));
    const installUrlObj = new URL(cleanPlay.toString());
    installUrlObj.searchParams.set('install', '1');
    return {
      playUrl: cleanPlay.toString(),
      installUrl: installUrlObj.toString(),
      isLocalhost,
    };
  } catch {
    return {
      playUrl: trimmed,
      installUrl: `${trimmed}${trimmed.includes('?') ? '&' : '?'}install=1`,
      isLocalhost: /localhost|127\.0\.0\.1/i.test(trimmed),
    };
  }
}
