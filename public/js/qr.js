/**
 * ==========================================================
 * CINECLOUD - PURE-JS ISO-18004 QR CODE & BOARDING PASS PNG
 * (public/js/qr.js) - Zero External Dependencies
 * ==========================================================
 */

const CineQR = (() => {
  // GF(256) with primitive polynomial 0x11d (285)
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

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(degree) {
    let poly = [1];
    for (let i = 0; i < degree; i++) {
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

  function rsComputeRemainder(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Array(ecLen).fill(0);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.shift();
      res.push(0);
      if (factor !== 0) {
        for (let j = 0; j < ecLen; j++) {
          res[j] ^= gfMul(gen[j + 1], factor);
        }
      }
    }
    return res;
  }

  // ISO/IEC 18004 ECC Level M parameters for Versions 1..14
  // [version, dataCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data, remainderBits]
  const VERSION_TABLE_M = [
    null,
    [1, 16, 10, 1, 16, 0, 0, 0],
    [2, 28, 16, 1, 28, 0, 0, 7],
    [3, 44, 26, 1, 44, 0, 0, 7],
    [4, 64, 18, 2, 32, 0, 0, 7],
    [5, 86, 24, 2, 43, 0, 0, 7],
    [6, 108, 16, 4, 27, 0, 0, 7],
    [7, 124, 18, 4, 31, 0, 0, 0],
    [8, 154, 22, 2, 38, 2, 39, 0],
    [9, 182, 22, 3, 36, 2, 37, 0],
    [10, 216, 26, 4, 43, 1, 44, 0],
    [11, 254, 30, 1, 50, 4, 51, 0],
    [12, 290, 22, 6, 36, 2, 37, 0],
    [13, 334, 22, 8, 37, 1, 38, 0],
    [14, 365, 24, 4, 40, 5, 41, 3]
  ];

  const ALIGNMENT_COORDS = [
    null,
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50],
    [6, 30, 54],
    [6, 32, 58],
    [6, 34, 62],
    [6, 26, 46, 66]
  ];

  function encodeUtf8Bytes(text) {
    const str = String(text ?? '');
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      let code = str.charCodeAt(i);
      if (code < 0x80) bytes.push(code);
      else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
      else bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    }
    return bytes;
  }

  function selectVersion(byteLen) {
    for (let v = 1; v < VERSION_TABLE_M.length; v++) {
      const dataCw = VERSION_TABLE_M[v][1];
      const countBits = v <= 9 ? 8 : 16;
      const bitCap = dataCw * 8;
      if (4 + countBits + byteLen * 8 <= bitCap) {
        return v;
      }
    }
    return 14;
  }

  function buildCodewords(bytes, version) {
    const [, dataCw, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data] = VERSION_TABLE_M[version];
    const countBits = version <= 9 ? 8 : 16;
    const maxBytes = Math.floor((dataCw * 8 - 4 - countBits) / 8);
    const payload = bytes.slice(0, maxBytes);
    if (bytes.length > maxBytes && payload.length > 0) {
      while (payload.length > 0 && (bytes[payload.length] & 0xc0) === 0x80) {
        payload.pop();
      }
    }

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) {
        bits.push((val >>> i) & 1);
      }
    };

    // Byte mode indicator 0100
    pushBits(0b0100, 4);
    pushBits(payload.length, countBits);
    payload.forEach(b => pushBits(b, 8));

    // Terminator up to 4 zero bits
    const remaining = dataCw * 8 - bits.length;
    for (let i = 0; i < Math.min(4, remaining); i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataBytes = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let b = 0; b < 8; b++) byte = (byte << 1) | bits[i + b];
      dataBytes.push(byte);
    }

    const pads = [0xec, 0x11];
    let padIdx = 0;
    while (dataBytes.length < dataCw) {
      dataBytes.push(pads[padIdx % 2]);
      padIdx++;
    }

    // Split into RS blocks
    const blocks = [];
    let offset = 0;
    for (let i = 0; i < g1Blocks; i++) {
      const slice = dataBytes.slice(offset, offset + g1Data);
      offset += g1Data;
      blocks.push({ data: slice, ec: rsComputeRemainder(slice, ecPerBlock) });
    }
    for (let i = 0; i < g2Blocks; i++) {
      const slice = dataBytes.slice(offset, offset + g2Data);
      offset += g2Data;
      blocks.push({ data: slice, ec: rsComputeRemainder(slice, ecPerBlock) });
    }

    const interleaved = [];
    const maxDataLen = Math.max(g1Data, g2Data);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of blocks) {
        if (i < blk.data.length) interleaved.push(blk.data[i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const blk of blocks) {
        interleaved.push(blk.ec[i]);
      }
    }
    return interleaved;
  }

  function createEmptyMatrix(size) {
    const modules = Array.from({ length: size }, () => new Array(size).fill(false));
    const isFunction = Array.from({ length: size }, () => new Array(size).fill(false));
    return { size, modules, isFunction };
  }

  function setFunctionModule(mat, r, c, dark) {
    if (r < 0 || r >= mat.size || c < 0 || c >= mat.size) return;
    mat.modules[r][c] = Boolean(dark);
    mat.isFunction[r][c] = true;
  }

  function drawFinderPattern(mat, r0, c0) {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= mat.size || c < 0 || c >= mat.size) continue;
        const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const onOuterBorder = dr === 0 || dr === 6 || dc === 0 || dc === 6;
        const inCenter = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
        setFunctionModule(mat, r, c, inOuter && (onOuterBorder || inCenter));
      }
    }
  }

  function drawAlignmentPattern(mat, cr, cc) {
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const dist = Math.max(Math.abs(dr), Math.abs(dc));
        setFunctionModule(mat, cr + dr, cc + dc, dist !== 1);
      }
    }
  }

  function drawFunctionPatterns(mat, version) {
    const size = mat.size;
    // Timing patterns
    for (let i = 0; i < size; i++) {
      setFunctionModule(mat, 6, i, i % 2 === 0);
      setFunctionModule(mat, i, 6, i % 2 === 0);
    }

    // Finder patterns + separators
    drawFinderPattern(mat, 0, 0);
    drawFinderPattern(mat, 0, size - 7);
    drawFinderPattern(mat, size - 7, 0);

    // Alignment patterns
    const coords = ALIGNMENT_COORDS[version] || [];
    for (let i = 0; i < coords.length; i++) {
      for (let j = 0; j < coords.length; j++) {
        const r = coords[i];
        const c = coords[j];
        if ((i === 0 && j === 0) || (i === 0 && j === coords.length - 1) || (i === coords.length - 1 && j === 0)) {
          continue;
        }
        drawAlignmentPattern(mat, r, c);
      }
    }

    // Reserve Format info areas
    for (let i = 0; i <= 8; i++) {
      if (i !== 6) {
        setFunctionModule(mat, 8, i, false);
        setFunctionModule(mat, i, 8, false);
      }
    }
    for (let i = size - 8; i < size; i++) {
      setFunctionModule(mat, 8, i, false);
      setFunctionModule(mat, i, 8, false);
    }
    // Dark module
    setFunctionModule(mat, size - 8, 8, true);

    // Reserve & draw Version info for V >= 7
    if (version >= 7) {
      let rem = version;
      for (let i = 0; i < 12; i++) {
        rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
      }
      const bits = (version << 12) | rem;
      for (let i = 0; i < 18; i++) {
        const bit = ((bits >>> i) & 1) !== 0;
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        setFunctionModule(mat, a, b, bit);
        setFunctionModule(mat, b, a, bit);
      }
    }
  }

  function placeDataBits(mat, codewords, remainderBits) {
    const size = mat.size;
    const allBits = [];
    for (const cw of codewords) {
      for (let b = 7; b >= 0; b--) allBits.push((cw >>> b) & 1);
    }
    for (let i = 0; i < remainderBits; i++) allBits.push(0);

    let bitIdx = 0;
    let upward = true;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < size; vert++) {
        const r = upward ? size - 1 - vert : vert;
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          if (!mat.isFunction[r][c]) {
            mat.modules[r][c] = bitIdx < allBits.length ? allBits[bitIdx] === 1 : false;
            bitIdx++;
          }
        }
      }
      upward = !upward;
    }
  }

  function getMaskBit(maskId, r, c) {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function applyMask(mat, maskId) {
    const size = mat.size;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!mat.isFunction[r][c] && getMaskBit(maskId, r, c)) {
          mat.modules[r][c] = !mat.modules[r][c];
        }
      }
    }
  }

  function drawFormatBits(mat, maskId) {
    // ECC M = 0 (00)
    const data = (0 << 3) | maskId;
    let rem = data;
    for (let i = 0; i < 10; i++) {
      rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    const bits = ((data << 10) | rem) ^ 0x5412;
    const size = mat.size;

    for (let i = 0; i <= 5; i++) setFunctionModule(mat, i, 8, ((bits >>> i) & 1) !== 0);
    setFunctionModule(mat, 7, 8, ((bits >>> 6) & 1) !== 0);
    setFunctionModule(mat, 8, 8, ((bits >>> 7) & 1) !== 0);
    setFunctionModule(mat, 8, 7, ((bits >>> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) setFunctionModule(mat, 8, 14 - i, ((bits >>> i) & 1) !== 0);

    for (let i = 0; i < 8; i++) setFunctionModule(mat, 8, size - 1 - i, ((bits >>> i) & 1) !== 0);
    for (let i = 8; i < 15; i++) setFunctionModule(mat, size - 15 + i, 8, ((bits >>> i) & 1) !== 0);
  }

  function computePenalty(mat) {
    const size = mat.size;
    const m = mat.modules;
    let penalty = 0;

    // N1: 5+ consecutive same color in rows & cols
    for (let r = 0; r < size; r++) {
      let runColor = m[r][0];
      let runLen = 1;
      for (let c = 1; c < size; c++) {
        if (m[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = m[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }
    for (let c = 0; c < size; c++) {
      let runColor = m[0][c];
      let runLen = 1;
      for (let r = 1; r < size; r++) {
        if (m[r][c] === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) penalty += 3 + (runLen - 5);
          runColor = m[r][c];
          runLen = 1;
        }
      }
      if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    // N2: 2x2 blocks
    for (let r = 0; r < size - 1; r++) {
      for (let c = 0; c < size - 1; c++) {
        const col = m[r][c];
        if (col === m[r][c + 1] && col === m[r + 1][c] && col === m[r + 1][c + 1]) {
          penalty += 3;
        }
      }
    }

    // N3: finder-like pattern 10111010000 or 00001011101
    const checkPattern = (line) => {
      let cnt = 0;
      for (let i = 0; i <= line.length - 11; i++) {
        const a = line[i] && !line[i + 1] && line[i + 2] && line[i + 3] && line[i + 4] && !line[i + 5] && line[i + 6] && !line[i + 7] && !line[i + 8] && !line[i + 9] && !line[i + 10];
        const b = !line[i] && !line[i + 1] && !line[i + 2] && !line[i + 3] && line[i + 4] && !line[i + 5] && line[i + 6] && line[i + 7] && line[i + 8] && !line[i + 9] && line[i + 10];
        if (a || b) cnt += 40;
      }
      return cnt;
    };
    for (let r = 0; r < size; r++) penalty += checkPattern(m[r]);
    for (let c = 0; c < size; c++) {
      const colArr = [];
      for (let r = 0; r < size; r++) colArr.push(m[r][c]);
      penalty += checkPattern(colArr);
    }

    // N4: dark module balance
    let darkCount = 0;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (m[r][c]) darkCount++;
      }
    }
    const percent = (darkCount * 100) / (size * size);
    const k = Math.floor(Math.abs(percent - 50) / 5);
    penalty += k * 10;

    return penalty;
  }

  /**
   * Generates a scannable QR Code matrix for arbitrary UTF-8 string.
   */
  function encode(text) {
    const bytes = encodeUtf8Bytes(text);
    const version = selectVersion(bytes.length);
    const size = version * 4 + 17;
    const codewords = buildCodewords(bytes, version);
    const remainderBits = VERSION_TABLE_M[version][7];

    const base = createEmptyMatrix(size);
    drawFunctionPatterns(base, version);
    placeDataBits(base, codewords, remainderBits);

    let bestMask = 0;
    let bestPenalty = Infinity;
    let bestModules = null;

    for (let mask = 0; mask < 8; mask++) {
      const clone = {
        size,
        modules: base.modules.map(row => row.slice()),
        isFunction: base.isFunction
      };
      applyMask(clone, mask);
      drawFormatBits(clone, mask);
      const pen = computePenalty(clone);
      if (pen < bestPenalty) {
        bestPenalty = pen;
        bestMask = mask;
        bestModules = clone.modules;
      }
    }

    return {
      version,
      size,
      mask: bestMask,
      ecc: 'M',
      modules: bestModules
    };
  }

  /**
   * Renders SVG string with crisp quiet zone (4 modules).
   */
  function toSvg(text, options = {}) {
    const qr = encode(text);
    const quiet = options.quietZone ?? 4;
    const fg = options.fg || '#0f172a';
    const bg = options.bg || '#ffffff';
    const total = qr.size + quiet * 2;
    const label = String(options.ariaLabel || 'QR Code').replace(/"/g, '&quot;');

    const paths = [];
    for (let r = 0; r < qr.size; r++) {
      let c = 0;
      while (c < qr.size) {
        if (qr.modules[r][c]) {
          const start = c;
          while (c < qr.size && qr.modules[r][c]) c++;
          paths.push(`M${start + quiet},${r + quiet}h${c - start}v1h-${c - start}z`);
        } else {
          c++;
        }
      }
    }

    return `<svg viewBox="0 0 ${total} ${total}" width="100%" height="100%" shape-rendering="crispEdges" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${paths.join('')}" fill="${fg}"/></svg>`;
  }

  /**
   * Renders QR code to a Canvas and returns PNG dataURL (browser only).
   */
  function toPngDataUrl(text, pixelSize = 360) {
    if (typeof document === 'undefined') return '';
    const qr = encode(text);
    const quiet = 4;
    const total = qr.size + quiet * 2;
    const scale = Math.max(4, Math.floor(pixelSize / total));
    const dim = total * scale;

    const canvas = document.createElement('canvas');
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = '#0f172a';

    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return canvas.toDataURL('image/png');
  }

  /**
   * Exports a clean full Boarding Pass PNG for a booking (browser only).
   */
  function exportBoardingPassPng(ticket) {
    if (typeof document === 'undefined') return '';
    const canvas = document.createElement('canvas');
    canvas.width = 760;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Background card
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 760, 420);

    // Top crimson/navy header band
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 760, 86);
    ctx.fillStyle = '#d91b42';
    ctx.fillRect(0, 82, 760, 6);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px "Be Vietnam Pro", Arial, sans-serif';
    ctx.fillText('CINECLOUD BOARDING PASS', 32, 46);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px "JetBrains Mono", monospace';
    ctx.fillText(ticket.isSimulated ? '[DEMO SIMULATION]' : 'CONFIRMED • POSTGRESQL', 32, 68);

    // Code top right
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(ticket.code || 'BK-000', 728, 52);
    ctx.textAlign = 'left';

    // Details left
    const rows = [
      ['MOVIE', ticket.movie || '--'],
      ['THEATER', ticket.theater || '--'],
      ['SHOWTIME', ticket.time || '--'],
      ['SEATS', ticket.seats || '--'],
      ['TOTAL', ticket.total || '--']
    ];
    let y = 135;
    rows.forEach(([label, val]) => {
      ctx.fillStyle = '#64748b';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillText(label, 32, y);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 18px "Be Vietnam Pro", Arial, sans-serif';
      const maxChars = label === 'SEATS' ? 46 : 36;
      const clipped = String(val).length > maxChars ? String(val).slice(0, maxChars - 1) + '…' : String(val);
      ctx.fillText(clipped, 32, y + 22, 435);
      y += 54;
    });

    // Dashed divider
    ctx.strokeStyle = '#cbd5e1';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(490, 108);
    ctx.lineTo(490, 396);
    ctx.stroke();
    ctx.setLineDash([]);

    // QR Code on right (ISO quiet zone = 4 modules + integer pixel grid for crisp camera scan)
    const qr = encode(ticket.payload || ticket.code || 'CINECLOUD');
    const quiet = 4;
    const total = qr.size + quiet * 2;
    const qrBoxPx = 224;
    const cell = Math.max(2, Math.floor(qrBoxPx / total));
    const drawnPx = total * cell;
    const ox = 513 + Math.floor((qrBoxPx - drawnPx) / 2);
    const oy = 118 + Math.floor((qrBoxPx - drawnPx) / 2);

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(513, 118, qrBoxPx, qrBoxPx);
    ctx.fillStyle = '#0f172a';
    for (let r = 0; r < qr.size; r++) {
      for (let c = 0; c < qr.size; c++) {
        if (qr.modules[r][c]) {
          ctx.fillRect(ox + (c + quiet) * cell, oy + (r + quiet) * cell, cell, cell);
        }
      }
    }

    ctx.fillStyle = '#475569';
    ctx.font = '12px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCAN AT CINEMA GATE', 513 + qrBoxPx / 2, 118 + qrBoxPx + 24);

    return canvas.toDataURL('image/png');
  }

  return {
    encode,
    toSvg,
    toPngDataUrl,
    exportBoardingPassPng
  };
})();

if (typeof window !== 'undefined') {
  window.CineQR = CineQR;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CineQR;
}
