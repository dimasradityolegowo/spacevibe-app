import { AREAS, CAFES, FEATURE_MODULES, QUICK_FILTERS } from './data.js';

const SORT_OPTIONS = [
  { id: 'nearest', label: 'Terdekat ↓' },
  { id: 'quietest', label: 'Paling Tenang' },
  { id: 'mostSeats', label: 'Kursi Terbanyak' },
  { id: 'mostOutlets', label: 'Colokan Terbanyak' },
];

const state = {
  searchQuery: '',
  selectedArea: 'Semua Area',
  activeFilters: new Set(['colokan']),
  sortBy: 'nearest',
  selectedCafeId: 'kopi-nugas',
  selectedFloor: 1,
  selectedSeatId: 'kn-1-04',
  legendFilter: 'all', // 'all' | 'tersedia' | 'segera' | 'penuh' | 'colokan'
  zoom: 1,
  alertEnabled: false,
  seatReminders: new Set(),
  lockedSeat: null, // { cafeId, cafeName, address, floor, seatId, seatCode, seatName, code, remainingSec }
  modalOpen: false,
  featureDrawerOpen: false,
  activeFeatureId: null,
};

let lockInterval = null;

// DOM Refs
const els = {
  searchInput: document.getElementById('searchInput'),
  clearSearchBtn: document.getElementById('clearSearchBtn'),
  areaToggleBtn: document.getElementById('areaToggleBtn'),
  areaChipLabel: document.getElementById('areaChipLabel'),
  areaMenu: document.getElementById('areaMenu'),
  quickFiltersRow: document.getElementById('quickFiltersRow'),
  activeLockPill: document.getElementById('activeLockPill'),
  activeLockPillText: document.getElementById('activeLockPillText'),
  featureGuideBtn: document.getElementById('featureGuideBtn'),
  placeCountSub: document.getElementById('placeCountSub'),
  sortBtn: document.getElementById('sortBtn'),
  sortLabel: document.getElementById('sortLabel'),
  sortMenu: document.getElementById('sortMenu'),
  cafeCardsList: document.getElementById('cafeCardsList'),
  seatAlertBanner: document.getElementById('seatAlertBanner'),
  alertBannerTitle: document.getElementById('alertBannerTitle'),
  alertBannerSub: document.getElementById('alertBannerSub'),
  alertToggleBadge: document.getElementById('alertToggleBadge'),
  canvasCafeName: document.getElementById('canvasCafeName'),
  canvasFloorTag: document.getElementById('canvasFloorTag'),
  simulateLiveBtn: document.getElementById('simulateLiveBtn'),
  canvasUpdatedAt: document.getElementById('canvasUpdatedAt'),
  canvasAddressWifi: document.getElementById('canvasAddressWifi'),
  vibeMeterWidget: document.getElementById('vibeMeterWidget'),
  vibeValueText: document.getElementById('vibeValueText'),
  vibeSpectrumFill: document.getElementById('vibeSpectrumFill'),
  vibeKnob: document.getElementById('vibeKnob'),
  vibePopover: document.getElementById('vibePopover'),
  vibeBreakdownList: document.getElementById('vibeBreakdownList'),
  floorLegend: document.getElementById('floorLegend'),
  floorSwitcher: document.getElementById('floorSwitcher'),
  zoomOutBtn: document.getElementById('zoomOutBtn'),
  zoomInBtn: document.getElementById('zoomInBtn'),
  zoomLabel: document.getElementById('zoomLabel'),
  floorPlanScaler: document.getElementById('floorPlanScaler'),
  roomShell: document.getElementById('roomShell'),
  windowLabelPill: document.getElementById('windowLabelPill'),
  zoneWindow: document.getElementById('zoneWindow'),
  cashierTitle: document.getElementById('cashierTitle'),
  cashierSub: document.getElementById('cashierSub'),
  zoneCommunal: document.getElementById('zoneCommunal'),
  communalLeftCol: document.getElementById('communalLeftCol'),
  communalRightCol: document.getElementById('communalRightCol'),
  communalTitle: document.getElementById('communalTitle'),
  communalSub: document.getElementById('communalSub'),
  zoneQuiet: document.getElementById('zoneQuiet'),
  quietZoneTitle: document.getElementById('quietZoneTitle'),
  quietGrid: document.getElementById('quietGrid'),
  zoneLounge: document.getElementById('zoneLounge'),
  floatingDetailCard: document.getElementById('floatingDetailCard'),
  dcStatusBadge: document.getElementById('dcStatusBadge'),
  dcStatusText: document.getElementById('dcStatusText'),
  dcZoneTag: document.getElementById('dcZoneTag'),
  dcTableTitle: document.getElementById('dcTableTitle'),
  dcTableSub: document.getElementById('dcTableSub'),
  dcOutletsVal: document.getElementById('dcOutletsVal'),
  dcWifiVal: document.getElementById('dcWifiVal'),
  dcNoiseVal: document.getElementById('dcNoiseVal'),
  dcLockTimerBox: document.getElementById('dcLockTimerBox'),
  dcBookingCode: document.getElementById('dcBookingCode'),
  dcTimerCountdown: document.getElementById('dcTimerCountdown'),
  dcNotice: document.getElementById('dcNotice'),
  dcCtaBtn: document.getElementById('dcCtaBtn'),
  dcCtaIcon: document.getElementById('dcCtaIcon'),
  dcCtaLabel: document.getElementById('dcCtaLabel'),
  dcLockedSecondaryActions: document.getElementById('dcLockedSecondaryActions'),
  dcOpenModalBtn: document.getElementById('dcOpenModalBtn'),
  dcCancelLockBtn: document.getElementById('dcCancelLockBtn'),
  lockConfirmModal: document.getElementById('lockConfirmModal'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  modalSeatName: document.getElementById('modalSeatName'),
  modalCafeNameAddr: document.getElementById('modalCafeNameAddr'),
  modalCountdown: document.getElementById('modalCountdown'),
  modalBookingCode: document.getElementById('modalBookingCode'),
  copyLocationBtn: document.getElementById('copyLocationBtn'),
  copyLocationLabel: document.getElementById('copyLocationLabel'),
  modalDoneBtn: document.getElementById('modalDoneBtn'),
  modalCancelLockBtn: document.getElementById('modalCancelLockBtn'),
  featureDrawer: document.getElementById('featureDrawer'),
  closeFeatureDrawerBtn: document.getElementById('closeFeatureDrawerBtn'),
  featureList: document.getElementById('featureList'),
  featureActiveDetail: document.getElementById('featureActiveDetail'),
  toastContainer: document.getElementById('toastContainer'),
  brandResetBtn: document.getElementById('brandResetBtn'),
};

// Helpers
function getAllSeats(cafe) {
  return [...(cafe.floors[1]?.seats || []), ...(cafe.floors[2]?.seats || [])];
}

function getCafeSummary(cafe) {
  const seats = getAllSeats(cafe);
  const avail = seats.filter(s => s.status === 'tersedia').length;
  const soon = seats.filter(s => s.status === 'segera').length;
  const full = seats.filter(s => s.status === 'penuh').length;
  return { avail, soon, full, total: seats.length };
}

function getSelectedCafe() {
  return CAFES.find(c => c.id === state.selectedCafeId) || CAFES[0];
}

function getSelectedFloorObj() {
  const cafe = getSelectedCafe();
  return cafe.floors[state.selectedFloor] || cafe.floors[1];
}

function getSelectedSeat() {
  const floorObj = getSelectedFloorObj();
  return (
    floorObj.seats.find(s => s.id === state.selectedSeatId) ||
    floorObj.seats.find(s => s.defaultSelected) ||
    floorObj.seats[0]
  );
}

function formatTimer(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function replayAnim(el, className) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
}

function showToast(msg) {
  const el = document.createElement('div');
  el.className = 'toast success';
  el.textContent = msg;
  els.toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// Filtering & Sorting Cafes
function getFilteredCafes() {
  const q = state.searchQuery.trim().toLowerCase();
  const filtered = CAFES.filter(cafe => {
    if (state.selectedArea !== 'Semua Area' && cafe.area !== state.selectedArea) return false;
    if (q) {
      const hay = `${cafe.name} ${cafe.area} ${cafe.address}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (state.activeFilters.has('colokan') && cafe.totalOutlets < 1) return false;
    if (state.activeFilters.has('tenang') && cafe.noiseDb > 48) return false;
    if (state.activeFilters.has('wifi') && cafe.wifiMbps < 100) return false;
    if (state.activeFilters.has('malam') && !cafe.openLate) return false;
    return true;
  });

  return filtered.sort((a, b) => {
    if (state.sortBy === 'quietest') return a.noiseDb - b.noiseDb;
    if (state.sortBy === 'mostSeats') return getCafeSummary(b).avail - getCafeSummary(a).avail;
    if (state.sortBy === 'mostOutlets') return b.totalOutlets - a.totalOutlets;
    return a.distanceKm - b.distanceKm;
  });
}

// Render Top Controls
function renderAreaMenu() {
  els.areaChipLabel.textContent = state.selectedArea;
  els.areaMenu.innerHTML = AREAS.map(
    area => `<button class="menu-option ${area === state.selectedArea ? 'active' : ''}" data-area="${area}" type="button">
      <span>${area}</span>${area === state.selectedArea ? '<span>✓</span>' : ''}
    </button>`
  ).join('');
}

function renderQuickFilters() {
  els.quickFiltersRow.innerHTML = QUICK_FILTERS.map(f => {
    const active = state.activeFilters.has(f.id);
    return `<button class="filter-chip ${active ? 'active' : ''}" data-filter="${f.id}" type="button">
      <span>${f.icon}</span>
      <span>${f.label}</span>
    </button>`;
  }).join('');
}

function renderSortMenu() {
  const current = SORT_OPTIONS.find(o => o.id === state.sortBy) || SORT_OPTIONS[0];
  els.sortLabel.textContent = current.label;
  els.sortMenu.innerHTML = SORT_OPTIONS.map(
    o => `<button class="menu-option ${o.id === state.sortBy ? 'active' : ''}" data-sort="${o.id}" type="button">
      <span>${o.label}</span>${o.id === state.sortBy ? '<span>✓</span>' : ''}
    </button>`
  ).join('');
}

// Render Left Panel Cafe Cards
function renderCafeCards() {
  const cafes = getFilteredCafes();
  els.placeCountSub.textContent = `${cafes.length} ruang kerja cocok • ${state.selectedArea}`;

  if (cafes.length === 0) {
    els.cafeCardsList.innerHTML = `
      <div class="empty-state-card">
        <strong>Tidak ada kafe yang cocok</strong>
        <p>Coba longgarkan filter cepat atau ganti kata kunci pencarian area.</p>
        <button id="resetEmptyFiltersBtn" class="btn-reset-filters" type="button">Reset Semua Filter</button>
      </div>
    `;
    document.getElementById('resetEmptyFiltersBtn')?.addEventListener('click', () => {
      state.searchQuery = '';
      state.selectedArea = 'Semua Area';
      state.activeFilters.clear();
      els.searchInput.value = '';
      els.clearSearchBtn.classList.add('hidden');
      renderAll();
      showToast('Semua filter direset');
    });
    return;
  }

  els.cafeCardsList.innerHTML = cafes.map((cafe, idx) => {
    const summary = getCafeSummary(cafe);
    const isActive = cafe.id === state.selectedCafeId;
    let badgeClass = 'badge-tersedia';
    let badgeText = `${summary.avail} Kursi Kosong`;
    if (summary.avail === 0 && summary.soon > 0) {
      badgeClass = 'badge-segera';
      badgeText = `${summary.soon} Segera Kosong`;
    } else if (summary.avail === 0 && summary.soon === 0) {
      badgeClass = 'badge-penuh';
      badgeText = 'Penuh (0 Kosong)';
    }

    return `
      <button class="cafe-card ${isActive ? 'active' : ''}" data-cafe-id="${cafe.id}" style="animation-delay:${idx * 35}ms" type="button">
        <div class="cafe-card-top">
          <img class="cafe-thumb" src="${cafe.image}" alt="${cafe.name}" />
          <div class="cafe-info-col">
            <div class="cafe-title-line">
              <span class="cafe-name">${cafe.name}</span>
              <span class="cafe-dist">${cafe.distanceKm.toFixed(1)} km</span>
            </div>
            <span class="cafe-area-hours">${cafe.area} • ${cafe.hours} • ⭐ ${cafe.rating}</span>
            <span class="status-badge ${badgeClass}">
              <span class="status-dot"></span>
              <span>${badgeText}</span>
            </span>
          </div>
        </div>
        <div class="cafe-divider"></div>
        <div class="cafe-metrics-row">
          <span class="metric-item">🔊 ${cafe.noiseDb} dB</span>
          <span class="metric-item">📶 ${cafe.wifiMbps} Mbps</span>
          <span class="metric-item">⚡ ${cafe.totalOutlets} Colokan</span>
        </div>
      </button>
    `;
  }).join('');
}

// Render Right Canvas Header & Equalizer Vibe Meter
function renderCanvasHeader() {
  const cafe = getSelectedCafe();
  const floorObj = getSelectedFloorObj();
  els.canvasCafeName.textContent = cafe.name;
  els.canvasFloorTag.textContent = floorObj.label;

  const updatedClean = cafe.updatedLabel.startsWith('Live') ? cafe.updatedLabel : `Live • ${cafe.updatedLabel}`;
  els.canvasUpdatedAt.textContent = updatedClean;
  els.canvasAddressWifi.textContent = `${cafe.address} • Wi-Fi ${cafe.wifiMbps} Mbps`;

  // Vibe Meter gradient spectrum position (30..80 dB -> 6..96%)
  const pct = Math.max(6, Math.min(96, ((cafe.noiseDb - 30) / 50) * 100));
  els.vibeSpectrumFill.style.width = `${pct}%`;
  els.vibeKnob.style.left = `${pct}%`;

  els.vibeMeterWidget.classList.remove('level-soon', 'level-full');
  els.vibeValueText.classList.remove('soon', 'full');

  if (cafe.noiseDb <= 46) {
    els.vibeKnob.style.borderColor = '#10B981';
  } else if (cafe.noiseDb <= 62) {
    els.vibeMeterWidget.classList.add('level-soon');
    els.vibeKnob.style.borderColor = '#F59E0B';
    els.vibeValueText.classList.add('soon');
  } else {
    els.vibeMeterWidget.classList.add('level-full');
    els.vibeKnob.style.borderColor = '#EF4444';
    els.vibeValueText.classList.add('full');
  }
  els.vibeValueText.textContent = `${cafe.noiseLabel} • ${cafe.noiseDb} dB`;

  els.vibeBreakdownList.innerHTML = cafe.vibeBreakdown.map(item => `
    <div class="vibe-breakdown-item">
      <span>${item.zone}</span>
      <strong>${item.db} dB (${item.label})</strong>
    </div>
  `).join('');
}

// Render Floor Plan Seats & Controls
function createSeatHTML(seat, selectedId) {
  const isLocked = state.lockedSeat && state.lockedSeat.seatId === seat.id;
  const isSelected = seat.id === selectedId;

  let dimmed = false;
  if (state.legendFilter === 'colokan' && seat.outlets === 0) dimmed = true;
  else if (state.legendFilter !== 'all' && state.legendFilter !== 'colokan' && seat.status !== state.legendFilter) {
    dimmed = true;
  }
  if (state.activeFilters.has('colokan') && seat.outlets === 0) dimmed = true;

  const isSofa = seat.seatType.toLowerCase().includes('sofa');
  const chairIcon = isSofa ? '🛋️' : '🪑';
  const tooltipText = seat.outlets > 0
    ? `${seat.code} • ${seat.outlets} Colokan`
    : `${seat.code} • Tanpa Colokan`;
  const subLabel = isLocked ? `${seat.label} (Dikunci)` : seat.label;

  return `
    <button
      class="seat-node-wrap seat-${seat.status} ${isSelected ? 'selected' : ''} ${isLocked ? 'locked' : ''} ${dimmed ? 'dimmed' : ''}"
      data-seat-id="${seat.id}"
      type="button"
    >
      <span class="seat-tooltip">${tooltipText}</span>
      <div class="chair-back"></div>
      <div class="desk-surface">
        ${seat.status === 'tersedia' ? '<span class="seat-pulse-dot" aria-hidden="true"></span>' : ''}
        <span>${seat.code}</span>
        <span class="desk-icons-row">
          <span>${chairIcon}</span>
          ${seat.outlets > 0 ? '<span class="power-pill">⚡</span>' : ''}
        </span>
      </div>
      <span class="seat-sub-label">${subLabel}</span>
    </button>
  `;
}

function renderFloorPlan() {
  const floorObj = getSelectedFloorObj();
  const seats = floorObj.seats;
  const selectedSeat = getSelectedSeat();
  state.selectedSeatId = selectedSeat.id;

  const countAvail = seats.filter(s => s.status === 'tersedia').length;
  const countSoon = seats.filter(s => s.status === 'segera').length;
  const countFull = seats.filter(s => s.status === 'penuh').length;

  els.floorLegend.innerHTML = `
    <button class="legend-filter-btn ${state.legendFilter === 'tersedia' ? 'active' : ''}" data-legend="tersedia" type="button">
      <span class="dot green"></span><span>Tersedia (${countAvail})</span>
    </button>
    <button class="legend-filter-btn ${state.legendFilter === 'segera' ? 'active' : ''}" data-legend="segera" type="button">
      <span class="dot amber"></span><span>Segera Kosong (${countSoon})</span>
    </button>
    <button class="legend-filter-btn ${state.legendFilter === 'penuh' ? 'active' : ''}" data-legend="penuh" type="button">
      <span class="dot red"></span><span>Penuh (${countFull})</span>
    </button>
    <button class="legend-filter-btn ${state.legendFilter === 'colokan' ? 'active' : ''}" data-legend="colokan" type="button">
      <span>⚡ Ada Colokan</span>
    </button>
  `;

  els.floorSwitcher.querySelectorAll('.floor-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.floor) === state.selectedFloor);
  });

  els.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
  els.floorPlanScaler.style.transform = `scale(${state.zoom})`;

  els.windowLabelPill.textContent = floorObj.windowLabel;
  els.cashierTitle.textContent = floorObj.cashierTitle;
  els.cashierSub.textContent = floorObj.cashierSub;
  els.communalTitle.innerHTML = floorObj.communalTitle.replace(' ', '<br/>');
  els.communalSub.textContent = floorObj.communalSub;
  els.quietZoneTitle.textContent = floorObj.quietTitle;

  const byGroup = group => seats.filter(s => s.group === group);
  const winSeats = byGroup('window');
  const comL = byGroup('communal-left');
  const comR = byGroup('communal-right');
  const quietSeats = byGroup('quiet');
  const loungeSeats = byGroup('lounge');

  els.zoneWindow.innerHTML = winSeats.map(s => createSeatHTML(s, selectedSeat.id)).join('');
  els.zoneWindow.classList.toggle('hidden', winSeats.length === 0);

  els.communalLeftCol.innerHTML = comL.map(s => createSeatHTML(s, selectedSeat.id)).join('');
  els.communalRightCol.innerHTML = comR.map(s => createSeatHTML(s, selectedSeat.id)).join('');
  els.zoneCommunal.classList.toggle('hidden', comL.length === 0 && comR.length === 0);

  els.quietGrid.innerHTML = quietSeats.map(s => createSeatHTML(s, selectedSeat.id)).join('');
  els.zoneQuiet.classList.toggle('hidden', quietSeats.length === 0);

  els.zoneLounge.innerHTML = loungeSeats.map(s => createSeatHTML(s, selectedSeat.id)).join('');
  els.zoneLounge.classList.toggle('hidden', loungeSeats.length === 0);
}

// Render Floating Detail Card & Confirmation Modal Sync
function renderDetailCard() {
  const seat = getSelectedSeat();
  const isLocked = state.lockedSeat && state.lockedSeat.seatId === seat.id;
  const hasReminder = state.seatReminders.has(seat.id);

  els.dcStatusBadge.className = 'status-badge';
  if (isLocked) {
    els.dcStatusBadge.classList.add('badge-tersedia');
    els.dcStatusText.textContent = 'Dikunci oleh Anda';
  } else if (seat.status === 'tersedia') {
    els.dcStatusBadge.classList.add('badge-tersedia');
    els.dcStatusText.textContent = 'Tersedia Sekarang';
  } else if (seat.status === 'segera') {
    els.dcStatusBadge.classList.add('badge-segera');
    els.dcStatusText.textContent = `Kosong ±${seat.etaMinutes || 8} Menit`;
  } else {
    els.dcStatusBadge.classList.add('badge-penuh');
    els.dcStatusText.textContent = `Penuh (±${seat.etaMinutes || 20} Menit)`;
  }

  els.dcZoneTag.textContent = seat.zone;
  els.dcTableTitle.textContent = seat.name;
  els.dcTableSub.textContent = seat.seatType;

  els.dcOutletsVal.textContent = seat.outlets > 0 ? `${seat.outlets} Stop Kontak` : 'Tidak Ada';
  els.dcOutletsVal.className = `spec-val ${seat.outlets > 0 ? 'spec-green' : 'spec-muted'}`;
  els.dcWifiVal.textContent = `${seat.wifiMbps} Mbps`;
  const noiseDesc = seat.noiseDb <= 45 ? 'Tenang' : seat.noiseDb <= 60 ? 'Sedang' : 'Ramai';
  els.dcNoiseVal.textContent = `${seat.noiseDb} dB (${noiseDesc})`;

  els.dcCtaBtn.classList.remove('amber-mode', 'dark-mode');
  if (isLocked) {
    els.dcLockTimerBox.classList.remove('hidden');
    els.dcBookingCode.textContent = state.lockedSeat.code;
    els.dcTimerCountdown.textContent = formatTimer(state.lockedSeat.remainingSec);
    els.dcNotice.classList.add('hidden');
    els.dcCtaIcon.textContent = '✓';
    els.dcCtaLabel.textContent = 'Perpanjang +5 Menit';
    els.dcLockedSecondaryActions.classList.remove('hidden');
  } else if (seat.status === 'tersedia') {
    els.dcLockTimerBox.classList.add('hidden');
    els.dcNotice.classList.remove('hidden');
    els.dcNotice.textContent = 'Kursi ditahan sementara 15 menit saat Anda menuju lokasi.';
    els.dcCtaIcon.textContent = '🔒';
    els.dcCtaLabel.textContent = 'Kunci Kursi (15 Menit)';
    els.dcLockedSecondaryActions.classList.add('hidden');
  } else {
    els.dcLockTimerBox.classList.add('hidden');
    els.dcNotice.classList.remove('hidden');
    els.dcNotice.textContent =
      seat.status === 'segera'
        ? `Pengguna saat ini diperkirakan selesai dalam ~${seat.etaMinutes || 8} menit.`
        : 'Meja sedang terisi. Aktifkan notifikasi untuk info saat meja kosong.';
    els.dcCtaIcon.textContent = hasReminder ? '✓' : '🔔';
    els.dcCtaLabel.textContent = hasReminder ? 'Pengingat Aktif' : 'Ingatkan Saat Kosong';
    els.dcCtaBtn.classList.add(hasReminder ? 'dark-mode' : 'amber-mode');
    els.dcLockedSecondaryActions.classList.add('hidden');
  }

  // Sync Top Nav active lock pill & Modal countdown
  if (state.lockedSeat) {
    const tStr = formatTimer(state.lockedSeat.remainingSec);
    els.activeLockPill.classList.remove('hidden');
    els.activeLockPillText.textContent = `🔒 ${state.lockedSeat.seatCode} • ${tStr}`;
    els.modalSeatName.textContent = state.lockedSeat.seatName;
    els.modalCafeNameAddr.textContent = `${state.lockedSeat.cafeName} • ${state.lockedSeat.address}`;
    els.modalCountdown.textContent = tStr;
    els.modalBookingCode.textContent = state.lockedSeat.code;
  } else {
    els.activeLockPill.classList.add('hidden');
    state.modalOpen = false;
  }
  els.lockConfirmModal.classList.toggle('hidden', !state.modalOpen || !state.lockedSeat);
}

// Render Feature Access Drawer
function renderFeatureDrawer() {
  els.featureDrawer.classList.toggle('hidden', !state.featureDrawerOpen);
  els.featureGuideBtn.classList.toggle('active', state.featureDrawerOpen);

  els.featureList.innerHTML = FEATURE_MODULES.map(f => `
    <button class="feature-item-btn ${state.activeFeatureId === f.id ? 'active' : ''}" data-feature-id="${f.id}" type="button">
      <span class="fi-num">${f.number}</span>
      <span class="fi-title">${f.title}</span>
    </button>
  `).join('');

  const activeMod = FEATURE_MODULES.find(f => f.id === state.activeFeatureId) || FEATURE_MODULES[0];
  els.featureActiveDetail.innerHTML = `
    <strong>Fitur ${activeMod.number}: ${activeMod.title}</strong>
    <div>${activeMod.shortDesc}</div>
    <div style="margin-top:6px;font-weight:600;color:#111827;">💡 Cara coba: ${activeMod.hint}</div>
  `;
}

function focusSingleFeature(featureId) {
  const mod = FEATURE_MODULES.find(f => f.id === featureId);
  if (!mod) return;

  state.activeFeatureId = featureId;
  state.featureDrawerOpen = true;
  window.history.replaceState(null, '', `#fitur=${featureId}`);

  document.querySelectorAll('.feature-spotlight').forEach(el => el.classList.remove('feature-spotlight'));
  const target = document.querySelector(mod.targetSelector);
  if (target) {
    target.classList.add('feature-spotlight');
    target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  if (featureId === 'pencarian') {
    els.searchInput.focus();
  } else if (featureId === 'vibe-meter') {
    els.vibePopover.classList.remove('hidden');
  } else {
    els.vibePopover.classList.add('hidden');
  }

  renderFeatureDrawer();
  showToast(`Membuka Fitur ${mod.number}: ${mod.title}`);
}

function cancelSeatLock() {
  if (!state.lockedSeat) return;
  const name = state.lockedSeat.seatName;
  state.lockedSeat = null;
  state.modalOpen = false;
  if (lockInterval) clearInterval(lockInterval);
  renderFloorPlan();
  renderDetailCard();
  showToast(`Kunci kursi ${name} dibatalkan.`);
}

function renderAll() {
  renderAreaMenu();
  renderQuickFilters();
  renderSortMenu();
  renderCafeCards();
  renderCanvasHeader();
  renderFloorPlan();
  renderDetailCard();
  renderFeatureDrawer();
}

// ============================================================
// EVENT LISTENERS
// ============================================================
els.searchInput.addEventListener('input', e => {
  state.searchQuery = e.target.value;
  els.clearSearchBtn.classList.toggle('hidden', !state.searchQuery);
  renderCafeCards();
});

els.clearSearchBtn.addEventListener('click', () => {
  state.searchQuery = '';
  els.searchInput.value = '';
  els.clearSearchBtn.classList.add('hidden');
  renderCafeCards();
});

els.areaToggleBtn.addEventListener('click', e => {
  e.stopPropagation();
  els.sortMenu.classList.add('hidden');
  els.areaMenu.classList.toggle('hidden');
});

els.areaMenu.addEventListener('click', e => {
  const btn = e.target.closest('[data-area]');
  if (!btn) return;
  state.selectedArea = btn.dataset.area;
  els.areaMenu.classList.add('hidden');
  const visible = getFilteredCafes();
  if (visible.length > 0 && !visible.some(c => c.id === state.selectedCafeId)) {
    state.selectedCafeId = visible[0].id;
    state.selectedFloor = 1;
    state.selectedSeatId = null;
  }
  renderAll();
  replayAnim(els.roomShell, 'anim-switch');
  showToast(`Filter area: ${state.selectedArea}`);
});

els.quickFiltersRow.addEventListener('click', e => {
  const btn = e.target.closest('[data-filter]');
  if (!btn) return;
  const fid = btn.dataset.filter;
  if (state.activeFilters.has(fid)) state.activeFilters.delete(fid);
  else state.activeFilters.add(fid);

  const visible = getFilteredCafes();
  if (visible.length > 0 && !visible.some(c => c.id === state.selectedCafeId)) {
    state.selectedCafeId = visible[0].id;
    state.selectedFloor = 1;
    state.selectedSeatId = null;
  }
  renderAll();
  replayAnim(els.roomShell, 'anim-switch');
});

els.sortBtn.addEventListener('click', e => {
  e.stopPropagation();
  els.areaMenu.classList.add('hidden');
  els.sortMenu.classList.toggle('hidden');
});

els.sortMenu.addEventListener('click', e => {
  const btn = e.target.closest('[data-sort]');
  if (!btn) return;
  state.sortBy = btn.dataset.sort;
  els.sortMenu.classList.add('hidden');
  renderAll();
});

els.cafeCardsList.addEventListener('click', e => {
  const card = e.target.closest('[data-cafe-id]');
  if (!card) return;
  state.selectedCafeId = card.dataset.cafeId;
  state.selectedFloor = 1;
  state.selectedSeatId = null;
  state.legendFilter = 'all';
  renderAll();
  replayAnim(els.roomShell, 'anim-switch');
  replayAnim(els.floatingDetailCard, 'anim-card');
});

els.seatAlertBanner.addEventListener('click', () => {
  state.alertEnabled = !state.alertEnabled;
  els.seatAlertBanner.classList.toggle('active', state.alertEnabled);
  els.alertToggleBadge.textContent = state.alertEnabled ? 'ON' : 'OFF';
  els.alertBannerTitle.textContent = state.alertEnabled ? 'Pengingat Kursi Aktif' : 'Pantau Kursi Real-Time';
  els.alertBannerSub.textContent = state.alertEnabled
    ? 'Anda akan mendapat notifikasi begitu kursi baru tersedia.'
    : 'Klik meja di denah untuk cek colokan & kunci kursi.';
  showToast(state.alertEnabled ? 'Notifikasi kursi kosong diaktifkan!' : 'Notifikasi kursi dimatikan');
});

els.vibeMeterWidget.addEventListener('click', e => {
  e.stopPropagation();
  els.vibePopover.classList.toggle('hidden');
});

els.simulateLiveBtn.addEventListener('click', () => {
  const cafe = getSelectedCafe();
  const delta = Math.random() > 0.5 ? 1 : -1;
  cafe.noiseDb = Math.max(32, Math.min(76, cafe.noiseDb + delta * 2));
  cafe.noiseLabel = cafe.noiseDb <= 46 ? 'Tenang' : cafe.noiseDb <= 62 ? 'Sedang' : 'Ramai';
  cafe.updatedLabel = 'Updated just now';
  const seats = getSelectedFloorObj().seats.filter(s => !state.lockedSeat || s.id !== state.lockedSeat.seatId);
  if (seats.length > 0) {
    const target = seats[Math.floor(Math.random() * seats.length)];
    const order = ['tersedia', 'segera', 'penuh'];
    target.status = order[(order.indexOf(target.status) + 1) % order.length];
  }
  renderAll();
  showToast(`Sensor ${cafe.name} diperbarui (${cafe.noiseDb} dB)`);
});

els.floorLegend.addEventListener('click', e => {
  const btn = e.target.closest('[data-legend]');
  if (!btn) return;
  const val = btn.dataset.legend;
  state.legendFilter = state.legendFilter === val ? 'all' : val;
  renderFloorPlan();
});

els.floorSwitcher.addEventListener('click', e => {
  const btn = e.target.closest('.floor-btn');
  if (!btn) return;
  state.selectedFloor = Number(btn.dataset.floor);
  state.selectedSeatId = null;
  renderCanvasHeader();
  renderFloorPlan();
  renderDetailCard();
  replayAnim(els.roomShell, 'anim-switch');
});

els.zoomInBtn.addEventListener('click', () => {
  state.zoom = Math.min(1.25, +(state.zoom + 0.1).toFixed(2));
  renderFloorPlan();
});

els.zoomOutBtn.addEventListener('click', () => {
  state.zoom = Math.max(0.75, +(state.zoom - 0.1).toFixed(2));
  renderFloorPlan();
});

els.roomShell.addEventListener('click', e => {
  const seatBtn = e.target.closest('[data-seat-id]');
  if (!seatBtn) return;
  state.selectedSeatId = seatBtn.dataset.seatId;
  renderFloorPlan();
  renderDetailCard();
  replayAnim(els.floatingDetailCard, 'anim-card');
});

els.dcCtaBtn.addEventListener('click', () => {
  const cafe = getSelectedCafe();
  const seat = getSelectedSeat();

  // Case 1: Already locked by user -> extend +5 min
  if (state.lockedSeat && state.lockedSeat.seatId === seat.id) {
    state.lockedSeat.remainingSec += 300;
    renderDetailCard();
    showToast(`Waktu kunci ${seat.name} diperpanjang +5 menit!`);
    return;
  }

  // Case 2: Seat available -> lock for 15:00 + open Confirmation Modal
  if (seat.status === 'tersedia') {
    if (lockInterval) clearInterval(lockInterval);
    const code = `SV-${Math.floor(1000 + Math.random() * 9000)}`;
    state.lockedSeat = {
      cafeId: cafe.id,
      cafeName: cafe.name,
      address: cafe.address,
      floor: state.selectedFloor,
      seatId: seat.id,
      seatCode: seat.code,
      seatName: seat.name,
      code,
      remainingSec: 15 * 60,
    };
    state.modalOpen = true;
    els.copyLocationLabel.textContent = 'Salin Lokasi & Meja';

    lockInterval = setInterval(() => {
      if (!state.lockedSeat) return;
      state.lockedSeat.remainingSec -= 1;
      if (state.lockedSeat.remainingSec <= 0) {
        const expiredName = state.lockedSeat.seatName;
        state.lockedSeat = null;
        state.modalOpen = false;
        clearInterval(lockInterval);
        showToast(`Kunci kursi ${expiredName} telah berakhir.`);
      }
      renderDetailCard();
    }, 1000);

    renderFloorPlan();
    renderDetailCard();
    showToast(`Kursi ${seat.name} dikunci 15 menit (${code})`);
    return;
  }

  // Case 3: Soon or Full -> Toggle reminder
  if (state.seatReminders.has(seat.id)) {
    state.seatReminders.delete(seat.id);
    showToast(`Pengingat untuk ${seat.name} dibatalkan.`);
  } else {
    state.seatReminders.add(seat.id);
    showToast(`Pengingat aktif! Kami beri tahu saat ${seat.name} kosong.`);
  }
  renderDetailCard();
});

els.dcOpenModalBtn.addEventListener('click', () => {
  if (!state.lockedSeat) return;
  state.modalOpen = true;
  renderDetailCard();
});

els.dcCancelLockBtn.addEventListener('click', cancelSeatLock);
els.modalCancelLockBtn.addEventListener('click', cancelSeatLock);

els.closeModalBtn.addEventListener('click', () => {
  state.modalOpen = false;
  renderDetailCard();
});

els.modalDoneBtn.addEventListener('click', () => {
  state.modalOpen = false;
  renderDetailCard();
});

els.lockConfirmModal.addEventListener('click', e => {
  if (e.target === els.lockConfirmModal) {
    state.modalOpen = false;
    renderDetailCard();
  }
});

els.copyLocationBtn.addEventListener('click', async () => {
  if (!state.lockedSeat) return;
  const text = `${state.lockedSeat.cafeName} (${state.lockedSeat.address}) — ${state.lockedSeat.seatName} | Kode Check-in: ${state.lockedSeat.code}`;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
  els.copyLocationLabel.textContent = '✓ Lokasi Disalin';
  showToast('Lokasi & kode kursi berhasil disalin!');
});

els.activeLockPill.addEventListener('click', () => {
  if (!state.lockedSeat) return;
  state.selectedCafeId = state.lockedSeat.cafeId;
  state.selectedFloor = state.lockedSeat.floor;
  state.selectedSeatId = state.lockedSeat.seatId;
  state.modalOpen = true;
  renderAll();
});

// Per-Feature Navigator
els.featureGuideBtn.addEventListener('click', () => {
  state.featureDrawerOpen = !state.featureDrawerOpen;
  if (state.featureDrawerOpen && !state.activeFeatureId) {
    focusSingleFeature('pencarian');
  } else {
    if (!state.featureDrawerOpen) {
      document.querySelectorAll('.feature-spotlight').forEach(el => el.classList.remove('feature-spotlight'));
    }
    renderFeatureDrawer();
  }
});

els.closeFeatureDrawerBtn.addEventListener('click', () => {
  state.featureDrawerOpen = false;
  document.querySelectorAll('.feature-spotlight').forEach(el => el.classList.remove('feature-spotlight'));
  renderFeatureDrawer();
});

els.featureList.addEventListener('click', e => {
  const btn = e.target.closest('[data-feature-id]');
  if (!btn) return;
  focusSingleFeature(btn.dataset.featureId);
});

els.brandResetBtn.addEventListener('click', e => {
  e.preventDefault();
  state.searchQuery = '';
  state.selectedArea = 'Semua Area';
  state.activeFilters = new Set(['colokan']);
  state.sortBy = 'nearest';
  state.selectedCafeId = 'kopi-nugas';
  state.selectedFloor = 1;
  state.selectedSeatId = 'kn-1-04';
  state.legendFilter = 'all';
  state.zoom = 1;
  els.searchInput.value = '';
  els.clearSearchBtn.classList.add('hidden');
  document.querySelectorAll('.feature-spotlight').forEach(el => el.classList.remove('feature-spotlight'));
  renderAll();
  replayAnim(els.roomShell, 'anim-switch');
  showToast('Tampilan dikembalikan ke awal');
});

document.addEventListener('click', () => {
  els.areaMenu.classList.add('hidden');
  els.sortMenu.classList.add('hidden');
  els.vibePopover.classList.add('hidden');
});

function checkHashFeature() {
  const match = window.location.hash.match(/fitur=([a-z-]+)/);
  if (match && FEATURE_MODULES.some(f => f.id === match[1])) {
    focusSingleFeature(match[1]);
  }
}

renderAll();
checkHashFeature();
window.addEventListener('hashchange', checkHashFeature);
