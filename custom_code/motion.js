/* ==========================================================================
   Antigravity Motion Layer — WebGIS Kecamatan Purwokerto Utara
   GSAP 3.12.5 + ScrollTrigger + 3D Card Tilt + Reduced-Motion Guard
   ========================================================================== */

(function () {
  'use strict';

  const CONFIG = {
    entranceSelector: '.ag-entrance',
    tiltCardSelector: '.ag-tilt-card',
    kpiSelectors: [
      '#stat-luas-kec',
      '#stat-luas-5kel',
      '#stat-jml-poi',
      '#stat-penduduk',
    ],
    sidebarScrollerSelector: '#sidebar-scroll',
    modalScrollerSelector: '#profile-modal-scroll',
    detailPanelSelector: '#detail-panel',
    popoverSelector: '#basemap-popover',
    modalSelector: '#profile-modal',
    entranceDuration: 0.38,
    entranceStagger: 0.1,
    entranceMaxTotal: 1.2,
    countUpDuration: 0.9,
    panelDuration: 0.22,
    tiltMaxDeg: 6,
    tiltPerspectivePx: 900,
    tiltMinWidth: 768,
  };

  const reducedMotionQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;

  const hoverFineQuery =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: hover) and (pointer: fine)')
      : null;

  const state = {
    booted: false,
    countedUp: false,
    kpiOriginals: new Map(),
    kpiTweens: [],
    entranceTween: null,
    panelTweens: new WeakMap(),
    sidebarTriggers: [],
    modalTriggers: [],
    tiltRafIds: new WeakMap(),
    tiltExitTweens: new WeakMap(),
    scrollPluginRegistered: false,
  };

  function getGsap() {
    return typeof window.gsap !== 'undefined' ? window.gsap : null;
  }

  function getScrollTrigger() {
    return typeof window.ScrollTrigger !== 'undefined' ? window.ScrollTrigger : null;
  }

  function ensureScrollTriggerPlugin() {
    if (state.scrollPluginRegistered) return true;
    const gsap = getGsap();
    const ST = getScrollTrigger();
    if (gsap && ST && typeof gsap.registerPlugin === 'function') {
      gsap.registerPlugin(ST);
      state.scrollPluginRegistered = true;
      return true;
    }
    return false;
  }

  function isReducedMotion() {
    return Boolean(reducedMotionQuery && reducedMotionQuery.matches);
  }

  function isTiltAllowed() {
    if (isReducedMotion()) return false;
    if (window.innerWidth < CONFIG.tiltMinWidth) return false;
    return Boolean(hoverFineQuery && hoverFineQuery.matches);
  }

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  // ------------------------------------------------------------------------
  // 1. PREFERS-REDUCED-MOTION GUARD & STATIC STATE RECOVERY
  // ------------------------------------------------------------------------
  function captureOriginalKpis() {
    CONFIG.kpiSelectors.forEach((selector) => {
      const el = document.querySelector(selector);
      if (el && !state.kpiOriginals.has(el)) {
        state.kpiOriginals.set(el, el.textContent);
      }
    });
  }

  function restoreOriginalKpis() {
    state.kpiTweens.forEach((tween) => {
      if (tween && typeof tween.kill === 'function') tween.kill();
    });
    state.kpiTweens = [];

    state.kpiOriginals.forEach((originalText, el) => {
      if (el && el.isConnected) {
        el.textContent = originalText;
      }
    });
  }

  function killScrollTriggerList(list) {
    while (list.length) {
      const st = list.pop();
      if (st && typeof st.kill === 'function') st.kill();
    }
  }

  function clearInlinePanelMotion(el) {
    if (!el) return;
    const gsap = getGsap();
    if (gsap) gsap.killTweensOf(el);
    el.style.transition = '';
    el.style.transform = '';
    el.style.opacity = '';
    el.style.willChange = 'auto';
  }

  function resetTiltCard(card, immediate) {
    if (!card) return;
    const pendingRaf = state.tiltRafIds.get(card);
    if (pendingRaf) {
      cancelAnimationFrame(pendingRaf);
      state.tiltRafIds.delete(card);
    }

    const activeExit = state.tiltExitTweens.get(card);
    if (activeExit && typeof activeExit.kill === 'function') {
      activeExit.kill();
      state.tiltExitTweens.delete(card);
    }

    const gsap = getGsap();
    if (immediate || !gsap || isReducedMotion()) {
      if (gsap) gsap.killTweensOf(card);
      card.style.transform = isReducedMotion() ? 'none' : '';
      card.style.willChange = 'auto';
      return;
    }

    const tween = gsap.to(card, {
      transform:
        'perspective(' + CONFIG.tiltPerspectivePx + 'px) rotateX(0deg) rotateY(0deg)',
      duration: 0.22,
      ease: 'power2.out',
      overwrite: 'auto',
      onComplete: function () {
        card.style.transform = '';
        card.style.willChange = 'auto';
        state.tiltExitTweens.delete(card);
      },
      onInterrupt: function () {
        card.style.willChange = 'auto';
        state.tiltExitTweens.delete(card);
      },
    });
    state.tiltExitTweens.set(card, tween);
  }

  function resetAllTiltCards(immediate) {
    document.querySelectorAll(CONFIG.tiltCardSelector).forEach((card) => {
      resetTiltCard(card, immediate);
    });
  }

  function applyStaticFinalState() {
    const gsap = getGsap();

    if (state.entranceTween && typeof state.entranceTween.kill === 'function') {
      state.entranceTween.kill();
      state.entranceTween = null;
    }

    killScrollTriggerList(state.sidebarTriggers);
    killScrollTriggerList(state.modalTriggers);
    restoreOriginalKpis();
    resetAllTiltCards(true);

    document.querySelectorAll(CONFIG.entranceSelector).forEach((el) => {
      if (gsap) gsap.killTweensOf(el);
      el.style.opacity = '1';
      el.style.transform = 'none';
      el.style.willChange = 'auto';
    });

    document.querySelectorAll(CONFIG.tiltCardSelector).forEach((card) => {
      if (gsap) gsap.killTweensOf(card);
      card.style.opacity = '1';
      card.style.transform = 'none';
      card.style.willChange = 'auto';
    });

    clearInlinePanelMotion(document.querySelector(CONFIG.detailPanelSelector));
    clearInlinePanelMotion(document.querySelector(CONFIG.popoverSelector));
    const modal = document.querySelector(CONFIG.modalSelector);
    clearInlinePanelMotion(modal);
    if (modal) {
      clearInlinePanelMotion(modal.querySelector(':scope > div'));
    }
  }

  function handleReducedMotionChange() {
    if (isReducedMotion()) {
      applyStaticFinalState();
    } else {
      document.querySelectorAll(CONFIG.entranceSelector).forEach((el) => {
        el.style.opacity = '';
        el.style.transform = '';
        el.style.willChange = 'auto';
      });
      document.querySelectorAll(CONFIG.tiltCardSelector).forEach((card) => {
        card.style.transform = '';
        card.style.willChange = 'auto';
      });
      initSidebarScrollTriggers();
    }
  }

  // ------------------------------------------------------------------------
  // 2. STAGGERED ENTRANCE (MAX TOTAL <= 1.2s)
  // ------------------------------------------------------------------------
  function runStaggeredEntrance(onDone) {
    const els = Array.from(document.querySelectorAll(CONFIG.entranceSelector));
    const gsap = getGsap();

    if (!els.length || !gsap || isReducedMotion()) {
      els.forEach((el) => {
        el.style.opacity = '1';
        el.style.transform = 'none';
        el.style.willChange = 'auto';
      });
      if (typeof onDone === 'function') onDone();
      return;
    }

    const count = els.length;
    const duration = CONFIG.entranceDuration;
    const stagger =
      count <= 1
        ? 0
        : Math.min(
            CONFIG.entranceStagger,
            Math.max(0.02, (CONFIG.entranceMaxTotal - duration) / (count - 1))
          );

    state.entranceTween = gsap.fromTo(
      els,
      {
        y: 16,
        opacity: 0,
        willChange: 'transform, opacity',
      },
      {
        y: 0,
        opacity: 1,
        duration: duration,
        stagger: stagger,
        ease: 'power2.out',
        clearProps: 'transform,willChange',
        onComplete: function () {
          state.entranceTween = null;
          if (typeof onDone === 'function') onDone();
        },
        onInterrupt: function () {
          state.entranceTween = null;
        },
      }
    );
  }

  // ------------------------------------------------------------------------
  // 3. COUNT-UP KPI SEKALI SAAT DIMUAT (PRESISI ANGKA INDONESIA)
  // ------------------------------------------------------------------------
  function formatNumberID(num, decimals) {
    const fixed = Number(num).toFixed(decimals);
    const parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return decimals > 0 ? parts[0] + ',' + parts[1] : parts[0];
  }

  function parseIndonesianMetric(rawText) {
    const trimmed = String(rawText || '').trim();
    const match = trimmed.match(/^(\d+(?:\.\d{3})*(?:,\d+)?|\d+(?:,\d+)?)([\s\S]*)$/);
    if (!match) return null;

    const numberPart = match[1];
    const suffix = match[2] || '';
    const commaIdx = numberPart.indexOf(',');
    const decimals = commaIdx >= 0 ? numberPart.length - commaIdx - 1 : 0;
    const targetValue = parseFloat(numberPart.replace(/\./g, '').replace(',', '.'));

    if (!Number.isFinite(targetValue)) return null;
    return {
      targetValue: targetValue,
      decimals: decimals,
      suffix: suffix,
      exactOriginal: rawText,
    };
  }

  function runKpiCountUpOnce() {
    if (state.countedUp) return;
    captureOriginalKpis();
    state.countedUp = true;

    const gsap = getGsap();
    if (!gsap || isReducedMotion()) {
      restoreOriginalKpis();
      return;
    }

    state.kpiOriginals.forEach((rawText, el) => {
      const parsed = parseIndonesianMetric(rawText);
      if (!parsed) {
        el.textContent = rawText;
        return;
      }

      const proxy = { value: 0 };
      el.textContent = formatNumberID(0, parsed.decimals) + parsed.suffix;

      const tween = gsap.to(proxy, {
        value: parsed.targetValue,
        duration: CONFIG.countUpDuration,
        ease: 'power2.out',
        onUpdate: function () {
          if (isReducedMotion()) return;
          el.textContent = formatNumberID(proxy.value, parsed.decimals) + parsed.suffix;
        },
        onComplete: function () {
          el.textContent = parsed.exactOriginal;
        },
      });
      state.kpiTweens.push(tween);
    });
  }

  // ------------------------------------------------------------------------
  // 4. TILT 3D HALUS KARTU RINGKASAN (.ag-tilt-card)
  // ------------------------------------------------------------------------
  function bindTiltCards() {
    const cards = document.querySelectorAll(CONFIG.tiltCardSelector);
    cards.forEach((card) => {
      if (card.dataset.agTiltBound === '1') return;
      card.dataset.agTiltBound = '1';

      card.addEventListener('pointerenter', function () {
        if (!isTiltAllowed()) return;
        const activeExit = state.tiltExitTweens.get(card);
        if (activeExit && typeof activeExit.kill === 'function') {
          activeExit.kill();
          state.tiltExitTweens.delete(card);
        }
        card.style.willChange = 'transform';
      });

      card.addEventListener('pointermove', function (e) {
        if (!isTiltAllowed()) {
          if (card.style.transform && card.style.transform !== 'none') {
            resetTiltCard(card, true);
          }
          return;
        }

        const clientX = e.clientX;
        const clientY = e.clientY;
        const existingRaf = state.tiltRafIds.get(card);
        if (existingRaf) cancelAnimationFrame(existingRaf);

        const rafId = requestAnimationFrame(function () {
          state.tiltRafIds.delete(card);
          if (!isTiltAllowed()) return;
          const rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;

          const nx = clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
          const ny = clamp(((clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
          const rotateX = clamp(-ny * CONFIG.tiltMaxDeg, -CONFIG.tiltMaxDeg, CONFIG.tiltMaxDeg);
          const rotateY = clamp(nx * CONFIG.tiltMaxDeg, -CONFIG.tiltMaxDeg, CONFIG.tiltMaxDeg);

          card.style.willChange = 'transform';
          card.style.transform =
            'perspective(' +
            CONFIG.tiltPerspectivePx +
            'px) rotateX(' +
            rotateX.toFixed(2) +
            'deg) rotateY(' +
            rotateY.toFixed(2) +
            'deg)';
        });

        state.tiltRafIds.set(card, rafId);
      });

      card.addEventListener('pointerleave', function () {
        resetTiltCard(card, false);
      });

      card.addEventListener('pointercancel', function () {
        resetTiltCard(card, false);
      });

      card.addEventListener('blur', function () {
        resetTiltCard(card, false);
      });
    });
  }

  // ------------------------------------------------------------------------
  // 5. SCROLLTRIGGER PADA #sidebar-scroll & #profile-modal-scroll
  // ------------------------------------------------------------------------
  function createScrollerRevealTriggers(scrollerEl, scrollerSelector, targetSelector, storeList) {
    if (!scrollerEl || isReducedMotion()) return;
    if (!ensureScrollTriggerPlugin()) return;

    const gsap = getGsap();
    const ST = getScrollTrigger();
    if (!gsap || !ST) return;

    killScrollTriggerList(storeList);

    const scrollerRect = scrollerEl.getBoundingClientRect();
    if (!scrollerRect.height) return;

    const targets = scrollerEl.querySelectorAll(targetSelector);
    targets.forEach((el) => {
      const rect = el.getBoundingClientRect();
      // Lewati elemen yang sudah berada di dalam area pandang awal agar tidak berkedip
      if (rect.top < scrollerRect.bottom - 8) return;

      const trigger = ST.create({
        trigger: el,
        scroller: scrollerSelector,
        start: 'top 95%',
        once: true,
        onEnter: function () {
          if (isReducedMotion()) return;
          gsap.fromTo(
            el,
            {
              y: 12,
              opacity: 0.15,
              willChange: 'transform, opacity',
            },
            {
              y: 0,
              opacity: 1,
              duration: 0.26,
              ease: 'power2.out',
              clearProps: 'transform,opacity,willChange',
            }
          );
        },
      });
      storeList.push(trigger);
    });
  }

  function initSidebarScrollTriggers() {
    const scroller = document.querySelector(CONFIG.sidebarScrollerSelector);
    if (!scroller || isReducedMotion()) return;

    createScrollerRevealTriggers(
      scroller,
      CONFIG.sidebarScrollerSelector,
      '.ios-group > .ios-row, :scope > section:not(.ag-entrance)',
      state.sidebarTriggers
    );
  }

  function initModalScrollTriggers() {
    const modal = document.querySelector(CONFIG.modalSelector);
    const scroller = document.querySelector(CONFIG.modalScrollerSelector);
    if (!modal || !scroller || modal.classList.contains('hidden') || isReducedMotion()) return;

    createScrollerRevealTriggers(
      scroller,
      CONFIG.modalScrollerSelector,
      ':scope > *',
      state.modalTriggers
    );
    const ST = getScrollTrigger();
    if (ST && typeof ST.refresh === 'function') {
      ST.refresh();
    }
  }

  function refreshScrollTriggers() {
    if (isReducedMotion()) {
      killScrollTriggerList(state.sidebarTriggers);
      killScrollTriggerList(state.modalTriggers);
      return;
    }
    if (!ensureScrollTriggerPlugin()) return;
    const ST = getScrollTrigger();
    if (ST && typeof ST.refresh === 'function') {
      ST.refresh();
    }
  }

  // ------------------------------------------------------------------------
  // 6. HOOK INTERAKSI PANEL / POPOVER / MODAL (150-300ms)
  // ------------------------------------------------------------------------
  function onDetailOpen() {
    const panel = document.querySelector(CONFIG.detailPanelSelector);
    if (!panel) return;

    const gsap = getGsap();
    if (!gsap || isReducedMotion()) {
      clearInlinePanelMotion(panel);
      return;
    }

    gsap.killTweensOf(panel);
    panel.style.transition = 'none';

    const isMobile = window.innerWidth < CONFIG.tiltMinWidth;
    const restoreTransition = function () {
      panel.style.transition = '';
    };

    const tween = gsap.fromTo(
      panel,
      {
        x: isMobile ? 0 : 20,
        y: isMobile ? -12 : 0,
        opacity: 0,
        willChange: 'transform, opacity',
      },
      {
        x: 0,
        y: 0,
        opacity: 1,
        duration: CONFIG.panelDuration,
        ease: 'power2.out',
        clearProps: 'transform,opacity,willChange',
        onComplete: restoreTransition,
        onInterrupt: restoreTransition,
      }
    );
    state.panelTweens.set(panel, tween);
  }

  function onPopoverToggle(isOpen) {
    const popover = document.querySelector(CONFIG.popoverSelector);
    if (!popover) return;

    const shouldOpen =
      typeof isOpen === 'boolean' ? isOpen : !popover.classList.contains('is-hidden');

    const gsap = getGsap();
    if (!shouldOpen || !gsap || isReducedMotion()) {
      clearInlinePanelMotion(popover);
      return;
    }

    gsap.killTweensOf(popover);
    popover.style.transition = 'none';

    const restoreTransition = function () {
      popover.style.transition = '';
    };

    const tween = gsap.fromTo(
      popover,
      {
        scale: 0.94,
        y: -6,
        opacity: 0,
        willChange: 'transform, opacity',
      },
      {
        scale: 1,
        y: 0,
        opacity: 1,
        duration: 0.2,
        ease: 'power2.out',
        clearProps: 'transform,opacity,willChange',
        onComplete: restoreTransition,
        onInterrupt: restoreTransition,
      }
    );
    state.panelTweens.set(popover, tween);
  }

  function onModalToggle(isOpen) {
    const modal = document.querySelector(CONFIG.modalSelector);
    if (!modal) return;
    const dialogCard = modal.querySelector(':scope > div');

    const shouldOpen =
      typeof isOpen === 'boolean' ? isOpen : !modal.classList.contains('hidden');

    const gsap = getGsap();
    if (!shouldOpen) {
      killScrollTriggerList(state.modalTriggers);
      clearInlinePanelMotion(modal);
      clearInlinePanelMotion(dialogCard);
      return;
    }

    if (!gsap || isReducedMotion()) {
      clearInlinePanelMotion(modal);
      clearInlinePanelMotion(dialogCard);
      return;
    }

    gsap.killTweensOf(modal);
    gsap.fromTo(
      modal,
      { opacity: 0, willChange: 'opacity' },
      {
        opacity: 1,
        duration: 0.18,
        ease: 'power2.out',
        clearProps: 'opacity,willChange',
      }
    );

    if (dialogCard) {
      gsap.killTweensOf(dialogCard);
      gsap.fromTo(
        dialogCard,
        {
          y: 14,
          scale: 0.97,
          opacity: 0,
          willChange: 'transform, opacity',
        },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          duration: 0.24,
          ease: 'power2.out',
          clearProps: 'transform,opacity,willChange',
          onComplete: function () {
            initModalScrollTriggers();
          },
        }
      );
    } else {
      initModalScrollTriggers();
    }
  }

  // ------------------------------------------------------------------------
  // 7. INISIALISASI & EVENT LIFECYCLE
  // ------------------------------------------------------------------------
  function boot() {
    if (state.booted) return;
    state.booted = true;

    captureOriginalKpis();
    bindTiltCards();

    if (reducedMotionQuery) {
      if (typeof reducedMotionQuery.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
      } else if (typeof reducedMotionQuery.addListener === 'function') {
        reducedMotionQuery.addListener(handleReducedMotionChange);
      }
    }

    if (hoverFineQuery) {
      const onHoverCapabilityChange = function () {
        if (!isTiltAllowed()) resetAllTiltCards(true);
      };
      if (typeof hoverFineQuery.addEventListener === 'function') {
        hoverFineQuery.addEventListener('change', onHoverCapabilityChange);
      } else if (typeof hoverFineQuery.addListener === 'function') {
        hoverFineQuery.addListener(onHoverCapabilityChange);
      }
    }

    window.addEventListener('resize', function () {
      if (!isTiltAllowed()) {
        resetAllTiltCards(true);
      }
      refreshScrollTriggers();
    });

    window.addEventListener('blur', function () {
      resetAllTiltCards(true);
    });

    if (isReducedMotion()) {
      applyStaticFinalState();
      return;
    }

    ensureScrollTriggerPlugin();
    runStaggeredEntrance(function () {
      initSidebarScrollTriggers();
    });
    runKpiCountUpOnce();
  }

  window.AGMotion = {
    onDetailOpen: onDetailOpen,
    onPopoverToggle: onPopoverToggle,
    onModalToggle: onModalToggle,
    refreshScrollTriggers: refreshScrollTriggers,
  };

  window.addEventListener('webgis:ready', boot, { once: true });

  if (document.readyState === 'complete') {
    boot();
  } else {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  }
})();
