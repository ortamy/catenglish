/**
 * Pure TypeScript ISO/IEC 18004 QR Code Matrix Generator (Byte mode, single-block
 * Versions 2-M, 3-M, 4-L covering up to 78 bytes with exact GF(256) Reed-Solomon ECC).
 * Produces crisp, offline, scannable QR matrices with zero external network calls.
 */

export interface QrCodeMatrixResult {
  size: number;
  version: number;
  eccLevel: 'M' | 'L';
  maskPattern: number;
  modules: boolean[][];
}

interface QrVersionSpec {
  version: number;
  size: number;
  eccLevel: 'M' | 'L';
  eccIndicatorBits: number; // 0 = M, 1 = L
  dataCodewords: number;
  eccCodewords: number;
  alignmentCenters: number[];
}

const QR_SPECS: QrVersionSpec[] = [
  {
    version: 2,
    size: 25,
    eccLevel: 'M',
    eccIndicatorBits: 0b00,
    dataCodewords: 28,
    eccCodewords: 16,
    alignmentCenters: [6, 18],
  },
  {
    version: 3,
    size: 29,
    eccLevel: 'M',
    eccIndicatorBits: 0b00,
    dataCodewords: 44,
    eccCodewords: 26,
    alignmentCenters: [6, 22],
  },
  {
    version: 4,
    size: 33,
    eccLevel: 'L',
    eccIndicatorBits: 0b01,
    dataCodewords: 80,
    eccCodewords: 20,
    alignmentCenters: [6, 26],
  },
];

// GF(256) tables with primitive polynomial 0x11d (285)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) {
      x ^= 0x11d;
    }
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function buildRsGenerator(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function computeRsRemainder(data: Uint8Array, eccCount: number): Uint8Array {
  const gen = buildRsGenerator(eccCount);
  const work = new Uint8Array(data.length + eccCount);
  work.set(data, 0);

  for (let i = 0; i < data.length; i++) {
    const coef = work[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        work[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return work.slice(data.length);
}

function encodeUtf8Bytes(text: string): number[] {
  if (typeof TextEncoder !== 'undefined') {
    return Array.from(new TextEncoder().encode(text));
  }
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    bytes.push(text.charCodeAt(i) & 0xff);
  }
  return bytes;
}

function buildDataCodewords(bytes: number[], dataCodewords: number): Uint8Array {
  const bits: number[] = [];
  const pushBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) {
      bits.push((value >> i) & 1);
    }
  };

  // Mode 0100 (Byte), 8-bit character count (Versions 1..9)
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) {
    pushBits(b, 8);
  }

  const maxBits = dataCodewords * 8;
  const terminatorLen = Math.min(4, maxBits - bits.length);
  pushBits(0, terminatorLen);

  while (bits.length % 8 !== 0) {
    bits.push(0);
  }

  const out = new Uint8Array(dataCodewords);
  let byteIdx = 0;
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let b = 0; b < 8; b++) {
      val = (val << 1) | bits[i + b];
    }
    out[byteIdx++] = val;
  }

  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (byteIdx < dataCodewords) {
    out[byteIdx++] = padBytes[padIdx % 2];
    padIdx++;
  }

  return out;
}

function computeFormatBits(eccIndicatorBits: number, maskPattern: number): number {
  const data = (eccIndicatorBits << 3) | maskPattern;
  let rem = data << 10;
  const poly = 0x537;
  for (let bit = 14; bit >= 10; bit--) {
    if ((rem >> bit) & 1) {
      rem ^= poly << (bit - 10);
    }
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function maskCondition(mask: number, row: number, col: number): boolean {
  switch (mask) {
    case 0:
      return (row + col) % 2 === 0;
    case 1:
      return row % 2 === 0;
    case 2:
      return col % 3 === 0;
    case 3:
      return (row + col) % 3 === 0;
    case 4:
      return (Math.floor(row / 2) + Math.floor(col / 3)) % 2 === 0;
    case 5:
      return ((row * col) % 2) + ((row * col) % 3) === 0;
    case 6:
      return (((row * col) % 2) + ((row * col) % 3)) % 2 === 0;
    case 7:
    default:
      return (((row + col) % 2) + ((row * col) % 3)) % 2 === 0;
  }
}

function scoreMatrixPenalty(m: boolean[][]): number {
  const n = m.length;
  let penalty = 0;

  // Rule 1: 5+ consecutive same-color modules in rows/cols
  for (let r = 0; r < n; r++) {
    let run = 1;
    for (let c = 1; c < n; c++) {
      if (m[r][c] === m[r][c - 1]) {
        run++;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }
  for (let c = 0; c < n; c++) {
    let run = 1;
    for (let r = 1; r < n; r++) {
      if (m[r][c] === m[r - 1][c]) {
        run++;
      } else {
        if (run >= 5) penalty += 3 + (run - 5);
        run = 1;
      }
    }
    if (run >= 5) penalty += 3 + (run - 5);
  }

  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = m[r][c];
      if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) {
        penalty += 3;
      }
    }
  }

  // Rule 4: Dark ratio balance
  let darkCount = 0;
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (m[r][c]) darkCount++;
    }
  }
  const pct = (darkCount * 100) / (n * n);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  penalty += k * 10;

  return penalty;
}

export function generateQrCodeMatrix(text: string): QrCodeMatrixResult {
  const bytes = encodeUtf8Bytes(text);
  const spec =
    QR_SPECS.find((s) => bytes.length + 2 <= s.dataCodewords) ??
    QR_SPECS[QR_SPECS.length - 1];

  const clippedBytes = bytes.slice(0, spec.dataCodewords - 2);
  const dataCodewords = buildDataCodewords(clippedBytes, spec.dataCodewords);
  const eccCodewords = computeRsRemainder(dataCodewords, spec.eccCodewords);

  const allCodewords = new Uint8Array(dataCodewords.length + eccCodewords.length);
  allCodewords.set(dataCodewords, 0);
  allCodewords.set(eccCodewords, dataCodewords.length);

  const size = spec.size;
  const isReserved = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const baseModules = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const setFunctionModule = (r: number, c: number, dark: boolean) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    isReserved[r][c] = true;
    baseModules[r][c] = dark;
  };

  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = top + dr;
        const c = left + dc;
        if (r < 0 || r >= size || c < 0 || c >= size) continue;
        const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const isBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const isCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunctionModule(r, c, inBox && (isBorder || isCenter));
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Alignment patterns (skip corners overlapping finder patterns)
  for (const ar of spec.alignmentCenters) {
    for (const ac of spec.alignmentCenters) {
      const overlapsFinder =
        (ar <= 8 && ac <= 8) ||
        (ar <= 8 && ac >= size - 9) ||
        (ar >= size - 9 && ac <= 8);
      if (overlapsFinder) continue;

      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dist = Math.max(Math.abs(dr), Math.abs(dc));
          setFunctionModule(ar + dr, ac + dc, dist === 2 || dist === 0);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunctionModule(6, i, i % 2 === 0);
    setFunctionModule(i, 6, i % 2 === 0);
  }

  // Dark module + reserve format info cells
  setFunctionModule(size - 8, 8, true);
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      isReserved[8][i] = true;
      isReserved[i][8] = true;
    }
  }
  for (let i = 0; i < 8; i++) {
    isReserved[8][size - 1 - i] = true;
    isReserved[size - 1 - i][8] = true;
  }

  // Place data + ECC bits in standard upward/downward zigzag
  let bitIdx = 0;
  const totalBits = allCodewords.length * 8;
  let upward = true;
  for (let rightCol = size - 1; rightCol >= 1; rightCol -= 2) {
    if (rightCol === 6) rightCol = 5;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let offset = 0; offset < 2; offset++) {
        const c = rightCol - offset;
        if (!isReserved[r][c]) {
          let dark = false;
          if (bitIdx < totalBits) {
            const cw = allCodewords[bitIdx >> 3];
            dark = ((cw >> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          baseModules[r][c] = dark;
        }
      }
    }
    upward = !upward;
  }

  // Evaluate all 8 mask patterns and choose lowest penalty
  let bestMask = 0;
  let bestPenalty = Number.POSITIVE_INFINITY;
  let bestModules = baseModules;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = baseModules.map((row, r) =>
      row.map((val, c) => (isReserved[r][c] ? val : maskCondition(mask, r, c) ? !val : val))
    );

    const fmt = computeFormatBits(spec.eccIndicatorBits, mask);
    for (let i = 0; i < 15; i++) {
      const bit = ((fmt >> i) & 1) === 1;
      // Vertical + horizontal copy 1 (top-left)
      if (i < 6) {
        candidate[i][8] = bit;
      } else if (i < 8) {
        candidate[i + 1][8] = bit;
      } else {
        candidate[size - 15 + i][8] = bit;
      }

      if (i < 8) {
        candidate[8][size - 1 - i] = bit;
      } else if (i < 9) {
        candidate[8][7] = bit;
      } else {
        candidate[8][14 - i] = bit;
      }
    }

    const penalty = scoreMatrixPenalty(candidate);
    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      bestMask = mask;
      bestModules = candidate;
    }
  }

  return {
    size,
    version: spec.version,
    eccLevel: spec.eccLevel,
    maskPattern: bestMask,
    modules: bestModules,
  };
}
