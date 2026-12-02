import React, { useEffect, useMemo, useState } from "react";
import { Snowflake, X } from "lucide-react";
import { useSeasonalTheme } from "@/hooks/useSeasonalTheme";

/**
 * The festive layer.
 *
 * Deliberately restrained. The brand is navy and amber all year and a seasonal
 * theme that recolours it stops looking like Cruzian, so this adds a greeting
 * and some weather on top of the existing palette rather than replacing it.
 *
 * Renders nothing at all outside a season, which is most of the year.
 */

/** One flake's randomised flight, fixed at mount so it does not jump on re-render. */
type Flake = {
  left: number;
  delay: number;
  duration: number;
  size: number;
  opacity: number;
};

const SNOW_KEYFRAMES = `
@keyframes cruzian-fall {
  0%   { transform: translate3d(0, -10vh, 0) rotate(0deg); }
  100% { transform: translate3d(var(--drift), 110vh, 0) rotate(360deg); }
}`;

const Snow: React.FC = () => {
  // Honour the OS setting. Drifting snow across every page is exactly the kind
  // of ambient motion people turn this on to avoid.
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAllowed(!mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const flakes = useMemo<Flake[]>(
    () =>
      Array.from({ length: 24 }, () => ({
        left: Math.random() * 100,
        delay: Math.random() * 12,
        duration: 9 + Math.random() * 9,
        size: 3 + Math.random() * 5,
        opacity: 0.25 + Math.random() * 0.35,
      })),
    [],
  );

  if (!allowed) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
    >
      <style>{SNOW_KEYFRAMES}</style>
      {flakes.map((f, i) => (
        <span
          key={i}
          className="absolute top-0 rounded-full bg-white"
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            boxShadow: "0 0 4px rgba(255,255,255,.8)",
            animation: `cruzian-fall ${f.duration}s linear ${f.delay}s infinite`,
            ["--drift" as string]: `${Math.random() * 80 - 40}px`,
          }}
        />
      ))}
    </div>
  );
};

export const SeasonalDecorations: React.FC = () => {
  const season = useSeasonalTheme();
  const [dismissed, setDismissed] = useState(false);

  // Dismissal is remembered per season, so next year's greeting is not already
  // hidden by a click somebody made this year.
  const key = season ? `cruzian.seasonal.${season.id}` : null;

  useEffect(() => {
    if (!key) return;
    try {
      setDismissed(localStorage.getItem(key) === "1");
    } catch {
      setDismissed(false);
    }
  }, [key]);

  if (!season) return null;

  const hide = () => {
    setDismissed(true);
    try {
      if (key) localStorage.setItem(key, "1");
    } catch {
      /* Private browsing. The greeting simply returns next visit. */
    }
  };

  return (
    <>
      {season.decoration === "snow" && <Snow />}

      {!dismissed && (
        <div className="relative z-50 bg-gradient-to-r from-[#0B1B3D] via-[#12264f] to-[#0B1B3D] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex items-center justify-center gap-2.5">
            <Snowflake className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
            <p className="text-[12px] sm:text-[13px] font-semibold tracking-wide text-center">
              {season.greeting}
            </p>
            <button
              type="button"
              onClick={hide}
              aria-label="Hide the seasonal greeting"
              className="absolute right-3 p-1 rounded text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
