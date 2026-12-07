/**
 * SwiftUI-to-Web Physics & Motion Engine
 * Translates analytical damped harmonic springs from:
 * - GetStream/purposeful-ios-animations
 * - jacobsapps/animation-through-the-ages
 * - v5tech/awesome-ios-animation
 * - Shubham0812/SwiftUI-Animations
 * - amosgyamfi/open-swiftui-animations
 */

export interface SpringSpec {
  stiffness: number;
  damping: number;
  mass?: number;
}

export const SWIFTUI_SPRINGS = {
  // Smooth spatial glide (SinglePhotoZoom / ZoomAndScaleInPlace: k=170, c=25)
  hero: { stiffness: 170, damping: 25, mass: 1 },
  // Responsive matched-geometry pill & card shifts (InboundMessageView / ScrollInThisDirection: k=170, c=15)
  pill: { stiffness: 170, damping: 15, mass: 1 },
  // Snappy morphing (HamburgerToClose / ReduceMotionSpring: k=300, c=15)
  morph: { stiffness: 300, damping: 15, mass: 1 },
  // Joyful confirmation pop (TwitterContentView / IncomingSingleLineMessage: k=170, c=10)
  pop: { stiffness: 170, damping: 10, mass: 1 },
  // Tactile nudge (DoubleClickToInstall: R=0.3, zeta=0.2)
  nudge: { stiffness: 438.6, damping: 8.38, mass: 1 },
} as const satisfies Record<string, SpringSpec>;

/**
 * Computes normalized damped harmonic oscillator step response x(t) in [0, ...]
 * and exports a CSS `linear(...)` easing string + natural settle duration in ms.
 */
export function buildCssSpring(spec: SpringSpec, samples = 44): { easing: string; durationMs: number } {
  const m = spec.mass ?? 1;
  const k = spec.stiffness;
  const c = spec.damping;
  const w0 = Math.sqrt(k / m);
  const zeta = c / (2 * Math.sqrt(m * k));

  // Settle horizon ~ 4.4 / (zeta * w0) capped cleanly for UI responsiveness
  const settleSec = Math.min(1.15, Math.max(0.32, 4.4 / (Math.max(zeta, 0.15) * w0)));
  const points: string[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * settleSec;
    let x: number;
    if (zeta < 1) {
      const wd = w0 * Math.sqrt(1 - zeta * zeta);
      x = 1 - Math.exp(-zeta * w0 * t) * (Math.cos(wd * t) + ((zeta * w0) / wd) * Math.sin(wd * t));
    } else if (Math.abs(zeta - 1) < 1e-4) {
      x = 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    } else {
      const s1 = -w0 * (zeta - Math.sqrt(zeta * zeta - 1));
      const s2 = -w0 * (zeta + Math.sqrt(zeta * zeta - 1));
      x = 1 - (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1);
    }
    if (i === 0) x = 0;
    if (i === samples) x = 1;
    points.push(x.toFixed(4));
  }

  return {
    easing: `linear(${points.join(", ")})`,
    durationMs: Math.round(settleSec * 1000),
  };
}

/**
 * Injects real computed SwiftUI spring `linear(...)` curves into :root CSS variables.
 */
export function installSwiftUiSprings(): void {
  const root = document.documentElement;
  if (!CSS.supports("animation-timing-function", "linear(0, 1)")) return;

  for (const [name, spec] of Object.entries(SWIFTUI_SPRINGS)) {
    const { easing, durationMs } = buildCssSpring(spec);
    root.style.setProperty(`--spring-${name}`, easing);
    root.style.setProperty(`--spring-${name}-dur`, `${durationMs}ms`);
  }
}

/**
 * Synchronizes a sliding matched-geometry pill glider behind the active tab
 * (analogous to SwiftUI `@Namespace` + `.matchedGeometryEffect` in CourtsideView).
 */
export function initMatchedGeometryTabs(
  container: Element,
  buttonSelector: string,
  onSelect?: (btn: HTMLButtonElement) => void
): () => void {
  const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>(buttonSelector));
  if (buttons.length === 0) return () => {};

  let glider = container.querySelector<HTMLElement>(".seg-glider");
  if (!glider) {
    glider = document.createElement("span");
    glider.className = "seg-glider";
    glider.setAttribute("aria-hidden", "true");
    container.prepend(glider);
  }

  const updateGlider = (instant = false) => {
    const active = container.querySelector<HTMLButtonElement>(`${buttonSelector}.is-active`) ?? buttons[0];
    if (!active || !glider) return;
    if (instant) {
      glider.style.transition = "none";
    }
    glider.style.width = `${active.offsetWidth}px`;
    glider.style.transform = `translate3d(${active.offsetLeft}px, 0, 0)`;
    if (instant) {
      void glider.offsetWidth;
      glider.style.transition = "";
    }
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      buttons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("is-active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });
      updateGlider(false);
      onSelect?.(btn);
    });
  });

  // Initial position without animating from 0
  requestAnimationFrame(() => updateGlider(true));
  if ("fonts" in document) {
    void document.fonts.ready.then(() => updateGlider(true));
  }

  const onResize = () => updateGlider(true);
  window.addEventListener("resize", onResize, { passive: true });
  return () => window.removeEventListener("resize", onResize);
}

/**
 * Smoothly animates tabular numeric text readouts (StepsCountingAnimation pattern).
 */
export function tweenNumber(
  node: HTMLElement | null,
  from: number,
  to: number,
  format: (n: number) => string,
  durationMs = 420
): void {
  if (!node) return;
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.classList.contains("calm-motion")
  ) {
    node.textContent = format(to);
    return;
  }
  const start = performance.now();
  const tick = (now: number) => {
    const p = Math.min(1, (now - start) / durationMs);
    // SwiftUI easeOut curve approximation
    const eased = 1 - Math.pow(1 - p, 3);
    const val = p >= 1 ? to : from + (to - from) * eased;
    node.textContent = format(val);
    if (p < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
