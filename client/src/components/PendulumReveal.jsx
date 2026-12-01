import { useCallback, useEffect, useRef, useState } from "react";

/**
 * PendulumReveal
 * ---------------------------------------------------------------
 * A swinging pendulum whose string acts as a moving wipe line.
 * Left of the string  -> the "answer" headline (e.g. ARRIVED.)
 * Right of the string -> the "question" headline (e.g. SPACE FEELING EMPTY?)
 * As the pendulum swings, one headline is revealed while the other hides.
 * Each time the pendulum reaches the right extreme (question fully hidden)
 * the question is swapped, and after every question has played the whole
 * scene re-themes to the next subcategory tab (New Arrivals -> Living Room -> ...).
 *
 * Requirements: React 18+, Tailwind CSS 3.x+. No other dependencies.
 * Uses CSS container-query units (cqw) for fluid sizing.
 */

const FONT_CSS = `@import url('https://fonts.googleapis.com/css2?family=Anton&family=Inter:wght@300;500;600;700;800&display=swap');`;

const DISPLAY = "'Anton', 'Impact', 'Arial Narrow', sans-serif";
const UI = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";

const THEMES = [
  {
    id: "new-arrivals",
    tab: "New Arrivals",
    dot: "#F1E4D0",
    brand: ["HomeDecor", "new in"],
    mark: "N",
    cta: "Shop new arrivals",
    answer: "ARRIVED.",
    questions: ["SPACE FEELING EMPTY?", "READY FOR A REFRESH?"],
    footer: "SEASONAL PIECES · HANDPICKED FOR MODERN HOMES",
    url: "homedecor",
    bg: "radial-gradient(120% 85% at 50% 38%, #F4E9D9 0%, #EBDCC7 65%, #E3D1B9 100%)",
    ink: "#2A1810",
    questionInk: "#B88C5D",
    muted: "#9E7448",
    ctaBg: "#A67C52",
    ctaInk: "#FFFFFF",
    tabsBg: "#2B2B2B",
    tabInk: "#FFFFFF",
    badgeBg: "#2A1E17",
    badgeInk: "#F1E4D0",
    string: "#111111",
    shadow: "rgba(60,35,15,0.35)",
  },
  {
    id: "living-room",
    tab: "Living Room",
    dot: "#C4A77D",
    brand: ["HomeDecor", "living"],
    mark: "L",
    cta: "Shop living room",
    answer: "COZY.",
    questions: ["SOFA CORNER TOO BARE?", "NEED WARMER TEXTURES?"],
    footer: "COFFEE TABLES · ACCENT CHAIRS · WOVEN THROWS",
    url: "homedecor",
    bg: "radial-gradient(90% 60% at 62% 48%, #2E2E2E 0%, #171717 58%, #0D0D0D 100%)",
    ink: "#F4EEE6",
    questionInk: "#6E6A64",
    muted: "#9A938A",
    ctaBg: "#C4A77D",
    ctaInk: "#171717",
    tabsBg: "rgba(255,255,255,0.08)",
    tabInk: "#F4EEE6",
    badgeBg: "#C4A77D",
    badgeInk: "#171717",
    string: "#CDC4AE",
    shadow: "rgba(0,0,0,0.6)",
  },
  {
    id: "bedroom",
    tab: "Bedroom",
    dot: "#FF7B47",
    brand: ["HomeDecor", "bedroom"],
    mark: "B",
    cta: "Shop bedroom",
    answer: "RESTFUL.",
    questions: ["BEDDING FEELING FLAT?", "CRAVING CALMER NIGHTS?"],
    footer: "ORGANIC LINEN · SOFT LIGHTING · SERENE LAYERS",
    url: "homedecor",
    bg: "radial-gradient(100% 70% at 50% 40%, #1B2D63 0%, #11214F 60%, #0A1535 100%)",
    ink: "#FFFFFF",
    questionInk: "#4B62A8",
    muted: "#8BA0DE",
    ctaBg: "#FF7B47",
    ctaInk: "#0A1535",
    tabsBg: "rgba(255,255,255,0.09)",
    tabInk: "#FFFFFF",
    badgeBg: "#FF7B47",
    badgeInk: "#0A1535",
    string: "#FF9A6B",
    shadow: "rgba(0,0,0,0.5)",
  },
  {
    id: "decor",
    tab: "Decor",
    dot: "#E8337F",
    brand: ["HomeDecor", "decor"],
    mark: "D",
    cta: "Shop decor",
    answer: "CURATED.",
    questions: ["SHELVES LOOKING PLAIN?", "MISSING THE FINISHING TOUCH?"],
    footer: "CERAMIC VASES · SCULPTURAL ACCENTS · WALL ART",
    url: "homedecor",
    bg: "radial-gradient(110% 80% at 50% 40%, #FFE6EE 0%, #FFD4E2 65%, #F8C0D2 100%)",
    ink: "#55102F",
    questionInk: "#D97B9F",
    muted: "#B84C78",
    ctaBg: "#D83474",
    ctaInk: "#FFF5F8",
    tabsBg: "#3A1224",
    tabInk: "#FFFFFF",
    badgeBg: "#D83474",
    badgeInk: "#FFF5F8",
    string: "#55102F",
    shadow: "rgba(120,20,60,0.35)",
  },
  {
    id: "kitchen",
    tab: "Kitchen",
    dot: "#C8F23A",
    brand: ["HomeDecor", "kitchen"],
    mark: "K",
    cta: "Shop kitchen",
    answer: "CRAFTED.",
    questions: ["TABLE READY FOR GUESTS?", "UPGRADING DINNERWARE?"],
    footer: "STONEWARE PLATES · SERVING BOARDS · GLASSWARE",
    url: "homedecor",
    bg: "radial-gradient(100% 70% at 50% 40%, #16301B 0%, #0D1F11 60%, #07130A 100%)",
    ink: "#D6F763",
    questionInk: "#3B6142",
    muted: "#74A169",
    ctaBg: "#C8F23A",
    ctaInk: "#07130A",
    tabsBg: "rgba(255,255,255,0.08)",
    tabInk: "#E9F7C0",
    badgeBg: "#C8F23A",
    badgeInk: "#07130A",
    string: "#C8F23A",
    shadow: "rgba(0,0,0,0.55)",
  },
  {
    id: "sale",
    tab: "Sale",
    dot: "#EF4444",
    brand: ["HomeDecor", "sale"],
    mark: "%",
    cta: "Shop offers",
    answer: "ON SALE.",
    questions: ["WAITING FOR A SIGN?", "EYEING THAT PIECE ALL WEEK?"],
    footer: "LIMITED SEASONAL MARKDOWNS · WHILE STOCK LASTS",
    url: "homedecor",
    bg: "radial-gradient(110% 80% at 50% 40%, #3E1512 0%, #240B09 62%, #150605 100%)",
    ink: "#FFF1EB",
    questionInk: "#8F4A43",
    muted: "#D98A82",
    ctaBg: "#EF4444",
    ctaInk: "#FFFFFF",
    tabsBg: "rgba(255,255,255,0.09)",
    tabInk: "#FFE4DF",
    badgeBg: "#EF4444",
    badgeInk: "#FFFFFF",
    string: "#FCA5A5",
    shadow: "rgba(0,0,0,0.58)",
  },
];

const SPEEDS = [
  { id: "calm", label: "Calm", period: 4.6 },
  { id: "steady", label: "Steady", period: 3.6 },
  { id: "brisk", label: "Brisk", period: 2.6 },
];

const DEFAULT_SWING = 0.38; // minimum swing in radians (~22deg)

function buildClipPaths(xT, xB, w, h) {
  if (xT <= 0 && xB <= 0) {
    return {
      answer: "inset(0 100% 0 0)",
      question: "none",
    };
  }
  if (xT >= w && xB >= w) {
    return {
      answer: "none",
      question: "inset(0 0 0 100%)",
    };
  }

  const yAt = (xTarget) => (xB === xT ? 0 : (h * (xTarget - xT)) / (xB - xT));

  const aPts = [];
  if (xT >= w) {
    aPts.push("0px 0px", `${w}px 0px`, `${w}px ${yAt(w)}px`);
  } else if (xT > 0) {
    aPts.push("0px 0px", `${xT}px 0px`);
  } else {
    aPts.push(`0px ${yAt(0)}px`);
  }
  if (xB >= w) {
    aPts.push(`${w}px ${yAt(w)}px`, `${w}px ${h}px`, `0px ${h}px`);
  } else if (xB > 0) {
    aPts.push(`${xB}px ${h}px`, `0px ${h}px`);
  } else {
    aPts.push(`0px ${yAt(0)}px`);
  }

  const qPts = [];
  if (xT <= 0) {
    qPts.push(`0px ${yAt(0)}px`, "0px 0px", `${w}px 0px`);
  } else if (xT < w) {
    qPts.push(`${xT}px 0px`, `${w}px 0px`);
  } else {
    qPts.push(`${w}px ${yAt(w)}px`);
  }
  if (xB >= w) {
    qPts.push(`${w}px ${yAt(w)}px`);
  } else if (xB > 0) {
    qPts.push(`${w}px ${h}px`, `${xB}px ${h}px`);
  } else {
    qPts.push(`${w}px ${h}px`, `0px ${h}px`, `0px ${yAt(0)}px`);
  }

  return {
    answer: `polygon(${aPts.join(", ")})`,
    question: `polygon(${qPts.join(", ")})`,
  };
}

export default function PendulumReveal({
  autoPlay = true,
  initialTheme = 0,
  themes = THEMES,
  className = "",
  onCtaClick,
}) {
  const safeInitial = Math.min(Math.max(initialTheme, 0), themes.length - 1);
  const [pos, setPos] = useState({ t: safeInitial, q: 0 });
  const [auto, setAuto] = useState(autoPlay);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [panelOpen, setPanelOpen] = useState(false);

  const theme = themes[pos.t] || themes[0];
  const question = theme.questions[pos.q % theme.questions.length];

  const sceneRef = useRef(null);
  const cellRef = useRef(null);
  const ropeRef = useRef(null);
  const lineRef = useRef(null);
  const answerRef = useRef(null);
  const questionRef = useRef(null);
  const tabsRef = useRef(null);

  // latest values for the animation loop without restarting it
  const live = useRef({ auto, period: SPEEDS[speedIdx].period, themes });
  useEffect(() => {
    live.current = { auto, period: SPEEDS[speedIdx].period, themes };
  }, [auto, speedIdx, themes]);

  const advance = useCallback(() => {
    setPos((p) => {
      const list = live.current.themes;
      const n = list[p.t]?.questions.length || 1;
      if (p.q + 1 < n) return { t: p.t, q: p.q + 1 };
      return live.current.auto
        ? { t: (p.t + 1) % list.length, q: 0 }
        : { t: p.t, q: 0 };
    });
  }, []);

  // ---- pendulum + wipe loop (writes straight to the DOM, no re-renders) ----
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf;
    let last = performance.now();
    let phase = 0; // 0 = right extreme -> the answer headline is fully shown
    let armed = false;

    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!reduce) phase += (dt * 2 * Math.PI) / live.current.period;

      const scene = sceneRef.current;
      const cell = cellRef.current;
      const rope = ropeRef.current;
      const line = lineRef.current;
      const a = answerRef.current;
      const q = questionRef.current;

      const c = Math.cos(phase);

      if (scene && cell && rope && line && a && q) {
        const sr = scene.getBoundingClientRect();
        const cr = cell.getBoundingClientRect();
        const W = sr.width;
        const H = sr.height;
        const w = cr.width;
        const h = cr.height;

        if (W > 0 && H > 0 && w > 0 && h > 0) {
          // Adapt pivot height and swing amplitude to both mobile and wide laptop viewports
          const pivotUp = Math.max(140, W * 0.42, H * 0.3);
          const px = W / 2;
          const py = -pivotUp;

          const off = cr.left - sr.left;
          const yT = cr.top - sr.top;
          const yB = yT + h;
          const dyT = Math.max(1, yT - py);

          const halfSpan = Math.max(px - off, off + w - px) + 14;
          const maxSwing = Math.min(
            0.62,
            Math.max(DEFAULT_SWING, Math.atan(halfSpan / dyT))
          );
          const s = maxSwing * c; // + = badge swings to the right

          const targetBobY = Math.min(H * 0.68, Math.max(H * 0.58, yB + H * 0.08));
          const L = targetBobY + pivotUp;

          rope.style.transform = `translate(${px}px, ${py}px) rotate(${-s}rad)`;
          line.style.height = `${L}px`;

          // x of the string at the top / bottom of the headline row (cell coordinates)
          const tan = Math.tan(s);
          const xT = px + (yT - py) * tan - off;
          const xB = px + (yB - py) * tan - off;

          const clips = buildClipPaths(xT, xB, w, h);
          a.style.clipPath = clips.answer;
          q.style.clipPath = clips.question;
        }
      }

      // at the right extreme the question is completely hidden -> safe to swap it
      if (!reduce) {
        if (armed && c > 0.985) {
          armed = false;
          advance();
        } else if (!armed && c < 0.5) {
          armed = true;
        }
      }

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [advance]);

  // keep the active tab in view in the horizontally scrolling pill
  useEffect(() => {
    const bar = tabsRef.current;
    const el = bar?.querySelector('[aria-selected="true"]');
    if (!bar || !el) return;
    bar.scrollTo({
      left: el.offsetLeft - (bar.clientWidth - el.clientWidth) / 2,
      behavior: "smooth",
    });
  }, [pos.t]);

  const headline = {
    fontFamily: DISPLAY,
    fontSize: "clamp(2.35rem, 10.5cqw, 5.25rem)",
    lineHeight: 0.94,
    letterSpacing: "0.005em",
  };

  return (
    <section
      ref={sceneRef}
      aria-label="Swinging pendulum reveal"
      className={`relative h-[clamp(440px,66dvh,600px)] sm:h-[clamp(490px,70dvh,650px)] lg:h-[clamp(520px,72dvh,680px)] w-full select-none overflow-hidden rounded-[24px] sm:rounded-[32px] lg:rounded-[36px] shadow-[0_24px_60px_-18px_rgba(0,0,0,0.22)] ${className}`}
      style={{ containerType: "inline-size", fontFamily: UI }}
    >
      <style>{FONT_CSS}</style>

      {/* backgrounds crossfade between themes */}
      {themes.map((t, i) => (
        <div
          key={t.id}
          aria-hidden
          className="absolute inset-0 transition-opacity duration-700"
          style={{ background: t.bg, opacity: i === pos.t ? 1 : 0 }}
        />
      ))}

      {/* screen-reader copy of what is currently visible */}
      <p className="sr-only" aria-live="polite">
        {theme.answer} {question}
      </p>

      {/* top bar: brand + CTA */}
      <header className="relative z-20 flex items-center justify-between gap-3 px-4 pt-4 sm:px-7 sm:pt-6 lg:px-10 lg:pt-7">
        <div
          className="flex items-center gap-2 sm:gap-2.5 text-[15px] sm:text-[17px] lg:text-[19px] transition-colors duration-700"
          style={{ color: theme.ink }}
        >
          <span
            className="h-[13px] w-[13px] sm:h-[15px] sm:w-[15px] rounded-[4px] transition-colors duration-700"
            style={{ background: theme.ink }}
          />
          <span>
            <b className="font-extrabold">{theme.brand[0]}</b>{" "}
            <span className="font-light">{theme.brand[1]}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={() => onCtaClick?.(theme)}
          className="cursor-pointer rounded-full px-3.5 py-1.5 sm:px-5 sm:py-2 text-[12px] sm:text-[13px] lg:text-[14px] font-bold transition-all duration-300 hover:opacity-90 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          style={{ background: theme.ctaBg, color: theme.ctaInk }}
        >
          {theme.cta}
        </button>
      </header>

      {/* theme tabs */}
      <div className="relative z-20 mt-3 sm:mt-4 px-3 sm:px-7 lg:px-10 flex sm:justify-center">
        <div
          ref={tabsRef}
          role="tablist"
          aria-label="Pick a theme"
          className="flex w-full sm:w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1 sm:p-1.5 transition-colors duration-700 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          style={{ background: theme.tabsBg }}
        >
          {themes.map((t, i) => {
            const active = i === pos.t;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setAuto(false);
                  setPos({ t: i, q: 0 });
                }}
                className="flex shrink-0 cursor-pointer items-center gap-1.5 sm:gap-2 rounded-full px-3 py-1.5 sm:px-3.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                style={
                  active
                    ? { background: "#FFFFFF", color: "#141414" }
                    : { color: theme.tabInk }
                }
              >
                <span
                  className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full"
                  style={{ background: t.dot }}
                />
                {t.tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* headline row: both lines stacked, each clipped by the string */}
      <div
        ref={cellRef}
        aria-hidden
        className="absolute inset-x-0 mx-auto w-[88%] sm:w-[82%] max-w-[780px] top-[42%] sm:top-[41%] grid -translate-y-1/2"
      >
        <div
          ref={answerRef}
          className="col-start-1 row-start-1 flex items-center justify-center px-2 sm:px-6 text-center uppercase transition-colors duration-700"
          style={{ ...headline, color: theme.ink }}
        >
          {theme.answer}
        </div>
        <div
          ref={questionRef}
          className="col-start-1 row-start-1 flex items-center justify-center px-2 sm:px-6 text-center uppercase transition-colors duration-700 [text-wrap:balance]"
          style={{ ...headline, color: theme.questionInk }}
        >
          {question}
        </div>
      </div>

      {/* pendulum: pivot is above the scene, rope + badge rotate together */}
      <div
        ref={ropeRef}
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-30 flex w-0 origin-top-left flex-col items-center will-change-transform"
      >
        <div
          ref={lineRef}
          className="w-[2px] shrink-0 transition-colors duration-700"
          style={{ background: theme.string, height: 600 }}
        />
        <div
          className="relative -mt-[3px] grid aspect-square w-[clamp(56px,15cqw,90px)] place-items-center rounded-[22%] transition-colors duration-700"
          style={{
            background: theme.badgeBg,
            color: theme.badgeInk,
            fontFamily: DISPLAY,
            fontSize: "clamp(1.35rem, 6cqw, 2.05rem)",
            boxShadow: `0 28px 32px -8px ${theme.shadow}, inset 0 1px 0 rgba(255,255,255,0.18), inset 0 -3px 6px rgba(0,0,0,0.18)`,
          }}
        >
          <span
            className="absolute -top-[5px] h-[9px] w-[9px] rounded-full border-2 transition-colors duration-700"
            style={{ borderColor: theme.string, background: theme.badgeBg }}
          />
          {theme.mark}
        </div>
      </div>

      {/* bottom bar: footer + swing speed control */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex items-end justify-between gap-3 px-4 pb-4 sm:px-7 sm:pb-6 lg:px-10 lg:pb-7">
        <footer className="pointer-events-auto min-w-0">
          <p
            className="text-[10px] sm:text-[11px] lg:text-xs font-bold uppercase tracking-[0.05em] transition-colors duration-700"
            style={{ color: theme.ink }}
          >
            {theme.footer}
          </p>
          <p
            className="mt-1 text-[12px] sm:text-[13px] font-medium transition-colors duration-700"
            style={{ color: theme.muted }}
          >
            {theme.url}
          </p>
        </footer>

        <div className="pointer-events-auto flex shrink-0 flex-col items-end gap-2">
          {panelOpen && (
            <div
              role="radiogroup"
              aria-label="Swing speed"
              className="flex gap-1 rounded-full bg-[#141414] p-1 shadow-lg"
            >
              {SPEEDS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={i === speedIdx}
                  onClick={() => setSpeedIdx(i)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 sm:px-3 sm:py-1.5 text-[11px] sm:text-[12px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${i === speedIdx
                      ? "bg-white text-neutral-900"
                      : "text-white/80 hover:text-white"
                    }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            aria-expanded={panelOpen}
            onClick={() => setPanelOpen((o) => !o)}
            className="flex cursor-pointer items-center gap-1.5 sm:gap-2 rounded-full bg-[#141414] px-3.5 py-2 sm:px-4 sm:py-2.5 text-[12px] sm:text-[14px] font-semibold text-white shadow-lg transition-transform active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden
            >
              <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
              <circle cx="16" cy="7" r="2" />
              <circle cx="8" cy="17" r="2" />
            </svg>
            Customise
          </button>
        </div>
      </div>
    </section>
  );
}
