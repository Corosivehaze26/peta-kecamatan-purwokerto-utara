/* ==========================================================================
   WebGIS Mode Full 3D (MapLibre GL JS WebGL) — Kecamatan Purwokerto Utara
   Tilt 0–68° • Rotate 360° • Orbit Presentasi • Gedung 3D Fill-Extrusion
   ========================================================================== */

(function () {
  'use strict';

  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return Boolean(
        window.WebGLRenderingContext &&
          (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'))
      );
    } catch (err) {
      return false;
    }
  }

  if (typeof lucide !== 'undefined' && lucide.createIcons) {
    lucide.createIcons();
  }

  if (!hasWebGL() || typeof maplibregl === 'undefined') {
    const fb = document.getElementById('webgl-fallback');
    if (fb) fb.classList.remove('hidden');
    return;
  }

  // ------------------------------------------------------------------------
  // 1. KONFIGURASI UTAMA (SINKRON DENGAN custom.js)
  // ------------------------------------------------------------------------
  const CONFIG = {
    pendudukKecamatan: 49920,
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
    demografiKelurahan: {
      Bancarkembar: { penduduk: 9391, rw: 12, rt: 56, kodePos: '53121' },
      Bobosan: { penduduk: 6501, rw: 4, rt: 31, kodePos: '53127' },
      Grendeng: { penduduk: 7258, rw: 8, rt: 31, kodePos: '53122' },
      Karangwangkal: { penduduk: 3055, rw: 3, rt: 15, kodePos: '53123' },
      Pabuaran: { penduduk: 4926, rw: 6, rt: 21, kodePos: '53124' },
      Purwanegara: { penduduk: 8241, rw: 7, rt: 41, kodePos: '53127' },
      Sumampir: { penduduk: 10548, rw: 10, rt: 50, kodePos: '53125' },
    },
    scaleVisibility: {
      poi: 25000,
      rth: 25000,
      roads: 25000,
      buildings: 15000,
      labels: 60000,
    },
    choroplethModes: {
      admin: { label: 'Administrasi', legendTitle: '7 Kelurahan (Purwokerto Utara)' },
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
    kelurahanColors: {
      Bancarkembar: '#34C759',
      Bobosan: '#00C7BE',
      Sumampir: '#007AFF',
      Grendeng: '#FF9500',
      Karangwangkal: '#AF52DE',
      Pabuaran: '#FF2D55',
      Purwanegara: '#5856D6',
    },
    poiCategories: {
      'Sekolah': { color: '#43a047', icon: './markers/sekolah.svg', label: 'Sekolah & Kampus' },
      'Tempat Ibadah': { color: '#1b8a5a', icon: './markers/masjid.svg', label: 'Tempat Ibadah' },
      'Fasilitas Kesehatan': { color: '#2e7d32', icon: './markers/kesehatan.svg', label: 'Fasilitas Kesehatan' },
      'Kantor Pemerintahan': { color: '#285c34', icon: './markers/pemerintahan.svg', label: 'Kantor Pemerintahan' },
      'Kantor Polisi': { color: '#1b5e20', icon: './markers/polisi.svg', label: 'Kantor Polisi' },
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
    const matchedKey = Object.keys(window).find((k) => k === target || k.startsWith(target + '_'));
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

  function getRoadClass(props) {
    const p = props || {};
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

  function classifyBuilding(p) {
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
      return { kind: 'landmark', heightM: Math.round(h * 10) / 10, floors: Math.max(2, Math.round(h / 3.4)) };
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
      return { kind: 'commercial', heightM: Math.round(h * 10) / 10, floors: Math.max(2, Math.round(h / 3.4)) };
    }
    if (luas >= 120) {
      const h = 5.5 + ((luas - 120) / 140) * 2.5;
      return { kind: 'medium', heightM: Math.round(h * 10) / 10, floors: Math.max(1, Math.round(h / 3.4)) };
    }
    const h = 3.8 + (luas / 120) * 1.4;
    return { kind: 'house', heightM: Math.round(h * 10) / 10, floors: Math.max(1, Math.round(h / 3.4)) };
  }

  function computeBbox(geom) {
    let minLon = Infinity;
    let minLat = Infinity;
    let maxLon = -Infinity;
    let maxLat = -Infinity;
    function walk(arr) {
      if (!Array.isArray(arr)) return;
      if (typeof arr[0] === 'number' && typeof arr[1] === 'number') {
        if (arr[0] < minLon) minLon = arr[0];
        if (arr[0] > maxLon) maxLon = arr[0];
        if (arr[1] < minLat) minLat = arr[1];
        if (arr[1] > maxLat) maxLat = arr[1];
      } else {
        arr.forEach(walk);
      }
    }
    if (geom && geom.coordinates) walk(geom.coordinates);
    if (!isFinite(minLon)) return null;
    return [
      [minLon, minLat],
      [maxLon, maxLat],
    ];
  }

  function mergeBboxes(bboxes) {
    let minLon = Infinity;
    let minLat = Infinity;
    let maxLon = -Infinity;
    let maxLat = -Infinity;
    bboxes.forEach((b) => {
      if (!b) return;
      if (b[0][0] < minLon) minLon = b[0][0];
      if (b[0][1] < minLat) minLat = b[0][1];
      if (b[1][0] > maxLon) maxLon = b[1][0];
      if (b[1][1] > maxLat) maxLat = b[1][1];
    });
    if (!isFinite(minLon)) return null;
    return [
      [minLon, minLat],
      [maxLon, maxLat],
    ];
  }

  // ------------------------------------------------------------------------
  // 2. DATA SOURCES & STATISTIK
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
      : { type: 'FeatureCollection', features: [] };
  const rthData = resolveLayerData('RuangTerbukaHijau5Kelurahan', 'json_RuangTerbukaHijau5Kelurahan_4') || {
    type: 'FeatureCollection',
    features: [],
  };

  // Gabungkan semua jalan ke 1 GeoJSON source untuk performa WebGL optimal
  const combinedRoadFeatures = [];
  const roadDatasets = {};
  CONFIG.roadLayers.forEach((item) => {
    const ds = resolveLayerData(item.prefix);
    roadDatasets[item.key] = ds;
    if (ds && Array.isArray(ds.features)) {
      ds.features.forEach((f) => {
        const p = f.properties || {};
        combinedRoadFeatures.push({
          type: 'Feature',
          geometry: f.geometry,
          properties: Object.assign({}, p, {
            _kel: item.key,
            _cls: getRoadClass(p),
          }),
        });
      });
    }
  });
  const combinedRoadsGeoJson = { type: 'FeatureCollection', features: combinedRoadFeatures };

  const statsByKelurahan = {};
  const kelBboxByName = {};
  if (kelData && Array.isArray(kelData.features)) {
    kelData.features.forEach((f) => {
      const name = f.properties.NAME_4 || 'Tanpa Nama';
      const luasHa = Number(f.properties.Luas_Ha || 0);
      const luasKm2 = Number(f.properties.Luas_km2 || 0);
      const demo = CONFIG.demografiKelurahan[name] || { penduduk: 0, rw: 0, rt: 0, kodePos: '-' };
      const penduduk = Number(demo.penduduk || 0);
      statsByKelurahan[name] = {
        feature: f,
        luasHa,
        luasKm2,
        penduduk,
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
      kelBboxByName[name] = computeBbox(f.geometry);
    });
  }

  poiData.features.forEach((f) => {
    const kel = f.properties.Kelurahan;
    const kat = f.properties.Kategori || 'Lainnya';
    if (statsByKelurahan[kel]) {
      statsByKelurahan[kel].poiCount += 1;
      statsByKelurahan[kel].poiByCategory[kat] = (statsByKelurahan[kel].poiByCategory[kat] || 0) + 1;
    }
  });

  let totalRthHa = 0;
  rthData.features.forEach((f) => {
    const kel = f.properties.Kelurahan;
    const ha = Number(f.properties.Luas_Ha || 0);
    totalRthHa += ha;
    if (statsByKelurahan[kel]) {
      statsByKelurahan[kel].rthCount += 1;
      statsByKelurahan[kel].rthHa += ha;
    }
  });

  Object.keys(statsByKelurahan).forEach((name) => {
    const st = statsByKelurahan[name];
    st.rthRatio = st.luasHa > 0 ? (st.rthHa / st.luasHa) * 100 : 0;
  });

  let totalRoadKm = 0;
  combinedRoadFeatures.forEach((f) => {
    const kel = f.properties._kel;
    const km = Number(f.properties.Panjang_m || 0) / 1000;
    totalRoadKm += km;
    if (statsByKelurahan[kel]) {
      statsByKelurahan[kel].roadSegments += 1;
      statsByKelurahan[kel].roadKm += km;
    }
  });

  const kecBbox = kecData && kecData.features && kecData.features.length
    ? computeBbox(kecData.features[0].geometry)
    : mergeBboxes(Object.values(kelBboxByName));

  // Populate summary cards
  const kecProps = (kecData && kecData.features && kecData.features[0] && kecData.features[0].properties) || {};
  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt;
  };
  setTxt('stat-luas-kec', formatNumberID(kecProps.LUASWH || 9.48, 2) + ' km²');
  setTxt('stat-jalan-km', formatNumberID(totalRoadKm, 2) + ' km');
  setTxt('stat-jml-poi', formatNumberID(poiData.features.length, 0) + ' Titik');
  setTxt('stat-penduduk', formatNumberID(CONFIG.pendudukKecamatan, 0) + ' Jiwa');
  setTxt('subtitle-poi-count', formatNumberID(poiData.features.length, 0) + ' Titik');
  setTxt('subtitle-rth-count', formatNumberID(rthData.features.length, 0) + ' Poligon (' + formatNumberID(totalRthHa, 2) + ' Ha)');
  setTxt('subtitle-roads-count', formatNumberID(combinedRoadFeatures.length, 0) + ' Ruas (' + formatNumberID(totalRoadKm, 2) + ' km)');

  // ------------------------------------------------------------------------
  // 3. STATE & HELPER WARNA CHOROPLETH
  // ------------------------------------------------------------------------
  const layerState = {
    kecamatan: true,
    kelurahan: true,
    buildings: true,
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
  };

  let activeBasemapKey = 'explore';
  let activeChoroplethMode = 'admin';
  let selectedKelurahanName = null;
  let poiFilterKelurahan = null;
  let rthFilterKelurahan = null;
  let is3DMode = true;
  let isOrbiting = false;
  let orbitRafId = null;
  let orbitLastTs = 0;
  let buildingsLoaded = false;
  let buildingsLoading = false;
  let mapReady = false;
  let activePopup = null;
  let userLocationMarker = null;

  const activePoiCategories = new Set(Object.keys(CONFIG.poiCategories));
  const poiMarkers = [];
  const labelMarkers = [];
  const kelurahanNavByName = {};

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
    if (!cfg || !cfg.colors || !cfg.breaks) return CONFIG.kelurahanColors[kelName] || '#34C759';
    const val = getChoroplethMetricValue(kelName, mode);
    for (let i = 0; i < cfg.breaks.length; i++) {
      if (val < cfg.breaks[i]) return cfg.colors[i];
    }
    return cfg.colors[cfg.colors.length - 1];
  }

  function isDarkBasemap() {
    return activeBasemapKey === 'dark' || activeBasemapKey === 'satellite';
  }

  function showToast(msg) {
    const el = document.getElementById('ios-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('is-hidden');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.classList.add('is-hidden');
    }, 3200);
  }

  // ------------------------------------------------------------------------
  // 4. INISIALISASI MAPLIBRE GL JS (4 BASEMAP KEYLESS)
  // ------------------------------------------------------------------------
  const initialStyle = {
    version: 8,
    sources: {
      'bm-explore': {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© Esri, HERE, Garmin, OpenStreetMap contributors',
      },
      'bm-osm': {
        type: 'raster',
        tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© OpenStreetMap contributors',
      },
      'bm-satellite': {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        maxzoom: 19,
        attribution: '© Esri World Imagery',
      },
      'bm-dark-base': {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        maxzoom: 16,
        attribution: '© Esri, HERE, Garmin',
      },
      'bm-dark-ref': {
        type: 'raster',
        tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}'],
        tileSize: 256,
        maxzoom: 16,
      },
    },
    layers: [
      { id: 'layer-bm-explore', type: 'raster', source: 'bm-explore', layout: { visibility: 'visible' } },
      { id: 'layer-bm-osm', type: 'raster', source: 'bm-osm', layout: { visibility: 'none' } },
      { id: 'layer-bm-satellite', type: 'raster', source: 'bm-satellite', layout: { visibility: 'none' } },
      { id: 'layer-bm-dark-base', type: 'raster', source: 'bm-dark-base', layout: { visibility: 'none' } },
      { id: 'layer-bm-dark-ref', type: 'raster', source: 'bm-dark-ref', layout: { visibility: 'none' } },
    ],
  };

  const map = new maplibregl.Map({
    container: 'map',
    style: initialStyle,
    center: [109.239, -7.403],
    zoom: window.innerWidth < 768 ? 13.6 : 14.3,
    pitch: 52,
    bearing: -16,
    minZoom: 12,
    maxZoom: 20,
    maxPitch: 68,
    antialias: true,
    attributionControl: true,
  });

  function getScaleDenominator() {
    const center = map.getCenter();
    const zoom = map.getZoom();
    // MapLibre uses 512px world tile at z=0 (78271.51696 m/px at equator)
    const mpp = (78271.51696 * Math.cos((center.lat * Math.PI) / 180)) / Math.pow(2, zoom);
    return Math.round(mpp / 0.0002645833);
  }

  function getMinZoomForScale(maxScaleDenom) {
    const center = map.getCenter();
    const cosLat = Math.cos((center.lat * Math.PI) / 180);
    for (let z = 11; z <= 20; z += 0.25) {
      const mpp = (78271.51696 * cosLat) / Math.pow(2, z);
      if (Math.round(mpp / 0.0002645833) <= maxScaleDenom) return z;
    }
    return 18;
  }

  function openPopup(lngLat, html) {
    if (activePopup) activePopup.remove();
    activePopup = new maplibregl.Popup({ maxWidth: '290px', closeButton: true })
      .setLngLat(lngLat)
      .setHTML(html)
      .addTo(map);
  }

  // ------------------------------------------------------------------------
  // 5. STYLE EXPRESSIONS (DINAMIS UNTUK CHOROPLETH, BASMAP, JALAN, GEDUNG)
  // ------------------------------------------------------------------------
  function buildKelFillColorExpr() {
    const expr = ['match', ['get', 'NAME_4']];
    Object.keys(statsByKelurahan).forEach((name) => {
      expr.push(
        name,
        activeChoroplethMode === 'admin'
          ? CONFIG.kelurahanColors[name] || '#34C759'
          : getChoroplethColor(name, activeChoroplethMode)
      );
    });
    expr.push('#34C759');
    return expr;
  }

  function buildKelFillOpacityExpr() {
    const isAdmin = activeChoroplethMode === 'admin';
    if (!selectedKelurahanName) {
      return isAdmin ? 0.14 : 0.48;
    }
    return [
      'case',
      ['==', ['get', 'NAME_4'], selectedKelurahanName],
      isAdmin ? 0.28 : 0.58,
      isAdmin ? 0.04 : 0.18,
    ];
  }

  function buildKelLineColorExpr() {
    const dark = isDarkBasemap();
    const isAdmin = activeChoroplethMode === 'admin';
    if (selectedKelurahanName) {
      return [
        'case',
        ['==', ['get', 'NAME_4'], selectedKelurahanName],
        dark ? '#FFFFFF' : '#1C1C1E',
        dark ? 'rgba(255,255,255,0.4)' : 'rgba(28,28,30,0.35)',
      ];
    }
    if (!isAdmin) return dark ? 'rgba(255,255,255,0.75)' : '#1C1C1E';
    const expr = ['match', ['get', 'NAME_4']];
    Object.keys(statsByKelurahan).forEach((name) => {
      expr.push(name, CONFIG.kelurahanColors[name] || '#34C759');
    });
    expr.push('#34C759');
    return expr;
  }

  function refreshMapStyles() {
    if (!mapReady) return;
    const dark = isDarkBasemap();

    if (map.getLayer('kec-line')) {
      map.setPaintProperty('kec-line', 'line-color', dark ? '#E5E5EA' : '#1C1C1E');
    }
    if (map.getLayer('kel-fill')) {
      map.setPaintProperty('kel-fill', 'fill-color', buildKelFillColorExpr());
      map.setPaintProperty('kel-fill', 'fill-opacity', buildKelFillOpacityExpr());
    }
    if (map.getLayer('kel-line')) {
      map.setPaintProperty('kel-line', 'line-color', buildKelLineColorExpr());
      map.setPaintProperty(
        'kel-line',
        'line-width',
        selectedKelurahanName
          ? ['case', ['==', ['get', 'NAME_4'], selectedKelurahanName], 3.4, 1.4]
          : 2
      );
    }
    if (map.getLayer('kel-selected-glow')) {
      map.setFilter('kel-selected-glow', ['==', ['get', 'NAME_4'], selectedKelurahanName || '__none__']);
      const glowColor = selectedKelurahanName
        ? activeChoroplethMode === 'admin'
          ? CONFIG.kelurahanColors[selectedKelurahanName] || '#34C759'
          : getChoroplethColor(selectedKelurahanName, activeChoroplethMode)
        : '#34C759';
      map.setPaintProperty('kel-selected-glow', 'line-color', glowColor);
    }
    if (map.getLayer('roads-casing')) {
      map.setPaintProperty('roads-casing', 'line-color', [
        'match',
        ['get', '_cls'],
        'utama', dark ? '#0F172A' : '#92400E',
        'lingkungan', dark ? '#0F172A' : '#64748B',
        dark ? '#1E293B' : '#94A3B8',
      ]);
    }
    if (map.getLayer('roads-fill')) {
      map.setPaintProperty('roads-fill', 'line-color', [
        'match',
        ['get', '_cls'],
        'utama', dark ? '#F59E0B' : '#FBBF24',
        'lingkungan', dark ? '#CBD5E1' : '#FFFFFF',
        'gang', dark ? '#94A3B8' : '#F1F5F9',
        dark ? '#94A3B8' : '#64748B',
      ]);
    }
    if (map.getLayer('buildings-3d')) {
      map.setPaintProperty('buildings-3d', 'fill-extrusion-color', [
        'match',
        ['get', '_kind'],
        'landmark', dark ? '#60A5FA' : '#93C5FD',
        'commercial', dark ? '#64748B' : '#CBD5E1',
        'medium', dark ? '#475569' : '#DDE5EE',
        dark ? '#334155' : '#F1F5F9',
      ]);
      map.setPaintProperty('buildings-3d', 'fill-extrusion-opacity', dark ? 0.88 : 0.86);
    }
  }

  function applyVisibilityAndFilters() {
    if (!mapReady) return;
    const scaleDenom = getScaleDenominator();
    const limits = CONFIG.scaleVisibility;

    setTxt('scale-readout-text', '1 : ' + formatNumberID(scaleDenom, 0));

    // Kecamatan
    const kecVis = layerState.kecamatan ? 'visible' : 'none';
    ['kec-fill', 'kec-line'].forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', kecVis);
    });

    // Kelurahan
    const kelVis = layerState.kelurahan ? 'visible' : 'none';
    ['kel-fill', 'kel-line', 'kel-selected-glow'].forEach((id) => {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', kelVis);
    });
    labelMarkers.forEach((lm) => {
      lm.getElement().style.display = layerState.kelurahan ? '' : 'none';
    });
    document.body.classList.toggle('labels-zoom-hidden', scaleDenom > limits.labels);

    // RTH
    const rthShow = layerState.rth && scaleDenom <= limits.rth;
    const rthVis = rthShow ? 'visible' : 'none';
    const rthFilter = rthFilterKelurahan ? ['==', ['get', 'Kelurahan'], rthFilterKelurahan] : null;
    ['rth-fill', 'rth-line'].forEach((id) => {
      if (map.getLayer(id)) {
        map.setLayoutProperty(id, 'visibility', rthVis);
        map.setFilter(id, rthFilter);
      }
    });

    // Jaringan Jalan
    const activeRoadKels = Object.keys(layerState.roads).filter((k) => layerState.roads[k]);
    const roadsShow = activeRoadKels.length > 0 && scaleDenom <= limits.roads;
    const roadKelFilter = activeRoadKels.length ? ['in', ['get', '_kel'], ['literal', activeRoadKels]] : ['==', ['get', '_kel'], '__none__'];
    if (map.getLayer('roads-casing')) {
      map.setLayoutProperty('roads-casing', 'visibility', roadsShow ? 'visible' : 'none');
      map.setFilter('roads-casing', ['all', roadKelFilter, ['!=', ['get', '_cls'], 'setapak']]);
    }
    if (map.getLayer('roads-fill')) {
      map.setLayoutProperty('roads-fill', 'visibility', roadsShow ? 'visible' : 'none');
      map.setFilter('roads-fill', roadKelFilter);
    }
    if (map.getLayer('roads-marka')) {
      map.setLayoutProperty('roads-marka', 'visibility', roadsShow ? 'visible' : 'none');
      map.setFilter('roads-marka', ['all', roadKelFilter, ['==', ['get', '_cls'], 'utama']]);
    }

    // Bangunan 3D
    const bldShow = layerState.buildings && scaleDenom <= limits.buildings;
    if (map.getLayer('buildings-3d')) {
      map.setLayoutProperty('buildings-3d', 'visibility', bldShow ? 'visible' : 'none');
    }

    // POI Markers
    const poiShow = layerState.poi && scaleDenom <= limits.poi;
    poiMarkers.forEach((item) => {
      const visible =
        poiShow &&
        activePoiCategories.has(item.kat) &&
        (!poiFilterKelurahan || item.kel === poiFilterKelurahan);
      if (visible && !item.attached) {
        item.marker.addTo(map);
        item.attached = true;
      } else if (!visible && item.attached) {
        item.marker.remove();
        item.attached = false;
      }
    });

    // Badges & readout
    const hidden = {
      poi: layerState.poi && scaleDenom > limits.poi,
      rth: layerState.rth && scaleDenom > limits.rth,
      roads: activeRoadKels.length > 0 && scaleDenom > limits.roads,
      buildings: layerState.buildings && scaleDenom > limits.buildings,
    };
    document.querySelectorAll('.scale-hint-badge[data-layer-scale]').forEach((badge) => {
      const key = badge.dataset.layerScale;
      const maxS = Number(badge.dataset.maxScale || limits[key] || 25000);
      const short = '1:' + Math.round(maxS / 1000) + 'k';
      badge.classList.toggle('is-zoom-hidden', Boolean(hidden[key]));
      badge.textContent = hidden[key] ? 'Zoom ≤ ' + short : '≤ ' + short;
    });
    const anyHidden = hidden.poi || hidden.rth || hidden.roads || hidden.buildings;
    const readoutEl = document.getElementById('scale-readout');
    if (readoutEl) readoutEl.classList.toggle('is-over-limit', anyHidden);
  }

  // ------------------------------------------------------------------------
  // 6. LOAD DATA KE WEBGEL SAAT map.on('load')
  // ------------------------------------------------------------------------
  function loadBuildings3D() {
    if (buildingsLoaded || buildingsLoading) return;
    buildingsLoading = true;
    const indicator = document.getElementById('building-loading-indicator');
    if (indicator) indicator.classList.remove('hidden');

    const attach = (dataObj) => {
      const enriched = {
        type: 'FeatureCollection',
        features: (dataObj.features || []).map((f) => {
          const p = f.properties || {};
          const cls = classifyBuilding(p);
          return {
            type: 'Feature',
            geometry: f.geometry,
            properties: Object.assign({}, p, {
              _height: cls.heightM,
              _floors: cls.floors,
              _kind: cls.kind,
            }),
          };
        }),
      };

      if (!map.getSource('buildings-src')) {
        map.addSource('buildings-src', { type: 'geojson', data: enriched });
      }
      if (!map.getLayer('buildings-3d')) {
        map.addLayer({
          id: 'buildings-3d',
          type: 'fill-extrusion',
          source: 'buildings-src',
          layout: { visibility: 'none' },
          paint: {
            'fill-extrusion-color': [
              'match',
              ['get', '_kind'],
              'landmark', '#93C5FD',
              'commercial', '#CBD5E1',
              'medium', '#DDE5EE',
              '#F1F5F9',
            ],
            'fill-extrusion-height': ['get', '_height'],
            'fill-extrusion-base': 0,
            'fill-extrusion-opacity': 0.86,
            'fill-extrusion-vertical-gradient': true,
          },
        });
      }
      buildingsLoaded = true;
      buildingsLoading = false;
      if (indicator) indicator.classList.add('hidden');
      refreshMapStyles();
      applyVisibilityAndFilters();
      updateLegend();
    };

    const existing = resolveLayerData('Bangunan5Kelurahan', 'json_Bangunan5Kelurahan_10');
    if (existing) {
      attach(existing);
      return;
    }

    const s = document.createElement('script');
    s.src = CONFIG.lazyBuildingsScript;
    s.async = true;
    s.onload = () => {
      const loaded = resolveLayerData('Bangunan5Kelurahan', 'json_Bangunan5Kelurahan_10');
      if (loaded) {
        attach(loaded);
      } else {
        buildingsLoading = false;
        if (indicator) indicator.classList.add('hidden');
        showToast('Gagal memuat data bangunan 3D.');
      }
    };
    s.onerror = () => {
      buildingsLoading = false;
      if (indicator) indicator.classList.add('hidden');
      showToast('File Bangunan5Kelurahan_10.js tidak ditemukan.');
    };
    document.body.appendChild(s);
  }

  function createPoiMarkers() {
    poiData.features.forEach((f) => {
      const g = f.geometry;
      if (!g || g.type !== 'Point') return;
      const p = f.properties || {};
      const kat = p.Kategori || 'Lainnya';
      const meta = CONFIG.poiCategories[kat] || { color: '#007AFF', icon: './markers/sekolah.svg' };

      const el = document.createElement('div');
      el.className = 'poi-marker-3d';
      el.title = p.Nama || 'Fasilitas';
      const img = document.createElement('img');
      img.src = meta.icon;
      img.alt = kat;
      el.appendChild(img);

      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const html =
          '<div style="background:' + meta.color + '" class="text-white px-4 py-3">' +
          '<div class="text-[10px] font-semibold uppercase tracking-wider opacity-90">' + escapeHtml(p.Tipe || kat) + '</div>' +
          '<div class="text-[14px] font-bold leading-snug mt-0.5">' + escapeHtml(p.Nama || 'Tanpa Nama') + '</div>' +
          '</div>' +
          '<div class="p-3.5 text-xs space-y-1.5">' +
          '<div><span class="ios-text-secondary block text-[10px] font-semibold uppercase">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || '-') + '</strong></div>' +
          '<div><span class="ios-text-secondary block text-[10px] font-semibold uppercase">Alamat</span><span>' + escapeHtml(p.Alamat || 'Kecamatan Purwokerto Utara') + '</span></div>' +
          '</div>';
        openPopup(g.coordinates, html);
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat(g.coordinates);
      poiMarkers.push({
        marker,
        attached: false,
        kat,
        kel: p.Kelurahan || '',
        nama: p.Nama || '',
        tipe: p.Tipe || kat,
        coords: g.coordinates,
        meta,
      });
    });
  }

  function createKelurahanLabels() {
    Object.keys(statsByKelurahan).forEach((name) => {
      const bb = kelBboxByName[name];
      if (!bb) return;
      const lng = (bb[0][0] + bb[1][0]) * 0.5;
      const lat = (bb[0][1] + bb[1][1]) * 0.5;
      const el = document.createElement('div');
      el.className = 'kel-label-3d';
      el.textContent = name;
      const marker = new maplibregl.Marker({ element: el, anchor: 'center' }).setLngLat([lng, lat]).addTo(map);
      labelMarkers.push(marker);
    });
  }

  map.on('load', () => {
    mapReady = true;

    map.setLight({
      anchor: 'viewport',
      color: '#ffffff',
      intensity: 0.44,
      position: [1.5, 210, 35],
    });

    // Sources
    map.addSource('kec-src', { type: 'geojson', data: kecData || { type: 'FeatureCollection', features: [] } });
    map.addSource('kel-src', { type: 'geojson', data: kelData || { type: 'FeatureCollection', features: [] } });
    map.addSource('rth-src', { type: 'geojson', data: rthData });
    map.addSource('roads-src', { type: 'geojson', data: combinedRoadsGeoJson });

    // 1. Batas Kecamatan
    map.addLayer({
      id: 'kec-fill',
      type: 'fill',
      source: 'kec-src',
      paint: { 'fill-color': '#34C759', 'fill-opacity': 0.03 },
    });
    map.addLayer({
      id: 'kec-line',
      type: 'line',
      source: 'kec-src',
      paint: { 'line-color': '#1C1C1E', 'line-width': 2.4, 'line-dasharray': [3, 2] },
    });

    // 2. Batas 7 Kelurahan
    map.addLayer({
      id: 'kel-fill',
      type: 'fill',
      source: 'kel-src',
      paint: { 'fill-color': buildKelFillColorExpr(), 'fill-opacity': 0.14 },
    });
    map.addLayer({
      id: 'kel-selected-glow',
      type: 'line',
      source: 'kel-src',
      filter: ['==', ['get', 'NAME_4'], '__none__'],
      paint: { 'line-color': '#007AFF', 'line-width': 8, 'line-opacity': 0.35 },
    });
    map.addLayer({
      id: 'kel-line',
      type: 'line',
      source: 'kel-src',
      paint: { 'line-color': buildKelLineColorExpr(), 'line-width': 2 },
    });

    // 3. RTH
    map.addLayer({
      id: 'rth-fill',
      type: 'fill',
      source: 'rth-src',
      layout: { visibility: 'none' },
      paint: { 'fill-color': '#34C759', 'fill-opacity': 0.44 },
    });
    map.addLayer({
      id: 'rth-line',
      type: 'line',
      source: 'rth-src',
      layout: { visibility: 'none' },
      paint: { 'line-color': '#1B8A5A', 'line-width': 1.2 },
    });

    // 4. Jalan Bertingkat (Casing + Fill + Marka Tengah)
    map.addLayer({
      id: 'roads-casing',
      type: 'line',
      source: 'roads-src',
      layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['match', ['get', '_cls'], 'utama', '#92400E', 'lingkungan', '#64748B', '#94A3B8'],
        'line-width': [
          'interpolate', ['linear'], ['zoom'],
          13, ['match', ['get', '_cls'], 'utama', 4.5, 'lingkungan', 2.8, 1.8],
          16, ['match', ['get', '_cls'], 'utama', 12, 'lingkungan', 7.5, 4.8],
          19, ['match', ['get', '_cls'], 'utama', 24, 'lingkungan', 14, 9],
        ],
      },
    });
    map.addLayer({
      id: 'roads-fill',
      type: 'line',
      source: 'roads-src',
      layout: { visibility: 'none', 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['match', ['get', '_cls'], 'utama', '#FBBF24', 'lingkungan', '#FFFFFF', 'gang', '#F1F5F9', '#64748B'],
        'line-width': [
          'interpolate', ['linear'], ['zoom'],
          13, ['match', ['get', '_cls'], 'utama', 2.6, 'lingkungan', 1.5, 'gang', 0.9, 0.8],
          16, ['match', ['get', '_cls'], 'utama', 8.5, 'lingkungan', 4.8, 'gang', 2.8, 1.8],
          19, ['match', ['get', '_cls'], 'utama', 19, 'lingkungan', 10, 'gang', 6, 2.5],
        ],
      },
    });
    map.addLayer({
      id: 'roads-marka',
      type: 'line',
      source: 'roads-src',
      minzoom: 14.8,
      layout: { visibility: 'none', 'line-cap': 'butt', 'line-join': 'round' },
      paint: {
        'line-color': '#FFFFFF',
        'line-width': ['interpolate', ['linear'], ['zoom'], 14.8, 1, 18, 2.2],
        'line-dasharray': [2.5, 2.5],
        'line-opacity': 0.92,
      },
    });

    createKelurahanLabels();
    createPoiMarkers();

    if (kecBbox) {
      const isMobile = window.innerWidth < 768;
      map.fitBounds(kecBbox, {
        padding: isMobile ? { top: 40, left: 20, right: 64, bottom: 200 } : { top: 60, left: 380, right: 90, bottom: 60 },
        pitch: 52,
        bearing: -16,
        duration: 0,
      });
    }

    applyVisibilityAndFilters();
    updateLegend();
    loadBuildings3D();

    // Prioritized Click Handler: Bangunan 3D -> Jalan -> RTH -> Kelurahan
    map.on('click', (e) => {
      const candidates = ['buildings-3d', 'roads-fill', 'rth-fill', 'kel-fill'].filter((id) => map.getLayer(id));
      const hits = map.queryRenderedFeatures(e.point, { layers: candidates });
      if (!hits.length) return;
      const top = hits[0];
      const p = top.properties || {};

      if (top.layer.id === 'buildings-3d') {
        const title = p.name || (p.building && p.building !== 'yes' ? 'Bangunan (' + p.building + ')' : 'Bangunan');
        const html =
          '<div class="bg-[#5856D6] text-white px-4 py-2.5">' +
          '<div class="text-[10px] font-semibold uppercase tracking-wider opacity-90">Bangunan 3D WebGL</div>' +
          '<div class="text-xs font-bold mt-0.5">' + escapeHtml(title) + '</div>' +
          '</div>' +
          '<div class="p-3 text-xs space-y-1">' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || '-') + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Tipe</span><strong>' + escapeHtml(p.building || 'yes') + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Luas Tapak</span><strong>' + formatNumberID(p.Luas_m2, 1) + ' m²</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Est. Tinggi</span><strong>' + formatNumberID(p._height, 1) + ' m (~' + escapeHtml(p._floors || 1) + ' lantai)</strong></div>' +
          '</div>';
        openPopup(e.lngLat, html);
        return;
      }

      if (top.layer.id === 'roads-fill') {
        const html =
          '<div class="bg-[#1C1C1E] text-white px-4 py-3">' +
          '<div class="text-[10px] font-semibold uppercase tracking-wider text-[#FF9500]">Jaringan Jalan</div>' +
          '<div class="text-sm font-bold mt-0.5">' + escapeHtml(p.NamaJalan || 'Ruas Jalan Lingkungan') + '</div>' +
          '</div>' +
          '<div class="p-3.5 text-xs space-y-1.5">' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || p._kel) + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Tipe Jalan</span><strong>' + escapeHtml(p.TipeJalan || '-') + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Lebar</span><strong>' + (p.LebarJalan ? escapeHtml(p.LebarJalan) + ' m' : '-') + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Panjang</span><strong>' + formatNumberID(p.Panjang_m, 1) + ' m</strong></div>' +
          '</div>';
        openPopup(e.lngLat, html);
        return;
      }

      if (top.layer.id === 'rth-fill') {
        const html =
          '<div class="bg-[#28A745] text-white px-4 py-2.5">' +
          '<div class="text-[10px] font-semibold uppercase tracking-wider opacity-90">Ruang Terbuka Hijau</div>' +
          '<div class="text-xs font-bold mt-0.5">' + escapeHtml(p.Nama || p.Jenis || 'Area Hijau') + '</div>' +
          '</div>' +
          '<div class="p-3 text-xs space-y-1">' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || '-') + '</strong></div>' +
          '<div class="flex justify-between"><span class="ios-text-secondary">Luas</span><strong>' + formatNumberID(p.Luas_Ha, 2) + ' Ha</strong></div>' +
          '</div>';
        openPopup(e.lngLat, html);
        return;
      }

      if (top.layer.id === 'kel-fill' && p.NAME_4) {
        focusKelurahan(p.NAME_4);
      }
    });

    map.on('mousemove', (e) => {
      const candidates = ['buildings-3d', 'roads-fill', 'rth-fill', 'kel-fill'].filter((id) => map.getLayer(id));
      const hits = map.queryRenderedFeatures(e.point, { layers: candidates });
      map.getCanvas().style.cursor = hits.length ? 'pointer' : '';
    });
  });

  map.on('zoom', applyVisibilityAndFilters);
  map.on('zoomend', applyVisibilityAndFilters);
  map.on('rotate', () => {
    const ic = document.getElementById('icon-compass');
    if (ic) ic.style.transform = 'rotate(' + (-map.getBearing()) + 'deg)';
  });
  map.on('pitch', () => {
    const lbl = document.getElementById('pitch-label');
    if (lbl) lbl.textContent = Math.round(map.getPitch()) + '°';
    const isTilted = map.getPitch() > 10;
    is3DMode = isTilted;
    const btn = document.getElementById('btn-toggle-pitch');
    if (btn) {
      btn.classList.toggle('btn-3d-active', isTilted);
      btn.setAttribute('aria-pressed', String(isTilted));
    }
  });

  // Stop auto-orbit saat pengguna berinteraksi manual
  ['dragstart', 'wheel', 'touchstart', 'rotatestart'].forEach((evt) => {
    map.on(evt, () => {
      if (isOrbiting) stopOrbit();
    });
  });

  // ------------------------------------------------------------------------
  // 7. KONTROL KAMERA 3D (TILT & ORBIT 360°)
  // ------------------------------------------------------------------------
  function toggle3DPitch() {
    if (is3DMode) {
      map.easeTo({ pitch: 0, bearing: 0, duration: 650 });
    } else {
      map.easeTo({ pitch: 56, bearing: -18, duration: 750 });
    }
  }

  function orbitStep(ts) {
    if (!isOrbiting) return;
    if (!orbitLastTs) orbitLastTs = ts;
    const dt = (ts - orbitLastTs) / 1000;
    orbitLastTs = ts;
    map.setBearing((map.getBearing() + dt * 6.5) % 360);
    orbitRafId = requestAnimationFrame(orbitStep);
  }

  function stopOrbit() {
    isOrbiting = false;
    orbitLastTs = 0;
    if (orbitRafId) cancelAnimationFrame(orbitRafId);
    orbitRafId = null;
    const btn = document.getElementById('btn-orbit-3d');
    if (btn) {
      btn.classList.remove('btn-orbit-active');
      btn.setAttribute('aria-pressed', 'false');
    }
  }

  function toggleOrbit() {
    if (isOrbiting) {
      stopOrbit();
      showToast('Orbit 360° dihentikan.');
      return;
    }
    isOrbiting = true;
    orbitLastTs = 0;
    const btn = document.getElementById('btn-orbit-3d');
    if (btn) {
      btn.classList.add('btn-orbit-active');
      btn.setAttribute('aria-pressed', 'true');
    }
    if (map.getPitch() < 35) {
      map.easeTo({ pitch: 54, duration: 600 });
    }
    showToast('Orbit 360° aktif — geser peta untuk berhenti.');
    orbitRafId = requestAnimationFrame(orbitStep);
  }

  // ------------------------------------------------------------------------
  // 8. NAVIGASI KELURAHAN, DETAIL CARD, & LEGENDA
  // ------------------------------------------------------------------------
  function syncDetailActionButtons() {
    const sel = selectedKelurahanName;
    const poiBtn = document.getElementById('detail-show-poi-btn');
    const roadBtn = document.getElementById('detail-show-roads-btn');
    const rthBtn = document.getElementById('detail-show-rth-btn');
    if (poiBtn) {
      const on = Boolean(sel && layerState.poi && poiFilterKelurahan === sel);
      poiBtn.classList.toggle('active', on);
      poiBtn.setAttribute('aria-pressed', String(on));
    }
    if (roadBtn) {
      const on = Boolean(sel && layerState.roads[sel]);
      roadBtn.classList.toggle('active', on);
      roadBtn.setAttribute('aria-pressed', String(on));
    }
    if (rthBtn) {
      const on = Boolean(sel && layerState.rth && rthFilterKelurahan === sel);
      rthBtn.classList.toggle('active', on);
      rthBtn.setAttribute('aria-pressed', String(on));
    }
  }

  function updatePoiFilterBanner() {
    const banner = document.getElementById('poi-kel-filter-banner');
    const label = document.getElementById('poi-kel-filter-label');
    if (!banner || !label) return;
    if (poiFilterKelurahan && layerState.poi) {
      banner.classList.remove('hidden');
      label.textContent = 'Filter: Kel. ' + poiFilterKelurahan;
    } else {
      banner.classList.add('hidden');
    }
  }

  function openDetailPanel(name) {
    const st = statsByKelurahan[name];
    if (!st) return;
    setTxt('detail-title', 'Kel. ' + name);
    setTxt('detail-subtitle', 'Kec. Purwokerto Utara • Kab. Banyumas');
    setTxt('detail-luas-ha', formatNumberID(st.luasHa, 2) + ' Ha');
    setTxt('detail-luas-km2', formatNumberID(st.luasKm2, 2) + ' km²');
    setTxt('detail-penduduk', formatNumberID(st.penduduk, 0) + ' Jiwa');
    setTxt('detail-kepadatan', formatNumberID(st.kepadatan, 0) + ' jiwa/km²');
    setTxt('detail-rtrw-kodepos', st.rw + ' RW / ' + st.rt + ' RT • ' + st.kodePos);
    setTxt('detail-poi-count', st.poiCount + ' Titik');
    setTxt('detail-rth-count', st.rthCount + ' Area (' + formatNumberID(st.rthHa, 2) + ' Ha)');
    setTxt('detail-road-stats', st.roadSegments + ' Ruas (' + formatNumberID(st.roadKm, 2) + ' km)');
    setTxt('detail-building-count', formatNumberID(st.buildingCount, 0) + ' Unit');

    const br = document.getElementById('detail-poi-breakdown');
    if (br) {
      const entries = Object.entries(st.poiByCategory);
      if (entries.length) {
        br.innerHTML =
          '<div class="text-[10px] font-semibold uppercase tracking-wider ios-text-secondary">Fasilitas di ' + escapeHtml(name) + '</div>' +
          '<div class="flex flex-wrap gap-1.5">' +
          entries
            .map(([k, v]) => {
              const col = (CONFIG.poiCategories[k] && CONFIG.poiCategories[k].color) || '#007AFF';
              return '<span class="px-2 py-1 rounded-lg bg-black/5 text-[11px] font-semibold ios-text-primary inline-flex items-center gap-1.5"><span class="w-2 h-2 rounded-full" style="background:' + col + '"></span>' + escapeHtml(k) + ': ' + v + '</span>';
            })
            .join('') +
          '</div>';
      } else {
        br.innerHTML = '';
      }
    }

    const panel = document.getElementById('detail-panel');
    if (panel) panel.classList.remove('is-hidden');
    syncDetailActionButtons();
  }

  function closeDetailPanel() {
    const panel = document.getElementById('detail-panel');
    if (panel) panel.classList.add('is-hidden');
  }

  function focusKelurahan(name) {
    if (!statsByKelurahan[name]) return;
    selectedKelurahanName = name;
    Object.entries(kelurahanNavByName).forEach(([k, btn]) => {
      btn.classList.toggle('is-active', k === name);
    });
    const bb = kelBboxByName[name];
    if (bb) {
      const isMobile = window.innerWidth < 768;
      map.fitBounds(bb, {
        padding: isMobile ? { top: 40, left: 20, right: 64, bottom: 240 } : { top: 80, left: 390, right: 410, bottom: 80 },
        pitch: is3DMode ? 54 : 0,
        bearing: is3DMode ? -16 : 0,
        maxZoom: 16.2,
        duration: 850,
      });
    }
    openDetailPanel(name);
    refreshMapStyles();
    applyVisibilityAndFilters();
  }

  function resetMapExtent() {
    stopOrbit();
    selectedKelurahanName = null;
    poiFilterKelurahan = null;
    rthFilterKelurahan = null;
    Object.values(kelurahanNavByName).forEach((btn) => btn.classList.remove('is-active'));
    closeDetailPanel();
    updatePoiFilterBanner();
    refreshMapStyles();
    applyVisibilityAndFilters();
    if (kecBbox) {
      const isMobile = window.innerWidth < 768;
      map.fitBounds(kecBbox, {
        padding: isMobile ? { top: 40, left: 20, right: 64, bottom: 200 } : { top: 60, left: 380, right: 90, bottom: 60 },
        pitch: is3DMode ? 52 : 0,
        bearing: is3DMode ? -16 : 0,
        duration: 800,
      });
    }
  }

  function updateLegend() {
    const container = document.getElementById('legend-content');
    if (!container) return;
    const blocks = [];

    if (layerState.kelurahan) {
      const chCfg = CONFIG.choroplethModes[activeChoroplethMode];
      if (activeChoroplethMode !== 'admin' && chCfg && chCfg.colors) {
        blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">' + escapeHtml(chCfg.legendTitle) + '</div>');
        blocks.push('<div class="choropleth-legend-bar">' + chCfg.colors.map((c) => '<span style="background:' + c + '"></span>').join('') + '</div>');
        blocks.push('<div class="choropleth-legend-labels"><span>' + escapeHtml(chCfg.minLabel) + '</span><span>' + escapeHtml(chCfg.maxLabel) + '</span></div>');
      } else {
        blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">7 Kelurahan</div>');
        Object.entries(CONFIG.kelurahanColors).forEach(([name, col]) => {
          blocks.push('<div class="flex items-center gap-2"><span class="w-3.5 h-3.5 rounded shrink-0 border" style="background:' + col + '33;border-color:' + col + '"></span><span class="ios-text-primary font-medium">' + escapeHtml(name) + '</span></div>');
        });
      }
    }

    if (layerState.buildings) {
      blocks.push(
        '<div class="flex items-center gap-2 pt-1"><span class="w-3.5 h-3.5 rounded-[3px] border border-[#5856D6] bg-[#93C5FD] shrink-0" style="box-shadow:2px 2px 0 #475569"></span><span class="ios-text-primary font-medium">Bangunan 3D WebGL</span></div>'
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
        '</div>'
      );
    }

    if (layerState.poi) {
      blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">Fasilitas Publik</div>');
      Object.entries(CONFIG.poiCategories).forEach(([kat, meta]) => {
        if (!activePoiCategories.has(kat)) return;
        blocks.push('<div class="flex items-center gap-2"><img src="' + meta.icon + '" class="w-4 h-4 shrink-0 object-contain" alt="' + escapeHtml(kat) + '" /><span class="ios-text-primary">' + escapeHtml(kat) + '</span></div>');
      });
    }

    if (layerState.rth) {
      blocks.push('<div class="flex items-center gap-2 pt-1"><span class="w-3.5 h-3.5 rounded bg-[#34C759]/45 border border-[#28A745] shrink-0"></span><span class="ios-text-primary font-medium">Ruang Terbuka Hijau</span></div>');
    }

    container.innerHTML = blocks.length ? blocks.join('') : '<div class="ios-text-tertiary italic">Tidak ada layer aktif.</div>';
  }

  // ------------------------------------------------------------------------
  // 9. BUILD LIST KELURAHAN, CHIPS POI, ROAD SUBLIST, & SEARCH INDEX
  // ------------------------------------------------------------------------
  const navListEl = document.getElementById('kelurahan-nav-list');
  if (navListEl) {
    Object.keys(statsByKelurahan)
      .sort()
      .forEach((name) => {
        const st = statsByKelurahan[name];
        const col = CONFIG.kelurahanColors[name] || '#34C759';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ios-row w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-black/5 cursor-pointer transition-colors';
        btn.innerHTML =
          '<div class="flex items-center gap-2.5 min-w-0">' +
          '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' + col + '"></span>' +
          '<div class="min-w-0">' +
          '<div class="text-[12.5px] font-semibold ios-text-primary truncate">' + escapeHtml(name) + '</div>' +
          '<div class="text-[10.5px] ios-text-secondary truncate">' + st.poiCount + ' POI &bull; ' + formatNumberID(st.roadKm, 1) + ' km jalan</div>' +
          '</div>' +
          '</div>' +
          '<span class="text-[10.5px] font-semibold ios-text-tertiary shrink-0">' + formatNumberID(st.luasHa, 1) + ' Ha &rsaquo;</span>';
        btn.addEventListener('click', () => focusKelurahan(name));
        navListEl.appendChild(btn);
        kelurahanNavByName[name] = btn;
      });
  }

  const chipsEl = document.getElementById('poi-category-chips');
  if (chipsEl) {
    Object.entries(CONFIG.poiCategories).forEach(([kat, meta]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all text-white';
      btn.style.background = '#007AFF';
      btn.innerHTML = '<img src="' + meta.icon + '" class="w-3.5 h-3.5 object-contain" alt="" /><span>' + escapeHtml(kat) + '</span>';
      btn.addEventListener('click', () => {
        if (activePoiCategories.has(kat)) {
          activePoiCategories.delete(kat);
          btn.style.background = 'rgba(142,142,147,0.2)';
          btn.style.color = '#636366';
        } else {
          activePoiCategories.add(kat);
          btn.style.background = '#007AFF';
          btn.style.color = '#ffffff';
        }
        applyVisibilityAndFilters();
        updateLegend();
      });
      chipsEl.appendChild(btn);
    });
  }

  const roadSublistEl = document.getElementById('roads-sublist');
  const roadCheckboxes = {};
  if (roadSublistEl) {
    CONFIG.roadLayers.forEach((item) => {
      const row = document.createElement('label');
      row.className = 'flex items-center justify-between py-1 text-[11.5px] cursor-pointer';
      row.innerHTML =
        '<span class="flex items-center gap-2"><span class="w-2.5 h-2.5 rounded-full" style="background:' + item.color + '"></span><span class="ios-text-primary font-medium">' + escapeHtml(item.key) + '</span></span>' +
        '<span class="ios-switch ios-switch-sm"><input type="checkbox" /><span class="ios-switch-track"></span></span>';
      const cb = row.querySelector('input');
      roadCheckboxes[item.key] = cb;
      cb.addEventListener('change', () => {
        layerState.roads[item.key] = cb.checked;
        const allEl = document.getElementById('toggle-roads-all');
        if (allEl) allEl.checked = Object.values(layerState.roads).some(Boolean);
        applyVisibilityAndFilters();
        updateLegend();
        syncDetailActionButtons();
      });
      roadSublistEl.appendChild(row);
    });
  }

  // Indeks pencarian
  const searchIndex = [];
  Object.keys(statsByKelurahan).forEach((name) => {
    searchIndex.push({
      type: 'Kelurahan',
      title: name,
      subtitle: formatNumberID(statsByKelurahan[name].luasHa, 2) + ' Ha • ' + statsByKelurahan[name].poiCount + ' POI',
      action: () => focusKelurahan(name),
    });
  });
  poiData.features.forEach((f) => {
    const p = f.properties || {};
    const g = f.geometry;
    if (!g || g.type !== 'Point') return;
    searchIndex.push({
      type: p.Kategori || 'POI',
      title: p.Nama || 'Fasilitas',
      subtitle: (p.Tipe || '') + ' • Kel. ' + (p.Kelurahan || '-'),
      action: () => {
        layerState.poi = true;
        const t = document.getElementById('toggle-poi');
        if (t) t.checked = true;
        document.getElementById('poi-filter-box').classList.remove('hidden');
        if (p.Kategori && !activePoiCategories.has(p.Kategori)) activePoiCategories.add(p.Kategori);
        map.flyTo({ center: g.coordinates, zoom: Math.max(map.getZoom(), 16.5), pitch: is3DMode ? 55 : 0, duration: 800 });
        applyVisibilityAndFilters();
        updateLegend();
      },
    });
  });
  const seenRoad = new Set();
  combinedRoadFeatures.forEach((f) => {
    const nm = String(f.properties.NamaJalan || '').trim();
    const low = nm.toLowerCase();
    if (!nm || low === 'unnamed' || low === 'jalan tanpa nama' || low === 'tanpa nama' || low === '-') return;
    const key = low + '||' + f.properties._kel;
    if (seenRoad.has(key)) return;
    seenRoad.add(key);
    const bb = computeBbox(f.geometry);
    if (!bb) return;
    searchIndex.push({
      type: 'Jalan',
      title: nm,
      subtitle: (f.properties.TipeJalan || 'Jalan') + ' • Kel. ' + f.properties._kel,
      action: () => {
        layerState.roads[f.properties._kel] = true;
        if (roadCheckboxes[f.properties._kel]) roadCheckboxes[f.properties._kel].checked = true;
        const allEl = document.getElementById('toggle-roads-all');
        if (allEl) allEl.checked = true;
        map.fitBounds(bb, { padding: 120, maxZoom: 17, pitch: is3DMode ? 50 : 0, duration: 750 });
        applyVisibilityAndFilters();
        updateLegend();
      },
    });
  });

  // ------------------------------------------------------------------------
  // 10. EVENT LISTENERS UI
  // ------------------------------------------------------------------------
  document.getElementById('btn-toggle-pitch').addEventListener('click', toggle3DPitch);
  document.getElementById('btn-orbit-3d').addEventListener('click', toggleOrbit);
  document.getElementById('btn-home-extent').addEventListener('click', resetMapExtent);
  document.getElementById('btn-reset-map').addEventListener('click', resetMapExtent);
  document.getElementById('btn-zoom-in').addEventListener('click', () => map.zoomIn({ duration: 300 }));
  document.getElementById('btn-zoom-out').addEventListener('click', () => map.zoomOut({ duration: 300 }));
  document.getElementById('btn-close-detail').addEventListener('click', closeDetailPanel);
  document.getElementById('btn-detail-grabber').addEventListener('click', closeDetailPanel);

  // Sidebar / mobile sheet
  document.getElementById('btn-toggle-sidebar').addEventListener('click', () => {
    document.body.classList.remove('sidebar-open');
  });
  document.getElementById('btn-reopen-sheet').addEventListener('click', () => {
    document.body.classList.add('sidebar-open');
  });
  document.getElementById('btn-sheet-grabber').addEventListener('click', () => {
    document.body.classList.toggle('sheet-expanded');
  });

  // Layer toggles
  document.getElementById('toggle-kecamatan').addEventListener('change', (e) => {
    layerState.kecamatan = e.target.checked;
    applyVisibilityAndFilters();
  });
  document.getElementById('toggle-kelurahan').addEventListener('change', (e) => {
    layerState.kelurahan = e.target.checked;
    applyVisibilityAndFilters();
    updateLegend();
  });
  document.getElementById('toggle-buildings').addEventListener('change', (e) => {
    layerState.buildings = e.target.checked;
    if (e.target.checked && !buildingsLoaded) loadBuildings3D();
    applyVisibilityAndFilters();
    updateLegend();
  });
  document.getElementById('toggle-poi').addEventListener('change', (e) => {
    layerState.poi = e.target.checked;
    document.getElementById('poi-filter-box').classList.toggle('hidden', !e.target.checked);
    updatePoiFilterBanner();
    applyVisibilityAndFilters();
    updateLegend();
    syncDetailActionButtons();
  });
  document.getElementById('btn-poi-show-all').addEventListener('click', () => {
    poiFilterKelurahan = null;
    updatePoiFilterBanner();
    applyVisibilityAndFilters();
    syncDetailActionButtons();
  });
  document.getElementById('toggle-rth').addEventListener('change', (e) => {
    layerState.rth = e.target.checked;
    applyVisibilityAndFilters();
    updateLegend();
    syncDetailActionButtons();
  });
  document.getElementById('toggle-roads-all').addEventListener('change', (e) => {
    const on = e.target.checked;
    CONFIG.roadLayers.forEach((item) => {
      layerState.roads[item.key] = on;
      if (roadCheckboxes[item.key]) roadCheckboxes[item.key].checked = on;
    });
    applyVisibilityAndFilters();
    updateLegend();
    syncDetailActionButtons();
  });
  document.getElementById('btn-expand-roads').addEventListener('click', () => {
    const list = document.getElementById('roads-sublist');
    const ic = document.getElementById('icon-expand-roads');
    const hidden = list.classList.toggle('hidden');
    if (ic) ic.style.transform = hidden ? '' : 'rotate(90deg)';
  });

  // Detail quick action buttons
  document.getElementById('detail-show-poi-btn').addEventListener('click', () => {
    if (!selectedKelurahanName) return;
    const turnOff = layerState.poi && poiFilterKelurahan === selectedKelurahanName;
    if (turnOff) {
      poiFilterKelurahan = null;
      layerState.poi = false;
      document.getElementById('toggle-poi').checked = false;
      document.getElementById('poi-filter-box').classList.add('hidden');
    } else {
      poiFilterKelurahan = selectedKelurahanName;
      layerState.poi = true;
      document.getElementById('toggle-poi').checked = true;
      document.getElementById('poi-filter-box').classList.remove('hidden');
      if (getScaleDenominator() > CONFIG.scaleVisibility.poi) {
        map.easeTo({ zoom: getMinZoomForScale(CONFIG.scaleVisibility.poi), duration: 550 });
      }
    }
    updatePoiFilterBanner();
    applyVisibilityAndFilters();
    updateLegend();
    syncDetailActionButtons();
  });
  document.getElementById('detail-show-roads-btn').addEventListener('click', () => {
    if (!selectedKelurahanName) return;
    const next = !layerState.roads[selectedKelurahanName];
    layerState.roads[selectedKelurahanName] = next;
    if (roadCheckboxes[selectedKelurahanName]) roadCheckboxes[selectedKelurahanName].checked = next;
    document.getElementById('toggle-roads-all').checked = Object.values(layerState.roads).some(Boolean);
    if (next && getScaleDenominator() > CONFIG.scaleVisibility.roads) {
      map.easeTo({ zoom: getMinZoomForScale(CONFIG.scaleVisibility.roads), duration: 550 });
    }
    applyVisibilityAndFilters();
    updateLegend();
    syncDetailActionButtons();
  });
  document.getElementById('detail-show-rth-btn').addEventListener('click', () => {
    if (!selectedKelurahanName) return;
    const turnOff = layerState.rth && rthFilterKelurahan === selectedKelurahanName;
    if (turnOff) {
      rthFilterKelurahan = null;
      layerState.rth = false;
      document.getElementById('toggle-rth').checked = false;
    } else {
      rthFilterKelurahan = selectedKelurahanName;
      layerState.rth = true;
      document.getElementById('toggle-rth').checked = true;
      if (getScaleDenominator() > CONFIG.scaleVisibility.rth) {
        map.easeTo({ zoom: getMinZoomForScale(CONFIG.scaleVisibility.rth), duration: 550 });
      }
    }
    applyVisibilityAndFilters();
    updateLegend();
    syncDetailActionButtons();
  });

  // Choropleth switcher
  document.querySelectorAll('#choropleth-switcher .choropleth-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode;
      if (!CONFIG.choroplethModes[mode]) return;
      activeChoroplethMode = mode;
      setTxt('choropleth-active-label', CONFIG.choroplethModes[mode].label);
      document.querySelectorAll('#choropleth-switcher .choropleth-btn').forEach((b) => {
        const match = b.dataset.mode === mode;
        b.classList.toggle('active', match);
        b.setAttribute('aria-pressed', String(match));
      });
      refreshMapStyles();
      updateLegend();
    });
  });

  // Basemap popover
  const bmBtn = document.getElementById('btn-basemap-popover');
  const bmPop = document.getElementById('basemap-popover');
  bmBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = bmPop.classList.toggle('is-hidden');
    bmBtn.setAttribute('aria-expanded', String(!open));
  });
  document.addEventListener('click', (e) => {
    if (!bmPop.contains(e.target) && !bmBtn.contains(e.target)) {
      bmPop.classList.add('is-hidden');
      bmBtn.setAttribute('aria-expanded', 'false');
    }
  });
  document.querySelectorAll('.basemap-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.basemap;
      activeBasemapKey = key;
      const bmMap = {
        explore: ['layer-bm-explore'],
        osm: ['layer-bm-osm'],
        satellite: ['layer-bm-satellite'],
        dark: ['layer-bm-dark-base', 'layer-bm-dark-ref'],
      };
      ['layer-bm-explore', 'layer-bm-osm', 'layer-bm-satellite', 'layer-bm-dark-base', 'layer-bm-dark-ref'].forEach((lid) => {
        if (map.getLayer(lid)) {
          map.setLayoutProperty(lid, 'visibility', (bmMap[key] || []).includes(lid) ? 'visible' : 'none');
        }
      });
      document.body.classList.toggle('ios-dark', key === 'dark' || key === 'satellite');
      document.querySelectorAll('.basemap-btn').forEach((b) => {
        const act = b.dataset.basemap === key;
        b.classList.toggle('active', act);
        b.classList.toggle('border-2', act);
        b.classList.toggle('border-[#007AFF]', act);
        b.classList.toggle('bg-[#007AFF]/10', act);
        b.classList.toggle('border', !act);
        b.classList.toggle('border-black/10', !act);
      });
      refreshMapStyles();
      bmPop.classList.add('is-hidden');
    });
  });

  // Scale readout & badge click-to-zoom
  document.getElementById('scale-readout').addEventListener('click', () => {
    const z = getMinZoomForScale(CONFIG.scaleVisibility.buildings);
    map.easeTo({ zoom: z, pitch: is3DMode ? 55 : 0, duration: 600 });
  });
  document.querySelectorAll('.scale-hint-badge[data-max-scale]').forEach((badge) => {
    badge.addEventListener('click', (e) => {
      e.stopPropagation();
      const targetS = Number(badge.dataset.maxScale || 25000);
      map.easeTo({ zoom: getMinZoomForScale(targetS), duration: 550 });
    });
  });

  // Legend toggle
  document.getElementById('btn-toggle-legend').addEventListener('click', () => {
    const content = document.getElementById('legend-content');
    const ic = document.getElementById('icon-legend-chevron');
    const hidden = content.classList.toggle('hidden');
    if (ic) ic.style.transform = hidden ? 'rotate(180deg)' : '';
  });

  // Fullscreen
  document.getElementById('btn-fullscreen').addEventListener('click', () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  });

  // Geolocation
  document.getElementById('btn-locate-me').addEventListener('click', () => {
    if (!navigator.geolocation) {
      showToast('Browser tidak mendukung geolokasi.');
      return;
    }
    showToast('Mencari lokasi Anda...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lngLat = [pos.coords.longitude, pos.coords.latitude];
        if (!userLocationMarker) {
          const dot = document.createElement('div');
          dot.className = 'user-location-dot';
          userLocationMarker = new maplibregl.Marker({ element: dot }).setLngLat(lngLat).addTo(map);
        } else {
          userLocationMarker.setLngLat(lngLat);
        }
        map.flyTo({ center: lngLat, zoom: 16.5, pitch: is3DMode ? 52 : 0, duration: 900 });
      },
      () => showToast('Izin lokasi ditolak atau GPS tidak tersedia.'),
      { enableHighAccuracy: true, timeout: 10000 }
    );
  });

  // Search
  const searchInput = document.getElementById('search-input');
  const searchClear = document.getElementById('btn-clear-search');
  const searchResults = document.getElementById('search-results');

  function renderSearchResults(q) {
    const query = q.trim().toLowerCase();
    searchClear.classList.toggle('hidden', !query);
    if (!query) {
      searchResults.classList.add('hidden');
      searchResults.innerHTML = '';
      return;
    }
    const matches = searchIndex
      .filter((it) => it.title.toLowerCase().includes(query) || it.subtitle.toLowerCase().includes(query))
      .slice(0, 12);
    if (!matches.length) {
      searchResults.innerHTML = '<div class="px-3.5 py-3 text-[12px] ios-text-tertiary">Tidak ada hasil untuk "' + escapeHtml(q) + '".</div>';
      searchResults.classList.remove('hidden');
      return;
    }
    searchResults.innerHTML = '';
    matches.forEach((m) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'w-full px-3.5 py-2.5 text-left hover:bg-black/5 flex items-center justify-between gap-2 cursor-pointer';
      btn.innerHTML =
        '<div class="min-w-0">' +
        '<div class="text-[12.5px] font-semibold ios-text-primary truncate">' + escapeHtml(m.title) + '</div>' +
        '<div class="text-[10.5px] ios-text-secondary truncate">' + escapeHtml(m.subtitle) + '</div>' +
        '</div>' +
        '<span class="px-1.5 py-0.5 rounded bg-black/5 text-[9.5px] font-bold ios-text-secondary shrink-0">' + escapeHtml(m.type) + '</span>';
      btn.addEventListener('click', () => {
        m.action();
        searchResults.classList.add('hidden');
      });
      searchResults.appendChild(btn);
    });
    searchResults.classList.remove('hidden');
  }

  searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));
  searchClear.addEventListener('click', () => {
    searchInput.value = '';
    renderSearchResults('');
    searchInput.focus();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      searchResults.classList.add('hidden');
      bmPop.classList.add('is-hidden');
      closeDetailPanel();
      if (isOrbiting) stopOrbit();
    }
  });
})();
