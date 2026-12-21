/* ==========================================================================
   WebGIS & Profil Wilayah — Kecamatan Purwokerto Utara, Kabupaten Banyumas
   Apple Maps / iOS Maps Style • Kompatibel qgis2web (data/*.js & markers/*.svg)
   ========================================================================== */

(function () {
  'use strict';

  /**
   * ------------------------------------------------------------------------
   * 1. KONFIGURASI UTAMA (MUDAH DIEDIT)
   * ------------------------------------------------------------------------
   * - Ubah `pendudukKecamatan` bila ada pembaruan angka penduduk BPS.
   * - `resolveLayerData()` otomatis mendeteksi variabel global `json_*`
   *   meskipun indeks angka ekspor qgis2web berubah.
   */
  const CONFIG = {
    pendudukKecamatan: 49920, // BPS Kab. Banyumas — Kec. Purwokerto Utara Dalam Angka (7 kelurahan)
    sumberPenduduk: 'BPS Kec. Purwokerto Utara',
    sumberPendudukLengkap:
      'BPS Kab. Banyumas — Kecamatan Purwokerto Utara Dalam Angka & Profil Kec. Purwokerto Utara (banyumaskab.go.id)',
    lazyBuildingsScript: './data/Bangunan5Kelurahan_10.js?v=20261222-ag9',
    buildingCountCache: {
      Bancarkembar: 3075,
      Bobosan: 1967,
      Grendeng: 2259,
      Karangwangkal: 917,
      Pabuaran: 1655,
      Purwanegara: 2421,
      Sumampir: 3280,
    },
    // Data Demografi Resmi BPS (7 Kelurahan Purwokerto Utara)
    demografiKelurahan: {
      Bancarkembar: { penduduk: 9391, rw: 12, rt: 56, kodePos: '53121' },
      Bobosan: { penduduk: 6501, rw: 4, rt: 31, kodePos: '53127' },
      Grendeng: { penduduk: 7258, rw: 8, rt: 31, kodePos: '53122' },
      Karangwangkal: { penduduk: 3055, rw: 3, rt: 15, kodePos: '53123' },
      Pabuaran: { penduduk: 4926, rw: 6, rt: 21, kodePos: '53124' },
      Purwanegara: { penduduk: 8241, rw: 7, rt: 41, kodePos: '53127' },
      Sumampir: { penduduk: 10548, rw: 10, rt: 50, kodePos: '53125' },
    },
    // Batas Skala Maksimal Penampil Layer (Scale-Dependent Visibility)
    scaleVisibility: {
      poi: 25000,
      rth: 25000,
      roads: 25000,
      buildings: 12000,
      labels: 60000,
    },
    // Mode Analisis (Choropleth) 5-Step Color Ramps
    choroplethModes: {
      admin: {
        label: 'Administrasi',
        legendTitle: '7 Kelurahan (Purwokerto Utara)',
      },
      density: {
        label: 'Kepadatan Penduduk',
        legendTitle: 'Kepadatan Penduduk (jiwa/km²)',
        unit: 'jiwa/km²',
        colors: ['#FFF3CD', '#FFCC80', '#FF9800', '#E65100', '#B71C1C'],
        breaks: [3500, 4500, 5500, 6500],
        classLabels: ['< 3.500', '3.500 – 4.499', '4.500 – 5.499', '5.500 – 6.499', '≥ 6.500'],
        minLabel: 'Rendah',
        maxLabel: 'Tinggi (≥ 6.500/km²)',
      },
      rth: {
        label: 'Rasio RTH',
        legendTitle: 'Rasio Ruang Terbuka Hijau (%)',
        unit: '% RTH',
        colors: ['#E8F5E9', '#A5D6A7', '#66BB6A', '#2E7D32', '#1B5E20'],
        breaks: [5, 10, 15, 20],
        classLabels: ['< 5%', '5% – 9,9%', '10% – 14,9%', '15% – 19,9%', '≥ 20%'],
        minLabel: 'Rendah (< 5%)',
        maxLabel: 'Tinggi (≥ 20%)',
      },
      poi: {
        label: 'Sebaran Fasilitas',
        legendTitle: 'Jumlah Fasilitas & POI',
        unit: 'POI',
        colors: ['#E3F2FD', '#90CAF9', '#42A5F5', '#1565C0', '#0D47A1'],
        breaks: [10, 15, 20, 25],
        classLabels: ['< 10 POI', '10 – 14 POI', '15 – 19 POI', '20 – 24 POI', '≥ 25 POI'],
        minLabel: 'Sedikit (< 10)',
        maxLabel: 'Padat (≥ 25 POI)',
      },
    },
    // Palet warna iOS System Colors untuk 7 Kelurahan Purwokerto Utara
    kelurahanColors: {
      Bancarkembar: '#34C759',  // iOS Green
      Bobosan: '#00C7BE',       // iOS Teal
      Sumampir: '#007AFF',      // iOS Blue
      Grendeng: '#FF9500',      // iOS Orange
      Karangwangkal: '#AF52DE', // iOS Purple
      Pabuaran: '#FF2D55',      // iOS Pink
      Purwanegara: '#5856D6',   // iOS Indigo
    },
    // Warna & Ikon SVG Asli QGIS (tanpa filter pemutih)
    poiCategories: {
      'Sekolah': {
        color: '#43a047',
        icon: './markers/sekolah.svg',
        label: 'Sekolah & Kampus',
      },
      'Tempat Ibadah': {
        color: '#1b8a5a',
        icon: './markers/masjid.svg',
        label: 'Tempat Ibadah',
      },
      'Fasilitas Kesehatan': {
        color: '#2e7d32',
        icon: './markers/kesehatan.svg',
        label: 'Fasilitas Kesehatan',
      },
      'Kantor Pemerintahan': {
        color: '#285c34',
        icon: './markers/pemerintahan.svg',
        label: 'Kantor Pemerintahan',
      },
      'Kantor Polisi': {
        color: '#1b5e20',
        icon: './markers/polisi.svg',
        label: 'Kantor Polisi',
      },
    },
    roadLayers: [
      { key: 'Bancarkembar', prefix: 'JaringanJalanBancarkembar', color: '#34C759' },
      { key: 'Bobosan', prefix: 'JaringanJalanBobosan', color: '#00C7BE' },
      { key: 'Grendeng', prefix: 'JaringanJalanGrendeng', color: '#FF9500' },
      { key: 'Karangwangkal', prefix: 'JaringanJalanKarangwangkal', color: '#AF52DE' },
      { key: 'Pabuaran', prefix: 'JaringanJalanPabuaran', color: '#FF2D55' },
      { key: 'Purwanegara', prefix: 'JaringanJalanPurwanegara', color: '#5856D6' },
      { key: 'Sumampir', prefix: 'JaringanJalanSumampir', color: '#007AFF' },
    ],
  };

  function resolveLayerData(varPrefix, exactName) {
    if (exactName && window[exactName]) return window[exactName];
    const target = 'json_' + varPrefix;
    if (window[target]) return window[target];
    const matchedKey = Object.keys(window).find(
      (k) => k === target || k.startsWith(target + '_')
    );
    return matchedKey ? window[matchedKey] : null;
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatNumberID(num, decimals) {
    if (num === null || num === undefined || isNaN(num)) return '-';
    return Number(num).toLocaleString('id-ID', {
      minimumFractionDigits: decimals || 0,
      maximumFractionDigits: decimals || 0,
    });
  }

  function prefersReducedMotion() {
    return Boolean(
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function fadeInPane(paneName) {
    const pane = map.getPane(paneName);
    if (!pane) return;
    if (prefersReducedMotion()) {
      pane.style.transition = '';
      pane.style.opacity = '1';
      return;
    }
    pane.style.transition = 'none';
    pane.style.opacity = '0';
    void pane.offsetWidth;
    pane.style.transition = 'opacity 240ms cubic-bezier(0.22, 1, 0.36, 1)';
    pane.style.opacity = '1';
  }

  // ------------------------------------------------------------------------
  // 2. DATA SOURCES & PRECOMPUTED SUMMARY
  // ------------------------------------------------------------------------
  const kecData = resolveLayerData('BatasKecamatanPurwokertoUtara', 'json_BatasKecamatanPurwokertoUtara_1');
  const kelData = resolveLayerData('Batas5KelurahanPurwokertoUtara', 'json_Batas5KelurahanPurwokertoUtara_2');
  const rawPoiData = resolveLayerData('FasilitasUmum5Kelurahan', 'json_FasilitasUmum5Kelurahan_3');
  const poiData =
    rawPoiData && Array.isArray(rawPoiData.features)
      ? Object.assign({}, rawPoiData, {
          features: rawPoiData.features.filter(
            (f) => !f.properties || f.properties.Kategori !== 'Rumah'
          ),
        })
      : rawPoiData;
  const rthData = resolveLayerData('RuangTerbukaHijau5Kelurahan', 'json_RuangTerbukaHijau5Kelurahan_4');

  const roadDatasets = {};
  CONFIG.roadLayers.forEach((item) => {
    roadDatasets[item.key] = resolveLayerData(item.prefix);
  });

  const statsByKelurahan = {};
  if (kelData && Array.isArray(kelData.features)) {
    kelData.features.forEach((f) => {
      const name = f.properties.NAME_4 || 'Tanpa Nama';
      const luasHa = Number(f.properties.Luas_Ha || 0);
      const luasKm2 = Number(f.properties.Luas_km2 || 0);
      const demo = CONFIG.demografiKelurahan[name] || { penduduk: 0, rw: 0, rt: 0, kodePos: '-' };
      const penduduk = Number(demo.penduduk || 0);
      statsByKelurahan[name] = {
        feature: f,
        luasHa: luasHa,
        luasKm2: luasKm2,
        penduduk: penduduk,
        kepadatan: luasKm2 > 0 ? Math.round(penduduk / luasKm2) : 0,
        rw: Number(demo.rw || 0),
        rt: Number(demo.rt || 0),
        kodePos: demo.kodePos || '-',
        poiCount: 0,
        poiByCategory: {},
        rthCount: 0,
        rthHa: 0,
        rthRatio: 0,
        roadSegments: 0,
        roadKm: 0,
        buildingCount: CONFIG.buildingCountCache[name] || 0,
      };
    });
  }

  if (poiData && Array.isArray(poiData.features)) {
    poiData.features.forEach((f) => {
      const kel = f.properties.Kelurahan;
      const kat = f.properties.Kategori || 'Lainnya';
      if (statsByKelurahan[kel]) {
        statsByKelurahan[kel].poiCount += 1;
        statsByKelurahan[kel].poiByCategory[kat] =
          (statsByKelurahan[kel].poiByCategory[kat] || 0) + 1;
      }
    });
  }

  if (rthData && Array.isArray(rthData.features)) {
    rthData.features.forEach((f) => {
      const kel = f.properties.Kelurahan;
      if (statsByKelurahan[kel]) {
        statsByKelurahan[kel].rthCount += 1;
        statsByKelurahan[kel].rthHa += Number(f.properties.Luas_Ha || 0);
      }
    });
  }

  Object.values(statsByKelurahan).forEach((st) => {
    st.rthRatio = st.luasHa > 0 ? (st.rthHa / st.luasHa) * 100 : 0;
  });

  CONFIG.roadLayers.forEach((item) => {
    const ds = roadDatasets[item.key];
    if (ds && Array.isArray(ds.features) && statsByKelurahan[item.key]) {
      statsByKelurahan[item.key].roadSegments = ds.features.length;
      const totalMeters = ds.features.reduce(
        (acc, f) => acc + Number(f.properties.Panjang_m || 0),
        0
      );
      statsByKelurahan[item.key].roadKm = totalMeters / 1000;
    }
  });

  // ------------------------------------------------------------------------
  // 3. INISIALISASI PETA LEAFLET & BASEMAP (DEFAULT: ESRI WORLD STREET MAP / JELAJAHI)
  // ------------------------------------------------------------------------
  const map = L.map('map', {
    zoomControl: false,
    preferCanvas: true,
    minZoom: 12,
    maxZoom: 20,
    zoomSnap: 0.5,
    zoomDelta: 0.5,
    wheelPxPerZoomLevel: 90,
    wheelDebounceTime: 40,
  });

  const canvasRenderer = L.canvas({ padding: 0.85 });
  const svgRenderer = L.svg({ padding: 1.0 });

  map.createPane('pane-kecamatan').style.zIndex = 390;
  map.createPane('pane-kelurahan').style.zIndex = 400;
  map.createPane('pane-rth').style.zIndex = 410;
  map.createPane('pane-buildings').style.zIndex = 415;
  map.createPane('pane-roads-casing').style.zIndex = 422;
  map.getPane('pane-roads-casing').style.pointerEvents = 'none';
  map.createPane('pane-roads-fill').style.zIndex = 424;
  map.createPane('pane-roads-marka').style.zIndex = 426;
  map.getPane('pane-roads-marka').style.pointerEvents = 'none';
  map.createPane('pane-poi').style.zIndex = 450;

  function fadeInRoadPanes() {
    fadeInPane('pane-roads-casing');
    fadeInPane('pane-roads-fill');
    fadeInPane('pane-roads-marka');
  }

  const esriAttribution = '&copy; Esri, HERE, Garmin, OpenStreetMap contributors';

  const basemaps = {
    explore: L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 19,
        maxZoom: 20,
        attribution: esriAttribution,
      }
    ),
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxNativeZoom: 19,
      maxZoom: 20,
      attribution: '&copy; OpenStreetMap contributors',
    }),
    satellite: L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxNativeZoom: 19,
        maxZoom: 20,
        attribution: '&copy; Esri World Imagery',
      }
    ),
    dark: L.layerGroup([
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 16,
          maxZoom: 20,
          attribution: esriAttribution,
        }
      ),
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 16,
          maxZoom: 20,
          attribution: esriAttribution,
        }
      ),
    ]),
  };

  let activeBasemapKey = 'explore';
  basemaps.explore.addTo(map);

  L.control.scale({
    position: 'bottomleft',
    imperial: false,
    metric: true,
    maxWidth: 120,
  }).addTo(map);

  function getPopupOptions() {
    const isMobile = window.innerWidth < 768;
    return {
      maxWidth: isMobile ? Math.min(300, window.innerWidth - 44) : 300,
      autoPanPaddingTopLeft: L.point(16, 24),
      autoPanPaddingBottomRight: isMobile ? L.point(24, 176) : L.point(48, 36),
    };
  }

  // ------------------------------------------------------------------------
  // 4. LAYER OPERASIONAL (DEFAULT ON: HANYA BATAS KECAMATAN & 7 KELURAHAN)
  // ------------------------------------------------------------------------
  const layerState = {
    kecamatan: true,
    kelurahan: true,
    poi: false,
    rth: false,
    roads: {
      Bancarkembar: false,
      Bobosan: false,
      Grendeng: false,
      Karangwangkal: false,
      Pabuaran: false,
      Purwanegara: false,
      Sumampir: false,
    },
    buildings: false,
  };

  let activeChoroplethMode = 'admin';
  let selectedKelurahanName = null;
  let selectedKelurahanHaloLayer = null;
  let poiFilterKelurahan = null;
  let rthFilterKelurahan = null;
  const kelurahanLayerByName = {};
  const kelurahanNavByName = {};
  const poiMarkersByName = [];
  const activePoiCategories = new Set(Object.keys(CONFIG.poiCategories));

  function getChoroplethMetricValue(kelName, mode) {
    const st = statsByKelurahan[kelName];
    if (!st) return 0;
    if (mode === 'density') return st.kepadatan;
    if (mode === 'rth') return st.rthRatio;
    if (mode === 'poi') return st.poiCount;
    return 0;
  }

  function getChoroplethColor(kelName, mode) {
    const cfg = CONFIG.choroplethModes[mode];
    if (!cfg || mode === 'admin' || !Array.isArray(cfg.colors) || !Array.isArray(cfg.breaks)) {
      return CONFIG.kelurahanColors[kelName] || '#34C759';
    }
    const val = getChoroplethMetricValue(kelName, mode);
    for (let i = 0; i < cfg.breaks.length; i++) {
      if (val < cfg.breaks[i]) {
        return cfg.colors[i];
      }
    }
    return cfg.colors[cfg.colors.length - 1];
  }

  function getKelurahanTooltipHtml(kelName) {
    const st = statsByKelurahan[kelName];
    if (activeChoroplethMode === 'density' && st) {
      return (
        '<span class="kelurahan-label-inner">' +
        escapeHtml(kelName) +
        ' &bull; ' +
        formatNumberID(st.kepadatan, 0) +
        '/km&sup2;</span>'
      );
    }
    if (activeChoroplethMode === 'rth' && st) {
      return (
        '<span class="kelurahan-label-inner">' +
        escapeHtml(kelName) +
        ' &bull; ' +
        formatNumberID(st.rthRatio, 1) +
        '% RTH</span>'
      );
    }
    if (activeChoroplethMode === 'poi' && st) {
      return (
        '<span class="kelurahan-label-inner">' +
        escapeHtml(kelName) +
        ' &bull; ' +
        formatNumberID(st.poiCount, 0) +
        ' POI</span>'
      );
    }
    return '<span class="kelurahan-label-inner">' + escapeHtml(kelName) + '</span>';
  }

  const KELURAHAN_LABEL_OFFSETS = {
    Grendeng: [-20, -14],
    Karangwangkal: [20, 14],
    Bancarkembar: [0, 6],
    Bobosan: [0, 0],
    Sumampir: [0, 0],
    Pabuaran: [0, -4],
    Purwanegara: [0, 4],
  };

  function getKecamatanStyle() {
    const isDark = activeBasemapKey === 'dark' || activeBasemapKey === 'satellite';
    return {
      color: isDark ? '#E5E5EA' : '#1C1C1E',
      weight: 2.5,
      dashArray: '8, 6',
      fillColor: '#34C759',
      fillOpacity: 0.03,
    };
  }

  // Layer 1: Batas Kecamatan Purwokerto Utara (DEFAULT ON)
  const kecamatanLayer = L.geoJSON(kecData || { type: 'FeatureCollection', features: [] }, {
    pane: 'pane-kecamatan',
    renderer: svgRenderer,
    style: getKecamatanStyle,
    onEachFeature: function (feature, layer) {
      const p = feature.properties || {};
      const popupHtml =
        '<div class="bg-[#1C1C1E] text-white px-4 py-3">' +
        '<div class="text-[10px] font-semibold uppercase tracking-wider text-[#34C759]">Batas Administrasi</div>' +
        '<div class="text-sm font-bold mt-0.5">' + escapeHtml(p.NAMOBJ || p.WADMKC || 'Purwokerto Utara') + '</div>' +
        '</div>' +
        '<div class="p-3.5 text-xs space-y-1.5 ios-text-primary">' +
        '<div class="flex justify-between"><span class="ios-text-secondary">Kode Kec.</span><strong>' + escapeHtml(p.KDCPUM || '33.02.27') + '</strong></div>' +
        '<div class="flex justify-between"><span class="ios-text-secondary">Kabupaten</span><strong>' + escapeHtml(p.WADMKK || 'Banyumas') + '</strong></div>' +
        '<div class="flex justify-between"><span class="ios-text-secondary">Provinsi</span><strong>' + escapeHtml(p.WADMPR || 'Jawa Tengah') + '</strong></div>' +
        '<div class="flex justify-between"><span class="ios-text-secondary">Luas Wilayah</span><strong>' + formatNumberID(p.LUASWH, 2) + ' km²</strong></div>' +
        '</div>';
      layer.bindPopup(popupHtml, getPopupOptions());
    },
  }).addTo(map);

  function getKelurahanBaseStyle(feature) {
    const name = feature.properties.NAME_4;
    const isAdminMode = activeChoroplethMode === 'admin';
    const color = isAdminMode
      ? CONFIG.kelurahanColors[name] || '#34C759'
      : getChoroplethColor(name, activeChoroplethMode);
    const hasSelection = Boolean(selectedKelurahanName);
    const isSelected = selectedKelurahanName === name;
    const isDark = activeBasemapKey === 'dark' || activeBasemapKey === 'satellite';

    if (hasSelection && !isSelected) {
      return {
        color: isAdminMode ? color : (isDark ? 'rgba(255,255,255,0.45)' : 'rgba(28,28,30,0.42)'),
        weight: 1.5,
        opacity: isAdminMode ? 0.45 : 0.65,
        fillColor: color,
        fillOpacity: isAdminMode ? 0.05 : 0.24,
      };
    }

    if (!isAdminMode) {
      return {
        color: isSelected
          ? isDark
            ? '#FFFFFF'
            : '#1C1C1E'
          : isDark
            ? 'rgba(255,255,255,0.75)'
            : '#1C1C1E',
        weight: isSelected ? 3.5 : 1.8,
        opacity: 0.95,
        fillColor: color,
        fillOpacity: isSelected ? 0.68 : 0.56,
      };
    }

    return {
      color: isSelected ? (isDark ? '#FFFFFF' : '#1C1C1E') : color,
      weight: isSelected ? 3.5 : 2,
      opacity: 1,
      fillColor: color,
      fillOpacity: isSelected ? 0.34 : 0.16,
    };
  }

  function setKelurahanNavHovered(kelName, isHovered) {
    const btn = kelurahanNavByName[kelName];
    if (btn) {
      btn.classList.toggle('is-map-hovered', Boolean(isHovered));
    }
  }

  function highlightKelurahanPolygon(kelName) {
    const layer = kelurahanLayerByName[kelName];
    if (!layer) return;
    if (selectedKelurahanName !== kelName) {
      layer.setStyle({
        weight: 3.5,
        opacity: 1,
        fillOpacity: activeChoroplethMode === 'admin' ? 0.30 : 0.72,
      });
    }
  }

  function restoreKelurahanPolygonStyle(kelName) {
    const layer = kelurahanLayerByName[kelName];
    if (!layer) return;
    layer.setStyle(getKelurahanBaseStyle(layer.feature));
  }

  function syncSelectedKelurahanHalo() {
    if (selectedKelurahanHaloLayer) {
      if (map.hasLayer(selectedKelurahanHaloLayer)) {
        map.removeLayer(selectedKelurahanHaloLayer);
      }
      selectedKelurahanHaloLayer = null;
    }

    if (!selectedKelurahanName || !layerState.kelurahan || !map.hasLayer(kelurahanLayer)) {
      return;
    }

    const selectedLayer = kelurahanLayerByName[selectedKelurahanName];
    if (!selectedLayer || !selectedLayer.feature) return;

    const haloColor =
      activeChoroplethMode === 'admin'
        ? CONFIG.kelurahanColors[selectedKelurahanName] || '#34C759'
        : getChoroplethColor(selectedKelurahanName, activeChoroplethMode);
    selectedKelurahanHaloLayer = L.geoJSON(selectedLayer.feature, {
      pane: 'pane-kelurahan',
      renderer: svgRenderer,
      interactive: false,
      style: function () {
        return {
          color: haloColor,
          weight: 8,
          opacity: 0.35,
          fill: false,
        };
      },
    }).addTo(map);

    if (typeof selectedLayer.bringToFront === 'function') {
      selectedLayer.bringToFront();
    }
  }

  // Layer 2: Batas 7 Kelurahan (DEFAULT ON)
  const kelurahanLayer = L.geoJSON(kelData || { type: 'FeatureCollection', features: [] }, {
    pane: 'pane-kelurahan',
    renderer: svgRenderer,
    style: getKelurahanBaseStyle,
    onEachFeature: function (feature, layer) {
      const name = feature.properties.NAME_4 || 'Kelurahan';
      kelurahanLayerByName[name] = layer;
      const labelOffset = KELURAHAN_LABEL_OFFSETS[name] || [0, 0];

      layer.bindTooltip(getKelurahanTooltipHtml(name), {
        permanent: true,
        direction: 'center',
        offset: labelOffset,
        className: 'kelurahan-label-pill',
      });

      layer.on({
        mouseover: function () {
          highlightKelurahanPolygon(name);
          setKelurahanNavHovered(name, true);
        },
        mouseout: function () {
          restoreKelurahanPolygonStyle(name);
          setKelurahanNavHovered(name, false);
        },
        click: function (e) {
          if (e && e.originalEvent && e.originalEvent._handledByTopLayer) return;
          if (buildingsLayer && map.hasLayer(buildingsLayer) && buildingsLayer.handleClick(e.latlng)) {
            if (e && e.originalEvent) e.originalEvent._handledByTopLayer = true;
            return;
          }
          focusKelurahan(name);
        },
      });
    },
  }).addTo(map);

  function refreshKelurahanTooltips() {
    kelurahanLayer.eachLayer((layer) => {
      const name =
        (layer.feature && layer.feature.properties && layer.feature.properties.NAME_4) ||
        'Kelurahan';
      layer.setTooltipContent(getKelurahanTooltipHtml(name));
    });
  }

  function setChoroplethMode(mode) {
    if (!CONFIG.choroplethModes[mode]) return;
    activeChoroplethMode = mode;

    if (mode !== 'admin' && !layerState.kelurahan) {
      layerState.kelurahan = true;
      const toggleKel = document.getElementById('toggle-kelurahan');
      if (toggleKel) toggleKel.checked = true;
      if (!map.hasLayer(kelurahanLayer)) {
        kelurahanLayer.addTo(map);
      }
    }

    const activeLabelEl = document.getElementById('choropleth-active-label');
    if (activeLabelEl) {
      activeLabelEl.textContent = CONFIG.choroplethModes[mode].label;
    }

    document.querySelectorAll('#choropleth-switcher .choropleth-btn').forEach((btn) => {
      const isMatch = btn.dataset.mode === mode;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-pressed', String(isMatch));
    });

    refreshBoundaryStyles();
    refreshKelurahanTooltips();
    updateLegend();
  }

  function refreshBoundaryStyles() {
    kecamatanLayer.setStyle(getKecamatanStyle());
    kelurahanLayer.eachLayer((layer) => {
      layer.setStyle(getKelurahanBaseStyle(layer.feature));
    });
    if (typeof refreshRoadStyles === 'function') {
      refreshRoadStyles();
    }
    if (buildingsLayer && typeof buildingsLayer.redraw === 'function') {
      buildingsLayer.redraw();
    }
    syncSelectedKelurahanHalo();
  }

  function resetMapExtent() {
    selectedKelurahanName = null;
    poiFilterKelurahan = null;
    rthFilterKelurahan = null;
    rebuildVisiblePoiMarkers();
    updatePoiKelFilterBanner();
    rebuildVisibleRthLayers();
    refreshBoundaryStyles();
    closeDetailPanel();
    updateKelurahanNavActive();
    updateLegend();
    syncDetailActionButtons();
    const targetLayer = kecamatanLayer.getLayers().length ? kecamatanLayer : kelurahanLayer;
    const bounds = targetLayer.getBounds();
    if (bounds && bounds.isValid()) {
      const isMobile = window.innerWidth < 768;
      const desktopOpen = document.body.classList.contains('sidebar-open') && !isMobile;
      const boundsOpts = isMobile
        ? {
            paddingTopLeft: [16, 20],
            paddingBottomRight: [64, 176],
          }
        : {
            paddingTopLeft: [desktopOpen ? 388 : 36, 36],
            paddingBottomRight: [68, 36],
          };
      if (prefersReducedMotion()) {
        map.fitBounds(bounds, Object.assign({ animate: false }, boundsOpts));
      } else {
        map.flyToBounds(bounds, Object.assign({ duration: 0.65 }, boundsOpts));
      }
    }
  }

  (function initBounds() {
    const targetLayer = kecamatanLayer.getLayers().length ? kecamatanLayer : kelurahanLayer;
    const bounds = targetLayer.getBounds();
    const reduce = prefersReducedMotion();
    if (bounds && bounds.isValid()) {
      const isMobile = window.innerWidth < 768;
      const boundsOpts = isMobile
        ? {
            paddingTopLeft: [16, 20],
            paddingBottomRight: [64, 176],
            animate: !reduce,
          }
        : {
            paddingTopLeft: [388, 36],
            paddingBottomRight: [68, 36],
            animate: !reduce,
          };
      map.fitBounds(bounds, boundsOpts);
    } else {
      map.setView([-7.405, 109.245], 14, { animate: !reduce });
    }
  })();

  // Layer 3 (Opsional OFF): Fasilitas Umum (5 Kelurahan)
  const poiLayerGroup = L.layerGroup();

  function createPoiIcon(kategori) {
    const meta = CONFIG.poiCategories[kategori] || {
      color: '#285c34',
      icon: './markers/pemerintahan.svg',
    };
    const html =
      '<div class="poi-marker-circle">' +
      '<img src="' +
      meta.icon +
      '" alt="' +
      escapeHtml(kategori) +
      '" class="poi-marker-img" />' +
      '</div>';

    return L.divIcon({
      className: 'poi-marker-wrap',
      html: html,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
      popupAnchor: [0, -14],
    });
  }

  if (poiData && Array.isArray(poiData.features)) {
    poiData.features.forEach((feature) => {
      const p = feature.properties || {};
      const coords = feature.geometry && feature.geometry.coordinates;
      if (!coords || coords.length < 2) return;

      const latlng = [coords[1], coords[0]];
      const kategori = p.Kategori || 'Lainnya';
      const meta = CONFIG.poiCategories[kategori] || { color: '#285c34', label: kategori };

      const marker = L.marker(latlng, {
        pane: 'pane-poi',
        icon: createPoiIcon(kategori),
      });

      const popupHtml =
        '<div style="background:' +
        meta.color +
        '" class="text-white px-4 py-3">' +
        '<div class="text-[10px] font-semibold uppercase tracking-wider opacity-90">' +
        escapeHtml(kategori) +
        (p.Tipe ? ' &bull; ' + escapeHtml(p.Tipe) : '') +
        '</div>' +
        '<div class="text-[14px] font-bold leading-snug mt-0.5">' +
        escapeHtml(p.Nama || 'Tanpa Nama') +
        '</div>' +
        '</div>' +
        '<div class="p-3.5 text-xs space-y-2 ios-text-primary">' +
        '<div><span class="ios-text-secondary block text-[10px] font-semibold uppercase">Kelurahan</span><strong>' +
        escapeHtml(p.Kelurahan || '-') +
        '</strong></div>' +
        '<div><span class="ios-text-secondary block text-[10px] font-semibold uppercase">Alamat</span><span>' +
        escapeHtml(p.Alamat || 'Kecamatan Purwokerto Utara') +
        '</span></div>' +
        '</div>';

      marker.bindPopup(popupHtml, getPopupOptions());
      marker.on('click', function (e) {
        if (e && e.originalEvent) e.originalEvent._handledByTopLayer = true;
      });
      marker.bindTooltip(escapeHtml(p.Nama || 'POI'), {
        direction: 'top',
        offset: [0, -14],
        className: 'webgis-tooltip',
      });

      marker.featureProps = p;
      poiMarkersByName.push(marker);
    });
  }

  function rebuildVisiblePoiMarkers() {
    poiLayerGroup.clearLayers();
    poiMarkersByName.forEach((m) => {
      const kat = m.featureProps.Kategori || 'Lainnya';
      const kel = m.featureProps && m.featureProps.Kelurahan;
      if (activePoiCategories.has(kat) && (!poiFilterKelurahan || kel === poiFilterKelurahan)) {
        poiLayerGroup.addLayer(m);
      }
    });
  }
  rebuildVisiblePoiMarkers();

  // Layer 4 (Opsional OFF): Ruang Terbuka Hijau
  const rthLayerGroup = L.layerGroup();
  const rthFeatureLayers = [];
  L.geoJSON(rthData || { type: 'FeatureCollection', features: [] }, {
    pane: 'pane-rth',
    renderer: canvasRenderer,
    style: function () {
      return {
        color: '#28A745',
        weight: 1,
        fillColor: '#34C759',
        fillOpacity: 0.40,
      };
    },
    onEachFeature: function (feature, layer) {
      const p = feature.properties || {};
      const html =
        '<div class="bg-[#28A745] text-white px-4 py-3">' +
        '<div class="text-[10px] font-semibold uppercase tracking-wider opacity-90">Ruang Terbuka Hijau</div>' +
        '<div class="text-sm font-bold mt-0.5">' +
        escapeHtml(p.Nama || p.Kategori || 'Area Hijau') +
        '</div>' +
        '</div>' +
        '<div class="p-3.5 text-xs space-y-1.5 ios-text-primary">' +
        '<div class="flex justify-between"><span class="ios-text-secondary">Kategori</span><strong>' + escapeHtml(p.Kategori || '-') + '</strong></div>' +
        '<div class="flex justify-between"><span class="ios-text-secondary">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || '-') + '</strong></div>' +
        '<div class="flex justify-between"><span class="ios-text-secondary">Luas</span><strong>' + formatNumberID(p.Luas_m2, 1) + ' m² (' + formatNumberID(p.Luas_Ha, 3) + ' Ha)</strong></div>' +
        '</div>';
      layer.bindPopup(html, getPopupOptions());
      rthFeatureLayers.push({
        layer: layer,
        kelurahan: p.Kelurahan || '',
      });
    },
  });

  function rebuildVisibleRthLayers() {
    rthLayerGroup.clearLayers();
    rthFeatureLayers.forEach((item) => {
      if (!rthFilterKelurahan || item.kelurahan === rthFilterKelurahan) {
        rthLayerGroup.addLayer(item.layer);
      }
    });
  }
  rebuildVisibleRthLayers();

  // Layer 5 (Opsional OFF): Jaringan Jalan Bertingkat (Casing + Badan Jalan + Marka Tengah)
  function getRoadClass(feature) {
    const p = (feature && feature.properties) || {};
    const tipe = String(p.TipeJalan || '').toLowerCase();
    const hw = String(p.Highway || '').toLowerCase();
    const lebar = Number(p.LebarJalan || 0);
    if (
      tipe.includes('utama') ||
      tipe.includes('arteri') ||
      tipe.includes('kolektor') ||
      hw === 'primary' ||
      hw === 'secondary' ||
      hw === 'tertiary' ||
      hw === 'trunk' ||
      lebar >= 6
    ) {
      return 'utama';
    }
    if (tipe.includes('setapak') || hw === 'footway' || hw === 'path' || (lebar > 0 && lebar <= 1.2)) {
      return 'setapak';
    }
    if (tipe.includes('gang') || hw === 'service' || (lebar > 0 && lebar <= 2.5)) {
      return 'gang';
    }
    return 'lingkungan';
  }

  function getRoadZoomScale() {
    const z = typeof map.getZoom === 'function' ? map.getZoom() : 15;
    return Math.max(0.7, Math.min(2.9, Math.pow(1.34, z - 15)));
  }

  function getRoadCasingStyle(feature) {
    const isDark = activeBasemapKey === 'dark' || activeBasemapKey === 'satellite';
    const cls = getRoadClass(feature);
    const zScale = getRoadZoomScale();
    if (cls === 'utama') {
      return {
        color: isDark ? '#0F172A' : '#92400E',
        weight: 5.4 * zScale + 3.0,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
      };
    }
    if (cls === 'lingkungan') {
      return {
        color: isDark ? '#0F172A' : '#64748B',
        weight: 3.4 * zScale + 2.2,
        opacity: 0.85,
        lineCap: 'round',
        lineJoin: 'round',
      };
    }
    if (cls === 'gang') {
      return {
        color: isDark ? '#1E293B' : '#94A3B8',
        weight: 2.0 * zScale + 1.6,
        opacity: 0.78,
        lineCap: 'round',
        lineJoin: 'round',
      };
    }
    return { opacity: 0, weight: 0 };
  }

  function getRoadFillStyle(feature) {
    const isDark = activeBasemapKey === 'dark' || activeBasemapKey === 'satellite';
    const cls = getRoadClass(feature);
    const zScale = getRoadZoomScale();
    if (cls === 'utama') {
      return {
        color: isDark ? '#F59E0B' : '#FBBF24',
        weight: 5.4 * zScale,
        opacity: 0.98,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: null,
      };
    }
    if (cls === 'lingkungan') {
      return {
        color: isDark ? '#CBD5E1' : '#FFFFFF',
        weight: 3.4 * zScale,
        opacity: 0.96,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: null,
      };
    }
    if (cls === 'gang') {
      return {
        color: isDark ? '#94A3B8' : '#F1F5F9',
        weight: 2.0 * zScale,
        opacity: 0.92,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: null,
      };
    }
    return {
      color: isDark ? '#94A3B8' : '#64748B',
      weight: 1.5 * zScale,
      opacity: 0.85,
      dashArray: '4, 4',
      lineCap: 'round',
      lineJoin: 'round',
    };
  }

  function getRoadMarkaStyle(feature) {
    const isDark = activeBasemapKey === 'dark' || activeBasemapKey === 'satellite';
    const cls = getRoadClass(feature);
    const z = typeof map.getZoom === 'function' ? map.getZoom() : 15;
    if (cls !== 'utama' || z < 15) {
      return { opacity: 0, weight: 0 };
    }
    const zScale = getRoadZoomScale();
    const dash = (6 * zScale).toFixed(1);
    return {
      color: isDark ? '#FFFBEB' : '#FFFFFF',
      weight: Math.max(1.0, 1.15 * zScale),
      dashArray: dash + ', ' + dash,
      opacity: 0.92,
      lineCap: 'butt',
    };
  }

  const roadLayerByKel = {};
  const roadInteractiveLayerByKel = {};
  const roadStyleTargets = [];

  CONFIG.roadLayers.forEach((item) => {
    const ds = roadDatasets[item.key] || { type: 'FeatureCollection', features: [] };

    const casingLayer = L.geoJSON(ds, {
      pane: 'pane-roads-casing',
      renderer: canvasRenderer,
      interactive: false,
      style: getRoadCasingStyle,
    });

    const fillLayer = L.geoJSON(ds, {
      pane: 'pane-roads-fill',
      renderer: canvasRenderer,
      style: getRoadFillStyle,
      onEachFeature: function (feature, layer) {
        const p = feature.properties || {};
        const html =
          '<div class="bg-[#1C1C1E] text-white px-4 py-3">' +
          '<div class="text-[10px] font-semibold uppercase tracking-wider text-[#FF9500]">Jaringan Jalan</div>' +
          '<div class="text-sm font-bold mt-0.5">' +
          escapeHtml(p.NamaJalan || 'Ruas Jalan Lingkungan') +
          '</div>' +
          '</div>' +
          '<div class="p-3.5 text-xs space-y-1.5 ios-text-primary">' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || item.key) + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Tipe Jalan</span><strong>' + escapeHtml(p.TipeJalan || '-') + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Lebar</span><strong>' + (p.LebarJalan ? escapeHtml(p.LebarJalan) + ' m' : '-') + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Panjang</span><strong>' + formatNumberID(p.Panjang_m, 1) + ' m</strong></div>' +
          '</div>';
        layer.bindPopup(html, getPopupOptions());
        layer.on({
          mouseover: function () {
            const zScale = getRoadZoomScale();
            const cls = getRoadClass(feature);
            const baseW = cls === 'utama' ? 5.4 : cls === 'lingkungan' ? 3.4 : cls === 'gang' ? 2.0 : 1.5;
            layer.setStyle({
              color: item.color,
              weight: baseW * zScale + 1.2,
              opacity: 1,
            });
          },
          mouseout: function () {
            layer.setStyle(getRoadFillStyle(feature));
          },
          click: function (e) {
            if (e && e.originalEvent) {
              e.originalEvent._handledByTopLayer = true;
              L.DomEvent.stopPropagation(e);
            }
          },
        });
      },
    });

    const markaLayer = L.geoJSON(ds, {
      pane: 'pane-roads-marka',
      renderer: canvasRenderer,
      interactive: false,
      filter: function (feature) {
        return getRoadClass(feature) === 'utama';
      },
      style: getRoadMarkaStyle,
    });

    roadLayerByKel[item.key] = L.layerGroup([casingLayer, fillLayer, markaLayer]);
    roadInteractiveLayerByKel[item.key] = fillLayer;
    roadStyleTargets.push({ casingLayer, fillLayer, markaLayer });
  });

  function refreshRoadStyles() {
    roadStyleTargets.forEach((t) => {
      t.casingLayer.setStyle(getRoadCasingStyle);
      t.fillLayer.setStyle(getRoadFillStyle);
      t.markaLayer.setStyle(getRoadMarkaStyle);
    });
  }

  // Layer 6 (Opsional OFF + Lazy Load): Bangunan 2.5D Isometrik (7 Kelurahan)
  let buildingsLayer = null;
  let buildingsLoading = false;

  const Building25DLayer = L.Layer.extend({
    initialize: function (geojson) {
      this._items = this._preprocess(geojson);
      this._visible = [];
      this._canvas = null;
      this._padding = 0.5;
      this._center = null;
      this._zoom = null;
      this._topLeft = null;
    },

    _classifyBuilding: function (p) {
      const luas = Math.max(0, Number(p.Luas_m2 || 0));
      const bType = String(p.building || '').toLowerCase();
      const amenity = String(p.amenity || '').toLowerCase();
      const nameL = String(p.name || '').toLowerCase();
      const isLandmarkName =
        /universitas|unsoed|uin|amikom|rumah sakit|\brs\b|rsgmp|masjid|gereja|puskesmas|kantor|polsek|polresta|stadion|mall|hotel|gedung|sekolah|smp|smk|sdn/.test(
          nameL
        );

      if (
        luas >= 500 ||
        amenity === 'place_of_worship' ||
        amenity === 'hospital' ||
        amenity === 'university' ||
        amenity === 'public_building' ||
        bType === 'hospital' ||
        bType === 'university' ||
        bType === 'mosque' ||
        bType === 'civic' ||
        bType === 'public' ||
        isLandmarkName
      ) {
        const h = Math.min(22, Math.max(11, 10 + Math.sqrt(luas) * 0.25));
        return { kind: 'landmark', heightM: h, floorsLabel: Math.max(2, Math.round(h / 3.4)) };
      }

      if (
        luas >= 260 ||
        bType === 'commercial' ||
        bType === 'retail' ||
        bType === 'office' ||
        bType === 'apartments' ||
        bType === 'school'
      ) {
        const h = Math.min(14, Math.max(8, 7 + Math.sqrt(luas) * 0.16));
        return { kind: 'commercial', heightM: h, floorsLabel: Math.max(2, Math.round(h / 3.4)) };
      }

      if (luas >= 120) {
        const h = 5.5 + ((luas - 120) / 140) * 2.5;
        return { kind: 'medium', heightM: h, floorsLabel: Math.max(1, Math.round(h / 3.4)) };
      }

      const h = 3.8 + (luas / 120) * 1.4;
      return { kind: 'house', heightM: h, floorsLabel: Math.max(1, Math.round(h / 3.4)) };
    },

    _preprocess: function (geojson) {
      const out = [];
      if (!geojson || !Array.isArray(geojson.features)) return out;

      geojson.features.forEach((f) => {
        const geom = f && f.geometry;
        if (!geom || !geom.coordinates) return;
        const p = f.properties || {};
        const cls = this._classifyBuilding(p);

        const polygons =
          geom.type === 'Polygon'
            ? [geom.coordinates]
            : geom.type === 'MultiPolygon'
              ? geom.coordinates
              : [];

        polygons.forEach((poly) => {
          if (!poly || !poly.length || !poly[0] || poly[0].length < 3) return;
          const rings = poly.filter((r) => Array.isArray(r) && r.length >= 3);
          if (!rings.length) return;
          const outer = rings[0];
          let minLon = Infinity;
          let maxLon = -Infinity;
          let minLat = Infinity;
          let maxLat = -Infinity;
          for (let i = 0; i < outer.length; i++) {
            const lon = outer[i][0];
            const lat = outer[i][1];
            if (lon < minLon) minLon = lon;
            if (lon > maxLon) maxLon = lon;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
          }
          if (!isFinite(minLon)) return;
          out.push({
            rings: rings,
            minLon: minLon,
            maxLon: maxLon,
            minLat: minLat,
            maxLat: maxLat,
            cLat: (minLat + maxLat) * 0.5,
            cLon: (minLon + maxLon) * 0.5,
            heightM: cls.heightM,
            floorsLabel: cls.floorsLabel,
            kind: cls.kind,
            props: p,
          });
        });
      });

      return out;
    },

    onAdd: function (mapInst) {
      this._map = mapInst;
      const pane = mapInst.getPane('pane-buildings');
      const canvas = L.DomUtil.create('canvas', 'leaflet-zoom-animated', pane);
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.left = '0';
      canvas.style.pointerEvents = 'none';
      this._canvas = canvas;

      mapInst.on('moveend zoomend resize', this._redraw, this);
      mapInst.on('zoomanim', this._onZoomAnim, this);
      this._redraw();
    },

    onRemove: function (mapInst) {
      mapInst.off('moveend zoomend resize', this._redraw, this);
      mapInst.off('zoomanim', this._onZoomAnim, this);
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas);
      }
      this._canvas = null;
      this._visible = [];
      this._map = null;
    },

    _onZoomAnim: function (e) {
      if (!this._canvas || !this._map || !this._center) return;
      const scale = this._map.getZoomScale(e.zoom, this._zoom);
      const position = this._topLeft || L.DomUtil.getPosition(this._canvas);
      const viewHalf = this._map.getSize().multiplyBy(0.5 + this._padding);
      const currentCenterPoint = this._map.project(this._center, e.zoom);
      const destCenterPoint = this._map.project(e.center, e.zoom);
      const centerOffset = destCenterPoint.subtract(currentCenterPoint);
      const topLeftOffset = viewHalf
        .multiplyBy(-scale)
        .add(position)
        .add(viewHalf)
        .subtract(centerOffset);
      L.DomUtil.setTransform(this._canvas, topLeftOffset, scale);
    },

    redraw: function () {
      this._redraw();
    },

    _getPalette: function (isDark) {
      if (isDark) {
        return {
          shadow: 'rgba(0, 0, 0, 0.44)',
          roofStroke: 'rgba(226, 232, 240, 0.35)',
          roof: {
            landmark: '#64748B',
            commercial: '#56657A',
            medium: '#475569',
            house: '#3B485B',
          },
          wallLight: {
            landmark: '#475569',
            commercial: '#3E4B5E',
            medium: '#334155',
            house: '#293548',
          },
          wallDark: {
            landmark: '#334155',
            commercial: '#2A3546',
            medium: '#1E293B',
            house: '#172030',
          },
        };
      }
      return {
        shadow: 'rgba(15, 23, 42, 0.18)',
        roofStroke: 'rgba(51, 65, 85, 0.34)',
        roof: {
          landmark: '#DBEAFE',
          commercial: '#E2E8F0',
          medium: '#EEF2F6',
          house: '#F8FAFC',
        },
        wallLight: {
          landmark: '#93C5FD',
          commercial: '#CBD5E1',
          medium: '#CBD5E1',
          house: '#D6DEE8',
        },
        wallDark: {
          landmark: '#60A5FA',
          commercial: '#94A3B8',
          medium: '#94A3B8',
          house: '#A3B1C2',
        },
      };
    },

    _redraw: function () {
      if (!this._map || !this._canvas) return;
      const mapInst = this._map;
      const size = mapInst.getSize();
      if (!size || size.x <= 0 || size.y <= 0) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = this._canvas;
      const padX = Math.round(size.x * this._padding);
      const padY = Math.round(size.y * this._padding);
      const fullW = size.x + padX * 2;
      const fullH = size.y + padY * 2;
      this._center = mapInst.getCenter();
      this._zoom = mapInst.getZoom();
      this._topLeft = mapInst.containerPointToLayerPoint([-padX, -padY]);
      L.DomUtil.setTransform(canvas, this._topLeft, 1);
      canvas.style.width = fullW + 'px';
      canvas.style.height = fullH + 'px';
      const targetW = Math.round(fullW * dpr);
      const targetH = Math.round(fullH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, padX * dpr, padY * dpr);
      ctx.clearRect(-padX, -padY, fullW, fullH);

      const bounds = mapInst.getBounds().pad(this._padding + 0.08);
      const bWest = bounds.getWest();
      const bEast = bounds.getEast();
      const bSouth = bounds.getSouth();
      const bNorth = bounds.getNorth();

      const visible = [];
      for (let i = 0; i < this._items.length; i++) {
        const it = this._items[i];
        if (it.maxLon < bWest || it.minLon > bEast || it.maxLat < bSouth || it.minLat > bNorth) {
          continue;
        }
        visible.push(it);
      }
      visible.sort((a, b) => b.cLat - a.cLat);
      this._visible = visible;
      if (!visible.length) return;

      const center = mapInst.getCenter();
      const zoom = mapInst.getZoom();
      const mpp =
        (156543.03392 * Math.cos((center.lat * Math.PI) / 180)) /
        Math.pow(2, zoom);
      const pxPerMeter = mpp > 0 ? 1 / mpp : 1;

      const isDark = activeBasemapKey === 'dark' || activeBasemapKey === 'satellite';
      const pal = this._getPalette(isDark);

      const projected = new Array(visible.length);

      // Pass 1: Bayangan jatuh lembut
      ctx.fillStyle = pal.shadow;
      ctx.beginPath();
      for (let i = 0; i < visible.length; i++) {
        const it = visible[i];
        const extrudePx = Math.min(28, it.heightM * pxPerMeter * 0.42);
        const ox = -extrudePx * 0.28;
        const oy = -extrudePx * 0.96;
        const sx = extrudePx * 0.55;
        const sy = extrudePx * 0.48;

        const pRings = new Array(it.rings.length);
        for (let rIdx = 0; rIdx < it.rings.length; rIdx++) {
          const ring = it.rings[rIdx];
          const pts = new Array(ring.length);
          for (let j = 0; j < ring.length; j++) {
            const pt = mapInst.latLngToContainerPoint([ring[j][1], ring[j][0]]);
            pts[j] = [pt.x, pt.y];
            if (j === 0) {
              ctx.moveTo(pt.x + sx, pt.y + sy);
            } else {
              ctx.lineTo(pt.x + sx, pt.y + sy);
            }
          }
          ctx.closePath();
          pRings[rIdx] = pts;
        }
        projected[i] = { it: it, rings: pRings, ox: ox, oy: oy };
      }
      ctx.fill('evenodd');

      // Pass 2: Dinding ekstrusi & atap per bangunan (Utara -> Selatan)
      ctx.lineWidth = 0.75;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = pal.roofStroke;

      for (let i = 0; i < projected.length; i++) {
        const entry = projected[i];
        const it = entry.it;
        const ox = entry.ox;
        const oy = entry.oy;
        const outer = entry.rings[0];
        const wallLight = pal.wallLight[it.kind] || pal.wallLight.house;
        const wallDark = pal.wallDark[it.kind] || pal.wallDark.house;
        const roofCol = pal.roof[it.kind] || pal.roof.house;

        // Dinding sisi ekstrusi (dari outer ring)
        for (let j = 0; j < outer.length - 1; j++) {
          const p1 = outer[j];
          const p2 = outer[j + 1];
          const dx = p2[0] - p1[0];
          const dy = p2[1] - p1[1];
          if (dx === 0 && dy === 0) continue;
          // Shading berdasarkan arah sisi (timur/selatan lebih gelap)
          const isShaded = dx * 0.45 + dy * 0.9 < 0;
          ctx.fillStyle = isShaded ? wallDark : wallLight;
          ctx.beginPath();
          ctx.moveTo(p1[0], p1[1]);
          ctx.lineTo(p2[0], p2[1]);
          ctx.lineTo(p2[0] + ox, p2[1] + oy);
          ctx.lineTo(p1[0] + ox, p1[1] + oy);
          ctx.closePath();
          ctx.fill();
        }

        // Atap terangkat
        ctx.fillStyle = roofCol;
        ctx.beginPath();
        for (let rIdx = 0; rIdx < entry.rings.length; rIdx++) {
          const pts = entry.rings[rIdx];
          for (let j = 0; j < pts.length; j++) {
            const x = pts[j][0] + ox;
            const y = pts[j][1] + oy;
            if (j === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
          }
          ctx.closePath();
        }
        ctx.fill('evenodd');
        ctx.stroke();
      }
    },

    _pointInRing: function (px, py, pts, ox, oy) {
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const xi = pts[i][0] + ox;
        const yi = pts[i][1] + oy;
        const xj = pts[j][0] + ox;
        const yj = pts[j][1] + oy;
        const intersect =
          yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi;
        if (intersect) inside = !inside;
      }
      return inside;
    },

    handleClick: function (latlng) {
      if (!this._map || !this._visible || !this._visible.length) return false;
      const mapInst = this._map;
      const clickPt = mapInst.latLngToContainerPoint(latlng);
      const center = mapInst.getCenter();
      const zoom = mapInst.getZoom();
      const mpp =
        (156543.03392 * Math.cos((center.lat * Math.PI) / 180)) /
        Math.pow(2, zoom);
      const pxPerMeter = mpp > 0 ? 1 / mpp : 1;

      for (let i = this._visible.length - 1; i >= 0; i--) {
        const it = this._visible[i];
        const extrudePx = Math.min(28, it.heightM * pxPerMeter * 0.42);
        const ox = -extrudePx * 0.28;
        const oy = -extrudePx * 0.96;

        const outer = it.rings[0];
        const pts = new Array(outer.length);
        let minX = Infinity;
        let maxX = -Infinity;
        let minY = Infinity;
        let maxY = -Infinity;
        for (let j = 0; j < outer.length; j++) {
          const pt = mapInst.latLngToContainerPoint([outer[j][1], outer[j][0]]);
          pts[j] = [pt.x, pt.y];
          if (pt.x < minX) minX = pt.x;
          if (pt.x > maxX) maxX = pt.x;
          if (pt.y < minY) minY = pt.y;
          if (pt.y > maxY) maxY = pt.y;
        }
        const padMinX = Math.min(minX, minX + ox);
        const padMaxX = Math.max(maxX, maxX + ox);
        const padMinY = Math.min(minY, minY + oy);
        const padMaxY = Math.max(maxY, maxY + oy);
        if (clickPt.x < padMinX || clickPt.x > padMaxX || clickPt.y < padMinY || clickPt.y > padMaxY) {
          continue;
        }

        if (
          this._pointInRing(clickPt.x, clickPt.y, pts, ox, oy) ||
          this._pointInRing(clickPt.x, clickPt.y, pts, 0, 0)
        ) {
          const p = it.props || {};
          const title =
            p.name ||
            (p.building && p.building !== 'yes' ? 'Bangunan (' + p.building + ')' : 'Bangunan');
          const html =
            '<div class="bg-[#334155] text-white px-4 py-2.5">' +
            '<div class="text-[10px] font-semibold uppercase tracking-wider opacity-90">Bangunan 2.5D</div>' +
            '<div class="text-xs font-bold mt-0.5">' + escapeHtml(title) + '</div>' +
            '</div>' +
            '<div class="p-3 text-xs space-y-1 ios-text-primary">' +
            '<div class="flex justify-between"><span class="ios-text-secondary">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || '-') + '</strong></div>' +
            '<div class="flex justify-between"><span class="ios-text-secondary">Tipe</span><strong>' + escapeHtml(p.building || 'yes') + '</strong></div>' +
            '<div class="flex justify-between"><span class="ios-text-secondary">Luas Tapak</span><strong>' + formatNumberID(p.Luas_m2, 1) + ' m²</strong></div>' +
            '<div class="flex justify-between"><span class="ios-text-secondary">Est. Tinggi</span><strong>' + formatNumberID(it.heightM, 1) + ' m (~' + it.floorsLabel + ' lantai)</strong></div>' +
            '</div>';
          L.popup(getPopupOptions()).setLatLng(latlng).setContent(html).openOn(mapInst);
          return true;
        }
      }
      return false;
    },
  });

  map.on('click', function (e) {
    if (e && e.originalEvent && e.originalEvent._handledByTopLayer) return;
    if (buildingsLayer && map.hasLayer(buildingsLayer)) {
      buildingsLayer.handleClick(e.latlng);
    }
  });

  // ------------------------------------------------------------------------
  // 4B. SCALE-DEPENDENT VISIBILITY (MAKSIMAL 1:25.000, BANGUNAN 1:12.000)
  // ------------------------------------------------------------------------
  function getMapScaleDenominator() {
    const center = map.getCenter();
    const zoom = map.getZoom();
    const mpp =
      (156543.03392 * Math.cos((center.lat * Math.PI) / 180)) /
      Math.pow(2, zoom);
    return Math.round(mpp / 0.0002645833);
  }

  function getMinZoomForScale(maxScaleDenom) {
    const center = map.getCenter();
    const cosLat = Math.cos((center.lat * Math.PI) / 180);
    const minZ = typeof map.getMinZoom === 'function' ? map.getMinZoom() : 12;
    const maxZ = typeof map.getMaxZoom === 'function' ? map.getMaxZoom() : 20;
    for (let z = minZ; z <= maxZ; z += 0.5) {
      const mpp = (156543.03392 * cosLat) / Math.pow(2, z);
      const scale = Math.round(mpp / 0.0002645833);
      if (scale <= maxScaleDenom) return z;
    }
    return maxZ;
  }

  function formatScaleShort(limit) {
    if (limit >= 1000) {
      return '1:' + Math.round(limit / 1000) + 'k';
    }
    return '1:' + formatNumberID(limit, 0);
  }

  function ensureScaleVisible(maxScaleDenom, centerLatLng) {
    if (getMapScaleDenominator() <= maxScaleDenom) return false;
    const targetZoom = getMinZoomForScale(maxScaleDenom);
    if (centerLatLng) {
      if (prefersReducedMotion()) {
        map.setView(centerLatLng, targetZoom, { animate: false });
      } else {
        map.flyTo(centerLatLng, targetZoom, { duration: 0.55 });
      }
    } else {
      map.setZoom(targetZoom, { animate: !prefersReducedMotion() });
    }
    return true;
  }

  let requiredScaleForHiddenLayers = CONFIG.scaleVisibility.poi;

  function applyScaleVisibility() {
    const scaleDenom = getMapScaleDenominator();
    const limits = CONFIG.scaleVisibility;

    const readoutText = document.getElementById('scale-readout-text');
    if (readoutText) {
      readoutText.textContent = '1 : ' + formatNumberID(scaleDenom, 0);
    }

    // 1. Fasilitas Umum (POI)
    const poiShouldShow = Boolean(layerState.poi) && scaleDenom <= limits.poi;
    if (poiShouldShow) {
      if (!map.hasLayer(poiLayerGroup)) {
        poiLayerGroup.addTo(map);
      }
    } else if (map.hasLayer(poiLayerGroup)) {
      map.removeLayer(poiLayerGroup);
    }
    const poiHiddenByScale = Boolean(layerState.poi) && scaleDenom > limits.poi;

    // 2. Ruang Terbuka Hijau (RTH)
    const rthShouldShow = Boolean(layerState.rth) && scaleDenom <= limits.rth;
    if (rthShouldShow) {
      if (!map.hasLayer(rthLayerGroup)) {
        rthLayerGroup.addTo(map);
        fadeInPane('pane-rth');
      }
    } else if (map.hasLayer(rthLayerGroup)) {
      map.removeLayer(rthLayerGroup);
    }
    const rthHiddenByScale = Boolean(layerState.rth) && scaleDenom > limits.rth;

    // 3. Jaringan Jalan (7 Kelurahan)
    const hadAnyRoadOnMap = CONFIG.roadLayers.some(
      (item) => roadLayerByKel[item.key] && map.hasLayer(roadLayerByKel[item.key])
    );
    let anyRoadEnabled = false;
    let anyRoadAdded = false;
    CONFIG.roadLayers.forEach((item) => {
      const isEnabled = Boolean(layerState.roads[item.key]);
      if (isEnabled) anyRoadEnabled = true;
      const lyr = roadLayerByKel[item.key];
      if (!lyr) return;
      const shouldShow = isEnabled && scaleDenom <= limits.roads;
      if (shouldShow) {
        if (!map.hasLayer(lyr)) {
          lyr.addTo(map);
          anyRoadAdded = true;
        }
      } else if (map.hasLayer(lyr)) {
        map.removeLayer(lyr);
      }
    });
    if (anyRoadAdded && !hadAnyRoadOnMap) {
      fadeInRoadPanes();
    }
    const roadsHiddenByScale = anyRoadEnabled && scaleDenom > limits.roads;

    // 4. Tapak Bangunan (7 Kelurahan)
    const bldShouldShow = Boolean(layerState.buildings) && scaleDenom <= limits.buildings;
    if (buildingsLayer) {
      if (bldShouldShow) {
        if (!map.hasLayer(buildingsLayer)) {
          buildingsLayer.addTo(map);
          fadeInPane('pane-buildings');
        }
      } else if (map.hasLayer(buildingsLayer)) {
        map.removeLayer(buildingsLayer);
      }
    }
    const buildingsHiddenByScale = Boolean(layerState.buildings) && scaleDenom > limits.buildings;

    // 5. Label Kelurahan (sembunyikan di skala > 1:60.000)
    document.body.classList.toggle('labels-zoom-hidden', scaleDenom > limits.labels);

    // 6. Sinkronkan badge skala per layer
    const hiddenByLayer = {
      poi: poiHiddenByScale,
      rth: rthHiddenByScale,
      roads: roadsHiddenByScale,
      buildings: buildingsHiddenByScale,
    };

    document.querySelectorAll('.scale-hint-badge[data-layer-scale]').forEach((badge) => {
      const key = badge.dataset.layerScale;
      const maxScale = Number(badge.dataset.maxScale || limits[key] || 25000);
      const isHidden = Boolean(hiddenByLayer[key]);
      const shortScale = formatScaleShort(maxScale);
      badge.classList.toggle('is-zoom-hidden', isHidden);
      badge.textContent = isHidden ? 'Zoom ≤ ' + shortScale : '≤ ' + shortScale;
    });

    // 7. Sinkronkan pill #scale-readout
    const anyHiddenByScale =
      poiHiddenByScale || rthHiddenByScale || roadsHiddenByScale || buildingsHiddenByScale;
    requiredScaleForHiddenLayers = buildingsHiddenByScale ? limits.buildings : limits.poi;

    const readoutEl = document.getElementById('scale-readout');
    if (readoutEl) {
      readoutEl.classList.toggle('is-over-limit', anyHiddenByScale);
      readoutEl.title = anyHiddenByScale
        ? 'Layer detail tersembunyi pada skala ini — klik untuk perbesar ke ≤ 1:' +
          formatNumberID(requiredScaleForHiddenLayers, 0)
        : 'Skala peta saat ini (layer detail aktif saat ≤ 1:25.000)';
    }
  }

  map.on('zoomend', function () {
    applyScaleVisibility();
    refreshRoadStyles();
  });

  function toggleBuildingsLayer(enable) {
    const loadingEl = document.getElementById('building-loading-indicator');
    const toggleEl = document.getElementById('toggle-buildings');

    if (!enable) {
      layerState.buildings = false;
      applyScaleVisibility();
      updateLegend();
      return;
    }

    layerState.buildings = true;
    if (getMapScaleDenominator() > CONFIG.scaleVisibility.buildings) {
      showToast(
        'Layer aktif — perbesar peta hingga skala ≤ 1:' +
          formatNumberID(CONFIG.scaleVisibility.buildings, 0) +
          ' untuk menampilkan detail.'
      );
    }

    if (buildingsLayer) {
      applyScaleVisibility();
      updateLegend();
      return;
    }

    applyScaleVisibility();
    if (buildingsLoading) return;
    buildingsLoading = true;
    loadingEl.classList.remove('hidden');

    const finishBuild = function (dataObj) {
      buildingsLayer = new Building25DLayer(dataObj);
      buildingsLoading = false;
      loadingEl.classList.add('hidden');
      layerState.buildings = Boolean(toggleEl && toggleEl.checked);
      applyScaleVisibility();
      updateLegend();
    };

    const existingBuildings = resolveLayerData('Bangunan5Kelurahan', 'json_Bangunan5Kelurahan_10');
    if (existingBuildings) {
      finishBuild(existingBuildings);
      return;
    }

    const script = document.createElement('script');
    script.src = CONFIG.lazyBuildingsScript;
    script.async = true;
    script.onload = function () {
      const loaded = resolveLayerData('Bangunan5Kelurahan', 'json_Bangunan5Kelurahan_10');
      if (loaded) {
        finishBuild(loaded);
      } else {
        layerState.buildings = false;
        buildingsLoading = false;
        loadingEl.classList.add('hidden');
        toggleEl.checked = false;
        applyScaleVisibility();
        updateLegend();
        alert('Gagal membaca variabel GeoJSONP pada ' + CONFIG.lazyBuildingsScript);
      }
    };
    script.onerror = function () {
      layerState.buildings = false;
      buildingsLoading = false;
      loadingEl.classList.add('hidden');
      toggleEl.checked = false;
      applyScaleVisibility();
      updateLegend();
      alert('Gagal memuat file bangunan (' + CONFIG.lazyBuildingsScript + ').');
    };
    document.body.appendChild(script);
  }

  // ------------------------------------------------------------------------
  // 5. STATISTIK, NAVIGASI 7 KELURAHAN, & iOS PLACE CARD
  // ------------------------------------------------------------------------
  function populateStatsCards() {
    const kecProps = (kecData && kecData.features[0] && kecData.features[0].properties) || {};
    const totalPoi = poiData && poiData.features ? poiData.features.length : 0;
    const totalRth = rthData && rthData.features ? rthData.features.length : 0;
    const totalRthHa = rthData && rthData.features
      ? rthData.features.reduce((a, f) => a + Number(f.properties.Luas_Ha || 0), 0)
      : 0;
    const totalRoadSeg = Object.values(statsByKelurahan).reduce((a, s) => a + s.roadSegments, 0);
    const totalRoadKm = Object.values(statsByKelurahan).reduce((a, s) => a + s.roadKm, 0);
    const totalBuildings = Object.values(statsByKelurahan).reduce((a, s) => a + s.buildingCount, 0);

    document.getElementById('badge-kdcpum').textContent = kecProps.KDCPUM || '33.02.27';
    document.getElementById('stat-luas-kec').textContent = formatNumberID(kecProps.LUASWH || 9.48, 2) + ' km²';
    document.getElementById('stat-luas-5kel').textContent = formatNumberID(totalRoadKm, 2) + ' km';
    document.getElementById('stat-luas-5kel-km').textContent =
      formatNumberID(totalRoadSeg, 0) +
      ' ruas • ' +
      formatNumberID(totalRthHa, 2) +
      ' Ha RTH (7 kel.)';
    document.getElementById('stat-jml-kel').textContent = Object.keys(statsByKelurahan).length + ' Kelurahan';
    document.getElementById('stat-jml-poi').textContent = formatNumberID(totalPoi, 0) + ' Titik';
    document.getElementById('stat-penduduk').textContent = formatNumberID(CONFIG.pendudukKecamatan, 0) + ' Jiwa';
    const sumberEl = document.getElementById('stat-penduduk-sumber');
    if (sumberEl) {
      sumberEl.textContent = CONFIG.sumberPenduduk;
      sumberEl.title = CONFIG.sumberPendudukLengkap || CONFIG.sumberPenduduk;
    }

    document.getElementById('subtitle-poi-count').textContent = formatNumberID(totalPoi, 0) + ' Titik Fasilitas & POI';
    document.getElementById('subtitle-rth-count').textContent = formatNumberID(totalRth, 0) + ' Poligon (' + formatNumberID(totalRthHa, 2) + ' Ha)';
    document.getElementById('subtitle-roads-count').textContent = formatNumberID(totalRoadSeg, 0) + ' Ruas (' + formatNumberID(totalRoadKm, 2) + ' km)';
    const buildingsSubEl = document.getElementById('subtitle-buildings-count');
    if (buildingsSubEl) {
      buildingsSubEl.textContent = formatNumberID(totalBuildings, 0) + ' Unit • Lazy Load';
    }
  }

  function hasThematicData(st) {
    return Boolean(
      st &&
        (st.poiCount > 0 ||
          st.rthCount > 0 ||
          st.roadSegments > 0 ||
          st.buildingCount > 0)
    );
  }

  function renderKelurahanNav() {
    const container = document.getElementById('kelurahan-nav-list');
    container.innerHTML = '';
    Object.keys(kelurahanNavByName).forEach((k) => delete kelurahanNavByName[k]);

    const sortedNames = Object.keys(statsByKelurahan).sort();
    sortedNames.forEach((name) => {
      const st = statsByKelurahan[name];
      const color = CONFIG.kelurahanColors[name] || '#34C759';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.kelurahan = name;
      btn.className =
        'kel-nav-item ios-row w-full min-h-[44px] flex items-center justify-between gap-2 px-3 py-2.5 text-left cursor-pointer group';

      btn.innerHTML =
        '<div class="flex items-center gap-2.5 min-w-0">' +
        '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' +
        color +
        '"></span>' +
        '<div class="min-w-0">' +
        '<div class="text-[13px] font-semibold ios-text-primary group-hover:text-[#007AFF] truncate">' +
        escapeHtml(name) +
        '</div>' +
        '<div class="text-[10.5px] ios-text-secondary">' +
        (hasThematicData(st)
          ? st.poiCount +
            ' POI &bull; ' +
            formatNumberID(st.roadKm, 1) +
            ' km jalan'
          : 'Batas administrasi') +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div class="flex items-center gap-1.5 shrink-0">' +
        '<span class="text-[11px] font-semibold ios-text-secondary">' +
        formatNumberID(st.luasHa, 1) +
        ' Ha</span>' +
        '<i data-lucide="chevron-right" class="w-3.5 h-3.5 ios-text-tertiary"></i>' +
        '</div>';

      btn.addEventListener('mouseenter', function () {
        highlightKelurahanPolygon(name);
      });
      btn.addEventListener('mouseleave', function () {
        restoreKelurahanPolygonStyle(name);
      });
      btn.addEventListener('focus', function () {
        highlightKelurahanPolygon(name);
      });
      btn.addEventListener('blur', function () {
        restoreKelurahanPolygonStyle(name);
      });

      btn.addEventListener('click', function () {
        focusKelurahan(name);
        if (window.innerWidth < 768) {
          setMobileSheetExpanded(false);
        }
      });

      kelurahanNavByName[name] = btn;
      container.appendChild(btn);
    });
  }

  function updateKelurahanNavActive() {
    document.querySelectorAll('.kel-nav-item').forEach((btn) => {
      const isMatch = btn.dataset.kelurahan === selectedKelurahanName;
      btn.style.backgroundColor = isMatch ? 'var(--ios-blue-soft)' : '';
    });
  }

  function closeBasemapPopover() {
    const popover = document.getElementById('basemap-popover');
    const btn = document.getElementById('btn-basemap-popover');
    if (popover && !popover.classList.contains('is-hidden')) {
      popover.classList.add('is-hidden');
      btn.setAttribute('aria-expanded', 'false');
      if (window.AGMotion && typeof window.AGMotion.onPopoverToggle === 'function') {
        window.AGMotion.onPopoverToggle(false);
      }
    }
  }

  function updatePoiKelFilterBanner() {
    const banner = document.getElementById('poi-kel-filter-banner');
    const label = document.getElementById('poi-kel-filter-label');
    if (!banner || !label) return;
    if (layerState.poi && poiFilterKelurahan) {
      label.textContent = 'Filter: Kel. ' + poiFilterKelurahan;
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
      label.textContent = '';
    }
  }

  function syncDetailActionButtons(kelName) {
    const targetKel = kelName || selectedKelurahanName;
    const poiBtn = document.getElementById('detail-show-poi-btn');
    const roadsBtn = document.getElementById('detail-show-roads-btn');
    const rthBtn = document.getElementById('detail-show-rth-btn');

    const poiActive = Boolean(targetKel && layerState.poi && poiFilterKelurahan === targetKel);
    const roadsActive = Boolean(targetKel && layerState.roads[targetKel]);
    const rthActive = Boolean(targetKel && layerState.rth && rthFilterKelurahan === targetKel);

    if (poiBtn) poiBtn.setAttribute('aria-pressed', String(poiActive));
    if (roadsBtn) roadsBtn.setAttribute('aria-pressed', String(roadsActive));
    if (rthBtn) rthBtn.setAttribute('aria-pressed', String(rthActive));
  }

  function openDetailPanel(kelName) {
    const st = statsByKelurahan[kelName];
    if (!st) return;

    closeBasemapPopover();

    const props = st.feature.properties || {};
    const panel = document.getElementById('detail-panel');
    document.getElementById('detail-title').textContent = 'Kel. ' + kelName;
    document.getElementById('detail-subtitle').textContent =
      'Kec. ' + (props.NAME_3 || 'Purwokerto Utara') + ' • Kab. ' + (props.NAME_2 || 'Banyumas');

    const hasData = hasThematicData(st);
    document.getElementById('detail-luas-ha').textContent = formatNumberID(st.luasHa, 2) + ' Ha';
    document.getElementById('detail-luas-km2').textContent = formatNumberID(st.luasKm2, 2) + ' km²';

    const detailPendudukEl = document.getElementById('detail-penduduk');
    if (detailPendudukEl) {
      detailPendudukEl.textContent =
        st.penduduk > 0 ? formatNumberID(st.penduduk, 0) + ' Jiwa' : '-';
    }
    const detailKepadatanEl = document.getElementById('detail-kepadatan');
    if (detailKepadatanEl) {
      detailKepadatanEl.textContent =
        st.kepadatan > 0 ? formatNumberID(st.kepadatan, 0) + ' jiwa/km²' : '-';
    }
    const detailRtRwEl = document.getElementById('detail-rtrw-kodepos');
    if (detailRtRwEl) {
      detailRtRwEl.textContent =
        st.rw > 0 || st.rt > 0
          ? st.rw + ' RW / ' + st.rt + ' RT • ' + (st.kodePos || '-')
          : '-';
    }

    document.getElementById('detail-poi-count').textContent = hasData ? st.poiCount + ' Titik' : 'Belum dipetakan';
    document.getElementById('detail-rth-count').textContent = hasData
      ? st.rthCount + ' Area (' + formatNumberID(st.rthHa, 2) + ' Ha)'
      : 'Belum dipetakan';
    document.getElementById('detail-road-stats').textContent = hasData
      ? st.roadSegments + ' Ruas (' + formatNumberID(st.roadKm, 2) + ' km)'
      : 'Belum dipetakan';
    document.getElementById('detail-building-count').textContent = hasData
      ? formatNumberID(st.buildingCount, 0) + ' Unit'
      : 'Belum dipetakan';

    ['detail-show-poi-btn', 'detail-show-roads-btn', 'detail-show-rth-btn'].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = !hasData;
    });

    const breakdownBox = document.getElementById('detail-poi-breakdown');
    const cats = Object.entries(st.poiByCategory);
    if (!hasData) {
      breakdownBox.innerHTML =
        '<div class="rounded-[12px] ios-field px-3 py-2.5 text-[11px] ios-text-secondary leading-relaxed">' +
        'Data tematik belum tersedia untuk kelurahan ini; wilayah menampilkan batas administrasi resmi.' +
        '</div>';
    } else if (cats.length) {
      breakdownBox.innerHTML =
        '<div class="text-[10.5px] font-semibold uppercase tracking-wider ios-text-secondary px-0.5">Fasilitas di ' +
        escapeHtml(kelName) +
        '</div>' +
        '<div class="flex flex-wrap gap-1.5">' +
        cats
          .map(([k, count]) => {
            const meta = CONFIG.poiCategories[k] || { color: '#285c34' };
            return (
              '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ios-field text-[11px] font-semibold ios-text-primary">' +
              '<span class="w-2 h-2 rounded-full" style="background:' +
              meta.color +
              '"></span>' +
              escapeHtml(k) +
              ': <strong>' +
              count +
              '</strong></span>'
            );
          })
          .join('') +
        '</div>';
    } else {
      breakdownBox.innerHTML = '';
    }

    const kelTargetLayer = kelurahanLayerByName[kelName];
    const kelCenter =
      kelTargetLayer && typeof kelTargetLayer.getBounds === 'function'
        ? kelTargetLayer.getBounds().getCenter()
        : null;

    document.getElementById('detail-show-poi-btn').onclick = function () {
      const togglePoi = document.getElementById('toggle-poi');
      const filterBox = document.getElementById('poi-filter-box');
      if (layerState.poi && poiFilterKelurahan === kelName) {
        poiFilterKelurahan = null;
        layerState.poi = false;
        togglePoi.checked = false;
        filterBox.classList.add('hidden');
      } else {
        poiFilterKelurahan = kelName;
        layerState.poi = true;
        togglePoi.checked = true;
        filterBox.classList.remove('hidden');
        ensureScaleVisible(CONFIG.scaleVisibility.poi, kelCenter);
      }
      rebuildVisiblePoiMarkers();
      applyScaleVisibility();
      updatePoiKelFilterBanner();
      updateLegend();
      syncDetailActionButtons(kelName);
    };

    document.getElementById('detail-show-roads-btn').onclick = function () {
      const nextVisible = !layerState.roads[kelName];
      setSingleRoadLayer(kelName, nextVisible);
      const subCb = document.querySelector('.road-sub-toggle[data-kel="' + kelName + '"]');
      if (subCb) subCb.checked = nextVisible;
      if (nextVisible) {
        ensureScaleVisible(CONFIG.scaleVisibility.roads, kelCenter);
      }
      syncMasterRoadCheckbox();
      applyScaleVisibility();
      updateLegend();
      syncDetailActionButtons(kelName);
    };

    document.getElementById('detail-show-rth-btn').onclick = function () {
      const toggleRth = document.getElementById('toggle-rth');
      if (layerState.rth && rthFilterKelurahan === kelName) {
        rthFilterKelurahan = null;
        layerState.rth = false;
        toggleRth.checked = false;
      } else {
        rthFilterKelurahan = kelName;
        layerState.rth = true;
        toggleRth.checked = true;
        ensureScaleVisible(CONFIG.scaleVisibility.rth, kelCenter);
      }
      rebuildVisibleRthLayers();
      applyScaleVisibility();
      updateLegend();
      syncDetailActionButtons(kelName);
    };

    syncDetailActionButtons(kelName);

    if (window.innerWidth < 768) {
      setLegendCollapsed(true);
      setMobileSheetExpanded(false);
    }

    syncMobileDetailState(true);
    panel.classList.remove('is-hidden');
    if (window.AGMotion && typeof window.AGMotion.onDetailOpen === 'function') {
      window.AGMotion.onDetailOpen();
    }
  }

  function closeDetailPanel() {
    document.getElementById('detail-panel').classList.add('is-hidden');
    syncMobileDetailState(false);
  }

  function dismissDetailPanel() {
    selectedKelurahanName = null;
    refreshBoundaryStyles();
    updateKelurahanNavActive();
    closeDetailPanel();
  }

  function zoomToKelurahanLayer(kelName, maxZ) {
    const target = kelurahanLayerByName[kelName];
    if (!target) return;
    if (!map.hasLayer(kelurahanLayer)) {
      document.getElementById('toggle-kelurahan').checked = true;
      layerState.kelurahan = true;
      kelurahanLayer.addTo(map);
      refreshBoundaryStyles();
      updateLegend();
    }
    const isMobile = window.innerWidth < 768;
    const desktopOpen = document.body.classList.contains('sidebar-open') && !isMobile;
    const boundsOpts = isMobile
      ? {
          paddingTopLeft: [20, 24],
          paddingBottomRight: [64, Math.round(window.innerHeight * 0.54)],
          maxZoom: maxZ || 16,
        }
      : {
          paddingTopLeft: [desktopOpen ? 388 : 40, 48],
          paddingBottomRight: [416, 48],
          maxZoom: maxZ || 16,
        };
    if (prefersReducedMotion()) {
      map.fitBounds(target.getBounds(), Object.assign({ animate: false }, boundsOpts));
    } else {
      map.flyToBounds(target.getBounds(), Object.assign({ duration: 0.7 }, boundsOpts));
    }
  }

  function focusKelurahan(kelName) {
    selectedKelurahanName = kelName;
    if (!hasThematicData(statsByKelurahan[kelName])) {
      poiFilterKelurahan = null;
      rthFilterKelurahan = null;
      rebuildVisiblePoiMarkers();
      updatePoiKelFilterBanner();
      rebuildVisibleRthLayers();
      syncDetailActionButtons();
    } else {
      if (poiFilterKelurahan !== null) {
        poiFilterKelurahan = kelName;
        rebuildVisiblePoiMarkers();
        updatePoiKelFilterBanner();
      }
      if (rthFilterKelurahan !== null) {
        rthFilterKelurahan = kelName;
        rebuildVisibleRthLayers();
      }
    }
    refreshBoundaryStyles();
    updateKelurahanNavActive();
    openDetailPanel(kelName);
    updateLegend();
    zoomToKelurahanLayer(kelName, 16);
  }

  // ------------------------------------------------------------------------
  // 6. KONTROL LAYER, CHIPS POI, JALAN PER KELURAHAN, & LEGENDA
  // ------------------------------------------------------------------------
  function renderPoiCategoryChips() {
    const box = document.getElementById('poi-category-chips');
    box.innerHTML = '';
    Object.entries(CONFIG.poiCategories).forEach(([kat, meta]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.kat = kat;
      const applyStyle = (isActive) => {
        btn.className = isActive
          ? 'poi-chip inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 py-2 rounded-full text-[11px] font-semibold transition-all cursor-pointer bg-[#007AFF] text-white shadow-sm'
          : 'poi-chip inline-flex items-center justify-center gap-1.5 min-w-[44px] min-h-[44px] px-3 py-2 rounded-full text-[11px] font-semibold transition-all cursor-pointer ios-field ios-text-secondary';
      };
      applyStyle(activePoiCategories.has(kat));
      btn.innerHTML =
        '<img src="' +
        meta.icon +
        '" class="w-3.5 h-3.5 shrink-0 object-contain" alt="" />' +
        '<span>' +
        escapeHtml(kat) +
        '</span>';

      btn.addEventListener('click', function () {
        if (activePoiCategories.has(kat)) {
          activePoiCategories.delete(kat);
          applyStyle(false);
        } else {
          activePoiCategories.add(kat);
          applyStyle(true);
        }
        rebuildVisiblePoiMarkers();
        updateLegend();
      });

      box.appendChild(btn);
    });
  }

  function renderRoadSubtoggles() {
    const sublist = document.getElementById('roads-sublist');
    sublist.innerHTML = '';
    CONFIG.roadLayers.forEach((item) => {
      const st = statsByKelurahan[item.key] || { roadSegments: 0, roadKm: 0 };
      const label = document.createElement('label');
      label.className =
        'min-h-[44px] flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-black/5 cursor-pointer';
      label.innerHTML =
        '<span class="flex items-center gap-2 text-[11px] font-semibold ios-text-primary">' +
        '<span class="w-3 h-0.5 rounded" style="background:' +
        item.color +
        '"></span>' +
        escapeHtml(item.key) +
        ' <span class="text-[10px] ios-text-tertiary">(' +
        formatNumberID(st.roadKm, 1) +
        ' km)</span>' +
        '</span>' +
        '<input type="checkbox" class="road-sub-toggle accent-[#34C759] cursor-pointer" data-kel="' +
        escapeHtml(item.key) +
        '" />';

      const cb = label.querySelector('input');
      cb.addEventListener('change', function () {
        setSingleRoadLayer(item.key, cb.checked);
        syncMasterRoadCheckbox();
        if (cb.checked && getMapScaleDenominator() > CONFIG.scaleVisibility.roads) {
          showToast(
            'Layer aktif — perbesar peta hingga skala ≤ 1:' +
              formatNumberID(CONFIG.scaleVisibility.roads, 0) +
              ' untuk menampilkan detail.'
          );
        }
        applyScaleVisibility();
        updateLegend();
        syncDetailActionButtons();
      });

      sublist.appendChild(label);
    });
  }

  function setSingleRoadLayer(kelName, visible) {
    layerState.roads[kelName] = Boolean(visible);
  }

  function syncMasterRoadCheckbox() {
    const master = document.getElementById('toggle-roads-all');
    const values = Object.values(layerState.roads);
    const anyOn = values.some(Boolean);
    const allOn = values.every(Boolean);
    master.checked = allOn;
    master.indeterminate = anyOn && !allOn;
  }

  function updateLegend() {
    const container = document.getElementById('legend-content');
    const blocks = [];
    const kecStroke = activeBasemapKey === 'dark' || activeBasemapKey === 'satellite' ? '#E5E5EA' : '#1C1C1E';

    if (layerState.kecamatan) {
      blocks.push(
        '<div class="flex items-center gap-2">' +
          '<span class="w-4 h-3 border-2 border-dashed rounded-sm shrink-0" style="border-color:' +
          kecStroke +
          '"></span>' +
          '<span class="font-semibold ios-text-primary">Batas Kec. Purwokerto Utara</span>' +
          '</div>'
      );
    }

    if (layerState.kelurahan) {
      const chCfg = CONFIG.choroplethModes[activeChoroplethMode];
      if (activeChoroplethMode !== 'admin' && chCfg && Array.isArray(chCfg.colors)) {
        blocks.push(
          '<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">' +
            escapeHtml(chCfg.legendTitle) +
            '</div>'
        );
        blocks.push(
          '<div class="choropleth-legend-ramp">' +
            '<div class="choropleth-legend-bar">' +
            chCfg.colors
              .map((c) => '<span style="background:' + c + '"></span>')
              .join('') +
            '</div>' +
            '<div class="choropleth-legend-labels">' +
            '<span>' + escapeHtml(chCfg.minLabel) + '</span>' +
            '<span>' + escapeHtml(chCfg.maxLabel) + '</span>' +
            '</div>' +
            '</div>'
        );
        if (Array.isArray(chCfg.classLabels)) {
          chCfg.colors.forEach((col, idx) => {
            blocks.push(
              '<div class="flex items-center gap-2">' +
                '<span class="choropleth-legend-swatch" style="background:' +
                col +
                '"></span>' +
                '<span class="ios-text-primary font-medium">' +
                escapeHtml(chCfg.classLabels[idx] || '') +
                '</span>' +
                '</div>'
            );
          });
        }
      } else {
        blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">7 Kelurahan (Purwokerto Utara)</div>');
        Object.entries(CONFIG.kelurahanColors).forEach(([name, col]) => {
          blocks.push(
            '<div class="flex items-center gap-2">' +
              '<span class="w-3.5 h-3.5 rounded shrink-0 border" style="background:' +
              col +
              '33;border-color:' +
              col +
              '"></span>' +
              '<span class="ios-text-primary font-medium">' +
              escapeHtml(name) +
              '</span>' +
              '</div>'
          );
        });
      }
    }

    if (layerState.poi) {
      const poiHeading = poiFilterKelurahan
        ? 'Fasilitas Umum (Kel. ' + escapeHtml(poiFilterKelurahan) + ')'
        : 'Fasilitas Umum';
      blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">' + poiHeading + '</div>');
      Object.entries(CONFIG.poiCategories).forEach(([kat, meta]) => {
        if (!activePoiCategories.has(kat)) return;
        blocks.push(
          '<div class="flex items-center gap-2">' +
            '<img src="' +
            meta.icon +
            '" class="w-4 h-4 shrink-0 object-contain" alt="' +
            escapeHtml(kat) +
            '" />' +
            '<span class="ios-text-primary">' +
            escapeHtml(kat) +
            '</span>' +
            '</div>'
        );
      });
    }

    if (layerState.rth) {
      const rthLabel = rthFilterKelurahan
        ? 'RTH (Kel. ' + escapeHtml(rthFilterKelurahan) + ')'
        : 'Ruang Terbuka Hijau';
      blocks.push(
        '<div class="flex items-center gap-2 pt-1">' +
          '<span class="w-3.5 h-3.5 rounded bg-[#34C759]/45 border border-[#28A745] shrink-0"></span>' +
          '<span class="ios-text-primary font-medium">' + rthLabel + '</span>' +
          '</div>'
      );
    }

    const activeRoads = Object.entries(layerState.roads).filter(([, on]) => on);
    if (activeRoads.length) {
      blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">Hirarki Jalan</div>');
      blocks.push(
        '<div class="space-y-1">' +
          '<div class="flex items-center gap-2"><span class="w-5 h-2 rounded-full shrink-0 border border-[#92400E] bg-[#FBBF24] flex items-center justify-center"><span class="w-3.5 border-t border-dashed border-white"></span></span><span class="ios-text-primary">Jalan Utama (Marka)</span></div>' +
          '<div class="flex items-center gap-2"><span class="w-5 h-1.5 rounded-full shrink-0 border border-[#64748B] bg-white"></span><span class="ios-text-primary">Jalan Lingkungan</span></div>' +
          '<div class="flex items-center gap-2"><span class="w-5 h-1 rounded-full shrink-0 border border-[#94A3B8] bg-[#F1F5F9]"></span><span class="ios-text-primary">Gang Pemukiman</span></div>' +
          '<div class="flex items-center gap-2"><span class="w-5 h-0 border-t-2 border-dashed border-[#64748B] shrink-0"></span><span class="ios-text-primary">Jalan Setapak</span></div>' +
        '</div>'
      );
      blocks.push(
        '<div class="text-[10px] ios-text-tertiary pt-0.5">Aktif: ' +
          activeRoads.map(([kel]) => escapeHtml(kel)).join(', ') +
          '</div>'
      );
    }

    if (layerState.buildings) {
      const isDarkBuilding = activeBasemapKey === 'dark' || activeBasemapKey === 'satellite';
      const buildingSwatchStyle = isDarkBuilding
        ? 'background:#64748B;border-color:rgba(226,232,240,0.4);box-shadow:2px 2px 0 #1E293B,3px 3px 2px rgba(0,0,0,0.45);'
        : 'background:#EEF2F6;border-color:#64748B;box-shadow:2px 2px 0 #94A3B8,3px 3px 2px rgba(15,23,42,0.22);';
      blocks.push(
        '<div class="flex items-center gap-2 pt-1">' +
          '<span class="w-3.5 h-3.5 rounded-[3px] border shrink-0" style="' +
          buildingSwatchStyle +
          '"></span>' +
          '<span class="ios-text-primary font-medium">Bangunan 2.5D (Tinggi Est.)</span>' +
          '</div>'
      );
    }

    if (!blocks.length) {
      blocks.push('<div class="ios-text-tertiary italic">Tidak ada layer aktif.</div>');
    }

    container.innerHTML = blocks.join('');
  }

  // Layer Switch Events
  document.getElementById('toggle-kecamatan').addEventListener('change', function (e) {
    layerState.kecamatan = e.target.checked;
    if (e.target.checked) kecamatanLayer.addTo(map);
    else map.removeLayer(kecamatanLayer);
    updateLegend();
  });

  document.getElementById('toggle-kelurahan').addEventListener('change', function (e) {
    layerState.kelurahan = e.target.checked;
    if (e.target.checked) {
      kelurahanLayer.addTo(map);
      refreshBoundaryStyles();
    } else {
      map.removeLayer(kelurahanLayer);
      syncSelectedKelurahanHalo();
    }
    updateLegend();
  });

  document.getElementById('toggle-poi').addEventListener('change', function (e) {
    layerState.poi = e.target.checked;
    poiFilterKelurahan = null;
    rebuildVisiblePoiMarkers();
    const filterBox = document.getElementById('poi-filter-box');
    if (e.target.checked) {
      filterBox.classList.remove('hidden');
      if (getMapScaleDenominator() > CONFIG.scaleVisibility.poi) {
        showToast(
          'Layer aktif — perbesar peta hingga skala ≤ 1:' +
            formatNumberID(CONFIG.scaleVisibility.poi, 0) +
            ' untuk menampilkan detail.'
        );
      }
    } else {
      filterBox.classList.add('hidden');
    }
    applyScaleVisibility();
    updatePoiKelFilterBanner();
    updateLegend();
    syncDetailActionButtons();
  });

  document.getElementById('btn-poi-show-all').addEventListener('click', function () {
    poiFilterKelurahan = null;
    rebuildVisiblePoiMarkers();
    updatePoiKelFilterBanner();
    updateLegend();
    syncDetailActionButtons();
  });

  document.getElementById('toggle-rth').addEventListener('change', function (e) {
    layerState.rth = e.target.checked;
    rthFilterKelurahan = null;
    rebuildVisibleRthLayers();
    if (e.target.checked && getMapScaleDenominator() > CONFIG.scaleVisibility.rth) {
      showToast(
        'Layer aktif — perbesar peta hingga skala ≤ 1:' +
          formatNumberID(CONFIG.scaleVisibility.rth, 0) +
          ' untuk menampilkan detail.'
      );
    }
    applyScaleVisibility();
    updateLegend();
    syncDetailActionButtons();
  });

  document.getElementById('toggle-roads-all').addEventListener('change', function (e) {
    const checked = e.target.checked;
    document.querySelectorAll('.road-sub-toggle').forEach((cb) => {
      cb.checked = checked;
      setSingleRoadLayer(cb.dataset.kel, checked);
    });
    if (checked) {
      document.getElementById('roads-sublist').classList.remove('hidden');
      document.getElementById('icon-expand-roads').classList.add('rotate-90');
      if (getMapScaleDenominator() > CONFIG.scaleVisibility.roads) {
        showToast(
          'Layer aktif — perbesar peta hingga skala ≤ 1:' +
            formatNumberID(CONFIG.scaleVisibility.roads, 0) +
            ' untuk menampilkan detail.'
        );
      }
    }
    applyScaleVisibility();
    updateLegend();
    syncDetailActionButtons();
  });

  document.getElementById('btn-expand-roads').addEventListener('click', function () {
    const sublist = document.getElementById('roads-sublist');
    const chevron = document.getElementById('icon-expand-roads');
    const isHidden = sublist.classList.toggle('hidden');
    chevron.classList.toggle('rotate-90', !isHidden);
  });

  document.getElementById('toggle-buildings').addEventListener('change', function (e) {
    toggleBuildingsLayer(e.target.checked);
  });

  // Mode Analisis (Choropleth) Switcher Events
  document.querySelectorAll('#choropleth-switcher .choropleth-btn').forEach((btn) => {
    btn.addEventListener('click', function () {
      const mode = btn.dataset.mode;
      if (mode) setChoroplethMode(mode);
    });
  });

  // Scale-Dependent Visibility Click-to-Zoom UX (#scale-readout & .scale-hint-badge)
  const scaleReadoutEl = document.getElementById('scale-readout');
  if (scaleReadoutEl) {
    const handleScaleReadoutActivate = function () {
      if (!scaleReadoutEl.classList.contains('is-over-limit')) return;
      const targetZoom = getMinZoomForScale(requiredScaleForHiddenLayers);
      if (map.getZoom() < targetZoom) {
        map.setZoom(targetZoom, { animate: !prefersReducedMotion() });
      }
    };
    scaleReadoutEl.addEventListener('click', handleScaleReadoutActivate);
    scaleReadoutEl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleScaleReadoutActivate();
      }
    });
  }

  document.querySelectorAll('.scale-hint-badge').forEach((badge) => {
    badge.addEventListener('click', function (e) {
      e.stopPropagation();
      e.preventDefault();
      const maxScale = Number(
        badge.dataset.maxScale ||
          CONFIG.scaleVisibility[badge.dataset.layerScale] ||
          25000
      );
      const targetZoom = getMinZoomForScale(maxScale);
      if (map.getZoom() < targetZoom) {
        map.setZoom(targetZoom, { animate: !prefersReducedMotion() });
      }
    });
  });

  // ------------------------------------------------------------------------
  // 7. iOS MAP MODE POPOVER, BASEMAP, SHEET, ZOOM, PRESENTASI, & MODAL
  // ------------------------------------------------------------------------
  const basemapPopover = document.getElementById('basemap-popover');
  const btnBasemapPopover = document.getElementById('btn-basemap-popover');

  btnBasemapPopover.addEventListener('click', function (e) {
    e.stopPropagation();
    const isNowHidden = basemapPopover.classList.toggle('is-hidden');
    btnBasemapPopover.setAttribute('aria-expanded', String(!isNowHidden));
    if (window.AGMotion && typeof window.AGMotion.onPopoverToggle === 'function') {
      window.AGMotion.onPopoverToggle(!isNowHidden);
    }
  });

  document.addEventListener('click', function (e) {
    if (!e.target.closest('#basemap-popover') && !e.target.closest('#btn-basemap-popover')) {
      closeBasemapPopover();
    }
    if (!e.target.closest('#sidebar-panel')) {
      document.getElementById('search-results').classList.add('hidden');
    }
  });

  document.querySelectorAll('.basemap-btn').forEach((btn) => {
    btn.addEventListener('click', function () {
      const targetKey = btn.dataset.basemap;
      if (!basemaps[targetKey] || targetKey === activeBasemapKey) {
        closeBasemapPopover();
        return;
      }

      map.removeLayer(basemaps[activeBasemapKey]);
      basemaps[targetKey].addTo(map);
      activeBasemapKey = targetKey;

      // Adaptasi otomatis iOS Dark Vibrancy saat Basemap Gelap atau Satelit dipilih
      document.body.classList.toggle('ios-dark', targetKey === 'dark' || targetKey === 'satellite');
      refreshBoundaryStyles();
      updateLegend();

      document.querySelectorAll('.basemap-btn').forEach((b) => {
        const active = b.dataset.basemap === targetKey;
        b.classList.toggle('active', active);
        b.classList.toggle('border-2', active);
        b.classList.toggle('border-[#007AFF]', active);
        b.classList.toggle('bg-[#007AFF]/10', active);
        b.classList.toggle('border', !active);
        b.classList.toggle('border-black/10', !active);
      });

      closeBasemapPopover();
    });
  });

  function syncMobileDetailState(isOpen) {
    document.body.classList.toggle('mobile-detail-open', Boolean(isOpen));
  }

  function setMobileSheetExpanded(expanded) {
    const sidebar = document.getElementById('sidebar-panel');
    const next = Boolean(expanded);
    if (sidebar) {
      sidebar.classList.toggle('mobile-expanded', next);
    }
    document.body.classList.toggle('mobile-sheet-expanded', next);
    if (next && window.AGMotion && typeof window.AGMotion.refreshScrollTriggers === 'function') {
      setTimeout(() => window.AGMotion.refreshScrollTriggers(), 260);
    }
  }

  function setSidebarOpen(open) {
    const sidebar = document.getElementById('sidebar-panel');
    sidebar.classList.toggle('is-collapsed', !open);
    document.body.classList.toggle('sidebar-open', open);
    if (!open) {
      setMobileSheetExpanded(false);
    }
  }

  document.getElementById('btn-toggle-sidebar').addEventListener('click', function () {
    setSidebarOpen(false);
  });

  document.getElementById('btn-reopen-sheet').addEventListener('click', function () {
    if (window.innerWidth < 768 && document.body.classList.contains('mobile-detail-open')) {
      dismissDetailPanel();
    }
    setSidebarOpen(true);
  });

  document.getElementById('btn-sheet-grabber').addEventListener('click', function () {
    const sidebar = document.getElementById('sidebar-panel');
    setMobileSheetExpanded(!sidebar.classList.contains('mobile-expanded'));
  });

  (function bindMobileSheetSwipe() {
    const sidebar = document.getElementById('sidebar-panel');
    if (!sidebar) return;
    const targets = [
      document.getElementById('btn-sheet-grabber'),
      sidebar.querySelector('.ios-hairline-b'),
    ].filter(Boolean);

    let startY = null;
    let startX = null;

    targets.forEach((el) => {
      el.addEventListener(
        'touchstart',
        function (e) {
          if (window.innerWidth >= 768 || !e.touches || !e.touches.length) return;
          startY = e.touches[0].clientY;
          startX = e.touches[0].clientX;
        },
        { passive: true }
      );

      el.addEventListener(
        'touchend',
        function (e) {
          if (
            startY === null ||
            window.innerWidth >= 768 ||
            !e.changedTouches ||
            !e.changedTouches.length
          ) {
            startY = null;
            startX = null;
            return;
          }
          const dy = e.changedTouches[0].clientY - startY;
          const dx = e.changedTouches[0].clientX - startX;
          startY = null;
          startX = null;
          if (Math.abs(dy) < 35 || Math.abs(dy) <= Math.abs(dx)) return;
          setMobileSheetExpanded(dy < 0);
        },
        { passive: true }
      );
    });
  })();

  document.getElementById('btn-zoom-in').addEventListener('click', () => map.zoomIn(1, { animate: !prefersReducedMotion() }));
  document.getElementById('btn-zoom-out').addEventListener('click', () => map.zoomOut(1, { animate: !prefersReducedMotion() }));
  document.getElementById('btn-home-extent').addEventListener('click', resetMapExtent);
  document.getElementById('btn-reset-map').addEventListener('click', resetMapExtent);
  document.getElementById('btn-close-detail').addEventListener('click', dismissDetailPanel);

  const btnDetailGrabber = document.getElementById('btn-detail-grabber');
  if (btnDetailGrabber) {
    btnDetailGrabber.addEventListener('click', dismissDetailPanel);
  }

  (function bindMobileDetailSwipe() {
    const detailPanel = document.getElementById('detail-panel');
    if (!detailPanel) return;
    const targets = [
      document.getElementById('btn-detail-grabber'),
      detailPanel.querySelector('.ios-hairline-b'),
    ].filter(Boolean);

    let startY = null;
    let startX = null;

    targets.forEach((el) => {
      el.addEventListener(
        'touchstart',
        function (e) {
          if (window.innerWidth >= 768 || !e.touches || !e.touches.length) return;
          startY = e.touches[0].clientY;
          startX = e.touches[0].clientX;
        },
        { passive: true }
      );

      el.addEventListener(
        'touchend',
        function (e) {
          if (
            startY === null ||
            window.innerWidth >= 768 ||
            !e.changedTouches ||
            !e.changedTouches.length
          ) {
            startY = null;
            startX = null;
            return;
          }
          const dy = e.changedTouches[0].clientY - startY;
          const dx = e.changedTouches[0].clientX - startX;
          startY = null;
          startX = null;
          if (dy > 35 && Math.abs(dy) > Math.abs(dx)) {
            dismissDetailPanel();
          }
        },
        { passive: true }
      );
    });
  })();

  function setLegendCollapsed(collapsed) {
    const content = document.getElementById('legend-content');
    const chevron = document.getElementById('icon-legend-chevron');
    const btn = document.getElementById('btn-toggle-legend');
    if (!content || !chevron) return;
    content.classList.toggle('hidden', Boolean(collapsed));
    chevron.classList.toggle('rotate-180', Boolean(collapsed));
    if (btn) btn.setAttribute('aria-expanded', String(!collapsed));
  }

  document.getElementById('btn-toggle-legend').addEventListener('click', function () {
    const content = document.getElementById('legend-content');
    const willCollapse = !content.classList.contains('hidden');
    setLegendCollapsed(willCollapse);
  });

  // Fullscreen Presentation Mode
  document.getElementById('btn-fullscreen').addEventListener('click', function () {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  document.addEventListener('fullscreenchange', function () {
    const isFs = Boolean(document.fullscreenElement);
    document.body.classList.toggle('is-fullscreen', isFs);
    const labelEl = document.getElementById('fullscreen-label');
    if (labelEl) {
      labelEl.textContent = isFs ? 'Keluar' : 'Presentasi';
    }
    const btnFs = document.getElementById('btn-fullscreen');
    if (btnFs) {
      btnFs.title = isFs ? 'Keluar dari Layar Penuh' : 'Mode Presentasi Layar Penuh';
      btnFs.setAttribute(
        'aria-label',
        isFs ? 'Keluar dari layar penuh' : 'Mode presentasi layar penuh'
      );
      const existingIcon = btnFs.querySelector('#icon-fullscreen, svg, i[data-lucide]');
      const iconEl = document.createElement('i');
      iconEl.id = 'icon-fullscreen';
      iconEl.setAttribute('data-lucide', isFs ? 'minimize' : 'maximize');
      iconEl.className = 'w-[17px] h-[17px]';
      if (existingIcon) {
        existingIcon.replaceWith(iconEl);
      } else {
        btnFs.prepend(iconEl);
      }
      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    }
  });

  // Non-blocking iOS Toast Helper
  let toastTimer = null;
  function showToast(message, durationMs) {
    const toastEl = document.getElementById('ios-toast');
    if (!toastEl) return;
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastEl.textContent = message;
    toastEl.classList.remove('is-hidden');
    const ms = typeof durationMs === 'number' && durationMs > 0 ? durationMs : 3600;
    toastTimer = setTimeout(function () {
      toastEl.classList.add('is-hidden');
      toastTimer = null;
    }, ms);
  }

  // Deteksi Kelurahan (Point-in-Polygon) & Geolocation (#btn-locate-me)
  function isPointInRing(lng, lat, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const xi = ring[i][0];
      const yi = ring[i][1];
      const xj = ring[j][0];
      const yj = ring[j][1];
      const intersect =
        yi > lat !== yj > lat &&
        lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function isPointInPolygonCoords(lng, lat, polyCoords) {
    if (!polyCoords || !polyCoords.length) return false;
    if (!isPointInRing(lng, lat, polyCoords[0])) return false;
    for (let i = 1; i < polyCoords.length; i++) {
      if (isPointInRing(lng, lat, polyCoords[i])) return false;
    }
    return true;
  }

  function findKelurahanAtLatLng(lat, lng) {
    if (!kelData || !Array.isArray(kelData.features)) return null;
    for (let i = 0; i < kelData.features.length; i++) {
      const f = kelData.features[i];
      const geom = f && f.geometry;
      if (!geom || !geom.coordinates) continue;
      if (geom.type === 'Polygon') {
        if (isPointInPolygonCoords(lng, lat, geom.coordinates)) {
          return (f.properties && f.properties.NAME_4) || null;
        }
      } else if (geom.type === 'MultiPolygon') {
        for (let p = 0; p < geom.coordinates.length; p++) {
          if (isPointInPolygonCoords(lng, lat, geom.coordinates[p])) {
            return (f.properties && f.properties.NAME_4) || null;
          }
        }
      }
    }
    return null;
  }

  let userLocationMarker = null;
  let userAccuracyCircle = null;
  let isLocatingUser = false;

  function createUserLocationIcon() {
    return L.divIcon({
      className: 'ios-user-location-wrap',
      html:
        '<span class="ios-user-location-pulse"></span>' +
        '<span class="ios-user-location-dot"></span>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
      popupAnchor: [0, -12],
    });
  }

  const btnLocateMe = document.getElementById('btn-locate-me');
  if (btnLocateMe) {
    btnLocateMe.addEventListener('click', function () {
      if (!('geolocation' in navigator) || !navigator.geolocation) {
        showToast('Browser tidak mendukung geolokasi.');
        return;
      }
      if (isLocatingUser) return;
      isLocatingUser = true;
      btnLocateMe.classList.add('is-locating');
      btnLocateMe.setAttribute('aria-busy', 'true');
      showToast('Mencari lokasi Anda...', 2500);

      navigator.geolocation.getCurrentPosition(
        function (position) {
          isLocatingUser = false;
          btnLocateMe.classList.remove('is-locating');
          btnLocateMe.removeAttribute('aria-busy');
          btnLocateMe.classList.add('is-active');

          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const accuracy = Number(position.coords.accuracy || 0);
          const visualRadius = Math.max(10, Math.min(accuracy || 25, 1500));
          const latlng = [lat, lng];

          const detectedKel = findKelurahanAtLatLng(lat, lng);
          const popupTitle = detectedKel
            ? 'Lokasi Anda • Kel. ' + detectedKel
            : 'Lokasi Anda Saat Ini';
          const popupHtml =
            '<div class="bg-[#007AFF] text-white px-4 py-3">' +
            '<div class="text-[10px] font-semibold uppercase tracking-wider opacity-90">Geolokasi Perangkat</div>' +
            '<div class="text-sm font-bold mt-0.5">' + escapeHtml(popupTitle) + '</div>' +
            '</div>' +
            '<div class="p-3.5 text-xs space-y-1.5 ios-text-primary">' +
            '<div class="flex justify-between gap-3"><span class="ios-text-secondary">Koordinat</span><strong>' +
            lat.toFixed(5) + ', ' + lng.toFixed(5) +
            '</strong></div>' +
            '<div class="flex justify-between gap-3"><span class="ios-text-secondary">Akurasi</span><strong>&plusmn;' +
            formatNumberID(Math.round(accuracy), 0) + ' m</strong></div>' +
            '</div>';

          if (!userAccuracyCircle) {
            userAccuracyCircle = L.circle(latlng, {
              pane: 'pane-poi',
              radius: visualRadius,
              color: '#007AFF',
              weight: 1.5,
              opacity: 0.45,
              fillColor: '#007AFF',
              fillOpacity: 0.14,
              interactive: false,
            }).addTo(map);
          } else {
            userAccuracyCircle.setLatLng(latlng).setRadius(visualRadius);
            if (!map.hasLayer(userAccuracyCircle)) {
              userAccuracyCircle.addTo(map);
            }
          }

          if (!userLocationMarker) {
            userLocationMarker = L.marker(latlng, {
              icon: createUserLocationIcon(),
              zIndexOffset: 500,
            }).addTo(map);
          } else {
            userLocationMarker.setLatLng(latlng);
            if (!map.hasLayer(userLocationMarker)) {
              userLocationMarker.addTo(map);
            }
          }
          userLocationMarker.bindPopup(popupHtml, getPopupOptions());

          if (prefersReducedMotion()) {
            map.setView(latlng, 16, { animate: false });
          } else {
            map.flyTo(latlng, 16, { duration: 0.75 });
          }

          const accText = accuracy > 0 ? ' (±' + formatNumberID(Math.round(accuracy), 0) + ' m)' : '';
          if (detectedKel) {
            showToast('Lokasi terdeteksi di Kel. ' + detectedKel + accText, 4200);
          } else {
            showToast(
              'Lokasi ditemukan: ' + lat.toFixed(5) + ', ' + lng.toFixed(5) + accText,
              4200
            );
          }
        },
        function (err) {
          isLocatingUser = false;
          btnLocateMe.classList.remove('is-locating');
          btnLocateMe.removeAttribute('aria-busy');
          if (!userLocationMarker) {
            btnLocateMe.classList.remove('is-active');
          }
          let msg = 'Gagal mendapatkan lokasi Anda.';
          if (err && err.code === 1) {
            msg = 'Izin lokasi ditolak. Aktifkan izin lokasi di browser Anda.';
          } else if (err && err.code === 2) {
            msg = 'Posisi lokasi tidak tersedia saat ini.';
          } else if (err && err.code === 3) {
            msg = 'Waktu pencarian lokasi habis. Silakan coba lagi.';
          }
          showToast(msg, 4200);
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 30000,
        }
      );
    });
  }

  // Profile Modal
  function populateProfileModal() {
    const p = (kecData && kecData.features[0] && kecData.features[0].properties) || {};
    const metaItems = [
      { label: 'Nama Kecamatan', val: p.NAMOBJ || p.WADMKC || 'Purwokerto Utara' },
      { label: 'Kode Wilayah', val: p.KDCPUM || '33.02.27' },
      { label: 'Kabupaten', val: p.WADMKK || 'Banyumas' },
      { label: 'Provinsi', val: p.WADMPR || 'Jawa Tengah' },
      { label: 'Luas Kecamatan', val: formatNumberID(p.LUASWH || 9.48, 2) + ' km²' },
      { label: 'Jumlah Penduduk', val: formatNumberID(CONFIG.pendudukKecamatan, 0) + ' Jiwa' },
    ];

    document.getElementById('modal-meta-grid').innerHTML = metaItems
      .map(
        (m) =>
          '<div class="ios-group iso-card p-3">' +
          '<div class="text-[10.5px] font-medium ios-text-secondary">' +
          escapeHtml(m.label) +
          '</div>' +
          '<div class="text-[13px] font-bold ios-text-primary mt-0.5">' +
          escapeHtml(m.val) +
          '</div>' +
          '</div>'
      )
      .join('');

    const tbody = document.getElementById('modal-kelurahan-table');
    const sorted = Object.keys(statsByKelurahan).sort();
    let totalHa = 0;
    tbody.innerHTML = sorted
      .map((kel) => {
        const st = statsByKelurahan[kel];
        const hasData = hasThematicData(st);
        totalHa += st.luasHa;
        const col = CONFIG.kelurahanColors[kel] || '#34C759';
        return (
          '<tr class="ios-row">' +
          '<td class="px-3 py-2.5 font-semibold ios-text-primary flex items-center gap-2">' +
          '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' +
          col +
          '"></span>' +
          escapeHtml(kel) +
          '</td>' +
          '<td class="px-3 py-2.5 text-right font-semibold">' +
          formatNumberID(st.luasHa, 2) +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          (st.penduduk > 0 ? formatNumberID(st.penduduk, 0) : '-') +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          (st.kepadatan > 0 ? formatNumberID(st.kepadatan, 0) + '/km²' : '-') +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          (hasData ? st.poiCount : '-') +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          (hasData ? st.rthCount : '-') +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          (hasData ? formatNumberID(st.roadKm, 2) : '-') +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          (hasData ? formatNumberID(st.buildingCount, 0) : '-') +
          '</td>' +
          '</tr>'
        );
      })
      .join('');

    document.getElementById('modal-total-cakupan').textContent = formatNumberID(totalHa, 2) + ' Ha';
    document.getElementById('modal-luas-kec').textContent = formatNumberID(p.LUASWH || 9.48, 2) + ' km²';
  }

  const profileModal = document.getElementById('profile-modal');
  function closeProfileModal() {
    if (profileModal.classList.contains('hidden')) return;
    profileModal.classList.add('hidden');
    if (window.AGMotion && typeof window.AGMotion.onModalToggle === 'function') {
      window.AGMotion.onModalToggle(false);
    }
  }
  document.getElementById('btn-open-profile').addEventListener('click', () => {
    closeBasemapPopover();
    profileModal.classList.remove('hidden');
    if (window.AGMotion && typeof window.AGMotion.onModalToggle === 'function') {
      window.AGMotion.onModalToggle(true);
    }
  });
  document.getElementById('btn-close-profile').addEventListener('click', closeProfileModal);
  profileModal.addEventListener('click', (e) => {
    if (e.target === profileModal) closeProfileModal();
  });

  // ------------------------------------------------------------------------
  // 8. LIVE SEARCH (KELURAHAN, FASILITAS UMUM, & JARINGAN JALAN)
  // ------------------------------------------------------------------------
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');
  const clearSearchBtn = document.getElementById('btn-clear-search');

  const searchIndex = [];
  Object.keys(statsByKelurahan).forEach((kel) => {
    searchIndex.push({
      type: 'Kelurahan',
      title: kel,
      subtitle: 'Kelurahan • ' + formatNumberID(statsByKelurahan[kel].luasHa, 2) + ' Ha',
      color: CONFIG.kelurahanColors[kel] || '#34C759',
      action: function () {
        focusKelurahan(kel);
      },
    });
  });

  poiMarkersByName.forEach((marker) => {
    const p = marker.featureProps || {};
    const kat = p.Kategori || 'Fasilitas';
    const meta = CONFIG.poiCategories[kat] || { color: '#285c34' };
    searchIndex.push({
      type: kat,
      title: p.Nama || 'POI',
      subtitle: kat + ' • Kel. ' + (p.Kelurahan || '-'),
      color: meta.color,
      action: function () {
        const togglePoi = document.getElementById('toggle-poi');
        const filterBox = document.getElementById('poi-filter-box');
        layerState.poi = true;
        if (togglePoi) togglePoi.checked = true;
        if (filterBox) filterBox.classList.remove('hidden');
        if (poiFilterKelurahan !== null) {
          poiFilterKelurahan = null;
        }
        if (!activePoiCategories.has(kat)) {
          activePoiCategories.add(kat);
          renderPoiCategoryChips();
        }
        rebuildVisiblePoiMarkers();
        updatePoiKelFilterBanner();
        updateLegend();
        syncDetailActionButtons();

        const targetLatLng = marker.getLatLng();
        const targetZoom = Math.max(17, getMinZoomForScale(CONFIG.scaleVisibility.poi));
        const alreadyAtTarget =
          map.getZoom() === targetZoom && map.getCenter().distanceTo(targetLatLng) < 2;
        if (prefersReducedMotion() || alreadyAtTarget) {
          map.setView(targetLatLng, targetZoom, { animate: false });
          applyScaleVisibility();
          marker.openPopup();
        } else {
          map.once('moveend', function () {
            applyScaleVisibility();
            marker.openPopup();
          });
          map.flyTo(targetLatLng, targetZoom, { duration: 0.7 });
        }
      },
    });
  });

  // Indeks Jaringan Jalan (deduplikasi per NamaJalan + Kelurahan)
  (function indexRoadsForSearch() {
    const roadGroupMap = new Map();
    CONFIG.roadLayers.forEach((item) => {
      const ds = roadDatasets[item.key];
      const geoLayer = roadInteractiveLayerByKel[item.key];
      if (!ds || !geoLayer) return;

      geoLayer.eachLayer(function (segLayer) {
        const p = (segLayer.feature && segLayer.feature.properties) || {};
        const namaJalan = String(p.NamaJalan || '').trim();
        const lowerName = namaJalan.toLowerCase();
        if (
          !namaJalan ||
          lowerName === 'unnamed' ||
          lowerName === 'jalan tanpa nama' ||
          lowerName === 'tanpa nama' ||
          lowerName === '-'
        ) {
          return;
        }
        const kel = String(p.Kelurahan || item.key).trim();
        const tipe = String(p.TipeJalan || 'Jalan').trim();
        const dedupKey = lowerName + '||' + kel.toLowerCase();

        if (!roadGroupMap.has(dedupKey)) {
          roadGroupMap.set(dedupKey, {
            namaJalan: namaJalan,
            kel: kel,
            kelKey: item.key,
            tipe: tipe,
            color: item.color,
            layers: [segLayer],
          });
        } else {
          roadGroupMap.get(dedupKey).layers.push(segLayer);
        }
      });
    });

    roadGroupMap.forEach((entry) => {
      searchIndex.push({
        type: 'Jalan',
        title: entry.namaJalan,
        subtitle: 'Jalan • Kel. ' + entry.kel + ' (' + entry.tipe + ')',
        color: entry.color,
        action: function () {
          setSingleRoadLayer(entry.kelKey, true);
          const subCb = document.querySelector(
            '.road-sub-toggle[data-kel="' + entry.kelKey + '"]'
          );
          if (subCb) subCb.checked = true;
          syncMasterRoadCheckbox();
          updateLegend();
          syncDetailActionButtons();

          const combinedBounds = L.latLngBounds([]);
          entry.layers.forEach((segLayer) => {
            if (typeof segLayer.getBounds === 'function') {
              const b = segLayer.getBounds();
              if (b && b.isValid()) combinedBounds.extend(b);
            }
          });

          const firstLayer = entry.layers[0];
          const openFirstPopup = function () {
            applyScaleVisibility();
            if (firstLayer && typeof firstLayer.openPopup === 'function') {
              firstLayer.openPopup();
            }
          };

          const minRoadZoom = getMinZoomForScale(CONFIG.scaleVisibility.roads);
          if (combinedBounds.isValid()) {
            const isMobile = window.innerWidth < 768;
            const desktopOpen = document.body.classList.contains('sidebar-open') && !isMobile;
            const padTL = isMobile ? [24, 32] : [desktopOpen ? 388 : 48, 48];
            const padBR = isMobile ? [64, 176] : [72, 48];
            const boundsOpts = {
              paddingTopLeft: padTL,
              paddingBottomRight: padBR,
              maxZoom: 17,
            };
            const fittedZoom = map.getBoundsZoom(
              combinedBounds,
              false,
              L.point(padTL[0] + padBR[0], padTL[1] + padBR[1])
            );

            if (fittedZoom < minRoadZoom) {
              const targetCenter = combinedBounds.getCenter();
              if (prefersReducedMotion()) {
                map.setView(targetCenter, minRoadZoom, { animate: false });
                openFirstPopup();
              } else {
                map.once('moveend', openFirstPopup);
                map.flyTo(targetCenter, minRoadZoom, { duration: 0.7 });
              }
            } else if (prefersReducedMotion()) {
              map.fitBounds(combinedBounds, Object.assign({ animate: false }, boundsOpts));
              openFirstPopup();
            } else {
              map.once('moveend', openFirstPopup);
              map.flyToBounds(combinedBounds, Object.assign({ duration: 0.7 }, boundsOpts));
            }
          } else {
            ensureScaleVisible(CONFIG.scaleVisibility.roads);
            openFirstPopup();
          }
        },
      });
    });
  })();

  // Keyboard Accessibility: Escape menutup overlay paling atas secara berurutan
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (profileModal && !profileModal.classList.contains('hidden')) {
      closeProfileModal();
      return;
    }
    if (basemapPopover && !basemapPopover.classList.contains('is-hidden')) {
      closeBasemapPopover();
      return;
    }
    if (searchResults && !searchResults.classList.contains('hidden')) {
      searchResults.classList.add('hidden');
      if (searchInput) searchInput.blur();
      return;
    }
    const detailPanel = document.getElementById('detail-panel');
    if (detailPanel && !detailPanel.classList.contains('is-hidden')) {
      dismissDetailPanel();
    }
  });

  function renderSearchDropdown(query) {
    const q = query.trim().toLowerCase();
    clearSearchBtn.classList.toggle('hidden', q.length === 0);

    if (!q) {
      searchResults.classList.add('hidden');
      searchResults.innerHTML = '';
      return;
    }

    const matches = searchIndex
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q)
      )
      .slice(0, 10);

    if (!matches.length) {
      searchResults.innerHTML =
        '<div class="px-3.5 py-3 text-xs ios-text-secondary">Tidak ditemukan hasil untuk "' +
        escapeHtml(query) +
        '".</div>';
      searchResults.classList.remove('hidden');
      return;
    }

    searchResults.innerHTML = '';
    matches.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'ios-row w-full px-3.5 py-2.5 text-left flex items-center gap-2.5 cursor-pointer';
      btn.innerHTML =
        '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' +
        item.color +
        '"></span>' +
        '<div class="min-w-0">' +
        '<div class="text-[12.5px] font-semibold ios-text-primary truncate">' +
        escapeHtml(item.title) +
        '</div>' +
        '<div class="text-[10.5px] ios-text-secondary truncate">' +
        escapeHtml(item.subtitle) +
        '</div>' +
        '</div>';

      btn.addEventListener('click', function () {
        searchResults.classList.add('hidden');
        if (window.innerWidth < 768) {
          setMobileSheetExpanded(false);
          searchInput.blur();
        }
        item.action();
      });

      searchResults.appendChild(btn);
    });
    searchResults.classList.remove('hidden');
  }

  searchInput.addEventListener('input', (e) => renderSearchDropdown(e.target.value));
  searchInput.addEventListener('focus', () => {
    if (window.innerWidth < 768) {
      setMobileSheetExpanded(true);
    }
    if (searchInput.value.trim()) renderSearchDropdown(searchInput.value);
  });
  clearSearchBtn.addEventListener('click', () => {
    searchInput.value = '';
    renderSearchDropdown('');
    searchInput.focus();
  });

  // ------------------------------------------------------------------------
  // 9. BOOTSTRAP AWAL
  // ------------------------------------------------------------------------
  populateStatsCards();
  renderKelurahanNav();
  renderPoiCategoryChips();
  renderRoadSubtoggles();
  populateProfileModal();
  updateLegend();
  applyScaleVisibility();
  if (window.innerWidth < 768) {
    setLegendCollapsed(true);
  }

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }

  window.__webgisReady = true;
  window.dispatchEvent(new CustomEvent('webgis:ready'));
})();
