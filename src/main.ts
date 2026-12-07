import "./styles/main.css";

interface MetricRow {
  label: string;
  value: string;
  tone: "" | "is-ok" | "is-urgent";
}

interface LpScenario {
  cost: string;
  alert: boolean;
  activeEdges: string[];
  mutedEdges: string[];
  metrics: MetricRow[];
  note: string;
}

interface SitingBar {
  label: string;
  time: string;
  pct: number;
  ok: boolean;
}

interface SitingConfig {
  badge: string;
  alert: boolean;
  bars: SitingBar[];
  note: string;
}

interface RouteScenario {
  cost: string;
  lanes: string;
  co2: string;
}

const EMAIL = "sauravsinhasz14@gmail.com";

// 1. Scroll Reveal Observer (transform + opacity only)
const revealNodes = document.querySelectorAll<HTMLElement>("[data-reveal]");
if ("IntersectionObserver" in window && revealNodes.length > 0) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.1, rootMargin: "0px 0px -36px 0px" }
  );
  revealNodes.forEach((node) => observer.observe(node));
} else {
  revealNodes.forEach((node) => node.classList.add("is-visible"));
}

// 2. Mobile Navigation Drawer
const burger = document.getElementById("nav-burger") as HTMLButtonElement | null;
const drawer = document.getElementById("mobile-drawer") as HTMLDivElement | null;

function setDrawerOpen(isOpen: boolean): void {
  if (!burger || !drawer) return;
  burger.classList.toggle("is-open", isOpen);
  drawer.classList.toggle("is-open", isOpen);
  burger.setAttribute("aria-expanded", String(isOpen));
  drawer.setAttribute("aria-hidden", String(!isOpen));
  document.body.style.overflow = isOpen ? "hidden" : "";
}

if (burger && drawer) {
  burger.addEventListener("click", () => {
    setDrawerOpen(!drawer.classList.contains("is-open"));
  });

  drawer.querySelectorAll("a, button").forEach((item) => {
    item.addEventListener("click", () => setDrawerOpen(false));
  });

  document.addEventListener("keydown", (event: KeyboardEvent) => {
    if (event.key === "Escape" && drawer.classList.contains("is-open")) {
      setDrawerOpen(false);
      burger.focus();
    }
  });
}

// 3. Copy Email Action across Nav, Hero, Drawer & Footer
const copyLive = document.getElementById("copy-live-region");

async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to legacy selection copy fallback
    }
  }
  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.left = "-9999px";
  document.body.appendChild(helper);
  helper.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(helper);
  if (!ok) throw new Error("Copy unsupported");
}

document.querySelectorAll<HTMLButtonElement>("[data-copy-email]").forEach((btn) => {
  const labelSpan = btn.querySelector<HTMLElement>("[data-copy-label]");
  const defaultText = labelSpan?.textContent ?? "";
  let timerId: number | undefined;

  btn.addEventListener("click", async () => {
    try {
      await copyText(EMAIL);
      btn.classList.add("is-copied");
      if (labelSpan) labelSpan.textContent = "Copied email";
      if (copyLive) copyLive.textContent = `Email address copied to clipboard: ${EMAIL}`;
      if (timerId !== undefined) window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        btn.classList.remove("is-copied");
        if (labelSpan) labelSpan.textContent = defaultText;
      }, 2200);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  });
});

// 4. Hero Operations & Dispatch Workbench Tabs
const wbTabs = document.querySelectorAll<HTMLButtonElement>("[data-wb-tab]");
const wbPanels = document.querySelectorAll<HTMLElement>("[data-wb-panel]");

wbTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.getAttribute("data-wb-tab");
    wbTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
    });
    wbPanels.forEach((panel) => {
      panel.classList.toggle("is-active", panel.getAttribute("data-wb-panel") === target);
    });
  });
});

// 4A. Transportation LP Model Switcher
const lpData: Record<string, LpScenario> = {
  baseline: {
    cost: "Rs 1,420 optimal",
    alert: false,
    activeEdges: ["f1-w1", "f1-w4", "f3-w2", "f3-w3"],
    mutedEdges: ["f2-w2", "f2-w3"],
    metrics: [
      { label: "F1 -> W1 / W4", value: "15 + 10 u", tone: "" },
      { label: "F3 -> W2 / W3", value: "15 + 15 u", tone: "" },
      { label: "Solver Status", value: "Balanced (VAM)", tone: "is-ok" },
    ],
    note: "Equal supply (55 u) and demand (55 u) balanced; minimum shipping path selected via Vogel and MODI stepping-stone check.",
  },
  disruption: {
    cost: "Rs 1,890 (+33.1%)",
    alert: true,
    activeEdges: ["f1-w1", "f1-w4", "f2-w2", "f2-w3", "f3-w2"],
    mutedEdges: ["f3-w3"],
    metrics: [
      { label: "F3 -> W3 Lane", value: "Blocked (0 u)", tone: "is-urgent" },
      { label: "F2 Backup Flow", value: "25 u rerouted", tone: "" },
      { label: "Penalty Delta", value: "+Rs 470 / cycle", tone: "is-urgent" },
    ],
    note: "When primary corridor F3 -> W3 closes, fixed-charge routing shifts reserve capacity from F2 to protect W2 and W3 fill rates.",
  },
};

const lpBadge = document.getElementById("lp-badge");
const lpNote = document.getElementById("lp-note");
const lpMetrics = document.getElementById("lp-metrics");

document.querySelectorAll<HTMLButtonElement>("[data-lp-scenario]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-lp-scenario") ?? "";
    const cfg = lpData[key];
    if (!cfg) return;

    document.querySelectorAll<HTMLButtonElement>("[data-lp-scenario]").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });

    if (lpBadge) {
      lpBadge.textContent = cfg.cost;
      lpBadge.classList.toggle("is-alert", cfg.alert);
    }

    document.querySelectorAll<SVGElement>("[data-lp-edge]").forEach((edge) => {
      const edgeId = edge.getAttribute("data-lp-edge") ?? "";
      edge.classList.toggle("is-active", cfg.activeEdges.includes(edgeId));
      edge.classList.toggle("is-muted", cfg.mutedEdges.includes(edgeId));
    });

    if (lpMetrics) {
      const cells = lpMetrics.querySelectorAll(".wb-cell");
      cfg.metrics.forEach((m, idx) => {
        const cell = cells[idx];
        if (!cell) return;
        const lbl = cell.querySelector(".wb-cell-label");
        const val = cell.querySelector(".wb-cell-val");
        if (lbl) lbl.textContent = m.label;
        if (val) {
          val.textContent = m.value;
          val.className = `wb-cell-val ${m.tone}`.trim();
        }
      });
    }

    if (lpNote) lpNote.textContent = cfg.note;
  });
});

// 4B. Asymmetric Multi-Channel Lead-Time Cutoff Simulator
const invSlider = document.getElementById("inv-rate-slider") as HTMLInputElement | null;
const invRateLabel = document.getElementById("inv-rate-label");
const invRunwayBadge = document.getElementById("inv-runway-badge");
const invLocal = document.getElementById("inv-local");
const invRegional = document.getElementById("inv-regional");
const invBulk = document.getElementById("inv-bulk");

const STOCK_ON_HAND = 24;
const SAFETY_BUFFER = 2;

function renderCutoff(node: HTMLElement | null, daysUntilCutoff: number): void {
  if (!node) return;
  if (daysUntilCutoff <= 0) {
    node.textContent = "Order now";
    node.className = "wb-cell-val is-urgent";
  } else if (daysUntilCutoff <= 2) {
    node.textContent = `In ${daysUntilCutoff} ${daysUntilCutoff === 1 ? "day" : "days"}`;
    node.className = "wb-cell-val is-urgent";
  } else {
    node.textContent = `In ${daysUntilCutoff} days`;
    node.className = "wb-cell-val is-ok";
  }
}

function updateInventorySim(): void {
  if (!invSlider) return;
  const rate = parseInt(invSlider.value, 10);
  const runway = Math.floor(STOCK_ON_HAND / rate);

  if (invRateLabel) {
    invRateLabel.textContent = `${rate} ${rate === 1 ? "unit" : "units"} / day`;
  }
  if (invRunwayBadge) {
    invRunwayBadge.textContent = `${runway}d runway`;
    invRunwayBadge.classList.toggle("is-alert", runway <= 8);
  }

  renderCutoff(invLocal, Math.max(0, runway - (1 + SAFETY_BUFFER)));
  renderCutoff(invRegional, Math.max(0, runway - (4 + SAFETY_BUFFER)));
  renderCutoff(invBulk, Math.max(0, runway - (8 + SAFETY_BUFFER)));
}

if (invSlider) {
  invSlider.addEventListener("input", updateInventorySim);
  updateInventorySim();
}

// 4C. Facility Siting p-Median Toggle
const sitingData: Record<string, SitingConfig> = {
  hq: {
    badge: "51.2 min mean",
    alert: true,
    bars: [
      { label: "Central HQ Catchment", time: "28.4 min", pct: 46, ok: false },
      { label: "Outer Rural Blocks", time: "64.8 min", pct: 94, ok: false },
      { label: "Flood-Cut Tail Peak", time: "81.0 min", pct: 100, ok: false },
    ],
    note: "Centralizing two mobile units at district HQ leaves peripheral rural blocks above the 60 min travel threshold.",
  },
  pmedian: {
    badge: "35.3 min (-31.0%)",
    alert: false,
    bars: [
      { label: "Primary Hub Assignment", time: "26.1 min", pct: 42, ok: true },
      { label: "Peripheral Node Coverage", time: "38.9 min", pct: 58, ok: true },
      { label: "Flood-Adjusted Worst Case", time: "49.5 min", pct: 72, ok: true },
    ],
    note: "Two-Phase Primal Simplex p-median LP places two mobile units directly across high-distress rural blocks in under 25 ms.",
  },
};

const sitingBadge = document.getElementById("siting-badge");
const sitingBars = document.getElementById("siting-bars");
const sitingNote = document.getElementById("siting-note");

document.querySelectorAll<HTMLButtonElement>("[data-siting-mode]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const mode = btn.getAttribute("data-siting-mode") ?? "";
    const cfg = sitingData[mode];
    if (!cfg) return;

    document.querySelectorAll<HTMLButtonElement>("[data-siting-mode]").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });

    if (sitingBadge) {
      sitingBadge.textContent = cfg.badge;
      sitingBadge.classList.toggle("is-alert", cfg.alert);
    }

    if (sitingBars) {
      const rows = sitingBars.querySelectorAll(".siting-row");
      cfg.bars.forEach((b, idx) => {
        const row = rows[idx];
        if (!row) return;
        const spans = row.querySelectorAll(".siting-row-head span");
        const fill = row.querySelector<HTMLElement>(".siting-fill");
        if (spans[0]) spans[0].textContent = b.label;
        if (spans[1]) spans[1].textContent = b.time;
        if (fill) {
          fill.style.width = `${b.pct}%`;
          fill.classList.toggle("is-ok", b.ok);
        }
      });
    }

    if (sitingNote) sitingNote.textContent = cfg.note;
  });
});

// 5. Screenshot Tab Switchers (torsz & Amul Field Dashboard)
document.querySelectorAll<HTMLElement>("[data-gallery]").forEach((gallery) => {
  const buttons = gallery.querySelectorAll<HTMLButtonElement>("[data-shot-btn]");
  const images = gallery.querySelectorAll<HTMLImageElement>("[data-shot-img]");
  const caption = gallery.querySelector<HTMLElement>("[data-shot-caption]");

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-shot-btn");
      const nextCaption = btn.getAttribute("data-caption");

      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });

      images.forEach((img) => {
        img.classList.toggle("is-active", img.getAttribute("data-shot-img") === key);
      });

      if (caption && nextCaption) caption.textContent = nextCaption;
    });
  });
});

// 6. RouteIQ Scenario Explorer inside Build Card
const routeScenarios: Record<string, RouteScenario> = {
  baseline: { cost: "Rs 28,400", lanes: "4 active", co2: "1.42 t CO2" },
  disruption: { cost: "Rs 36,150", lanes: "5 active (rerouted)", co2: "1.79 t CO2" },
  cost_surge: { cost: "Rs 41,820", lanes: "3 consolidated", co2: "1.31 t CO2" },
};

document.querySelectorAll<HTMLButtonElement>("[data-route-scenario]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.getAttribute("data-route-scenario") ?? "";
    const data = routeScenarios[key];
    if (!data) return;

    document.querySelectorAll<HTMLButtonElement>("[data-route-scenario]").forEach((b) => {
      b.classList.toggle("is-active", b === btn);
    });

    const costEl = document.getElementById("rq-cost");
    const lanesEl = document.getElementById("rq-lanes");
    const co2El = document.getElementById("rq-co2");
    if (costEl) costEl.textContent = data.cost;
    if (lanesEl) lanesEl.textContent = data.lanes;
    if (co2El) co2El.textContent = data.co2;
  });
});
