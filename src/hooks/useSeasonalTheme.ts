import { useEffect, useState } from "react";
import { type Season, seasonById, seasonFor } from "@/config/seasonal";

/**
 * The season in force right now, or null.
 *
 * Deliberately returns null on the first render, including on the server.
 * The site is prerendered to static HTML at build time, so anything baked in
 * here would be frozen at whatever date the build ran — a December build would
 * still be snowing in March. Deciding on the client, after mount, is what lets
 * the schedule in seasonal.ts mean anything, and it keeps the server and first
 * client render identical so hydration stays quiet.
 *
 * `?season=christmas` previews a season out of window and `?season=none`
 * suppresses one, so a theme can be shown to someone for approval in November
 * without lying to the public.
 */
export const useSeasonalTheme = (): Season | null => {
  const [season, setSeason] = useState<Season | null>(null);

  useEffect(() => {
    const resolve = () => {
      const wanted = new URLSearchParams(window.location.search).get("season");
      if (wanted === "none") return null;
      if (wanted) return seasonById(wanted);
      return seasonFor(new Date());
    };

    setSeason(resolve());

    // A tab left open across the end of a window would otherwise keep the
    // decorations up indefinitely. Re-checking hourly costs nothing and means
    // the site is never wishing anyone a merry Christmas in January.
    const timer = window.setInterval(() => setSeason(resolve()), 60 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  return season;
};
