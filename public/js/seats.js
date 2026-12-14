/**
 * ==========================================================
 * CINECLOUD - SEAT MAP 2.0 & SELECTION (public/js/seats.js)
 * Natural seat sorting, VIP Best-View Zone, Aisle, Recommender,
 * Orphan-seat detection, Keyboard nav & 409 conflict recovery
 * ==========================================================
 */

const Seats = (() => {
  let currentShowtime = null;
  let currentMovie = null;
  let selectedSeats = new Set();
  let occupiedSeats = new Set();
  let conflictFlashSeats = new Set();
  let lastSyncedAt = null;
  let seatMapSeq = 0;
  let currentConfig = {
    rows: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    seatsPerRow: 10,
    vipRows: ['E', 'F', 'G'],
    aisleAfter: 5
  };

  function getApi() {
    if (typeof API !== 'undefined') return API;
    if (typeof window !== 'undefined' && window.API) return window.API;
    if (typeof global !== 'undefined' && global.API) return global.API;
    return null;
  }

  function getI18n() {
    if (typeof I18n !== 'undefined') return I18n;
    if (typeof window !== 'undefined' && window.I18n) return window.I18n;
    return null;
  }

  function parseSeatLabel(label) {
    const m = String(label || '').trim().toUpperCase().match(/^([A-Z]+)(\d+)$/);
    if (!m) return { row: String(label || ''), col: 0 };
    return { row: m[1], col: Number(m[2]) };
  }

  function compareSeatLabels(a, b) {
    const pa = parseSeatLabel(a);
    const pb = parseSeatLabel(b);
    if (pa.row !== pb.row) return pa.row.localeCompare(pb.row);
    return pa.col - pb.col;
  }

  function sortSeatLabels(list) {
    return Array.from(list || []).sort(compareSeatLabels);
  }

  function computeTheaterConfig(showtime) {
    let totalRows = Number(showtime?.total_rows);
    let seatsPerRow = Number(showtime?.seats_per_row);

    if (!totalRows || !seatsPerRow) {
      const theaterName = (showtime?.theater || '').toLowerCase();
      if (theaterName.includes('phòng 2') || theaterName.includes('room 2')) {
        totalRows = 6;
        seatsPerRow = 8;
      } else {
        totalRows = 8;
        seatsPerRow = 10;
      }
    }

    const alphabet = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];
    const rows = alphabet.slice(0, Math.min(totalRows, alphabet.length));

    const startVipIdx = Math.max(1, Math.floor(rows.length / 2) - 1);
    const endVipIdx = Math.min(rows.length, startVipIdx + 3);
    const vipRows = rows.slice(startVipIdx, endVipIdx);
    const aisleAfter = Math.ceil(seatsPerRow / 2);

    return { rows, seatsPerRow, vipRows, aisleAfter };
  }

  const DEMO_SEEDS = [
    ['A3', 'A4', 'C5', 'C6', 'F7', 'F8'],
    ['B2', 'B3', 'D4', 'D5', 'G5', 'G6'],
    ['E4', 'E5', 'E6', 'B1', 'B2'],
    ['C4', 'C7', 'D8', 'F3', 'F4']
  ];

  function getDemoSeedSeats(showtime) {
    const cfg = computeTheaterConfig(showtime);
    const showtimeId = typeof showtime === 'object' ? showtime?.id : showtime;
    const index = Math.abs(Number(showtimeId) || 1) % DEMO_SEEDS.length;
    return DEMO_SEEDS[index].filter(label => {
      const p = parseSeatLabel(label);
      return cfg.rows.includes(p.row) && p.col >= 1 && p.col <= cfg.seatsPerRow;
    });
  }

  function generateMockOccupiedSeats(showtimeId) {
    getDemoSeedSeats({
      id: showtimeId,
      total_rows: currentConfig.rows.length,
      seats_per_row: currentConfig.seatsPerRow
    }).forEach(label => occupiedSeats.add(label));
  }

  async function fetchBookedSeats(showtimeId) {
    const api = getApi();
    if (!api) return { seats: [], endpointMissing: false, error: null };
    if (typeof api.getBookedSeatsWithMeta === 'function') {
      return await api.getBookedSeatsWithMeta(showtimeId);
    }
    if (typeof api.getBookedSeats === 'function') {
      const seats = await api.getBookedSeats(showtimeId);
      return { seats: Array.isArray(seats) ? seats : [], endpointMissing: false, error: null };
    }
    return { seats: [], endpointMissing: false, error: null };
  }

  async function initSeatMap(movie, showtime, containerEl) {
    currentMovie = movie;
    currentShowtime = showtime;
    const seq = ++seatMapSeq;
    selectedSeats.clear();
    occupiedSeats.clear();
    conflictFlashSeats.clear();

    currentConfig = computeTheaterConfig(showtime);

    const api = getApi();
    const isDemo = Boolean(api && typeof api.isDemoMode === 'function' && api.isDemoMode());

    // Strict isolation: ONLY generate mock occupied seats in Demo Mode
    if (isDemo) {
      generateMockOccupiedSeats(showtime.id);
    }

    let endpointMissing = false;
    let loadError = null;
    try {
      const res = await fetchBookedSeats(showtime.id);
      if (seq !== seatMapSeq) {
        return { stale: true, totalSeats: 0, occupiedCount: 0, availableCount: 0, endpointMissing: false, error: null };
      }
      endpointMissing = Boolean(res.endpointMissing);
      if (Array.isArray(res.seats)) {
        res.seats.forEach(label => occupiedSeats.add(String(label).toUpperCase()));
      }
    } catch (e) {
      if (seq !== seatMapSeq) {
        return { stale: true, totalSeats: 0, occupiedCount: 0, availableCount: 0, endpointMissing: false, error: null };
      }
      loadError = e.message || 'Failed to load booked seats';
    }

    lastSyncedAt = new Date();
    renderSeats(containerEl);
    updateSummary();

    const totalSeats = currentConfig.rows.length * currentConfig.seatsPerRow;
    return {
      totalSeats,
      occupiedCount: occupiedSeats.size,
      availableCount: Math.max(0, totalSeats - occupiedSeats.size),
      endpointMissing,
      error: loadError
    };
  }

  async function refreshSeatMap(containerEl) {
    if (!currentShowtime) return { changed: false, removedSelected: [] };
    const targetShowtimeId = currentShowtime.id;
    const seq = seatMapSeq;
    const api = getApi();
    const isDemo = Boolean(api && typeof api.isDemoMode === 'function' && api.isDemoMode());

    const nextOccupied = new Set();
    if (isDemo) {
      getDemoSeedSeats(currentShowtime).forEach(s => nextOccupied.add(s));
    }

    const res = await fetchBookedSeats(targetShowtimeId);
    if (seq !== seatMapSeq || !currentShowtime || Number(currentShowtime.id) !== Number(targetShowtimeId)) {
      return { changed: false, stale: true, removedSelected: [] };
    }
    if (Array.isArray(res.seats)) {
      res.seats.forEach(label => nextOccupied.add(String(label).toUpperCase()));
    }

    occupiedSeats = nextOccupied;
    const removedSelected = [];
    Array.from(selectedSeats).forEach(s => {
      if (occupiedSeats.has(s)) {
        selectedSeats.delete(s);
        removedSelected.push(s);
      }
    });

    if (removedSelected.length > 0) {
      conflictFlashSeats = new Set(removedSelected);
    } else {
      conflictFlashSeats.clear();
    }
    lastSyncedAt = new Date();
    renderSeats(containerEl);
    updateSummary();

    return {
      changed: true,
      removedSelected,
      endpointMissing: Boolean(res.endpointMissing)
    };
  }

  function applyConflictRecovery(liveBookedSeats = [], errorMessage = '') {
    const extraSeats = [];
    const matches = String(errorMessage || '').match(/\b([A-L]\d{1,2})\b/gi);
    if (matches) {
      matches.forEach(m => extraSeats.push(m.toUpperCase()));
    }

    const newlyTaken = new Set([
      ...(Array.isArray(liveBookedSeats) ? liveBookedSeats.map(s => String(s).toUpperCase()) : []),
      ...extraSeats
    ]);

    const conflictedSeats = [];
    Array.from(selectedSeats).forEach(seat => {
      if (newlyTaken.has(seat)) {
        conflictedSeats.push(seat);
        selectedSeats.delete(seat);
        occupiedSeats.add(seat);
      }
    });

    // If backend returned 409 without specific seat names or booked-seats endpoint unavailable,
    // mark all previously selected seats as conflicted if none matched explicitly
    newlyTaken.forEach(s => occupiedSeats.add(s));
    if (conflictedSeats.length === 0 && selectedSeats.size > 0 && extraSeats.length === 0 && (!liveBookedSeats || liveBookedSeats.length === 0)) {
      Array.from(selectedSeats).forEach(s => {
        conflictedSeats.push(s);
        selectedSeats.delete(s);
      });
    }

    conflictFlashSeats = new Set(conflictedSeats);
    lastSyncedAt = new Date();
    return {
      conflictedSeats: sortSeatLabels(conflictedSeats),
      remainingSelected: getSelectedSeats()
    };
  }

  function clearConflictFlash() {
    conflictFlashSeats.clear();
  }

  function buildSeatAriaLabel(seatLabel, isVip, isOccupied, isSelected) {
    const i18n = getI18n();
    const isEn = i18n && i18n.getLang() === 'en';
    const zone = isVip ? (isEn ? 'VIP Best View Zone' : 'VIP góc nhìn đẹp') : (isEn ? 'Normal' : 'Thường');
    const status = isOccupied
      ? (isEn ? 'Taken' : 'Đã đặt')
      : (isSelected ? (isEn ? 'Selected' : 'Đang chọn') : (isEn ? 'Available' : 'Còn trống'));
    return isEn ? `Seat ${seatLabel}, ${zone}, ${status}` : `Ghế ${seatLabel}, ${zone}, ${status}`;
  }

  function renderSeats(containerEl) {
    if (!containerEl) return;
    containerEl.innerHTML = '';

    const { rows, seatsPerRow, vipRows, aisleAfter } = currentConfig;
    const i18n = getI18n();
    const isEn = i18n && i18n.getLang() === 'en';

    rows.forEach((rowLetter, rowIdx) => {
      const rowDiv = document.createElement('div');
      rowDiv.className = 'seat-row';
      rowDiv.setAttribute('role', 'row');
      rowDiv.setAttribute('aria-label', isEn ? `Row ${rowLetter}` : `Hàng ${rowLetter}`);

      const leftLabel = document.createElement('div');
      leftLabel.className = 'seat-row-label';
      leftLabel.textContent = rowLetter;
      leftLabel.setAttribute('aria-hidden', 'true');
      rowDiv.appendChild(leftLabel);

      for (let col = 1; col <= seatsPerRow; col++) {
        if (aisleAfter > 0 && col === aisleAfter + 1) {
          const aisle = document.createElement('div');
          aisle.className = 'seat-aisle';
          aisle.setAttribute('aria-hidden', 'true');
          rowDiv.appendChild(aisle);
        }

        const seatLabel = `${rowLetter}${col}`;
        const isVip = vipRows.includes(rowLetter);
        const isOccupied = occupiedSeats.has(seatLabel);
        const isSelected = selectedSeats.has(seatLabel);
        const isConflict = conflictFlashSeats.has(seatLabel);

        const seatBtn = document.createElement('button');
        seatBtn.type = 'button';
        seatBtn.className = 'seat-btn';
        seatBtn.textContent = String(col);
        seatBtn.dataset.seat = seatLabel;
        seatBtn.dataset.rowIdx = String(rowIdx);
        seatBtn.dataset.col = String(col);
        seatBtn.setAttribute('aria-label', buildSeatAriaLabel(seatLabel, isVip, isOccupied, isSelected));
        seatBtn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
        seatBtn.title = buildSeatAriaLabel(seatLabel, isVip, isOccupied, isSelected);

        if (isVip) seatBtn.classList.add('vip');
        if (isOccupied) {
          seatBtn.classList.add('occupied');
          seatBtn.disabled = true;
        }
        if (isSelected) seatBtn.classList.add('selected');
        if (isConflict) seatBtn.classList.add('seat-conflict-shake');

        seatBtn.addEventListener('click', () => toggleSeat(seatLabel, seatBtn));
        seatBtn.addEventListener('keydown', (e) => handleSeatKeyDown(e, containerEl, rowIdx, col));
        rowDiv.appendChild(seatBtn);
      }

      const rightLabel = document.createElement('div');
      rightLabel.className = 'seat-row-label';
      rightLabel.textContent = rowLetter;
      rightLabel.setAttribute('aria-hidden', 'true');
      rowDiv.appendChild(rightLabel);

      containerEl.appendChild(rowDiv);
    });
  }

  function handleSeatKeyDown(e, containerEl, rowIdx, col) {
    const keyMap = {
      ArrowRight: [0, 1],
      ArrowLeft: [0, -1],
      ArrowDown: [1, 0],
      ArrowUp: [-1, 0]
    };
    const delta = keyMap[e.key];
    if (!delta) return;

    e.preventDefault();
    const { rows, seatsPerRow } = currentConfig;
    let r = rowIdx + delta[0];
    let c = col + delta[1];

    while (r >= 0 && r < rows.length && c >= 1 && c <= seatsPerRow) {
      const target = containerEl.querySelector(`button.seat-btn[data-row-idx="${r}"][data-col="${c}"]`);
      if (target && !target.disabled) {
        target.focus();
        return;
      }
      r += delta[0];
      c += delta[1];
    }
  }

  function toggleSeat(seatLabel, seatBtn) {
    const normalized = String(seatLabel || '').toUpperCase();
    if (occupiedSeats.has(normalized)) return;
    clearConflictFlash();

    if (selectedSeats.has(normalized)) {
      selectedSeats.delete(normalized);
      if (seatBtn) {
        seatBtn.classList.remove('selected');
        seatBtn.setAttribute('aria-pressed', 'false');
      }
    } else {
      if (selectedSeats.size >= 8) {
        const i18n = getI18n();
        const msg = i18n ? i18n.t('max_seats_toast') : 'Bạn chỉ có thể chọn tối đa 8 ghế cho mỗi đơn đặt';
        if (typeof window !== 'undefined' && window.App && window.App.showToast) {
          window.App.showToast(msg, 'info');
        }
        return;
      }
      selectedSeats.add(normalized);
      if (seatBtn) {
        seatBtn.classList.add('selected');
        seatBtn.setAttribute('aria-pressed', 'true');
      }
    }

    if (seatBtn) {
      const p = parseSeatLabel(normalized);
      const isVip = currentConfig.vipRows.includes(p.row);
      seatBtn.setAttribute('aria-label', buildSeatAriaLabel(normalized, isVip, false, selectedSeats.has(normalized)));
    }

    updateSummary();
  }

  function deselectSeat(seatLabel, containerEl) {
    const normalized = String(seatLabel || '').toUpperCase();
    if (!selectedSeats.has(normalized)) return;
    selectedSeats.delete(normalized);
    if (containerEl) {
      const btn = containerEl.querySelector(`button.seat-btn[data-seat="${normalized}"]`);
      if (btn) {
        btn.classList.remove('selected');
        btn.setAttribute('aria-pressed', 'false');
      }
    }
    updateSummary();
  }

  function clearSelectedSeats(containerEl) {
    selectedSeats.clear();
    clearConflictFlash();
    if (containerEl) {
      containerEl.querySelectorAll('button.seat-btn.selected').forEach(btn => {
        btn.classList.remove('selected');
        btn.setAttribute('aria-pressed', 'false');
      });
    }
    updateSummary();
  }

  /**
   * Detects single isolated available seats adjacent to the user's current selection
   * within each aisle block.
   */
  function findOrphanGaps(config = currentConfig, occupied = occupiedSeats, selected = selectedSeats) {
    if (!selected || selected.size === 0) return [];
    const { rows, seatsPerRow, aisleAfter } = config;
    const orphans = [];

    const isBlocked = (r, c) => {
      if (c < 1 || c > seatsPerRow) return true;
      const lbl = `${r}${c}`;
      return occupied.has(lbl) || selected.has(lbl);
    };

    const blocks = aisleAfter > 0 && aisleAfter < seatsPerRow
      ? [[1, aisleAfter], [aisleAfter + 1, seatsPerRow]]
      : [[1, seatsPerRow]];

    rows.forEach(r => {
      blocks.forEach(([startCol, endCol]) => {
        for (let c = startCol; c <= endCol; c++) {
          const lbl = `${r}${c}`;
          if (occupied.has(lbl) || selected.has(lbl)) continue;

          const leftIsWall = c === startCol;
          const rightIsWall = c === endCol;
          const leftBlocked = leftIsWall || isBlocked(r, c - 1);
          const rightBlocked = rightIsWall || isBlocked(r, c + 1);

          if (leftBlocked && rightBlocked) {
            const touchesSelected =
              (!leftIsWall && selected.has(`${r}${c - 1}`)) ||
              (!rightIsWall && selected.has(`${r}${c + 1}`));
            if (touchesSelected) {
              orphans.push(lbl);
            }
          }
        }
      });
    });

    return sortSeatLabels(orphans);
  }

  /**
   * 1-Click Best-Seat Recommender (1-4 contiguous seats, VIP center priority)
   */
  function recommendBestSeats(count = 2, containerEl = null) {
    const n = Math.min(8, Math.max(1, Number(count) || 2));
    const { rows, seatsPerRow, vipRows, aisleAfter } = currentConfig;
    const centerCol = (seatsPerRow + 1) / 2;

    // Order rows: VIP rows from middle outward, then remaining rows from middle outward
    const midRowIdx = Math.floor(rows.length / 2);
    const orderedRows = rows.slice().sort((a, b) => {
      const aVip = vipRows.includes(a) ? 0 : 1;
      const bVip = vipRows.includes(b) ? 0 : 1;
      if (aVip !== bVip) return aVip - bVip;
      return Math.abs(rows.indexOf(a) - midRowIdx) - Math.abs(rows.indexOf(b) - midRowIdx);
    });

    let bestCandidate = null;
    let bestScore = Infinity;

    for (const row of orderedRows) {
      for (let startCol = 1; startCol <= seatsPerRow - n + 1; startCol++) {
        const candidate = [];
        let valid = true;
        for (let offset = 0; offset < n; offset++) {
          const lbl = `${row}${startCol + offset}`;
          if (occupiedSeats.has(lbl)) {
            valid = false;
            break;
          }
          candidate.push(lbl);
        }
        if (!valid) continue;

        const endCol = startCol + n - 1;
        const crossesAisle = aisleAfter > 0 && startCol <= aisleAfter && endCol > aisleAfter;
        const groupCenter = (startCol + endCol) / 2;
        const distFromCenter = Math.abs(groupCenter - centerCol);

        const simSelected = new Set(candidate);
        const orphanCount = findOrphanGaps(currentConfig, occupiedSeats, simSelected).length;

        const rowPenalty = vipRows.includes(row) ? 0 : 25;
        const aislePenalty = crossesAisle ? 15 : 0;
        const orphanPenalty = orphanCount * 8;
        const score = rowPenalty + aislePenalty + orphanPenalty + distFromCenter;

        if (score < bestScore) {
          bestScore = score;
          bestCandidate = candidate;
        }
      }
    }

    if (!bestCandidate) return [];

    clearConflictFlash();
    selectedSeats = new Set(bestCandidate);
    if (containerEl) {
      renderSeats(containerEl);
    }
    updateSummary();
    return sortSeatLabels(bestCandidate);
  }

  function updateSummary() {
    if (typeof document === 'undefined') return;

    const listEl = document.getElementById('selectedSeatsPills');
    const countEl = document.getElementById('selectedSeatsCount');
    const priceEl = document.getElementById('totalPriceValue');
    const unitPriceEl = document.getElementById('unitPriceValue');
    const checkoutBtn = document.getElementById('confirmBookingBtn');
    const clearBtn = document.getElementById('clearSeatsBtn');
    const orphanEl = document.getElementById('orphanSeatWarning');
    const i18n = getI18n();

    const seatsArray = sortSeatLabels(selectedSeats);

    if (listEl) {
      if (seatsArray.length === 0) {
        const emptyLabel = i18n ? i18n.t('summary_no_seats') : 'Chưa có ghế nào';
        listEl.innerHTML = `<span class="summary-empty-hint">${emptyLabel}</span>`;
      } else {
        const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        listEl.innerHTML = seatsArray
          .map(s => `<span class="seat-badge">${esc(s)}<button type="button" class="seat-badge-remove" data-remove-seat="${esc(s)}" aria-label="Remove ${esc(s)}">&times;</button></span>`)
          .join('');
      }
    }

    if (clearBtn) {
      clearBtn.hidden = seatsArray.length === 0;
    }

    if (countEl) countEl.textContent = String(seatsArray.length);

    const unitPrice = currentShowtime ? Number(currentShowtime.price) || 90000 : 90000;
    if (unitPriceEl) {
      unitPriceEl.textContent = formatCurrency(unitPrice);
    }

    const total = seatsArray.length * unitPrice;
    if (priceEl) {
      priceEl.textContent = formatCurrency(total);
    }

    if (checkoutBtn) {
      checkoutBtn.disabled = seatsArray.length === 0;
    }

    if (orphanEl) {
      const orphans = findOrphanGaps();
      if (orphans.length > 0) {
        orphanEl.hidden = false;
        orphanEl.textContent = i18n
          ? i18n.t('orphan_warning', { seats: orphans.join(', ') })
          : `Lưu ý: Lựa chọn hiện tại có thể để lại 1 ghế trống lẻ (${orphans.join(', ')}). Bạn vẫn có thể tiếp tục đặt.`;
      } else {
        orphanEl.hidden = true;
        orphanEl.textContent = '';
      }
    }
  }

  function formatCurrency(amount) {
    const val = Number(amount) || 0;
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
  }

  function getSelectedSeats() {
    return sortSeatLabels(selectedSeats);
  }

  function getTotalPrice() {
    const unitPrice = currentShowtime ? Number(currentShowtime.price) || 90000 : 90000;
    return selectedSeats.size * unitPrice;
  }

  function getOccupiedSeats() {
    return sortSeatLabels(occupiedSeats);
  }

  function getCurrentConfig() {
    return { ...currentConfig };
  }

  function getLastSyncedAt() {
    return lastSyncedAt;
  }

  return {
    initSeatMap,
    refreshSeatMap,
    computeTheaterConfig,
    getDemoSeedSeats,
    compareSeatLabels,
    sortSeatLabels,
    renderSeats,
    toggleSeat,
    deselectSeat,
    clearSelectedSeats,
    findOrphanGaps,
    recommendBestSeats,
    applyConflictRecovery,
    clearConflictFlash,
    getSelectedSeats,
    getOccupiedSeats,
    getTotalPrice,
    getCurrentConfig,
    getLastSyncedAt,
    formatCurrency,
    updateSummary
  };
})();

if (typeof window !== 'undefined') {
  window.Seats = Seats;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Seats;
}
