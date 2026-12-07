import "./styles/main.css";
import {
  installSwiftUiSprings,
  initMatchedGeometryTabs,
  tweenNumber,
} from "./motion";

const CONTACT_EMAIL = "sauravsinhasz14@gmail.com";
const CALM_STORAGE_KEY = "sz-calm-motion";

interface GalleryItem {
  src: string;
  alt: string;
  title: string;
  caption: string;
}

function initScrollRail(): void {
  const rail = document.querySelector<HTMLElement>(".scroll-rail");
  if (!rail) return;

  let raf = 0;
  const update = (): void => {
    raf = 0;
    const max = Math.max(
      1,
      document.documentElement.scrollHeight - window.innerHeight
    );
    const progress = Math.min(1, Math.max(0, window.scrollY / max));
    rail.style.transform = `scaleX(${progress.toFixed(4)})`;
  };

  const schedule = (): void => {
    if (!raf) {
      raf = window.requestAnimationFrame(update);
    }
  };

  update();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule, { passive: true });
}

function initMobileNav(): void {
  const burger = document.getElementById("nav-burger") as HTMLButtonElement | null;
  const drawer = document.getElementById("mobile-drawer");
  if (!burger || !drawer) return;

  const setOpen = (open: boolean): void => {
    burger.classList.toggle("is-open", open);
    drawer.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
  };

  burger.addEventListener("click", () => {
    const isOpen = !burger.classList.contains("is-open");
    setOpen(isOpen);
  });

  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && burger.classList.contains("is-open")) {
      setOpen(false);
    }
  });
}

async function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function initCopyEmail(): void {
  const buttons = document.querySelectorAll<HTMLButtonElement>("[data-copy-email]");
  const liveRegion = document.getElementById("copy-live-region");
  buttons.forEach((btn) => {
    let resetTimer = 0;
    const labelEl = btn.querySelector<HTMLElement>("[data-copy-label]");
    const defaultLabel = labelEl?.textContent?.trim() || "Copy Email";

    btn.addEventListener("click", async () => {
      await copyText(CONTACT_EMAIL);
      window.clearTimeout(resetTimer);
      btn.classList.add("is-copied");
      if (labelEl) labelEl.textContent = "Email Copied";
      if (liveRegion) liveRegion.textContent = "Email address copied to clipboard.";

      resetTimer = window.setTimeout(() => {
        btn.classList.remove("is-copied");
        if (labelEl) labelEl.textContent = defaultLabel;
        if (liveRegion) liveRegion.textContent = "";
      }, 2200);
    });
  });
}

function initWorkbench(): void {
  const root = document.getElementById("workbench");
  if (!root) return;

  const tabsContainer = root.querySelector<HTMLElement>("[data-wb-tabs]");
  const panels = root.querySelectorAll<HTMLElement>("[data-wb-panel]");
  if (tabsContainer && panels.length) {
    initMatchedGeometryTabs(tabsContainer, "[data-wb-tab]", (btn) => {
      const target = btn.dataset.wbTab;
      panels.forEach((panel) => {
        const match = panel.dataset.wbPanel === target;
        panel.classList.toggle("is-active", match);
        panel.hidden = !match;
      });
    });
  }

  // Panel 1: RouteIQ Network Flow LP (exact RouteIQ/data/scenarios.csv figures)
  const lpTabs = root.querySelector<HTMLElement>("[data-wb-lp-tabs]");
  const lpBadge = document.getElementById("wb-lp-badge");
  const lpCost = document.getElementById("wb-lp-cost");
  const lpLanes = document.getElementById("wb-lp-lanes");
  const lpNote = document.getElementById("wb-lp-note");
  const lpEdges = root.querySelectorAll<SVGElement>("[data-wb-edge]");
  let currentLpCost = 177;

  const LP_STATES: Record<
    string,
    { cost: number; lanes: string; note: string; activeEdges: string[] }
  > = {
    baseline: {
      cost: 177,
      lanes: "4 active lanes",
      note: "Balanced supply and demand: F3 sits near capacity (23 of 25 units) with zero shortages.",
      activeEdges: ["F1-W1", "F1-W4", "F3-W2", "F3-W3"],
    },
    disruption: {
      cost: 211,
      lanes: "5 active lanes",
      note: "F3 capacity drops from 25 to 5 units: the solver shifts 18 units through backup F2 (+19.2% cost).",
      activeEdges: ["F1-W1", "F1-W4", "F2-W2", "F2-W3", "F3-W2"],
    },
  };

  if (lpTabs) {
    initMatchedGeometryTabs(lpTabs, "[data-wb-lp-mode]", (btn) => {
      const mode = btn.dataset.wbLpMode || "baseline";
      const data = LP_STATES[mode];
      if (!data) return;

      if (lpBadge) {
        lpBadge.classList.toggle("is-alert", mode === "disruption");
      }
      tweenNumber(
        lpCost,
        currentLpCost,
        data.cost,
        (n) => `$${Math.round(n)} optimal`,
        380
      );
      currentLpCost = data.cost;
      if (lpLanes) lpLanes.textContent = data.lanes;
      if (lpNote) lpNote.textContent = data.note;

      lpEdges.forEach((edge) => {
        const id = edge.dataset.wbEdge || "";
        edge.classList.toggle("is-active", data.activeEdges.includes(id));
        edge.classList.toggle("is-muted", !data.activeEdges.includes(id));
      });
    });
  }

  // Panel 2: Asymmetric Lead-Time Simulator (trackmed interactive burn-rate slider)
  const rateSlider = document.getElementById("inv-rate-slider") as HTMLInputElement | null;
  const rateLabel = document.getElementById("inv-rate-label");
  const runwayBadge = document.getElementById("inv-runway-badge");
  const invLocal = document.getElementById("inv-local");
  const invRegional = document.getElementById("inv-regional");
  const invBulk = document.getElementById("inv-bulk");

  const updateLeadSlider = (): void => {
    if (!rateSlider) return;
    const rate = Math.max(1, Number(rateSlider.value) || 2);
    const stock = 24;
    const runway = Math.floor(stock / rate);
    const localDays = runway - (1 + 2);
    const regionalDays = runway - (4 + 2);
    const bulkDays = runway - (8 + 2);

    const fmtOrder = (days: number): { text: string; urgent: boolean } => {
      if (days <= 0) return { text: "Order now", urgent: true };
      if (days <= 2) return { text: `In ${days}d`, urgent: true };
      return { text: `In ${days} days`, urgent: false };
    };

    if (rateLabel) rateLabel.textContent = `${rate} ${rate === 1 ? "unit" : "units"} / day`;
    if (runwayBadge) runwayBadge.textContent = `${runway}d stock left`;

    [
      [invLocal, localDays],
      [invRegional, regionalDays],
      [invBulk, bulkDays],
    ].forEach(([el, days]) => {
      if (!(el instanceof HTMLElement)) return;
      const res = fmtOrder(days as number);
      el.textContent = res.text;
      el.classList.toggle("is-urgent", res.urgent);
      el.classList.toggle("is-ok", !res.urgent);
    });
  };

  if (rateSlider) {
    rateSlider.addEventListener("input", updateLeadSlider);
    updateLeadSlider();
  }

  // Panel 3: Assam Public Health p-Median Simulator
  const pmTabs = root.querySelector<HTMLElement>("[data-wb-pm-tabs]");
  const pmBadge = document.getElementById("wb-pm-badge");
  const pmMinutes = document.getElementById("wb-pm-minutes");
  const pmDelta = document.getElementById("wb-pm-delta");
  const pmSummary = document.getElementById("wb-pm-summary");
  const pmBarBefore = document.getElementById("wb-pm-bar-before");
  const pmBarAfter = document.getElementById("wb-pm-bar-after");
  const pmValAfter = document.getElementById("wb-pm-val-after");
  let currentPmMinutes = 35.3;

  if (pmTabs) {
    initMatchedGeometryTabs(pmTabs, "[data-wb-pm-hubs]", (btn) => {
      const mode = btn.dataset.wbPmHubs || "optimized";
      const optimized = mode === "optimized";
      const targetMinutes = optimized ? 35.3 : 51.2;

      tweenNumber(
        pmMinutes,
        currentPmMinutes,
        targetMinutes,
        (n) => `${n.toFixed(1)} min`,
        420
      );
      currentPmMinutes = targetMinutes;

      if (pmBadge) {
        pmBadge.classList.toggle("is-alert", !optimized);
      }
      if (pmDelta) {
        pmDelta.textContent = optimized ? "(-31.0%)" : "(baseline)";
      }
      if (pmSummary) {
        pmSummary.textContent = optimized
          ? "Two-Phase Primal Simplex across 6 Cachar facilities saves 15.9 min per trip (<25 ms solve)"
          : "Current Cachar travel average before running the p-median facility rebalance";
      }
      if (pmBarBefore) pmBarBefore.style.width = "100%";
      if (pmBarAfter) pmBarAfter.style.width = optimized ? "68.9%" : "100%";
      if (pmValAfter) pmValAfter.textContent = optimized ? "35.3 min (-31.0%)" : "51.2 min (0.0%)";
    });
  }
}

function initRouteIQDemo(): void {
  const tabs = document.querySelector<HTMLElement>("[data-routeiq-tabs]");
  if (!tabs) return;

  const costEl = document.getElementById("routeiq-cost");
  const lanesEl = document.getElementById("routeiq-lanes");
  const noteEl = document.getElementById("routeiq-note");
  let currentCost = 177;

  const SCENARIOS: Record<string, { cost: number; lanes: string; note: string }> = {
    baseline: {
      cost: 177,
      lanes: "4 active",
      note: "92% F3 load",
    },
    disruption: {
      cost: 211,
      lanes: "5 active (rerouted)",
      note: "+19.2% delta",
    },
    surge: {
      cost: 192,
      lanes: "4 active (F2 shift)",
      note: "+8.5% delta",
    },
  };

  initMatchedGeometryTabs(tabs, "[data-route-scenario]", (btn) => {
    const key = btn.dataset.routeScenario || "baseline";
    const s = SCENARIOS[key];
    if (!s) return;

    tweenNumber(costEl, currentCost, s.cost, (n) => `$${Math.round(n)}`, 360);
    currentCost = s.cost;
    if (lanesEl) lanesEl.textContent = s.lanes;
    if (noteEl) noteEl.textContent = s.note;
  });
}

function initTrackmedTierDemo(): void {
  const tabs = document.querySelector<HTMLElement>("[data-trackmed-tabs]");
  if (!tabs) return;

  const windowEl = document.getElementById("tm-window");
  const orderEl = document.getElementById("tm-order-by");
  const barEl = document.getElementById("tm-bar");

  const TIERS: Record<string, { window: string; order: string; width: string }> = {
    local: { window: "0-1d + 2d buffer", order: "Order by Day 11", width: "26%" },
    regional: { window: "3-5d + 2d buffer", order: "Order by Day 7", width: "60%" },
    bulk: { window: "7-10d + 2d buffer", order: "Order by Day 2", width: "92%" },
  };

  initMatchedGeometryTabs(tabs, "[data-tier]", (btn) => {
    const key = btn.dataset.tier || "local";
    const info = TIERS[key];
    if (!info) return;
    if (windowEl) windowEl.textContent = info.window;
    if (orderEl) orderEl.textContent = info.order;
    if (barEl) barEl.style.width = info.width;
  });
}

function initKeeReduxFilterDemo(): void {
  const demo = document.getElementById("keeredux-demo");
  const tabs = demo?.querySelector<HTMLElement>("[data-vault-tabs]");
  if (!demo || !tabs) return;

  const rows = demo.querySelectorAll<HTMLElement>(".mini-vault-row");
  const countEl = document.getElementById("keeredux-count");

  initMatchedGeometryTabs(tabs, "[data-vault-filter]", (btn) => {
    const filter = btn.dataset.vaultFilter || "all";
    let visibleCount = 0;

    rows.forEach((row) => {
      const tokens = (row.dataset.tokens || "").split(/\s+/);
      const show = filter === "all" || tokens.includes(filter);
      row.classList.toggle("is-hidden", !show);
      row.classList.toggle("is-shown", show);
      if (show) visibleCount += 1;
    });

    if (countEl) {
      countEl.textContent = `${visibleCount} / ${rows.length} entries`;
    }
  });
}

function initSystemsReaderPreview(): void {
  const bar = document.getElementById("tts-bar");
  const toggle = document.getElementById("tts-toggle") as HTMLButtonElement | null;
  if (!bar || !toggle) return;

  const labelEl = toggle.querySelector<HTMLElement>("[data-tts-label]");
  const statusEl = document.querySelector<HTMLElement>("[data-tts-status]");

  toggle.addEventListener("click", () => {
    const playing = !bar.classList.contains("is-playing");
    bar.classList.toggle("is-playing", playing);
    toggle.setAttribute("aria-pressed", playing ? "true" : "false");
    if (labelEl) {
      labelEl.textContent = playing ? "Pause Preview" : "Play TTS Preview";
    }
    if (statusEl) {
      statusEl.textContent = playing
        ? "Playing audio · Deepgram Aura 1.15x"
        : "Offline queue ready · 1.0x";
    }
  });
}

function initGalleriesAndLightbox(): void {
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img") as HTMLImageElement | null;
  const lbTitle = document.getElementById("lightbox-title");
  const lbCaption = document.getElementById("lightbox-caption");
  const lbCounter = document.getElementById("lightbox-counter");
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");

  let activeItems: GalleryItem[] = [];
  let activeIndex = 0;
  let lastTrigger: HTMLElement | null = null;

  const renderLightboxSlide = (): void => {
    if (!lbImg || !activeItems.length) return;
    const item = activeItems[activeIndex];
    lbImg.src = item.src;
    lbImg.alt = item.alt;
    if (lbTitle) lbTitle.textContent = item.title;
    if (lbCaption) lbCaption.textContent = item.caption;
    if (lbCounter) {
      lbCounter.textContent = `${activeIndex + 1} / ${activeItems.length}`;
    }
    if (lbPrev) {
      (lbPrev as HTMLButtonElement).disabled = activeItems.length <= 1;
    }
    if (lbNext) {
      (lbNext as HTMLButtonElement).disabled = activeItems.length <= 1;
    }
  };

  const openLightbox = (
    items: GalleryItem[],
    startIndex: number,
    trigger: HTMLElement | null
  ): void => {
    if (!lightbox || !items.length) return;
    activeItems = items;
    activeIndex = Math.max(0, Math.min(startIndex, items.length - 1));
    lastTrigger = trigger;
    renderLightboxSlide();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lbClose?.focus();
  };

  const closeLightbox = (): void => {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    lastTrigger?.focus();
  };

  lbClose?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  lbPrev?.addEventListener("click", () => {
    if (activeItems.length <= 1) return;
    activeIndex = (activeIndex - 1 + activeItems.length) % activeItems.length;
    renderLightboxSlide();
  });

  lbNext?.addEventListener("click", () => {
    if (activeItems.length <= 1) return;
    activeIndex = (activeIndex + 1) % activeItems.length;
    renderLightboxSlide();
  });

  window.addEventListener("keydown", (e) => {
    if (!lightbox?.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft" && activeItems.length > 1) {
      activeIndex = (activeIndex - 1 + activeItems.length) % activeItems.length;
      renderLightboxSlide();
    }
    if (e.key === "ArrowRight" && activeItems.length > 1) {
      activeIndex = (activeIndex + 1) % activeItems.length;
      renderLightboxSlide();
    }
  });

  // Wire every screenshot gallery (multi-tab or single frame)
  const galleries = document.querySelectorAll<HTMLElement>("[data-gallery]");
  galleries.forEach((gallery) => {
    const projectTitle = gallery.dataset.galleryTitle || "Project Screenshot";
    const tabsBar = gallery.querySelector<HTMLElement>(".seg-tabs");
    const buttons = Array.from(
      gallery.querySelectorAll<HTMLButtonElement>("[data-shot-btn]")
    );
    const images = Array.from(
      gallery.querySelectorAll<HTMLImageElement>("img[data-shot-img]")
    );
    const captionEl = gallery.querySelector<HTMLElement>("[data-shot-caption]");
    const frame = gallery.querySelector<HTMLElement>(".shot-frame");
    const expandBtn = gallery.querySelector<HTMLButtonElement>("[data-expand-shot]");

    let currentIdx = 0;

    const items: GalleryItem[] = images.map((img, i) => ({
      src: img.currentSrc || img.getAttribute("src") || "",
      alt: img.alt || projectTitle,
      title: projectTitle,
      caption:
        buttons[i]?.dataset.caption ||
        gallery.dataset.defaultCaption ||
        img.alt ||
        "",
    }));

    const selectIndex = (idx: number): void => {
      currentIdx = Math.max(0, Math.min(idx, images.length - 1));
      images.forEach((img, i) => {
        img.classList.toggle("is-active", i === currentIdx);
      });
      if (captionEl && items[currentIdx]) {
        captionEl.textContent = items[currentIdx].caption;
      }
    };

    if (tabsBar && buttons.length) {
      initMatchedGeometryTabs(tabsBar, "[data-shot-btn]", (btn) => {
        const idx = buttons.indexOf(btn);
        if (idx >= 0) selectIndex(idx);
      });
    }

    frame?.addEventListener("click", () => {
      openLightbox(items, currentIdx, expandBtn || frame);
    });
    expandBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      openLightbox(items, currentIdx, expandBtn);
    });
  });
}

function initRevealObserver(): void {
  const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
  if (!nodes.length) return;

  const isReduced =
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("calm-motion");

  if (isReduced || !("IntersectionObserver" in window)) {
    nodes.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  // Reveal above-the-fold items immediately with tight cascade
  let heroIdx = 0;
  const deferred: HTMLElement[] = [];
  nodes.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.style.setProperty("--stagger", `${Math.min(heroIdx * 55, 220)}ms`);
      el.classList.add("is-visible");
      heroIdx += 1;
    } else {
      deferred.push(el);
    }
  });

  if (!deferred.length) return;

  const observer = new IntersectionObserver(
    (entries) => {
      let batchIndex = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const target = entry.target as HTMLElement;
        target.style.setProperty("--stagger", `${Math.min(batchIndex * 45, 225)}ms`);
        target.classList.add("is-visible");
        observer.unobserve(target);
        batchIndex += 1;
      });
    },
    { threshold: 0.06, rootMargin: "0px 0px -28px 0px" }
  );

  deferred.forEach((el) => observer.observe(el));
}

function initCalmMotionToggle(): void {
  const btn = document.getElementById("calm-motion-btn") as HTMLButtonElement | null;
  if (!btn) return;

  const labelEl = btn.querySelector<HTMLElement>("[data-calm-label]");
  const apply = (calm: boolean): void => {
    document.documentElement.classList.toggle("calm-motion", calm);
    btn.setAttribute("aria-pressed", calm ? "true" : "false");
    if (labelEl) {
      labelEl.textContent = calm ? "Calm Motion: On" : "Calm Motion: Off";
    }
    if (calm) {
      document
        .querySelectorAll<HTMLElement>("[data-reveal]")
        .forEach((el) => el.classList.add("is-visible"));
    }
  };

  let saved = false;
  try {
    saved = window.localStorage.getItem(CALM_STORAGE_KEY) === "1";
  } catch {
    saved = false;
  }
  apply(saved);

  btn.addEventListener("click", () => {
    const next = !document.documentElement.classList.contains("calm-motion");
    apply(next);
    try {
      window.localStorage.setItem(CALM_STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage errors in private browsing
    }
  });
}

function initImageResilience(): void {
  const imgs = Array.from(document.querySelectorAll<HTMLImageElement>("img[data-shot-img]"));
  imgs.forEach((img) => {
    const baseSrc = img.getAttribute("src") || "";
    if (!baseSrc) return;
    let attempts = 0;

    const retryLoad = () => {
      if (attempts >= 2) return;
      attempts += 1;
      const sep = baseSrc.includes("?") ? "&" : "?";
      window.setTimeout(() => {
        img.src = `${baseSrc}${sep}retry=${attempts}`;
      }, 350 * attempts);
    };

    img.addEventListener("error", retryLoad);
    if (img.complete && img.naturalWidth === 0) {
      retryLoad();
    }
  });
}

function boot(): void {
  installSwiftUiSprings();
  initCalmMotionToggle();
  initScrollRail();
  initMobileNav();
  initCopyEmail();
  initWorkbench();
  initRouteIQDemo();
  initTrackmedTierDemo();
  initKeeReduxFilterDemo();
  initSystemsReaderPreview();
  initGalleriesAndLightbox();
  initImageResilience();
  initRevealObserver();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot, { once: true });
} else {
  boot();
}
