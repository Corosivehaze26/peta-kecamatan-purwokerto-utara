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
    pendudukKecamatan: 50955, // <-- Edit angka jumlah penduduk kecamatan di sini
    sumberPenduduk: 'BPS Kec. Purwokerto Utara',
    cartoApiKey: 'cb1_5qqi_1_c460cd15f446667e726fb0ec',
    lazyBuildingsScript: './data/Bangunan5Kelurahan_10.js',
    buildingCountCache: {
      Bancarkembar: 3075,
      Sumampir: 3280,
      Grendeng: 2259,
      Pabuaran: 1655,
      Karangwangkal: 917,
    },
    // Palet warna iOS System Colors untuk 5 Kelurahan Fokus
    kelurahanColors: {
      Bancarkembar: '#34C759',  // iOS Green
      Sumampir: '#007AFF',      // iOS Blue
      Grendeng: '#FF9500',      // iOS Orange
      Karangwangkal: '#AF52DE', // iOS Purple
      Pabuaran: '#FF2D55',      // iOS Pink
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
      'Rumah': {
        color: '#1e7e34',
        icon: './markers/rumah.svg',
        label: 'Rumah / Referensi',
      },
    },
    roadLayers: [
      { key: 'Bancarkembar', prefix: 'JaringanJalanBancarkembar', color: '#34C759' },
      { key: 'Sumampir', prefix: 'JaringanJalanSumampir', color: '#007AFF' },
      { key: 'Grendeng', prefix: 'JaringanJalanGrendeng', color: '#FF9500' },
      { key: 'Karangwangkal', prefix: 'JaringanJalanKarangwangkal', color: '#AF52DE' },
      { key: 'Pabuaran', prefix: 'JaringanJalanPabuaran', color: '#FF2D55' },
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

  // ------------------------------------------------------------------------
  // 2. DATA SOURCES & PRECOMPUTED SUMMARY
  // ------------------------------------------------------------------------
  const kecData = resolveLayerData('BatasKecamatanPurwokertoUtara', 'json_BatasKecamatanPurwokertoUtara_1');
  const kelData = resolveLayerData('Batas5KelurahanPurwokertoUtara', 'json_Batas5KelurahanPurwokertoUtara_2');
  const poiData = resolveLayerData('FasilitasUmum5Kelurahan', 'json_FasilitasUmum5Kelurahan_3');
  const rthData = resolveLayerData('RuangTerbukaHijau5Kelurahan', 'json_RuangTerbukaHijau5Kelurahan_4');

  const roadDatasets = {};
  CONFIG.roadLayers.forEach((item) => {
    roadDatasets[item.key] = resolveLayerData(item.prefix);
  });

  const statsByKelurahan = {};
  if (kelData && Array.isArray(kelData.features)) {
    kelData.features.forEach((f) => {
      const name = f.properties.NAME_4 || 'Tanpa Nama';
      statsByKelurahan[name] = {
        feature: f,
        luasHa: Number(f.properties.Luas_Ha || 0),
        luasKm2: Number(f.properties.Luas_km2 || 0),
        poiCount: 0,
        poiByCategory: {},
        rthCount: 0,
        rthHa: 0,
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
  // 3. INISIALISASI PETA LEAFLET & BASEMAP (DEFAULT: CARTO VOYAGER / JELAJAHI)
  // ------------------------------------------------------------------------
  const map = L.map('map', {
    zoomControl: false,
    preferCanvas: true,
    minZoom: 12,
    maxZoom: 20,
  });

  const canvasRenderer = L.canvas({ padding: 0.5 });

  map.createPane('pane-kecamatan').style.zIndex = 390;
  map.createPane('pane-kelurahan').style.zIndex = 400;
  map.createPane('pane-rth').style.zIndex = 410;
  map.createPane('pane-buildings').style.zIndex = 415;
  map.createPane('pane-roads').style.zIndex = 425;
  map.createPane('pane-poi').style.zIndex = 450;

  const cartoKeyParam = CONFIG.cartoApiKey
    ? '?key=' + encodeURIComponent(CONFIG.cartoApiKey)
    : '';

  const basemaps = {
    explore: L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png' + cartoKeyParam,
      {
        subdomains: 'abcd',
        maxZoom: 20,
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      }
    ),
    osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }),
    satellite: L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        maxZoom: 19,
        attribution: '&copy; Esri World Imagery',
      }
    ),
    dark: L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png' + cartoKeyParam,
      {
        subdomains: 'abcd',
        maxZoom: 20,
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      }
    ),
  };

  let activeBasemapKey = 'explore';
  basemaps.explore.addTo(map);

  // ------------------------------------------------------------------------
  // 4. LAYER OPERASIONAL (DEFAULT ON: HANYA BATAS KECAMATAN & 5 KELURAHAN)
  // ------------------------------------------------------------------------
  const layerState = {
    kecamatan: true,
    kelurahan: true,
    poi: false,
    rth: false,
    roads: {
      Bancarkembar: false,
      Sumampir: false,
      Grendeng: false,
      Karangwangkal: false,
      Pabuaran: false,
    },
    buildings: false,
  };

  let selectedKelurahanName = null;
  const kelurahanLayerByName = {};
  const poiMarkersByName = [];
  const activePoiCategories = new Set(Object.keys(CONFIG.poiCategories));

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
      layer.bindPopup(popupHtml);
    },
  }).addTo(map);

  function getKelurahanBaseStyle(feature) {
    const name = feature.properties.NAME_4;
    const color = CONFIG.kelurahanColors[name] || '#34C759';
    const isSelected = selectedKelurahanName === name;
    const isDark = activeBasemapKey === 'dark';
    return {
      color: isSelected ? (isDark ? '#FFFFFF' : '#1C1C1E') : color,
      weight: isSelected ? 3.2 : 2,
      fillColor: color,
      fillOpacity: isSelected ? 0.34 : 0.16,
    };
  }

  // Layer 2: Batas 5 Kelurahan (DEFAULT ON)
  const kelurahanLayer = L.geoJSON(kelData || { type: 'FeatureCollection', features: [] }, {
    pane: 'pane-kelurahan',
    style: getKelurahanBaseStyle,
    onEachFeature: function (feature, layer) {
      const name = feature.properties.NAME_4 || 'Kelurahan';
      kelurahanLayerByName[name] = layer;

      layer.bindTooltip(escapeHtml(name), {
        permanent: true,
        direction: 'center',
        className: 'kelurahan-label-pill',
      });

      layer.on({
        mouseover: function (e) {
          if (selectedKelurahanName !== name) {
            e.target.setStyle({
              weight: 3,
              fillOpacity: 0.28,
            });
          }
        },
        mouseout: function (e) {
          kelurahanLayer.resetStyle(e.target);
        },
        click: function () {
          focusKelurahan(name);
        },
      });
    },
  }).addTo(map);

  function refreshBoundaryStyles() {
    kecamatanLayer.setStyle(getKecamatanStyle());
    kelurahanLayer.eachLayer((layer) => {
      layer.setStyle(getKelurahanBaseStyle(layer.feature));
    });
  }

  function resetMapExtent() {
    selectedKelurahanName = null;
    refreshBoundaryStyles();
    closeDetailPanel();
    updateKelurahanNavActive();
    const targetLayer = kecamatanLayer.getLayers().length ? kecamatanLayer : kelurahanLayer;
    const bounds = targetLayer.getBounds();
    if (bounds && bounds.isValid()) {
      const desktopOpen = document.body.classList.contains('sidebar-open') && window.innerWidth >= 768;
      const paddingLeft = desktopOpen ? 388 : 36;
      map.flyToBounds(bounds, {
        paddingTopLeft: [paddingLeft, 36],
        paddingBottomRight: [68, 36],
        duration: 0.65,
      });
    }
  }

  (function initBounds() {
    const targetLayer = kecamatanLayer.getLayers().length ? kecamatanLayer : kelurahanLayer;
    const bounds = targetLayer.getBounds();
    if (bounds && bounds.isValid()) {
      const paddingLeft = window.innerWidth >= 768 ? 388 : 24;
      map.fitBounds(bounds, {
        paddingTopLeft: [paddingLeft, 36],
        paddingBottomRight: [68, window.innerWidth >= 768 ? 36 : 190],
      });
    } else {
      map.setView([-7.405, 109.245], 14);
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

      const gmapsUrl =
        'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent(latlng[0] + ',' + latlng[1]);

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
        '<div class="p-3.5 text-xs space-y-2.5 ios-text-primary">' +
        '<div><span class="ios-text-secondary block text-[10px] font-semibold uppercase">Kelurahan</span><strong>' +
        escapeHtml(p.Kelurahan || '-') +
        '</strong></div>' +
        '<div><span class="ios-text-secondary block text-[10px] font-semibold uppercase">Alamat</span><span>' +
        escapeHtml(p.Alamat || 'Kecamatan Purwokerto Utara') +
        '</span></div>' +
        '<a href="' +
        gmapsUrl +
        '" target="_blank" rel="noopener noreferrer" class="ios-popup-cta inline-flex items-center justify-center w-full py-2 px-3 rounded-[10px] bg-[#007AFF] hover:bg-[#0066D6] text-white font-semibold text-[11.5px] transition-colors">Buka di Google Maps</a>' +
        '</div>';

      marker.bindPopup(popupHtml);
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
      if (activePoiCategories.has(kat)) {
        poiLayerGroup.addLayer(m);
      }
    });
  }
  rebuildVisiblePoiMarkers();

  // Layer 4 (Opsional OFF): Ruang Terbuka Hijau
  const rthLayer = L.geoJSON(rthData || { type: 'FeatureCollection', features: [] }, {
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
      layer.bindPopup(html);
    },
  });

  // Layer 5 (Opsional OFF): Jaringan Jalan per Kelurahan
  const roadLayerByKel = {};
  CONFIG.roadLayers.forEach((item) => {
    const ds = roadDatasets[item.key];
    roadLayerByKel[item.key] = L.geoJSON(ds || { type: 'FeatureCollection', features: [] }, {
      pane: 'pane-roads',
      renderer: canvasRenderer,
      style: function (feature) {
        const tipe = ((feature.properties && feature.properties.TipeJalan) || '').toLowerCase();
        const isPrimary = tipe.includes('arteri') || tipe.includes('kolektor') || tipe.includes('utama');
        return {
          color: item.color,
          weight: isPrimary ? 3.2 : 1.8,
          opacity: 0.88,
        };
      },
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
        layer.bindPopup(html);
      },
    });
  });

  // Layer 6 (Opsional OFF + Lazy Load): Bangunan (5 Kelurahan)
  let buildingsLayer = null;
  let buildingsLoading = false;

  function toggleBuildingsLayer(enable) {
    const loadingEl = document.getElementById('building-loading-indicator');
    const toggleEl = document.getElementById('toggle-buildings');

    if (!enable) {
      layerState.buildings = false;
      if (buildingsLayer && map.hasLayer(buildingsLayer)) {
        map.removeLayer(buildingsLayer);
      }
      updateLegend();
      return;
    }

    if (buildingsLayer) {
      layerState.buildings = true;
      buildingsLayer.addTo(map);
      updateLegend();
      return;
    }

    if (buildingsLoading) return;
    buildingsLoading = true;
    loadingEl.classList.remove('hidden');

    const finishBuild = function (dataObj) {
      buildingsLayer = L.geoJSON(dataObj, {
        pane: 'pane-buildings',
        renderer: canvasRenderer,
        style: function () {
          return {
            color: '#c2410c',
            weight: 0.6,
            fillColor: '#FF9500',
            fillOpacity: 0.48,
          };
        },
        onEachFeature: function (feature, layer) {
          const p = feature.properties || {};
          const title = p.name || (p.building && p.building !== 'yes' ? 'Bangunan (' + p.building + ')' : 'Bangunan');
          const html =
            '<div class="bg-[#FF6B00] text-white px-4 py-2.5">' +
            '<div class="text-[10px] font-semibold uppercase tracking-wider opacity-90">Tapak Bangunan</div>' +
            '<div class="text-xs font-bold mt-0.5">' + escapeHtml(title) + '</div>' +
            '</div>' +
            '<div class="p-3 text-xs space-y-1 ios-text-primary">' +
            '<div class="flex justify-between"><span class="ios-text-secondary">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || '-') + '</strong></div>' +
            '<div class="flex justify-between"><span class="ios-text-secondary">Tipe</span><strong>' + escapeHtml(p.building || 'yes') + '</strong></div>' +
            '<div class="flex justify-between"><span class="ios-text-secondary">Luas Tapak</span><strong>' + formatNumberID(p.Luas_m2, 1) + ' m²</strong></div>' +
            '</div>';
          layer.bindPopup(html);
        },
      });
      layerState.buildings = true;
      buildingsLayer.addTo(map);
      buildingsLoading = false;
      loadingEl.classList.add('hidden');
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
        buildingsLoading = false;
        loadingEl.classList.add('hidden');
        toggleEl.checked = false;
        alert('Gagal membaca variabel GeoJSONP pada ' + CONFIG.lazyBuildingsScript);
      }
    };
    script.onerror = function () {
      buildingsLoading = false;
      loadingEl.classList.add('hidden');
      toggleEl.checked = false;
      alert('Gagal memuat file bangunan (' + CONFIG.lazyBuildingsScript + ').');
    };
    document.body.appendChild(script);
  }

  // ------------------------------------------------------------------------
  // 5. STATISTIK, NAVIGASI 5 KELURAHAN, & iOS PLACE CARD
  // ------------------------------------------------------------------------
  function populateStatsCards() {
    const kecProps = (kecData && kecData.features[0] && kecData.features[0].properties) || {};
    const totalHa = Object.values(statsByKelurahan).reduce((acc, s) => acc + s.luasHa, 0);
    const totalKm2 = Object.values(statsByKelurahan).reduce((acc, s) => acc + s.luasKm2, 0);
    const totalPoi = poiData && poiData.features ? poiData.features.length : 0;
    const totalRth = rthData && rthData.features ? rthData.features.length : 0;
    const totalRthHa = rthData && rthData.features
      ? rthData.features.reduce((a, f) => a + Number(f.properties.Luas_Ha || 0), 0)
      : 0;
    const totalRoadSeg = Object.values(statsByKelurahan).reduce((a, s) => a + s.roadSegments, 0);
    const totalRoadKm = Object.values(statsByKelurahan).reduce((a, s) => a + s.roadKm, 0);

    document.getElementById('badge-kdcpum').textContent = kecProps.KDCPUM || '33.02.27';
    document.getElementById('stat-luas-kec').textContent = formatNumberID(kecProps.LUASWH || 9.48, 2) + ' km²';
    document.getElementById('stat-luas-5kel').textContent = formatNumberID(totalHa, 2) + ' Ha';
    document.getElementById('stat-luas-5kel-km').textContent = formatNumberID(totalKm2, 2) + ' km² terpetakan';
    document.getElementById('stat-jml-kel').textContent = Object.keys(statsByKelurahan).length + ' Kelurahan';
    document.getElementById('stat-jml-poi').textContent = formatNumberID(totalPoi, 0) + ' Titik';
    document.getElementById('stat-penduduk').textContent = formatNumberID(CONFIG.pendudukKecamatan, 0) + ' Jiwa';
    document.getElementById('stat-penduduk-sumber').textContent = CONFIG.sumberPenduduk;

    document.getElementById('subtitle-poi-count').textContent = formatNumberID(totalPoi, 0) + ' Titik Fasilitas & POI';
    document.getElementById('subtitle-rth-count').textContent = formatNumberID(totalRth, 0) + ' Poligon (' + formatNumberID(totalRthHa, 2) + ' Ha)';
    document.getElementById('subtitle-roads-count').textContent = formatNumberID(totalRoadSeg, 0) + ' Ruas (' + formatNumberID(totalRoadKm, 2) + ' km)';
  }

  function renderKelurahanNav() {
    const container = document.getElementById('kelurahan-nav-list');
    container.innerHTML = '';

    const sortedNames = Object.keys(statsByKelurahan).sort();
    sortedNames.forEach((name) => {
      const st = statsByKelurahan[name];
      const color = CONFIG.kelurahanColors[name] || '#34C759';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.kelurahan = name;
      btn.className =
        'kel-nav-item ios-row w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left cursor-pointer group';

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
        st.poiCount +
        ' POI &bull; ' +
        formatNumberID(st.roadKm, 1) +
        ' km jalan</div>' +
        '</div>' +
        '</div>' +
        '<div class="flex items-center gap-1.5 shrink-0">' +
        '<span class="text-[11px] font-semibold ios-text-secondary">' +
        formatNumberID(st.luasHa, 1) +
        ' Ha</span>' +
        '<i data-lucide="chevron-right" class="w-3.5 h-3.5 ios-text-tertiary"></i>' +
        '</div>';

      btn.addEventListener('click', function () {
        focusKelurahan(name);
        if (window.innerWidth < 768) {
          document.getElementById('sidebar-panel').classList.remove('mobile-expanded');
        }
      });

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
    }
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

    document.getElementById('detail-luas-ha').textContent = formatNumberID(st.luasHa, 2) + ' Ha';
    document.getElementById('detail-luas-km2').textContent = formatNumberID(st.luasKm2, 2) + ' km²';
    document.getElementById('detail-poi-count').textContent = st.poiCount + ' Titik';
    document.getElementById('detail-rth-count').textContent =
      st.rthCount + ' Area (' + formatNumberID(st.rthHa, 2) + ' Ha)';
    document.getElementById('detail-road-stats').textContent =
      st.roadSegments + ' Ruas (' + formatNumberID(st.roadKm, 2) + ' km)';
    document.getElementById('detail-building-count').textContent =
      formatNumberID(st.buildingCount, 0) + ' Unit';

    const breakdownBox = document.getElementById('detail-poi-breakdown');
    const cats = Object.entries(st.poiByCategory);
    if (cats.length) {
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

    document.getElementById('detail-zoom-btn').onclick = function () {
      zoomToKelurahanLayer(kelName, 16);
    };

    document.getElementById('detail-show-poi-btn').onclick = function () {
      const togglePoi = document.getElementById('toggle-poi');
      if (!togglePoi.checked) {
        togglePoi.checked = true;
        togglePoi.dispatchEvent(new Event('change'));
      }
      zoomToKelurahanLayer(kelName, 16);
    };

    panel.classList.remove('is-hidden');
  }

  function closeDetailPanel() {
    document.getElementById('detail-panel').classList.add('is-hidden');
  }

  function zoomToKelurahanLayer(kelName, maxZ) {
    const target = kelurahanLayerByName[kelName];
    if (!target) return;
    if (!map.hasLayer(kelurahanLayer)) {
      document.getElementById('toggle-kelurahan').checked = true;
      layerState.kelurahan = true;
      kelurahanLayer.addTo(map);
      updateLegend();
    }
    const desktopOpen = document.body.classList.contains('sidebar-open') && window.innerWidth >= 768;
    const paddingLeft = desktopOpen ? 388 : 40;
    const paddingRight = window.innerWidth >= 768 ? 416 : 24;
    map.flyToBounds(target.getBounds(), {
      paddingTopLeft: [paddingLeft, 48],
      paddingBottomRight: [paddingRight, 48],
      maxZoom: maxZ || 16,
      duration: 0.7,
    });
  }

  function focusKelurahan(kelName) {
    selectedKelurahanName = kelName;
    refreshBoundaryStyles();
    updateKelurahanNavActive();
    openDetailPanel(kelName);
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
          ? 'poi-chip inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold transition-all cursor-pointer bg-[#007AFF] text-white shadow-sm'
          : 'poi-chip inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-semibold transition-all cursor-pointer ios-field ios-text-secondary';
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
        'flex items-center justify-between gap-2 px-2 py-1 rounded-lg hover:bg-black/5 cursor-pointer';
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
        updateLegend();
      });

      sublist.appendChild(label);
    });
  }

  function setSingleRoadLayer(kelName, visible) {
    layerState.roads[kelName] = visible;
    const lyr = roadLayerByKel[kelName];
    if (!lyr) return;
    if (visible) {
      lyr.addTo(map);
    } else if (map.hasLayer(lyr)) {
      map.removeLayer(lyr);
    }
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
      blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">5 Kelurahan Fokus</div>');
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

    if (layerState.poi) {
      blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">Fasilitas Umum</div>');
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
      blocks.push(
        '<div class="flex items-center gap-2 pt-1">' +
          '<span class="w-3.5 h-3.5 rounded bg-[#34C759]/45 border border-[#28A745] shrink-0"></span>' +
          '<span class="ios-text-primary font-medium">Ruang Terbuka Hijau</span>' +
          '</div>'
      );
    }

    const activeRoads = Object.entries(layerState.roads).filter(([, on]) => on);
    if (activeRoads.length) {
      blocks.push('<div class="font-semibold text-[10px] uppercase tracking-wider ios-text-tertiary pt-1">Jaringan Jalan</div>');
      activeRoads.forEach(([kel]) => {
        const meta = CONFIG.roadLayers.find((r) => r.key === kel);
        blocks.push(
          '<div class="flex items-center gap-2">' +
            '<span class="w-4 h-0.5 rounded shrink-0" style="background:' +
            (meta ? meta.color : '#FF9500') +
            '"></span>' +
            '<span class="ios-text-primary">Jalan ' +
            escapeHtml(kel) +
            '</span>' +
            '</div>'
        );
      });
    }

    if (layerState.buildings) {
      blocks.push(
        '<div class="flex items-center gap-2 pt-1">' +
          '<span class="w-3.5 h-3.5 rounded bg-[#FF9500]/55 border border-[#c2410c] shrink-0"></span>' +
          '<span class="ios-text-primary font-medium">Tapak Bangunan</span>' +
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
    if (e.target.checked) kelurahanLayer.addTo(map);
    else map.removeLayer(kelurahanLayer);
    updateLegend();
  });

  document.getElementById('toggle-poi').addEventListener('change', function (e) {
    layerState.poi = e.target.checked;
    const filterBox = document.getElementById('poi-filter-box');
    if (e.target.checked) {
      poiLayerGroup.addTo(map);
      filterBox.classList.remove('hidden');
    } else {
      map.removeLayer(poiLayerGroup);
      filterBox.classList.add('hidden');
    }
    updateLegend();
  });

  document.getElementById('toggle-rth').addEventListener('change', function (e) {
    layerState.rth = e.target.checked;
    if (e.target.checked) rthLayer.addTo(map);
    else map.removeLayer(rthLayer);
    updateLegend();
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
    }
    updateLegend();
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

  // ------------------------------------------------------------------------
  // 7. iOS MAP MODE POPOVER, BASEMAP, SHEET, ZOOM, PRESENTASI, & MODAL
  // ------------------------------------------------------------------------
  const basemapPopover = document.getElementById('basemap-popover');
  const btnBasemapPopover = document.getElementById('btn-basemap-popover');

  btnBasemapPopover.addEventListener('click', function (e) {
    e.stopPropagation();
    const isNowHidden = basemapPopover.classList.toggle('is-hidden');
    btnBasemapPopover.setAttribute('aria-expanded', String(!isNowHidden));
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

      // Adaptasi otomatis iOS Dark Vibrancy saat Basemap Gelap dipilih
      document.body.classList.toggle('ios-dark', targetKey === 'dark');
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

  function setSidebarOpen(open) {
    const sidebar = document.getElementById('sidebar-panel');
    sidebar.classList.toggle('is-collapsed', !open);
    document.body.classList.toggle('sidebar-open', open);
  }

  document.getElementById('btn-toggle-sidebar').addEventListener('click', function () {
    setSidebarOpen(false);
  });

  document.getElementById('btn-reopen-sheet').addEventListener('click', function () {
    setSidebarOpen(true);
  });

  document.getElementById('btn-sheet-grabber').addEventListener('click', function () {
    document.getElementById('sidebar-panel').classList.toggle('mobile-expanded');
  });

  document.getElementById('btn-zoom-in').addEventListener('click', () => map.zoomIn());
  document.getElementById('btn-zoom-out').addEventListener('click', () => map.zoomOut());
  document.getElementById('btn-home-extent').addEventListener('click', resetMapExtent);
  document.getElementById('btn-reset-map').addEventListener('click', resetMapExtent);
  document.getElementById('btn-close-detail').addEventListener('click', function () {
    selectedKelurahanName = null;
    refreshBoundaryStyles();
    updateKelurahanNavActive();
    closeDetailPanel();
  });

  document.getElementById('btn-toggle-legend').addEventListener('click', function () {
    const content = document.getElementById('legend-content');
    const chevron = document.getElementById('icon-legend-chevron');
    const isHidden = content.classList.toggle('hidden');
    chevron.classList.toggle('rotate-180', isHidden);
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
    document.getElementById('fullscreen-label').textContent = isFs ? 'Keluar' : 'Presentasi';
  });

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
          '<div class="ios-group p-3">' +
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
          st.poiCount +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          st.rthCount +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          formatNumberID(st.roadKm, 2) +
          '</td>' +
          '<td class="px-3 py-2.5 text-right">' +
          formatNumberID(st.buildingCount, 0) +
          '</td>' +
          '</tr>'
        );
      })
      .join('');

    document.getElementById('modal-total-cakupan').textContent = formatNumberID(totalHa, 2) + ' Ha';
    document.getElementById('modal-luas-kec').textContent = formatNumberID(p.LUASWH || 9.48, 2) + ' km²';
  }

  const profileModal = document.getElementById('profile-modal');
  document.getElementById('btn-open-profile').addEventListener('click', () => {
    closeBasemapPopover();
    profileModal.classList.remove('hidden');
  });
  document.getElementById('btn-close-profile').addEventListener('click', () => {
    profileModal.classList.add('hidden');
  });
  profileModal.addEventListener('click', (e) => {
    if (e.target === profileModal) profileModal.classList.add('hidden');
  });

  // ------------------------------------------------------------------------
  // 8. LIVE SEARCH (NAME_4 KELURAHAN + NAMA FASILITAS UMUM)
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
        if (!togglePoi.checked) {
          togglePoi.checked = true;
          togglePoi.dispatchEvent(new Event('change'));
        }
        if (!activePoiCategories.has(kat)) {
          activePoiCategories.add(kat);
          renderPoiCategoryChips();
          rebuildVisiblePoiMarkers();
          updateLegend();
        }
        map.flyTo(marker.getLatLng(), 17, { duration: 0.7 });
        setTimeout(() => marker.openPopup(), 350);
      },
    });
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
        item.action();
      });

      searchResults.appendChild(btn);
    });
    searchResults.classList.remove('hidden');
  }

  searchInput.addEventListener('input', (e) => renderSearchDropdown(e.target.value));
  searchInput.addEventListener('focus', () => {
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

  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
})();
