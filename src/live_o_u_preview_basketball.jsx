"use client";
import React, { useEffect, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function fmt(n, d = 1) {
  if (!Number.isFinite(n)) return "—";
  return n.toFixed(d);
}

export default function LiveTotalsPreview() {
  const [home, setHome] = useState(30);
  const [away, setAway] = useState(22);

  const [gameMinutes, setGameMinutes] = useState("40");
  const [timeMode, setTimeMode] = useState("remaining"); // remaining | played
  const [minutesPlayed, setMinutesPlayed] = useState(14);
  const [minutesRemaining, setMinutesRemaining] = useState(26);

  const [line, setLine] = useState(165.5);
  const [includeOT, setIncludeOT] = useState(true);

  // Quick context toggles (not required, but adds smarter guidance)
  const [foulHeavy, setFoulHeavy] = useState(false);
  const [hot3s, setHot3s] = useState(false);
  const [pressing, setPressing] = useState(false);

  const gm = Number(gameMinutes);

  // Presets: save & load to localStorage
  useEffect(() => {
    const saved = localStorage.getItem("basketball-presets-latest");
    if (saved) {
      try {
        const p = JSON.parse(saved);
        setHome(p.home ?? home);
        setAway(p.away ?? away);
        setGameMinutes(String(p.gameMinutes ?? gameMinutes));
        setTimeMode(p.timeMode ?? timeMode);
        setMinutesPlayed(p.minutesPlayed ?? minutesPlayed);
        setMinutesRemaining(p.minutesRemaining ?? minutesRemaining);
        setLine(p.line ?? line);
        setIncludeOT(p.includeOT ?? includeOT);
      } catch {}
    }
    // Load a pinned preset if requested from Home
    const toLoadId = localStorage.getItem("preset-to-load");
    if (toLoadId) {
      try {
        const pins = JSON.parse(localStorage.getItem("pinned-presets") || "[]");
        const pin = pins.find((x) => x.id === toLoadId);
        if (pin && pin.data) {
          setHome(pin.data.home ?? home);
          setAway(pin.data.away ?? away);
          setGameMinutes(String(pin.data.gameMinutes ?? gameMinutes));
          setTimeMode(pin.data.timeMode ?? timeMode);
          setMinutesPlayed(pin.data.minutesPlayed ?? minutesPlayed);
          setMinutesRemaining(pin.data.minutesRemaining ?? minutesRemaining);
          setLine(pin.data.line ?? line);
          setIncludeOT(pin.data.includeOT ?? includeOT);
          setFoulHeavy(pin.data.foulHeavy ?? foulHeavy);
          setHot3s(pin.data.hot3s ?? hot3s);
          setPressing(pin.data.pressing ?? pressing);
          // log activity
          const entry = {
            type: "load-preset",
            ts: Date.now(),
            summary: `Loaded pinned preset '${pin.name}'`,
          };
          const recent = JSON.parse(
            localStorage.getItem("recent-activity") || "[]"
          );
          recent.unshift(entry);
          localStorage.setItem(
            "recent-activity",
            JSON.stringify(recent.slice(0, 20))
          );
        }
      } catch {}
      localStorage.removeItem("preset-to-load");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const savePreset = () => {
    const payload = {
      home,
      away,
      gameMinutes: Number(gameMinutes),
      timeMode,
      minutesPlayed,
      minutesRemaining,
      line,
      includeOT,
      foulHeavy,
      hot3s,
      pressing,
    };
    localStorage.setItem("basketball-presets-latest", JSON.stringify(payload));
    // Log recent activity
    const entry = {
      type: "save-preset",
      ts: Date.now(),
      summary: `Saved preset: ${home}-${away}, ${gameMinutes}m, ${
        timeMode === "played" ? minutesPlayed : minutesRemaining
      } ${timeMode}`,
    };
    const recent = JSON.parse(localStorage.getItem("recent-activity") || "[]");
    recent.unshift(entry);
    localStorage.setItem(
      "recent-activity",
      JSON.stringify(recent.slice(0, 20))
    );
  };

  const pinPreset = () => {
    const pin = {
      id: `${Date.now()}`,
      ts: Date.now(),
      name: `Preset ${new Date().toLocaleString()}`,
      data: {
        home,
        away,
        gameMinutes: Number(gameMinutes),
        timeMode,
        minutesPlayed,
        minutesRemaining,
        line,
        includeOT,
        foulHeavy,
        hot3s,
        pressing,
      },
    };
    const pins = JSON.parse(localStorage.getItem("pinned-presets") || "[]");
    pins.unshift(pin);
    localStorage.setItem("pinned-presets", JSON.stringify(pins.slice(0, 10)));
    // Log activity
    const entry = {
      type: "pin-preset",
      ts: Date.now(),
      summary: `Pinned preset '${pin.name}'`,
    };
    const recent = JSON.parse(localStorage.getItem("recent-activity") || "[]");
    recent.unshift(entry);
    localStorage.setItem(
      "recent-activity",
      JSON.stringify(recent.slice(0, 20))
    );
  };

  // Keep time fields consistent
  const normalized = useMemo(() => {
    let mp = Number(minutesPlayed);
    let mr = Number(minutesRemaining);

    if (timeMode === "played") {
      mp = clamp(mp, 0, gm);
      mr = gm - mp;
    } else {
      mr = clamp(mr, 0, gm);
      mp = gm - mr;
    }
    return { mp, mr };
  }, [minutesPlayed, minutesRemaining, timeMode, gm]);

  const results = useMemo(() => {
    const total = Number(home) + Number(away);
    const mp = normalized.mp;
    const mr = normalized.mr;
    const eps = 1e-9;
    const ppm = total / Math.max(mp, eps);
    const projReg = ppm * gm;

    // Estimate OT inflation dynamically: expected OT duration ~5 minutes.
    // Apply a league-specific multiplier based on game minutes: 40→NCAA (slightly lower), 48→NBA (slightly higher).
    const leagueMultiplier = gm === 48 ? 1.08 : 0.98;
    const otEstimate = clamp(ppm * 5 * leagueMultiplier, 4, 12);
    // If OT is NOT included, deflate the line by the estimated OT contribution.
    const effectiveLine = Number(includeOT ? line : Number(line) - otEstimate);

    // Adjustment band
    let lowHaircut = 0.1;
    let highHaircut = 0.2;
    if (foulHeavy) {
      lowHaircut -= 0.03;
      highHaircut -= 0.05;
    }
    if (pressing) {
      lowHaircut -= 0.03;
      highHaircut -= 0.05;
    }
    if (hot3s) {
      lowHaircut += 0.05;
      highHaircut += 0.07;
    }
    lowHaircut = clamp(lowHaircut, 0.0, 0.35);
    highHaircut = clamp(highHaircut, 0.0, 0.45);

    const adjHigh = projReg * (1 - lowHaircut);
    const adjLow = projReg * (1 - highHaircut);

    const needed = effectiveLine - total;
    const reqPPM = needed / Math.max(mr, eps);
    const paceGap = reqPPM - ppm;

    let call = "PASS / WAIT";
    let rationale = [];
    if (adjLow > effectiveLine) {
      call = "LEAN OVER";
      rationale.push("Even the conservative projection band clears the line.");
    } else if (adjHigh < effectiveLine) {
      call = "LEAN UNDER";
      rationale.push(
        "Even the optimistic projection band stays below the line."
      );
    } else {
      rationale.push(
        "Projection range overlaps the line (borderline). Re-check in 2–3 minutes."
      );
    }
    if (Number.isFinite(paceGap)) {
      if (paceGap > 0.6)
        rationale.push("To go OVER, the game must speed up A LOT from here.");
      else if (paceGap > 0.25)
        rationale.push(
          "To go OVER, the game needs a noticeable pace increase."
        );
      else if (paceGap < -0.25)
        rationale.push("OVER is more likely if current pace holds.");
    }
    if (includeOT) {
      rationale.push(
        `Line includes OT (inflation ~${fmt(
          otEstimate,
          1
        )} pts based on current pace${
          gm === 48 ? "; NBA rules" : "; NCAA rules"
        }).`
      );
    } else {
      rationale.push(
        `OT not included: regulation-only line (deflated by ~${fmt(
          otEstimate,
          1
        )} pts${gm === 48 ? "; NBA rules" : "; NCAA rules"}).`
      );
    }
    if (foulHeavy)
      rationale.push(
        "Foul-heavy context supports higher totals (FTs stop the clock)."
      );
    if (pressing)
      rationale.push(
        "Pressing/turnovers can create easy buckets (supports higher totals)."
      );
    if (hot3s)
      rationale.push(
        "Hot 3-point shooting often regresses (be cautious on OVER)."
      );

    const distance = Math.min(
      Math.abs(adjLow - effectiveLine),
      Math.abs(adjHigh - effectiveLine)
    );
    let confidence = 50;
    if (call !== "PASS / WAIT") {
      confidence = clamp(55 + distance * 2, 55, 90);
      if (hot3s && call === "LEAN OVER")
        confidence = clamp(confidence - 10, 40, 90);
      if ((foulHeavy || pressing) && call === "LEAN OVER")
        confidence = clamp(confidence + 5, 40, 90);
    } else {
      confidence = clamp(40 + distance, 35, 60);
    }

    return {
      total,
      mp,
      mr,
      ppm,
      projReg,
      adjLow,
      adjHigh,
      needed,
      reqPPM,
      call,
      rationale,
      confidence,
      effectiveLine,
    };
  }, [home, away, normalized, gm, line, includeOT, foulHeavy, hot3s, pressing]);

  const setExample = () => {
    // Example from your last message: Santa Clara 30, San Diego 22, 26 min remaining, line 165.5
    setHome(30);
    setAway(22);
    setGameMinutes("40");
    setTimeMode("remaining");
    setMinutesRemaining(26);
    setLine(165.5);
    setIncludeOT(true);
    setFoulHeavy(false);
    setHot3s(false);
    setPressing(false);
  };

  return (
    <div className="w-full">
      <div className="mx-auto max-w-5xl space-y-6">
        <Card className="rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <CardContent className="p-6 space-y-6">
            {/* Global page header shows the title; keep calculator body minimal */}

            {/* Inline instructions for using the calculator */}
            <div className="mb-3 text-sm md:text-base font-medium text-zinc-700 dark:text-zinc-300">
              Enter the live score, the time, and the current O/U line.
            </div>
            {/* Input rows wrapper adds vertical spacing between rows (tighter) */}
            <div className="space-y-4">
              {/* Row 1: Home, Away, O/U line (always-horizontal flex with larger gap spacing) */}
              <div className="flex justify-center items-end flex-nowrap overflow-visible px-2 mb-6">
                <div className="w-[260px] max-w-[280px] mr-16">
                  <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="h-4 w-4 text-zinc-500"
                      >
                        <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm3.5 11.5a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0z" />
                      </svg>
                      <span>Home score</span>
                    </div>
                    <Input
                      className="w-full"
                      type="number"
                      value={home}
                      onChange={(e) => setHome(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div
                  className="w-8 flex-shrink-0 bg-red-300/60 rounded"
                  aria-hidden="true"
                  title="spacer"
                ></div>
                <div className="w-[260px] max-w-[280px] mr-16">
                  <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="h-4 w-4 text-zinc-500"
                      >
                        <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-3.5 8.5a3.5 3.5 0 107 0 3.5 3.5 0 00-7 0z" />
                      </svg>
                      <span>Away score</span>
                    </div>
                    <Input
                      className="w-full"
                      type="number"
                      value={away}
                      onChange={(e) => setAway(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div
                  className="w-8 flex-shrink-0 bg-red-300/60 rounded"
                  aria-hidden="true"
                  title="spacer"
                ></div>
                <div className="w-[260px] max-w-[280px]">
                  <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        className="h-4 w-4 text-zinc-500"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="9"></circle>
                        <line x1="8" y1="12" x2="16" y2="12"></line>
                        <line x1="12" y1="8" x2="12" y2="10"></line>
                      </svg>
                      <span>O/U line</span>
                    </div>
                    <Input
                      className="w-full"
                      type="number"
                      step="0.5"
                      value={line}
                      onChange={(e) => setLine(Number(e.target.value))}
                    />
                  </div>
                </div>
              </div>

              {/* Tiny spacer between rows */}
              <div className="h-px"></div>
              {/* Row 2: Game minutes, Time input, Minutes field (always-horizontal flex with explicit spacers) */}
              <div className="flex justify-center items-end flex-nowrap overflow-visible px-2 mb-6">
                <div className="w-[260px] max-w-[280px] mr-16">
                  <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="h-4 w-4 text-zinc-500"
                      >
                        <path d="M12 7V3m0 4a5 5 0 015 5m-5-5a5 5 0 00-5 5m5 9a9 9 0 100-18 9 9 0 000 18z" />
                      </svg>
                      <span>Game minutes</span>
                    </div>
                    <Select value={gameMinutes} onValueChange={setGameMinutes}>
                      <SelectTrigger>
                        <SelectValue
                          value={gameMinutes}
                          placeholder="Select"
                          formatValue={(v) => {
                            if (v === "40") return "40 (College)";
                            if (v === "48") return "48 (NBA/Pro)";
                            return v;
                          }}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="40">40 (College)</SelectItem>
                        <SelectItem value="48">48 (NBA/Pro)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div
                  className="w-8 flex-shrink-0 bg-red-300/60 rounded"
                  aria-hidden="true"
                  title="spacer"
                ></div>
                <div className="w-[260px] max-w-[280px] mr-16">
                  <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                    <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="h-4 w-4 text-zinc-500"
                      >
                        <path d="M12 8v5l3 2m7-3a10 10 0 11-20 0 10 10 0 0120 0z" />
                      </svg>
                      <span>Time input</span>
                    </div>
                    <Select value={timeMode} onValueChange={setTimeMode}>
                      <SelectTrigger>
                        <SelectValue
                          value={timeMode}
                          placeholder="Select"
                          formatValue={(v) => {
                            if (v === "remaining") return "Minutes remaining";
                            if (v === "played") return "Minutes played";
                            return v;
                          }}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="remaining">
                          Minutes remaining
                        </SelectItem>
                        <SelectItem value="played">Minutes played</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div
                  className="w-8 flex-shrink-0 bg-red-300/60 rounded"
                  aria-hidden="true"
                  title="spacer"
                ></div>
                {timeMode === "played" ? (
                  <div className="w-[260px] max-w-[280px]">
                    <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                      <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="h-4 w-4 text-zinc-500"
                        >
                          <path d="M12 8v5l3 2m7-3a10 10 0 11-20 0 10 10 0 0120 0z" />
                        </svg>
                        <span>Minutes played</span>
                      </div>
                      <Input
                        className="w-full"
                        type="number"
                        step="0.5"
                        value={minutesPlayed}
                        onChange={(e) =>
                          setMinutesPlayed(Number(e.target.value))
                        }
                      />
                    </div>
                  </div>
                ) : (
                  <div className="w-[260px] max-w-[280px]">
                    <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                      <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          className="h-4 w-4 text-zinc-500"
                        >
                          <path d="M12 8v5l3 2m7-3a10 10 0 11-20 0 10 10 0 0120 0z" />
                        </svg>
                        <span>Minutes remaining</span>
                      </div>
                      <Input
                        className="w-full"
                        type="number"
                        step="0.5"
                        value={minutesRemaining}
                        onChange={(e) =>
                          setMinutesRemaining(Number(e.target.value))
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Tiny spacer before actions */}
            <div className="h-px"></div>
            {/* Actions and toggles row */}
            <div className="flex flex-wrap items-center justify-between gap-4 gap-y-3 mt-6 mb-6">
              <div className="flex gap-2">
                <Button variant="outline" onClick={setExample}>
                  Load example
                </Button>
                <Button
                  variant={includeOT ? "default" : "outline"}
                  onClick={() => setIncludeOT((v) => !v)}
                >
                  {includeOT ? "OT included" : "OT not included"}
                </Button>
                <Button variant="outline" onClick={savePreset}>
                  Save preset
                </Button>
                <Button variant="outline" onClick={pinPreset}>
                  Pin preset
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={foulHeavy ? "default" : "outline"}
                  onClick={() => setFoulHeavy((v) => !v)}
                >
                  {foulHeavy ? "Foul-heavy ✓" : "Foul-heavy"}
                </Button>
                <Button
                  variant={pressing ? "default" : "outline"}
                  onClick={() => setPressing((v) => !v)}
                >
                  {pressing ? "Pressing/TOs ✓" : "Pressing/TOs"}
                </Button>
                <Button
                  variant={hot3s ? "default" : "outline"}
                  onClick={() => setHot3s((v) => !v)}
                >
                  {hot3s ? "Hot 3s ✓" : "Hot 3s"}
                </Button>
              </div>
            </div>

            {/* Explicit spacer before metrics/results (small) */}
            <div className="h-2"></div>
            <div className="mt-1 rounded-2xl border bg-white p-4 dark:bg-zinc-900 dark:border-zinc-800">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div>
                  <div className="text-xs text-zinc-500">Recommendation</div>
                  <div className="text-2xl font-semibold dark:text-white">
                    {results.call}
                  </div>
                  <div className="text-sm text-zinc-600 dark:text-zinc-400">
                    Confidence: {Math.round(results.confidence)}%
                  </div>
                </div>
                {/* Compact metric thumbnails */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                    <div className="text-xs text-zinc-500">Current total</div>
                    <div className="font-medium">{results.total}</div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                    <div className="text-xs text-zinc-500">Pace so far</div>
                    <div className="font-medium">
                      {fmt(results.ppm, 3)} pts/min
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                    <div className="text-xs text-zinc-500">Projected (reg)</div>
                    <div className="font-medium">{fmt(results.projReg, 1)}</div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                    <div className="text-xs text-zinc-500">
                      Adj range (college)
                    </div>
                    <div className="font-medium">
                      {fmt(results.adjLow, 1)}–{fmt(results.adjHigh, 1)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                    <div className="text-xs text-zinc-500">Required pace</div>
                    <div className="font-medium">
                      {fmt(results.reqPPM, 3)} pts/min
                    </div>
                  </div>
                </div>
              </div>
              {/* Secondary stats compact row */}
              <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-3">
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-zinc-500">
                    Minutes played / remaining
                  </div>
                  <div className="font-medium">
                    {fmt(results.mp, 1)} / {fmt(results.mr, 1)}
                  </div>
                </div>
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-zinc-500">
                    Points needed to hit line
                  </div>
                  <div className="font-medium">
                    {fmt(results.needed, 1)} in {fmt(results.mr, 1)} min
                  </div>
                </div>
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-zinc-500">Adj low vs line</div>
                  <div className="font-medium">
                    {fmt(results.adjLow - Number(results.effectiveLine), 1)}
                  </div>
                </div>
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-zinc-500">Adj high vs line</div>
                  <div className="font-medium">
                    {fmt(results.adjHigh - Number(results.effectiveLine), 1)}
                  </div>
                </div>
                <div className="rounded-xl border p-4">
                  <div className="text-xs text-zinc-500">Confidence</div>
                  <div className="font-medium">
                    {Math.round(results.confidence)}%
                  </div>
                </div>
              </div>

              {/* context toggles consolidated above in actions row */}
              <div className="mt-4 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800">
                <div className="text-xs text-zinc-500 mb-1">Why</div>
                <ul className="list-disc pl-5 text-sm text-zinc-700 space-y-1">
                  {results.rationale.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
            <div className="text-xs text-zinc-500">
              Note: This is a math-based helper, not a guarantee. Re-check every
              2–3 minutes and avoid forcing bets on borderline situations.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
