/* ==========================================================================
   WebGIS & Profil Wilayah — Kecamatan Purwokerto Utara, Kabupaten Banyumas
   Kompatibel dengan struktur ekspor qgis2web (data/*.js & markers/*.svg)
   ========================================================================== */

(function () {
  'use strict';

  /**
   * ------------------------------------------------------------------------
   * 1. KONFIGURASI UTAMA (MUDAH DIEDIT)
   * ------------------------------------------------------------------------
   * - Ubah `pendudukKecamatan` bila ada pembaruan angka penduduk BPS.
   * - Jika Anda mengekspor ulang dari qgis2web dengan nomor indeks berbeda
   *   (misal: json_Batas5KelurahanPurwokertoUtara_4), fungsi `resolveLayerData`
   *   akan otomatis mencari variabel global yang cocok berdasarkan prefiks.
   */
  const CONFIG = {
    pendudukKecamatan: 50955, // <-- Edit angka jumlah penduduk kecamatan di sini
    sumberPenduduk: 'BPS Kec. Purwokerto Utara',
    lazyBuildingsScript: './data/Bangunan5Kelurahan_10.js',
    // Jumlah bangunan per kelurahan (dipakai di profil sebelum lazy-load selesai)
    buildingCountCache: {
      Bancarkembar: 3075,
      Sumampir: 3280,
      Grendeng: 2259,
      Pabuaran: 1655,
      Karangwangkal: 917,
    },
    kelurahanColors: {
      Bancarkembar: '#059669', // Emerald
      Sumampir: '#0284c7',     // Sky Blue
      Grendeng: '#d97706',     // Amber
      Karangwangkal: '#7c3aed',// Violet
      Pabuaran: '#e11d48',     // Rose
    },
    poiCategories: {
      'Sekolah': {
        color: '#0284c7',
        icon: './markers/sekolah.svg',
        label: 'Sekolah & Kampus',
      },
      'Tempat Ibadah': {
        color: '#059669',
        icon: './markers/masjid.svg',
        label: 'Tempat Ibadah',
      },
      'Fasilitas Kesehatan': {
        color: '#dc2626',
        icon: './markers/kesehatan.svg',
        label: 'Fasilitas Kesehatan',
      },
      'Kantor Pemerintahan': {
        color: '#4f46e5',
        icon: './markers/pemerintahan.svg',
        label: 'Kantor Pemerintahan',
      },
      'Kantor Polisi': {
        color: '#1e293b',
        icon: './markers/polisi.svg',
        label: 'Kantor Polisi',
      },
      'Rumah': {
        color: '#d97706',
        icon: './markers/rumah.svg',
        label: 'Rumah / Referensi',
      },
    },
    roadLayers: [
      { key: 'Bancarkembar', prefix: 'JaringanJalanBancarkembar', color: '#059669' },
      { key: 'Sumampir', prefix: 'JaringanJalanSumampir', color: '#0284c7' },
      { key: 'Grendeng', prefix: 'JaringanJalanGrendeng', color: '#d97706' },
      { key: 'Karangwangkal', prefix: 'JaringanJalanKarangwangkal', color: '#7c3aed' },
      { key: 'Pabuaran', prefix: 'JaringanJalanPabuaran', color: '#e11d48' },
    ],
  };

  /**
   * Mencari objek GeoJSON global hasil ekspor qgis2web meskipun indeks akhir (_1, _2, dst.) berubah.
   */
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

  // Ringkasan statistik per kelurahan dari data tersemat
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
  // 3. INISIALISASI PETA LEAFLET & BASEMAP
  // ------------------------------------------------------------------------
  const map = L.map('map', {
    zoomControl: false,
    preferCanvas: true,
    minZoom: 12,
    maxZoom: 20,
  });

  const canvasRenderer = L.canvas({ padding: 0.5 });

  // Custom pane ordering agar titik POI selalu mudah diklik di atas poligon & jalan
  map.createPane('pane-kecamatan').style.zIndex = 390;
  map.createPane('pane-kelurahan').style.zIndex = 400;
  map.createPane('pane-rth').style.zIndex = 410;
  map.createPane('pane-buildings').style.zIndex = 415;
  map.createPane('pane-roads').style.zIndex = 425;
  map.createPane('pane-poi').style.zIndex = 450;

  const basemaps = {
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
    clean: L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
      {
        maxZoom: 20,
        attribution: '&copy; OpenStreetMap &copy; CARTO',
      }
    ),
    dark: L.tileLayer(
      'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      {
        maxZoom: 20,
        attribution: '&copy; OpenStreetMap &copy; CARTO',
      }
    ),
  };

  let activeBasemapKey = 'osm';
  basemaps.osm.addTo(map);

  // ------------------------------------------------------------------------
  // 4. LAYER OPERASIONAL (DEFAULT ON: KECAMATAN & 5 KELURAHAN SAJA)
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

  // Layer 1: Batas Kecamatan Purwokerto Utara (DEFAULT ON)
  const kecamatanLayer = L.geoJSON(kecData || { type: 'FeatureCollection', features: [] }, {
    pane: 'pane-kecamatan',
    style: function () {
      return {
        color: '#0f172a',
        weight: 3,
        dashArray: '8, 6',
        fillColor: '#10b981',
        fillOpacity: 0.04,
      };
    },
    onEachFeature: function (feature, layer) {
      const p = feature.properties || {};
      const popupHtml =
        '<div class="bg-slate-900 text-white px-4 py-2.5">' +
        '<div class="text-[10px] font-bold uppercase tracking-wider text-emerald-300">Batas Administrasi Kecamatan</div>' +
        '<div class="text-sm font-extrabold">' + escapeHtml(p.NAMOBJ || p.WADMKC || 'Purwokerto Utara') + '</div>' +
        '</div>' +
        '<div class="p-3.5 text-xs space-y-1.5 bg-white text-slate-700">' +
        '<div class="flex justify-between"><span class="text-slate-500">Kode Kec.</span><strong>' + escapeHtml(p.KDCPUM || '33.02.27') + '</strong></div>' +
        '<div class="flex justify-between"><span class="text-slate-500">Kabupaten</span><strong>' + escapeHtml(p.WADMKK || 'Banyumas') + '</strong></div>' +
        '<div class="flex justify-between"><span class="text-slate-500">Provinsi</span><strong>' + escapeHtml(p.WADMPR || 'Jawa Tengah') + '</strong></div>' +
        '<div class="flex justify-between"><span class="text-slate-500">Luas Wilayah</span><strong>' + formatNumberID(p.LUASWH, 2) + ' km²</strong></div>' +
        '</div>';
      layer.bindPopup(popupHtml);
    },
  }).addTo(map);

  function getKelurahanBaseStyle(feature) {
    const name = feature.properties.NAME_4;
    const color = CONFIG.kelurahanColors[name] || '#059669';
    const isSelected = selectedKelurahanName === name;
    return {
      color: isSelected ? '#0f172a' : color,
      weight: isSelected ? 3.5 : 2,
      fillColor: color,
      fillOpacity: isSelected ? 0.34 : 0.17,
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

  function refreshKelurahanStyles() {
    kelurahanLayer.eachLayer((layer) => {
      layer.setStyle(getKelurahanBaseStyle(layer.feature));
    });
  }

  // Initial Map Extent: Fit Kecamatan + 5 Kelurahan nicely
  function resetMapExtent() {
    selectedKelurahanName = null;
    refreshKelurahanStyles();
    closeDetailPanel();
    updateKelurahanNavActive();
    const targetLayer = kecamatanLayer.getLayers().length ? kecamatanLayer : kelurahanLayer;
    const bounds = targetLayer.getBounds();
    if (bounds && bounds.isValid()) {
      const paddingLeft = document.body.classList.contains('sidebar-open') && window.innerWidth >= 768 ? 375 : 30;
      map.flyToBounds(bounds, {
        paddingTopLeft: [paddingLeft, 85],
        paddingBottomRight: [35, 35],
        duration: 0.7,
      });
    }
  }

  // Set initial view immediately without long initial animation
  (function initBounds() {
    const targetLayer = kecamatanLayer.getLayers().length ? kecamatanLayer : kelurahanLayer;
    const bounds = targetLayer.getBounds();
    if (bounds && bounds.isValid()) {
      const paddingLeft = window.innerWidth >= 768 ? 375 : 24;
      map.fitBounds(bounds, {
        paddingTopLeft: [paddingLeft, 80],
        paddingBottomRight: [30, 30],
      });
    } else {
      map.setView([-7.405, 109.245], 14);
    }
  })();

  // Layer 3 (Opsional OFF): Fasilitas Umum (5 Kelurahan)
  const poiLayerGroup = L.layerGroup();

  function createPoiIcon(kategori) {
    const meta = CONFIG.poiCategories[kategori] || {
      color: '#059669',
      icon: './markers/pemerintahan.svg',
    };
    const html =
      '<div class="poi-marker-circle" style="background-color:' +
      meta.color +
      ';">' +
      '<img src="' +
      meta.icon +
      '" alt="' +
      escapeHtml(kategori) +
      '" class="poi-marker-img" />' +
      '</div>';

    return L.divIcon({
      className: 'poi-marker-wrap',
      html: html,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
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
      const meta = CONFIG.poiCategories[kategori] || { color: '#059669', label: kategori };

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
        '" class="text-white px-4 py-2.5">' +
        '<div class="text-[10px] font-bold uppercase tracking-wider opacity-90">' +
        escapeHtml(kategori) +
        (p.Tipe ? ' &bull; ' + escapeHtml(p.Tipe) : '') +
        '</div>' +
        '<div class="text-sm font-extrabold leading-snug mt-0.5">' +
        escapeHtml(p.Nama || 'Tanpa Nama') +
        '</div>' +
        '</div>' +
        '<div class="p-3.5 text-xs bg-white text-slate-700 space-y-2">' +
        '<div><span class="text-slate-400 block text-[10px] font-semibold">Kelurahan</span><strong>' +
        escapeHtml(p.Kelurahan || '-') +
        '</strong></div>' +
        '<div><span class="text-slate-400 block text-[10px] font-semibold">Alamat</span><span>' +
        escapeHtml(p.Alamat || 'Kecamatan Purwokerto Utara') +
        '</span></div>' +
        '<a href="' +
        gmapsUrl +
        '" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center w-full py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-emerald-700 text-white font-semibold text-[11px] transition-colors">Buka di Google Maps</a>' +
        '</div>';

      marker.bindPopup(popupHtml);
      marker.bindTooltip(escapeHtml(p.Nama || 'POI'), {
        direction: 'top',
        offset: [0, -12],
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

  // Layer 4 (Opsional OFF): Ruang Terbuka Hijau (5 Kelurahan)
  const rthLayer = L.geoJSON(rthData || { type: 'FeatureCollection', features: [] }, {
    pane: 'pane-rth',
    renderer: canvasRenderer,
    style: function () {
      return {
        color: '#3f6212',
        weight: 1,
        fillColor: '#84cc16',
        fillOpacity: 0.45,
      };
    },
    onEachFeature: function (feature, layer) {
      const p = feature.properties || {};
      const html =
        '<div class="bg-lime-700 text-white px-4 py-2.5">' +
        '<div class="text-[10px] font-bold uppercase tracking-wider text-lime-200">Ruang Terbuka Hijau</div>' +
        '<div class="text-sm font-extrabold mt-0.5">' +
        escapeHtml(p.Nama || p.Kategori || 'Area Hijau') +
        '</div>' +
        '</div>' +
        '<div class="p-3.5 text-xs bg-white text-slate-700 space-y-1.5">' +
        '<div class="flex justify-between"><span class="text-slate-500">Kategori</span><strong>' + escapeHtml(p.Kategori || '-') + '</strong></div>' +
        '<div class="flex justify-between"><span class="text-slate-500">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || '-') + '</strong></div>' +
        '<div class="flex justify-between"><span class="text-slate-500">Luas</span><strong>' + formatNumberID(p.Luas_m2, 1) + ' m² (' + formatNumberID(p.Luas_Ha, 3) + ' Ha)</strong></div>' +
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
          opacity: 0.85,
        };
      },
      onEachFeature: function (feature, layer) {
        const p = feature.properties || {};
        const html =
          '<div class="bg-slate-800 text-white px-4 py-2.5">' +
          '<div class="text-[10px] font-bold uppercase tracking-wider text-amber-300">Jaringan Jalan</div>' +
          '<div class="text-sm font-extrabold mt-0.5">' +
          escapeHtml(p.NamaJalan || 'Ruas Jalan Lingkungan') +
          '</div>' +
          '</div>' +
          '<div class="p-3.5 text-xs bg-white text-slate-700 space-y-1.5">' +
          '<div class="flex justify-between"><span class="text-slate-500">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || item.key) + '</strong></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Tipe Jalan</span><strong>' + escapeHtml(p.TipeJalan || '-') + '</strong></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Lebar</span><strong>' + (p.LebarJalan ? escapeHtml(p.LebarJalan) + ' m' : '-') + '</strong></div>' +
          '<div class="flex justify-between"><span class="text-slate-500">Panjang</span><strong>' + formatNumberID(p.Panjang_m, 1) + ' m</strong></div>' +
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
            fillColor: '#fb923c',
            fillOpacity: 0.55,
          };
        },
        onEachFeature: function (feature, layer) {
          const p = feature.properties || {};
          const title = p.name || (p.building && p.building !== 'yes' ? 'Bangunan (' + p.building + ')' : 'Bangunan');
          const html =
            '<div class="bg-orange-700 text-white px-4 py-2">' +
            '<div class="text-[10px] font-bold uppercase tracking-wider text-orange-200">Tapak Bangunan</div>' +
            '<div class="text-xs font-extrabold mt-0.5">' + escapeHtml(title) + '</div>' +
            '</div>' +
            '<div class="p-3 text-xs bg-white text-slate-700 space-y-1">' +
            '<div class="flex justify-between"><span class="text-slate-500">Kelurahan</span><strong>' + escapeHtml(p.Kelurahan || '-') + '</strong></div>' +
            '<div class="flex justify-between"><span class="text-slate-500">Tipe</span><strong>' + escapeHtml(p.building || 'yes') + '</strong></div>' +
            '<div class="flex justify-between"><span class="text-slate-500">Luas Tapak</span><strong>' + formatNumberID(p.Luas_m2, 1) + ' m²</strong></div>' +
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
  // 5. PANEL NAVIGASI KELURAHAN, DETAIL PANEL, & POPULATE STATISTIK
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
    document.getElementById('stat-jml-kel').textContent = Object.keys(statsByKelurahan).length + ' Wilayah';
    document.getElementById('stat-jml-poi').textContent = formatNumberID(totalPoi, 0) + ' Titik';
    document.getElementById('stat-penduduk').textContent = formatNumberID(CONFIG.pendudukKecamatan, 0) + ' Jiwa';
    document.getElementById('stat-penduduk-sumber').textContent = CONFIG.sumberPenduduk;

    document.getElementById('subtitle-poi-count').textContent = formatNumberID(totalPoi, 0) + ' Titik Fasilitas & Referensi';
    document.getElementById('subtitle-rth-count').textContent = formatNumberID(totalRth, 0) + ' Poligon (' + formatNumberID(totalRthHa, 2) + ' Ha)';
    document.getElementById('subtitle-roads-count').textContent = formatNumberID(totalRoadSeg, 0) + ' Ruas (' + formatNumberID(totalRoadKm, 2) + ' km)';
  }

  function renderKelurahanNav() {
    const container = document.getElementById('kelurahan-nav-list');
    container.innerHTML = '';

    const sortedNames = Object.keys(statsByKelurahan).sort();
    sortedNames.forEach((name) => {
      const st = statsByKelurahan[name];
      const color = CONFIG.kelurahanColors[name] || '#059669';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.kelurahan = name;
      btn.className =
        'kel-nav-item w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/85 hover:bg-emerald-50/90 border border-slate-200/80 text-left transition-all cursor-pointer group';

      btn.innerHTML =
        '<div class="flex items-center gap-2.5 min-w-0">' +
        '<span class="w-3 h-3 rounded-full shrink-0 shadow-sm" style="background:' +
        color +
        '"></span>' +
        '<div class="min-w-0">' +
        '<div class="text-xs font-bold text-slate-800 group-hover:text-emerald-800 truncate">' +
        escapeHtml(name) +
        '</div>' +
        '<div class="text-[10px] text-slate-400">' +
        st.poiCount +
        ' Fasum/POI &bull; ' +
        formatNumberID(st.roadKm, 1) +
        ' km jalan</div>' +
        '</div>' +
        '</div>' +
        '<span class="text-[11px] font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-lg shrink-0">' +
        formatNumberID(st.luasHa, 1) +
        ' Ha</span>';

      btn.addEventListener('click', function () {
        focusKelurahan(name);
        if (window.innerWidth < 768) {
          setSidebarOpen(false);
        }
      });

      container.appendChild(btn);
    });
  }

  function updateKelurahanNavActive() {
    document.querySelectorAll('.kel-nav-item').forEach((btn) => {
      const isMatch = btn.dataset.kelurahan === selectedKelurahanName;
      btn.classList.toggle('ring-2', isMatch);
      btn.classList.toggle('ring-emerald-600', isMatch);
      btn.classList.toggle('bg-emerald-50', isMatch);
    });
  }

  function openDetailPanel(kelName) {
    const st = statsByKelurahan[kelName];
    if (!st) return;

    const props = st.feature.properties || {};
    const panel = document.getElementById('detail-panel');
    document.getElementById('detail-title').textContent = 'Kelurahan ' + kelName;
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
        '<div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rincian Fasilitas di ' +
        escapeHtml(kelName) +
        '</div>' +
        '<div class="flex flex-wrap gap-1.5">' +
        cats
          .map(([k, count]) => {
            const meta = CONFIG.poiCategories[k] || { color: '#059669' };
            return (
              '<span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10.5px] font-semibold text-slate-700">' +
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
      zoomToKelurahanLayer(kelName, 15.5);
    };

    document.getElementById('detail-show-poi-btn').onclick = function () {
      const togglePoi = document.getElementById('toggle-poi');
      if (!togglePoi.checked) {
        togglePoi.checked = true;
        togglePoi.dispatchEvent(new Event('change'));
      }
      zoomToKelurahanLayer(kelName, 15.5);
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
    const paddingLeft = document.body.classList.contains('sidebar-open') && window.innerWidth >= 768 ? 375 : 40;
    const paddingRight = window.innerWidth >= 768 ? 360 : 40;
    map.flyToBounds(target.getBounds(), {
      paddingTopLeft: [paddingLeft, 90],
      paddingBottomRight: [paddingRight, 50],
      maxZoom: maxZ || 16,
      duration: 0.75,
    });
  }

  function focusKelurahan(kelName) {
    selectedKelurahanName = kelName;
    refreshKelurahanStyles();
    updateKelurahanNavActive();
    zoomToKelurahanLayer(kelName, 16);
    openDetailPanel(kelName);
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
      btn.className =
        'poi-chip inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer bg-slate-900 text-white border-slate-900';
      btn.innerHTML =
        '<span class="w-2 h-2 rounded-full" style="background:' +
        meta.color +
        '"></span>' +
        escapeHtml(kat);

      btn.addEventListener('click', function () {
        if (activePoiCategories.has(kat)) {
          activePoiCategories.delete(kat);
          btn.className =
            'poi-chip inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer bg-white text-slate-600 border-slate-200';
        } else {
          activePoiCategories.add(kat);
          btn.className =
            'poi-chip inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer bg-slate-900 text-white border-slate-900';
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
        'flex items-center justify-between gap-2 px-2 py-1 rounded-lg hover:bg-white cursor-pointer';
      label.innerHTML =
        '<span class="flex items-center gap-2 text-[11px] font-semibold text-slate-700">' +
        '<span class="w-3 h-0.5 rounded" style="background:' +
        item.color +
        '"></span>' +
        escapeHtml(item.key) +
        ' <span class="text-[10px] text-slate-400">(' +
        formatNumberID(st.roadKm, 1) +
        ' km)</span>' +
        '</span>' +
        '<input type="checkbox" class="road-sub-toggle accent-emerald-600 cursor-pointer" data-kel="' +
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

    if (layerState.kecamatan) {
      blocks.push(
        '<div class="flex items-center gap-2">' +
          '<span class="w-4 h-3 border-2 border-dashed border-slate-900 rounded-sm shrink-0"></span>' +
          '<span class="font-semibold text-slate-700">Batas Kec. Purwokerto Utara</span>' +
          '</div>'
      );
    }

    if (layerState.kelurahan) {
      blocks.push('<div class="font-bold text-[10px] uppercase tracking-wider text-slate-400 pt-1">5 Kelurahan Fokus</div>');
      Object.entries(CONFIG.kelurahanColors).forEach(([name, col]) => {
        blocks.push(
          '<div class="flex items-center gap-2">' +
            '<span class="w-3.5 h-3.5 rounded shrink-0 border" style="background:' +
            col +
            '33;border-color:' +
            col +
            '"></span>' +
            '<span class="text-slate-700 font-medium">' +
            escapeHtml(name) +
            '</span>' +
            '</div>'
        );
      });
    }

    if (layerState.poi) {
      blocks.push('<div class="font-bold text-[10px] uppercase tracking-wider text-slate-400 pt-1">Fasilitas Umum</div>');
      Object.entries(CONFIG.poiCategories).forEach(([kat, meta]) => {
        if (!activePoiCategories.has(kat)) return;
        blocks.push(
          '<div class="flex items-center gap-2">' +
            '<span class="w-4 h-4 rounded-full flex items-center justify-center shrink-0" style="background:' +
            meta.color +
            '">' +
            '<img src="' +
            meta.icon +
            '" class="w-2.5 h-2.5" style="filter:brightness(0) invert(1)" alt="" />' +
            '</span>' +
            '<span class="text-slate-700">' +
            escapeHtml(kat) +
            '</span>' +
            '</div>'
        );
      });
    }

    if (layerState.rth) {
      blocks.push(
        '<div class="flex items-center gap-2 pt-1">' +
          '<span class="w-3.5 h-3.5 rounded bg-lime-500/45 border border-lime-800 shrink-0"></span>' +
          '<span class="text-slate-700 font-medium">Ruang Terbuka Hijau</span>' +
          '</div>'
      );
    }

    const activeRoads = Object.entries(layerState.roads).filter(([, on]) => on);
    if (activeRoads.length) {
      blocks.push('<div class="font-bold text-[10px] uppercase tracking-wider text-slate-400 pt-1">Jaringan Jalan</div>');
      activeRoads.forEach(([kel]) => {
        const meta = CONFIG.roadLayers.find((r) => r.key === kel);
        blocks.push(
          '<div class="flex items-center gap-2">' +
            '<span class="w-4 h-0.5 rounded shrink-0" style="background:' +
            (meta ? meta.color : '#d97706') +
            '"></span>' +
            '<span class="text-slate-700">Jalan ' +
            escapeHtml(kel) +
            '</span>' +
            '</div>'
        );
      });
    }

    if (layerState.buildings) {
      blocks.push(
        '<div class="flex items-center gap-2 pt-1">' +
          '<span class="w-3.5 h-3.5 rounded bg-orange-400/60 border border-orange-700 shrink-0"></span>' +
          '<span class="text-slate-700 font-medium">Tapak Bangunan</span>' +
          '</div>'
      );
    }

    if (!blocks.length) {
      blocks.push('<div class="text-slate-400 italic">Tidak ada layer aktif.</div>');
    }

    container.innerHTML = blocks.join('');
  }

  // Wire Layer Toggle Events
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
  // 7. BASEMAP SWITCHER & KONTROL ZOOM / SIDEBAR / PRESENTASI / MODAL
  // ------------------------------------------------------------------------
  document.querySelectorAll('.basemap-btn').forEach((btn) => {
    btn.addEventListener('click', function () {
      const targetKey = btn.dataset.basemap;
      if (!basemaps[targetKey] || targetKey === activeBasemapKey) return;

      map.removeLayer(basemaps[activeBasemapKey]);
      basemaps[targetKey].addTo(map);
      activeBasemapKey = targetKey;

      document.querySelectorAll('.basemap-btn').forEach((b) => {
        const active = b.dataset.basemap === targetKey;
        b.className = active
          ? 'basemap-btn active flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-[11px] font-bold transition-all cursor-pointer bg-slate-900 text-white border-slate-900 shadow-sm'
          : 'basemap-btn flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-[11px] font-bold transition-all cursor-pointer bg-white/90 text-slate-700 border-slate-200 hover:border-emerald-400';
      });
    });
  });

  function setSidebarOpen(open) {
    const sidebar = document.getElementById('sidebar-panel');
    sidebar.classList.toggle('is-collapsed', !open);
    document.body.classList.toggle('sidebar-open', open);
  }

  // On small mobile screens, collapse sidebar initially so map is clearly visible
  if (window.innerWidth < 768) {
    setSidebarOpen(false);
  }

  document.getElementById('btn-toggle-sidebar').addEventListener('click', function () {
    const isOpen = document.body.classList.contains('sidebar-open');
    setSidebarOpen(!isOpen);
  });

  document.getElementById('btn-zoom-in').addEventListener('click', () => map.zoomIn());
  document.getElementById('btn-zoom-out').addEventListener('click', () => map.zoomOut());
  document.getElementById('btn-home-extent').addEventListener('click', resetMapExtent);
  document.getElementById('btn-reset-map').addEventListener('click', resetMapExtent);
  document.getElementById('btn-close-detail').addEventListener('click', function () {
    selectedKelurahanName = null;
    refreshKelurahanStyles();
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
          '<div class="bg-slate-50 border border-slate-200 rounded-xl p-2.5">' +
          '<div class="text-[10px] font-semibold text-slate-400">' +
          escapeHtml(m.label) +
          '</div>' +
          '<div class="text-xs font-extrabold text-slate-900 mt-0.5">' +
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
        const col = CONFIG.kelurahanColors[kel] || '#059669';
        return (
          '<tr class="hover:bg-emerald-50/40">' +
          '<td class="px-3 py-2 font-bold text-slate-800 flex items-center gap-2">' +
          '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' +
          col +
          '"></span>' +
          escapeHtml(kel) +
          '</td>' +
          '<td class="px-3 py-2 text-right font-semibold">' +
          formatNumberID(st.luasHa, 2) +
          '</td>' +
          '<td class="px-3 py-2 text-right">' +
          st.poiCount +
          '</td>' +
          '<td class="px-3 py-2 text-right">' +
          st.rthCount +
          '</td>' +
          '<td class="px-3 py-2 text-right">' +
          formatNumberID(st.roadKm, 2) +
          '</td>' +
          '<td class="px-3 py-2 text-right">' +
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
      color: CONFIG.kelurahanColors[kel] || '#059669',
      action: function () {
        focusKelurahan(kel);
      },
    });
  });

  poiMarkersByName.forEach((marker) => {
    const p = marker.featureProps || {};
    const kat = p.Kategori || 'Fasilitas';
    const meta = CONFIG.poiCategories[kat] || { color: '#059669' };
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
        '<div class="px-3.5 py-3 text-xs text-slate-400">Tidak ditemukan hasil untuk "' +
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
        'w-full px-3.5 py-2.5 text-left hover:bg-emerald-50/80 flex items-center gap-2.5 transition-colors cursor-pointer';
      btn.innerHTML =
        '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:' +
        item.color +
        '"></span>' +
        '<div class="min-w-0">' +
        '<div class="text-xs font-bold text-slate-800 truncate">' +
        escapeHtml(item.title) +
        '</div>' +
        '<div class="text-[10px] text-slate-500 truncate">' +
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
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#map-quick-controls')) {
      searchResults.classList.add('hidden');
    }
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
