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
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  Legend,
  AreaChart,
  Area,
  CartesianGrid,
} from "recharts";
function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function fmt(n, d = 1) {
  if (!Number.isFinite(n)) return "—";
  return Number(n).toFixed(d);
}

export default function LiveTotalsPreview() {
  const [home, setHome] = useState(30);
  const [away, setAway] = useState(22);
  const [sport, setSport] = useState("NCAA");
  const [scope, setScope] = useState("full");
  const [gameMinutes, setGameMinutes] = useState("40");
  const [timeMode, setTimeMode] = useState("remaining");
  const [minutesPlayed, setMinutesPlayed] = useState(14);
  const [minutesRemaining, setMinutesRemaining] = useState(26);
  const [line, setLine] = useState(165.5);
  const [includeOT, setIncludeOT] = useState(true);
  const [foulHeavy, setFoulHeavy] = useState(false);
  const [hot3s, setHot3s] = useState(false);
  const [pressing, setPressing] = useState(false);
  const [presets, setPresets] = useState([]);
  const [newPresetName, setNewPresetName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editingName, setEditingName] = useState("");
  const [history, setHistory] = useState([]);
  const MAX_HISTORY = 100;
  const REQ_CAP = 10; // cap extreme required ppm to avoid chart distortion
  const [fullscreenChart, setFullscreenChart] = useState(null);
  const [showCurrRate, setShowCurrRate] = useState(true);
  const [showReqRate, setShowReqRate] = useState(true);
  const [chartsCenterOpen, setChartsCenterOpen] = useState(false);
  const [chartMode, setChartMode] = useState("multi");
  const [singleChartType, setSingleChartType] = useState("projected");
  const [selectedCharts, setSelectedCharts] = useState({ projected: true, pace: true, adjusted: true });
  const [multiCount, setMultiCount] = useState(4);
  const [multiChartTypes, setMultiChartTypes] = useState(() => Array.from({ length: 4 }, (_, i) => (['projected','pace','adjusted'][i % 3])));
  const [chartsCenterFullscreen, setChartsCenterFullscreen] = useState(null);
  const [multiCols, setMultiCols] = useState(3);

  const setTileType = (idx, type) => {
    setMultiChartTypes(prev => prev.map((t, i) => (i === idx ? type : t)));
  };
  const adjustMultiCount = (n) => {
    const count = clamp(Number(n), 1, 9);
    setMultiCount(count);
    setMultiChartTypes(prev => {
      const next = prev.slice(0, count);
      while (next.length < count) {
        const i = next.length;
        next.push(['projected','pace','adjusted'][i % 3]);
      }
      return next;
    });
  };
  const gridColsClass = (n) => {
    if (n <= 1) return 'grid-cols-1';
    if (n <= 2) return 'grid-cols-2';
    if (n <= 4) return 'grid-cols-2';
    if (n <= 6) return 'grid-cols-3';
    if (n <= 9) return 'grid-cols-3';
    return 'grid-cols-4';
  };
  const gridColsFromMultiCols = (n) => (n === 1 ? 'grid-cols-1' : n === 2 ? 'grid-cols-2' : 'grid-cols-3');
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") setFullscreenChart(null);
    };
    if (fullscreenChart) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreenChart]);
  const baseRegMinutes = useMemo(() => (sport === "NBA" ? 48 : 40), [sport]);
  const gm = useMemo(
    () => (scope === "full" ? baseRegMinutes : baseRegMinutes / 2),
    [scope, baseRegMinutes]
  );
  const minuteTicks = useMemo(() => {
    const g = Number(gm);
    const arr = [];
    for (let t = 0; t <= g; t += 5) arr.push(t);
    return arr;
  }, [gm]);
  useEffect(() => {
    setGameMinutes(String(gm));
  }, [gm]);
  useEffect(() => {
    try {
      const list = JSON.parse(localStorage.getItem("basketball-presets") || "[]");
      if (Array.isArray(list)) setPresets(list);
    } catch {}
    const toLoadId = localStorage.getItem("preset-to-load");
    if (toLoadId) {
      try {
        const pins = JSON.parse(localStorage.getItem("pinned-presets") || "[]");
        const pin = pins.find((x) => x.id === toLoadId);
        if (pin && pin.data) {
          setHome(pin.data.home ?? home);
          setAway(pin.data.away ?? away);
          setSport(pin.data.sport ?? sport);
          setScope(pin.data.scope ?? scope);
          setGameMinutes(String(pin.data.gameMinutes ?? gameMinutes));
          setTimeMode(pin.data.timeMode ?? timeMode);
          setMinutesPlayed(pin.data.minutesPlayed ?? minutesPlayed);
          setMinutesRemaining(pin.data.minutesRemaining ?? minutesRemaining);
          setLine(pin.data.line ?? line);
          setIncludeOT(pin.data.includeOT ?? includeOT);
          setFoulHeavy(pin.data.foulHeavy ?? foulHeavy);
          setHot3s(pin.data.hot3s ?? hot3s);
          setPressing(pin.data.pressing ?? pressing);
          if (Array.isArray(pin.data.history)) setHistory(pin.data.history);
          const recent = JSON.parse(localStorage.getItem("recent-activity") || "[]");
          recent.unshift({ type: "load-preset", ts: Date.now(), summary: `Loaded pinned preset '${pin.name}'` });
          localStorage.setItem("recent-activity", JSON.stringify(recent.slice(0, 20)));
        }
      } catch {}
      localStorage.removeItem("preset-to-load");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const currentData = () => ({
    home,
    away,
    sport,
    scope,
    gameMinutes: Number(gameMinutes),
    timeMode,
    minutesPlayed,
    minutesRemaining,
    line,
    includeOT,
    foulHeavy,
    hot3s,
    pressing,
    history,
  });
  const createPreset = () => {
    const name = newPresetName.trim() || `Preset ${new Date().toLocaleString()}`;
    const payload = { id: `${Date.now()}`, ts: Date.now(), name, data: currentData() };
    const list = [payload, ...presets].slice(0, 50);
    setPresets(list);
    localStorage.setItem("basketball-presets", JSON.stringify(list));
    setNewPresetName("");
    const recent = JSON.parse(localStorage.getItem("recent-activity") || "[]");
    recent.unshift({ type: "create-preset", ts: Date.now(), summary: `Created preset '${name}'` });
    localStorage.setItem("recent-activity", JSON.stringify(recent.slice(0, 20)));
  };
  const loadPreset = (p) => {
    const d = p?.data || {};
    setHome(d.home ?? home);
    setAway(d.away ?? away);
    setSport(d.sport ?? sport);
    setScope(d.scope ?? scope);
    setGameMinutes(String(d.gameMinutes ?? gameMinutes));
    setTimeMode(d.timeMode ?? timeMode);
    setMinutesPlayed(d.minutesPlayed ?? minutesPlayed);
    setMinutesRemaining(d.minutesRemaining ?? minutesRemaining);
    setLine(d.line ?? line);
    setIncludeOT(d.includeOT ?? includeOT);
    setFoulHeavy(d.foulHeavy ?? foulHeavy);
    setHot3s(d.hot3s ?? hot3s);
    setPressing(d.pressing ?? pressing);
    if (Array.isArray(d.history)) setHistory(d.history);
    const recent = JSON.parse(localStorage.getItem("recent-activity") || "[]");
    recent.unshift({ type: "load-preset", ts: Date.now(), summary: `Loaded preset '${p.name}'` });
    localStorage.setItem("recent-activity", JSON.stringify(recent.slice(0, 20)));
  };
  const deletePreset = (id) => {
    const list = presets.filter((x) => x.id !== id);
    setPresets(list);
    localStorage.setItem("basketball-presets", JSON.stringify(list));
    const recent = JSON.parse(localStorage.getItem("recent-activity") || "[]");
    recent.unshift({ type: "delete-preset", ts: Date.now(), summary: `Deleted a preset` });
    localStorage.setItem("recent-activity", JSON.stringify(recent.slice(0, 20)));
  };
  const startEditName = (p) => {
    setEditingId(p.id);
    setEditingName(p.name);
  };
  const saveEditName = () => {
    const name = editingName.trim();
    const list = presets.map((x) => (x.id === editingId ? { ...x, name } : x));
    setPresets(list);
    localStorage.setItem("basketball-presets", JSON.stringify(list));
    setEditingId(null);
    setEditingName("");
  };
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
    const fullRegMinutes = sport === "NBA" ? 48 : 40;
    const projBase = projReg;
    const marketLine = Number(line); // static displayed line
    // Adjusted range now derived from observed pace extremes (no OT, no haircuts)
    const paceValues = history && history.length ? history.map(h => Number(h.ppm)).filter(v => Number.isFinite(v)) : [ppm];
    const paceMax = Math.max(...paceValues);
    const paceMin = Math.min(...paceValues);
    const adjHigh = paceMax * gm;
    const adjLow = paceMin * gm;
    const needed = Number(line) - total;
    const reqPPM = needed / Math.max(mr, eps);
    const paceDiff = ppm - reqPPM; // > 0 favors OVER, < 0 favors UNDER
    let call = "PASS / WAIT";
    let rationale = [];
    if (mr <= eps) {
      call = total >= Number(line) ? "LEAN OVER" : "LEAN UNDER";
      rationale.push("Regulation complete: final total relative to line.");
    } else if (Number.isFinite(reqPPM) && Number.isFinite(ppm)) {
      const tol = 0.1; // small tolerance to avoid jitter
      if (paceDiff > tol) {
        call = "LEAN OVER";
        rationale.push("Current pace meets/exceeds required pace to reach the line.");
      } else if (paceDiff < -tol) {
        call = "LEAN UNDER";
        rationale.push("Required pace exceeds current pace given time remaining.");
      } else {
        rationale.push("Current and required pace are nearly equal (borderline).");
      }
    }
    // Support info (non-gating)
    rationale.push(`Proj at current pace: ${fmt(projReg, 1)} vs line ${fmt(line, 1)}.`);
    rationale.push(`Needed from here: ${fmt(needed, 1)} pts in ${fmt(mr, 1)} min (req pace ${fmt(reqPPM, 2)} vs current ${fmt(ppm, 2)}).`);
    // OT messaging removed per new spec
    if (foulHeavy) rationale.push("Foul-heavy context supports higher totals (FTs stop the clock).");
    if (pressing) rationale.push("Pressing/turnovers can create easy buckets (supports higher totals).");
    if (hot3s) rationale.push("Hot 3-point shooting often regresses (be cautious on OVER).");
    const paceGapMag = Math.abs(paceDiff);
    let confidence = 50;
    if (call !== "PASS / WAIT") {
      confidence = clamp(55 + paceGapMag * 35, 55, 90);
      if (hot3s && call === "LEAN OVER") confidence = clamp(confidence - 10, 40, 90);
      if ((foulHeavy || pressing) && call === "LEAN OVER") confidence = clamp(confidence + 5, 40, 90);
    } else {
      confidence = clamp(40 + paceGapMag * 20, 35, 60);
    }
    return {
      total,
      mp,
      mr,
      ppm,
      projReg,
      projBase,
      // projDisplayFull removed; using regulation-only projection
      adjLow,
      adjHigh,
      needed,
      reqPPM,
      call,
      rationale,
      confidence,
      marketLine,
      fullRegMinutes,
      gm,
    };
  }, [home, away, normalized, gm, line, foulHeavy, hot3s, pressing, sport, scope, history]);
  const addSnapshot = () => {
    const snap = {
      ts: Date.now(),
      mp: Number(results.mp),
      total: Number(results.total),
      ppm: Number(results.ppm),
      req: Number(results.reqPPM),
      proj: Number(results.projReg),
      low: Number(results.adjLow),
      high: Number(results.adjHigh),
      line: Number(results.marketLine),
      gm: Number(results.gm),
      fullReg: results.fullRegMinutes,
      mr: Number(results.mr),
    };
    setHistory((prev) => [...prev, snap].slice(-MAX_HISTORY));
  };
  const deleteLastSnapshot = () => {
    setHistory((prev) => (prev.length ? prev.slice(0, -1) : prev));
  };
  const setExample = () => {
    const g = Number(gm);
    const L = Number(line);
    const eps = 1e-9;
    const step = Math.max(1.5, Math.round((g / 20) * 10) / 10); // ~20 points across game
    const basePPM = L / Math.max(g, 1);
    let ppm = basePPM * (0.9 + Math.random() * 0.2);
    let total = 0;
    let minPPM = Number.POSITIVE_INFINITY;
    let maxPPM = Number.NEGATIVE_INFINITY;
    const sim = [];
    for (let t = step; t <= g + eps; t += step) {
      ppm = ppm * 0.7 + basePPM * 0.3 + (Math.random() - 0.5) * (basePPM * 0.25);
      ppm = clamp(ppm, basePPM * 0.6, basePPM * 1.6);
      const dt = Math.min(step, g - (t - step));
      total += ppm * dt;
      const mr = Math.max(g - t, 0);
      const req = (L - total) / Math.max(mr, eps);
      minPPM = Math.min(minPPM, ppm);
      maxPPM = Math.max(maxPPM, ppm);
      sim.push({
        ts: Date.now() + Math.round(t * 1000),
        mp: Number(Number(t).toFixed(2)),
        total: Number(total.toFixed(2)),
        ppm: Number((total / Math.max(t, eps)).toFixed(3)),
        req: Number((Number.isFinite(req) ? req : 0).toFixed(3)),
        proj: Number((ppm * g).toFixed(1)),
        low: Number((minPPM * g).toFixed(1)),
        high: Number((maxPPM * g).toFixed(1)),
        line: L,
        gm: g,
        fullReg: results.fullRegMinutes,
        mr: Number(mr.toFixed(2)),
      });
    }
    setHistory(sim.slice(-MAX_HISTORY));
  };
  return (
    <div className="w-full">
      <div className="mx-auto max-w-[1440px] px-0 md:px-0 lg:px-1">
        {/* Header charts button removed per spec */}
        <div className="grid grid-cols-1 lg:grid-cols-[3fr,2.5fr] gap-2 lg:gap-2 items-start">
          {/* Left column: calculator */}
          <Card className="lg:col-span-1 rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900" style={{ gridColumn: "span 1 / span 1" }}>
            <CardContent className="p-6 space-y-6">
              <div className="mb-3 text-sm md:text-base font-medium text-zinc-700 dark:text-zinc-300">Enter the live score, the time, and the current O/U line.</div>
              {/* Sport and Scope */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs uppercase tracking-wide text-zinc-500">Sport</Label>
                    <Select value={sport} onValueChange={(v) => setSport(v)}>
                      <SelectTrigger className="w-[160px]">
                        <SelectValue placeholder="Select sport" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NCAA">NCAA</SelectItem>
                        <SelectItem value="NBA">NBA</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="mt-2 text-xs text-zinc-500">Regulation: {sport === "NBA" ? "48" : "40"} mins</div>
                </div>
                <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs uppercase tracking-wide text-zinc-500">Scope</Label>
                    <Select value={scope} onValueChange={(v) => setScope(v)}>
                      <SelectTrigger className="w-[180px]">
                        <SelectValue placeholder="Select scope" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full">Full Game</SelectItem>
                        <SelectItem value="h1">First Half</SelectItem>
                        <SelectItem value="h2">Second Half</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="mt-2 text-xs text-zinc-500">Analyzing: {scope === "full" ? "Full Game" : scope === "h1" ? "First Half" : "Second Half"}</div>
                </div>
              </div>
              {/* Inputs */}
              <div className="space-y-4">
                {/* Mobile grid */}
                <div className="block md:hidden">
                  <div className="grid grid-cols-2 gap-3">
                    {/* Home score */}
                    <div className="col-span-1">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm3.5 11.5a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0z" /></svg>
                          <span>Home score</span>
                        </div>
                        <div className="space-y-2">
                          <div className="text-xs text-zinc-500">Columns</div>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              aria-pressed={multiCols === 1}
                              onClick={() => setMultiCols(1)}
                              className={`inline-flex items-center justify-center rounded-md border px-3 py-2 text-[11px] md:text-sm transition-colors ${
                                multiCols === 1
                                  ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                              }`}
                            >1</button>
                            <button
                              type="button"
                              aria-pressed={multiCols === 2}
                              onClick={() => setMultiCols(2)}
                              className={`inline-flex items-center justify-center rounded-md border px-3 py-2 text-[11px] md:text-sm transition-colors ${
                                multiCols === 2
                                  ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                              }`}
                            >2</button>
                            <button
                              type="button"
                              aria-pressed={multiCols === 3}
                              onClick={() => setMultiCols(3)}
                              className={`inline-flex items-center justify-center rounded-md border px-3 py-2 text-[11px] md:text-sm transition-colors ${
                                multiCols === 3
                                  ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                              }`}
                            >3</button>
                          </div>
                        </div>
                        <Input className="w-full" type="number" value={home} onChange={(e) => setHome(Number(e.target.value))} />
                      </div>
                    </div>
                    {/* Away score */}
                    <div className="col-span-1">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-3.5 8.5a3.5 3.5 0 107 0 3.5 3.5 0 00-7 0z" /></svg>
                          <span>Away score</span>
                        </div>
                        <Input className="w-full" type="number" value={away} onChange={(e) => setAway(Number(e.target.value))} />
                      </div>
                    </div>
                    {/* O/U line */}
                    <div className="col-span-1">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"></circle><line x1="8" y1="12" x2="16" y2="12"></line><line x1="12" y1="8" x2="12" y2="10"></line></svg>
                          <span>O/U line</span>
                        </div>
                        <Input className="w-full" type="number" step="0.5" value={line} onChange={(e) => setLine(Number(e.target.value))} />
                      </div>
                    </div>
                    {/* Minutes (played or remaining) */}
                    <div className="col-span-1">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 8v5l3 2m7-3a10 10 0 11-20 0 10 10 0 0120 0z" /></svg>
                          <span>{timeMode === "played" ? "Minutes played" : "Minutes remaining"}</span>
                        </div>
                        {timeMode === "played" ? (
                          <Input className="w-full" type="number" step="0.5" value={minutesPlayed} onChange={(e) => setMinutesPlayed(Number(e.target.value))} />
                        ) : (
                          <Input className="w-full" type="number" step="0.5" value={minutesRemaining} onChange={(e) => setMinutesRemaining(Number(e.target.value))} />
                        )}
                      </div>
                    </div>
                    {/* Game minutes */}
                    <div className="col-span-1">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 7V3m0 4a5 5 0 015 5m-5-5a5 5 0 00-5 5m5 9a9 9 0 100-18 9 9 0 000 18z" /></svg>
                          <span>Game minutes</span>
                        </div>
                        <Select value={gameMinutes} onValueChange={setGameMinutes}>
                          <SelectTrigger>
                            <SelectValue value={gameMinutes} placeholder="Select" formatValue={(v) => {
                              if (v === "40") return "40 (College)";
                              if (v === "48") return "48 (NBA/Pro)";
                              return v;
                            }} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="40">40 (College)</SelectItem>
                            <SelectItem value="48">48 (NBA/Pro)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {/* Time input */}
                    <div className="col-span-1">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 8v5l3 2m7-3a10 10 0 11-20 0 10 10 0 0120 0z" /></svg>
                          <span>Time input</span>
                        </div>
                        <Select value={timeMode} onValueChange={setTimeMode}>
                          <SelectTrigger>
                            <SelectValue value={timeMode} placeholder="Select" formatValue={(v) => {
                              if (v === "remaining") return "Minutes remaining";
                              if (v === "played") return "Minutes played";
                              return v;
                            }} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="remaining">Minutes remaining</SelectItem>
                            <SelectItem value="played">Minutes played</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                </div>
                {/* Desktop/tablet layout */}
                <div className="hidden md:block">
                  {/* Row 1 */}
                  <div className="flex flex-wrap md:flex-nowrap justify-center items-end gap-4 md:gap-8 overflow-visible px-2 mb-4">
                    <div className="w-full sm:w-[260px] max-w-[280px] md:mr-16">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm3.5 11.5a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0z" /></svg>
                          <span>Home score</span>
                        </div>
                        <Input className="w-full" type="number" value={home} onChange={(e) => setHome(Number(e.target.value))} />
                      </div>
                    </div>
                    <div className="w-full sm:w-[260px] max-w-[280px] md:mr-16">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-3.5 8.5a3.5 3.5 0 107 0 3.5 3.5 0 00-7 0z" /></svg>
                          <span>Away score</span>
                        </div>
                        <Input className="w-full" type="number" value={away} onChange={(e) => setAway(Number(e.target.value))} />
                      </div>
                    </div>
                    <div className="w-full sm:w-[260px] max-w-[280px]">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" className="h-4 w-4 text-zinc-500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9"></circle><line x1="8" y1="12" x2="16" y2="12"></line><line x1="12" y1="8" x2="12" y2="10"></line></svg>
                          <span>O/U line</span>
                        </div>
                        <Input className="w-full" type="number" step="0.5" value={line} onChange={(e) => setLine(Number(e.target.value))} />
                      </div>
                    </div>
                  </div>
                  <div className="h-px"></div>
                  {/* Row 2 */}
                  <div className="flex flex-wrap md:flex-nowrap justify-center items-end gap-4 md:gap-8 overflow-visible px-2 mb-4">
                    <div className="w-full sm:w-[260px] max-w-[280px] md:mr-16">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 7V3m0 4a5 5 0 015 5m-5-5a5 5 0 00-5 5m5 9a9 9 0 100-18 9 9 0 000 18z" /></svg>
                          <span>Game minutes</span>
                        </div>
                        <Select value={gameMinutes} onValueChange={setGameMinutes}>
                          <SelectTrigger>
                            <SelectValue value={gameMinutes} placeholder="Select" formatValue={(v) => {
                              if (v === "40") return "40 (College)";
                              if (v === "48") return "48 (NBA/Pro)";
                              return v;
                            }} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="40">40 (College)</SelectItem>
                            <SelectItem value="48">48 (NBA/Pro)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="w-full sm:w-[260px] max-w-[280px] md:mr-16">
                      <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                        <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 8v5l3 2m7-3a10 10 0 11-20 0 10 10 0 0120 0z" /></svg>
                          <span>Time input</span>
                        </div>
                        <Select value={timeMode} onValueChange={setTimeMode}>
                          <SelectTrigger>
                            <SelectValue value={timeMode} placeholder="Select" formatValue={(v) => {
                              if (v === "remaining") return "Minutes remaining";
                              if (v === "played") return "Minutes played";
                              return v;
                            }} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="remaining">Minutes remaining</SelectItem>
                            <SelectItem value="played">Minutes played</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    {timeMode === "played" ? (
                      <div className="w-full sm:w-[260px] max-w-[280px]">
                        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                          <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 8v5l3 2m7-3a10 10 0 11-20 0 10 10 0 0120 0z" /></svg>
                            <span>Minutes played</span>
                          </div>
                          <Input className="w-full" type="number" step="0.5" value={minutesPlayed} onChange={(e) => setMinutesPlayed(Number(e.target.value))} />
                        </div>
                      </div>
                    ) : (
                      <div className="w-full sm:w-[260px] max-w-[280px]">
                        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800 transition-shadow hover:shadow-md">
                          <div className="flex items-center justify-center gap-2 text-[11px] uppercase tracking-wide text-zinc-500 mb-2">
                            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 text-zinc-500"><path d="M12 8v5l3 2m7-3a10 10 0 11-20 0 10 10 0 0120 0z" /></svg>
                            <span>Minutes remaining</span>
                          </div>
                          <Input className="w-full" type="number" step="0.5" value={minutesRemaining} onChange={(e) => setMinutesRemaining(Number(e.target.value))} />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {/* Primary action row under inputs */}
              <div className="mt-4 w-full">
                <div className="flex w-full gap-3">
                  <div className="w-3/4">
                    <Button
                      variant="success"
                      onClick={addSnapshot}
                      className="w-full px-6 py-4 text-lg md:text-xl rounded-xl uppercase tracking-wide font-semibold"
                    >
                      ADD TO CHART
                    </Button>
                  </div>
                  <div className="w-1/4">
                    <Button
                      variant="destructive"
                      onClick={deleteLastSnapshot}
                      className="w-full px-6 py-4 text-lg md:text-xl rounded-xl uppercase tracking-wide font-semibold"
                    >
                      REMOVE FROM CHART
                    </Button>
                  </div>
                </div>
              </div>
              <div className="h-px"></div>
              <div className="flex flex-wrap items-center justify-between gap-4 gap-y-3 mt-6 mb-6">
                <div className="flex gap-2">
                  <Button variant="outline" onClick={setExample}>Load example</Button>
                  <Button variant="outline" onClick={() => {
                    const pin = { id: `${Date.now()}`, ts: Date.now(), name: `Preset ${new Date().toLocaleString()}`, data: currentData() };
                    const pins = JSON.parse(localStorage.getItem("pinned-presets") || "[]");
                    pins.unshift(pin);
                    localStorage.setItem("pinned-presets", JSON.stringify(pins.slice(0, 10)));
                    const recent = JSON.parse(localStorage.getItem("recent-activity") || "[]");
                    recent.unshift({ type: "pin-preset", ts: Date.now(), summary: `Pinned preset '${pin.name}'` });
                    localStorage.setItem("recent-activity", JSON.stringify(recent.slice(0, 20)));
                  }}>Pin preset</Button>
                  <Button variant="outline" onClick={() => setHistory([])}>Clear series</Button>
                </div>
                <div className="flex flex-wrap gap-2 items-start">
                  <Button variant={foulHeavy ? "default" : "outline"} onClick={() => setFoulHeavy((v) => !v)}>{foulHeavy ? "Foul-heavy ✓" : "Foul-heavy"}</Button>
                  <Button variant={pressing ? "default" : "outline"} onClick={() => setPressing((v) => !v)}>{pressing ? "Pressing/TOs ✓" : "Pressing/TOs"}</Button>
                  <Button variant={hot3s ? "default" : "outline"} onClick={() => setHot3s((v) => !v)}>{hot3s ? "Hot 3s ✓" : "Hot 3s"}</Button>
                </div>
              </div>
              <div className="h-2"></div>
              <div className="mt-1 rounded-2xl border bg-white p-4 dark:bg-zinc-900 dark:border-zinc-800">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                  <div>
                    <div className="text-xs text-zinc-500">Recommendation</div>
                    <div className="text-2xl font-semibold dark:text-white">{results.call}</div>
                    <div className="text-sm text-zinc-600 dark:text-zinc-400">Confidence: {Math.round(results.confidence)}%</div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                      <div className="text-xs text-zinc-500">Current total</div>
                      <div className="font-medium">{results.total}</div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                      <div className="text-xs text-zinc-500">Pace so far</div>
                      <div className="font-medium">{fmt(results.ppm, 3)} pts/min</div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                      <div className="text-xs text-zinc-500">Projected (reg)</div>
                      <div className="font-medium">{fmt(results.projReg, 1)}</div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                      <div className="text-xs text-zinc-500">Adj range</div>
                      <div className="font-medium">{fmt(results.adjLow, 1)}–{fmt(results.adjHigh, 1)}</div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800">
                      <div className="text-xs text-zinc-500">Required pace</div>
                      <div className="font-medium">{fmt(results.reqPPM, 3)} pts/min</div>
                    </div>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div className="rounded-xl border p-4">
                    <div className="text-xs text-zinc-500">Minutes played / remaining</div>
                    <div className="font-medium">{fmt(results.mp, 1)} / {fmt(results.mr, 1)}</div>
                  </div>
                  <div className="rounded-xl border p-4">
                    <div className="text-xs text-zinc-500">Points needed to hit line</div>
                    <div className="font-medium">{fmt(results.needed, 1)} in {fmt(results.mr, 1)} min</div>
                  </div>
                  <div className="rounded-xl border p-4">
                    <div className="text-xs text-zinc-500">Current total vs line</div>
                    <div className="font-medium">{fmt(Number(results.marketLine) - Number(results.total), 1)}</div>
                  </div>
                  <div className="rounded-xl border p-4">
                    <div className="text-xs text-zinc-500">Projected total vs line</div>
                    <div className="font-medium">{fmt(Number(results.marketLine) - Number(results.projReg), 1)}</div>
                  </div>
                  <div className="rounded-xl border p-4">
                    <div className="text-xs text-zinc-500">Confidence</div>
                    <div className="font-medium">{Math.round(results.confidence)}%</div>
                  </div>
                </div>
                <div className="mt-4 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800">
                  <div className="text-xs text-zinc-500 mb-1">Why</div>
                  <ul className="list-disc pl-5 text-sm text-zinc-700 space-y-1">
                    {results.rationale.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="text-xs text-zinc-500">Note: This is a math-based helper, not a guarantee. Re-check every 2–3 minutes and avoid forcing bets on borderline situations.</div>
            </CardContent>
          </Card>
            <div className="space-y-6">
              <div className="rounded-xl border p-3 dark:border-zinc-800 bg-white/70 dark:bg-zinc-900/70 backdrop-blur-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    {(() => {
                      const c = String(results.call || '').toUpperCase();
                      const isOver = c.includes('OVER');
                      const isUnder = c.includes('UNDER');
                      // Keep OVER (green) and UNDER (red), use violet for neutral
                      const badgeClass = isOver
                        ? 'bg-emerald-100 text-emerald-700 ring-1 ring-emerald-300/60 dark:bg-emerald-900/30 dark:text-emerald-300 dark:ring-emerald-800'
                        : isUnder
                          ? 'bg-rose-100 text-rose-700 ring-1 ring-rose-300/60 dark:bg-rose-900/30 dark:text-rose-300 dark:ring-rose-800'
                          : 'bg-violet-100 text-violet-700 ring-1 ring-violet-300/60 dark:bg-violet-900/30 dark:text-violet-300 dark:ring-violet-800';
                      return (
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${badgeClass}`}>
                          {results.call}
                        </span>
                      );
                    })()}
                    <span className="inline-flex items-center px-2 py-1 rounded-md text-xs bg-violet-50 text-violet-800 ring-1 ring-violet-200/70 dark:bg-violet-900/20 dark:text-violet-200 dark:ring-violet-800">
                      Confidence Score: {Math.round(results.confidence)}%
                    </span>
                  </div>
                </div>
                <div className="mt-2 grid grid-cols-2 md:grid-cols-4 gap-2">
                  <div className="rounded-lg bg-violet-50 px-2.5 py-2 dark:bg-violet-900/20">
                    <div className="text-[11px] font-medium text-violet-700 dark:text-violet-300">Current Pace (ppm)</div>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{fmt(results.ppm, 2)} ppm</div>
                  </div>
                  <div className="rounded-lg bg-violet-50 px-2.5 py-2 dark:bg-violet-900/20">
                    <div className="text-[11px] font-medium text-violet-700 dark:text-violet-300">Required Pace (ppm)</div>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{fmt(results.reqPPM, 2)} ppm</div>
                  </div>
                  <div className="rounded-lg bg-violet-50 px-2.5 py-2 dark:bg-violet-900/20">
                    <div className="text-[11px] font-medium text-violet-700 dark:text-violet-300">Current Total vs Line</div>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{fmt(Number(results.marketLine) - Number(results.total), 1)}</div>
                  </div>
                  <div className="rounded-lg bg-violet-50 px-2.5 py-2 dark:bg-violet-900/20">
                    <div className="text-[11px] font-medium text-violet-700 dark:text-violet-300">Projected Total (Regulation)</div>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{fmt(results.projReg, 1)}</div>
                  </div>
                </div>
              </div>
              <Card className="rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="text-sm font-medium dark:text-white">Projected total vs line</div>
                    <button aria-label="Expand chart" className="inline-flex items-center rounded-md border px-2 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800" onClick={() => setFullscreenChart("projected")}>⛶</button>
                  </div>
                <div className="h-40 md:h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={history.length ? [
                        { idx: -1, mp: 0, curr: 0, proj: 0, line: 0, reqTotalLine: 0 },
                        ...history.map((h, idx) => ({
                          idx,
                          mp: h.mp,
                          curr: h.total,
                          proj: h.proj,
                          line: h.line,
                          reqTotalLine: (Number(h.line) / Number(h.fullReg || (sport === "NBA" ? 48 : 40))) * Number(h.mp),
                        })),
                      ] : []}
                      margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="projCurr" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="projLine" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                      <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                      <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                      <Legend />
                      <Area type="monotone" dataKey="curr" name="Current total" stroke="#22c55e" fillOpacity={1} fill="url(#projCurr)" />
                      <Area type="monotone" dataKey="proj" name="Projected total" stroke="#ec4899" fillOpacity={1} fill="url(#projLine)" />
                      <Line type="monotone" dataKey="reqTotalLine" name="Required total (to hit line)" stroke="#f59e0b" strokeWidth={2} dot />
                      <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
            <div>
              <button
                type="button"
                onClick={() => setChartsCenterOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 text-white px-4 py-3 text-sm md:text-base font-semibold shadow-sm hover:bg-violet-700 focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-900"
              >
                <span>⛶</span>
                <span>Launch Charts Experience</span>
              </button>
            </div>
            {/* Band chart removed per new spec */}
            {/* Pace vs required pace */}
            <Card className="rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium dark:text-white">Pace vs required pace</div>
                  <button aria-label="Expand chart" className="inline-flex items-center rounded-md border px-2 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800" onClick={() => setFullscreenChart("pace")}>⛶</button>
                </div>
                <div className="h-48 md:h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={history.length ? history.map((h, idx) => ({ idx, mp: h.mp, ppm: h.ppm, reqOrig: h.req, reqDisplay: clamp(Number(h.req) || 0, 0, REQ_CAP) })) : []}
                      margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                      <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                      <YAxis tick={{ fontSize: 12 }} domain={[0, REQ_CAP]} ticks={[...Array(REQ_CAP + 1).keys()]} allowDecimals={false} />
                      <Tooltip formatter={(value, name, item) => {
                        const lname = String(name).toLowerCase();
                        if (lname.includes('required') && item && item.payload) {
                          const orig = Number(item.payload.reqOrig);
                          if (orig < 0) return ['Negative', name];
                          if (orig > REQ_CAP) return [`${REQ_CAP}+ (capped)`, name];
                          return [Number(value).toFixed(2), name];
                        }
                        if (lname.includes('ppm')) {
                          return [Number(value).toFixed(2), name];
                        }
                        return [Math.round(Number(value) || 0), name];
                      }} />
                      <Legend />
                      <Line type="monotone" dataKey="ppm" name="Current ppm" stroke="#22c55e" strokeWidth={2} dot />
                      <Line type="monotone" dataKey="reqDisplay" name="Required ppm" stroke="#ef4444" strokeWidth={2} dot />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                {/* Controls moved: 'Remove last point' under 'Record point'; 'Clear series' next to 'Pin preset' */}
              </CardContent>
            </Card>
          </div>
          {/* Fullscreen modal */}
          {fullscreenChart && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" role="dialog" aria-modal="true" onClick={() => setFullscreenChart(null)}>
              <div className="relative w-[95vw] h-[85vh] max-w-[1400px] rounded-xl border bg-white dark:bg-zinc-900 dark:border-zinc-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="absolute top-2 right-2 flex gap-2">
                  <button type="button" className="inline-flex items-center rounded-md border px-3 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800" onClick={() => setFullscreenChart(null)}>Close</button>
                </div>
                <div className="p-3 w-full h-full">
                  <ResponsiveContainer>
                    {false ? (
                      <AreaChart
                        data={history.length ? history.map((h, idx) => ({ idx, mp: h.mp, low: h.low, high: h.high, line: h.line, currRate: Number(h.mp) > 0 ? Number(h.total) / Number(h.mp) : 0, reqRate: (Number(h.fullReg || (sport === "NBA" ? 48 : 40)) - Number(h.mp)) > 0 ? (Number(h.line) - Number(h.total)) / (Number(h.fullReg || (sport === "NBA" ? 48 : 40)) - Number(h.mp)) : 0 })) : []}
                        margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                      >
                        {/* Band gradients removed */}
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                        <YAxis yAxisId={0} tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                        <YAxis yAxisId={1} orientation="right" tick={{ fontSize: 12 }} domain={[0, 'dataMax + 1']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                        <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                        <Legend />
                        {/* Band areas removed */}
                        <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                        {showCurrRate && (<Line yAxisId={1} type="monotone" dataKey="currRate" name="Current rate (pts/min)" stroke="#10b981" strokeWidth={2} dot />)}
                        {showReqRate && (<Line yAxisId={1} type="monotone" dataKey="reqRate" name="Required rate (pts/min)" stroke="#f59e0b" strokeWidth={2} dot />)}
                      </AreaChart>
                    ) : fullscreenChart === "projected" ? (
                      <AreaChart
                        data={history.length ? [
                          { idx: -1, mp: 0, curr: 0, proj: 0, line: 0, reqTotalLine: 0 },
                          ...history.map((h, idx) => ({ idx, mp: h.mp, curr: h.total, proj: h.proj, line: h.line, reqTotalLine: (Number(h.line) / Number(h.fullReg || (sport === "NBA" ? 48 : 40))) * Number(h.mp) }))
                        ] : []}
                        margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                      >
                        <defs>
                          <linearGradient id="fsProjCurr" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="fsProjLine" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                        <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                        <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                        <Legend />
                        <Area type="monotone" dataKey="curr" name="Current total" stroke="#22c55e" fillOpacity={1} fill="url(#fsProjCurr)" />
                        <Area type="monotone" dataKey="proj" name="Projected total" stroke="#ec4899" fillOpacity={1} fill="url(#fsProjLine)" />
                        <Line type="monotone" dataKey="reqTotalLine" name="Required total (to hit line)" stroke="#f59e0b" strokeWidth={2} dot />
                        <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                      </AreaChart>
                    ) : (
                      <LineChart
                        data={history.length ? [{ idx: -1, mp: 0, ppm: 0, reqOrig: 0, reqDisplay: 0 }, ...history.map((h, idx) => ({ idx, mp: h.mp, ppm: h.ppm, reqOrig: h.req, reqDisplay: clamp(Number(h.req) || 0, 0, REQ_CAP) }))] : []}
                        margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                        <YAxis tick={{ fontSize: 12 }} domain={[0, REQ_CAP]} ticks={[...Array(REQ_CAP + 1).keys()]} allowDecimals={false} />
                        <Tooltip formatter={(value, name, item) => {
                          const lname = String(name).toLowerCase();
                          if (lname.includes('required') && item && item.payload) {
                            const orig = Number(item.payload.reqOrig);
                            if (orig < 0) return ['Negative', name];
                            if (orig > REQ_CAP) return [`${REQ_CAP}+ (capped)`, name];
                            return [Number(value).toFixed(2), name];
                          }
                          if (lname.includes('ppm')) {
                            return [Number(value).toFixed(2), name];
                          }
                          return [Math.round(Number(value) || 0), name];
                        }} />
                        <Legend />
                        <Line type="monotone" dataKey="ppm" name="Current ppm" stroke="#22c55e" strokeWidth={2} dot />
                        <Line type="monotone" dataKey="reqDisplay" name="Required ppm" stroke="#ef4444" strokeWidth={2} dot />
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                </div>
                {false && (
                  <div className="absolute top-2 left-2 flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={showCurrRate}
                      onClick={() => setShowCurrRate((v) => !v)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs md:text-sm transition-colors ${
                        showCurrRate
                          ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                          : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className={`inline-block h-2 w-2 rounded-full ${showCurrRate ? 'bg-green-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></span>
                      Show current rate
                    </button>
                    <button
                      type="button"
                      aria-pressed={showReqRate}
                      onClick={() => setShowReqRate((v) => !v)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs md:text-sm transition-colors ${
                        showReqRate
                          ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                          : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className={`inline-block h-2 w-2 rounded-full ${showReqRate ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></span>
                      Show required rate
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
          {chartsCenterOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70" role="dialog" aria-modal="true" onClick={() => setChartsCenterOpen(false)}>
              <div className="relative w-[95vw] h-[90vh] max-w-[1400px] rounded-xl border bg-white dark:bg-zinc-900 dark:border-zinc-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="absolute top-2 right-2 flex gap-2">
                  <button type="button" className="inline-flex items-center rounded-md border px-3 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800" onClick={() => setChartsCenterOpen(false)}>Close</button>
                </div>
                <div className="p-3 w-full h-full grid grid-cols-1 lg:grid-cols-[280px,1fr] gap-3">
                  <div className="rounded-xl border p-3 space-y-3 dark:border-zinc-800">
                    <div className="text-sm font-medium dark:text-white">Chart Mode</div>
                    <div className="flex gap-2">
                      <Button variant={chartMode === 'single' ? 'default' : 'outline'} onClick={() => setChartMode('single')}>Single</Button>
                      <Button variant={chartMode === 'multi' ? 'default' : 'outline'} onClick={() => setChartMode('multi')}>Multi</Button>
                    </div>
                    {chartMode === 'single' ? (
                      <div className="space-y-2">
                        <div className="text-xs text-zinc-500">Chart Type</div>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            aria-pressed={singleChartType === 'projected'}
                            onClick={() => setSingleChartType('projected')}
                            className={`inline-flex items-center justify-center rounded-md border px-3 py-2 text-xs md:text-sm transition-colors ${
                              singleChartType === 'projected'
                                ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >Projected</button>
                          <button
                            type="button"
                            aria-pressed={singleChartType === 'adjusted'}
                            onClick={() => setSingleChartType('adjusted')}
                            className={`inline-flex items-center justify-center rounded-md border px-3 py-2 text-xs md:text-sm transition-colors ${
                              singleChartType === 'adjusted'
                                ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >Adjusted</button>
                          <button
                            type="button"
                            aria-pressed={singleChartType === 'pace'}
                            onClick={() => setSingleChartType('pace')}
                            className={`inline-flex items-center justify-center rounded-md border px-3 py-2 text-xs md:text-sm transition-colors ${
                              singleChartType === 'pace'
                                ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >Pace</button>
                        </div>
                        {false && (
                          <div className="flex items-center gap-2 mt-3">
                            <button
                              type="button"
                              aria-pressed={showCurrRate}
                              onClick={() => setShowCurrRate((v) => !v)}
                              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs md:text-sm transition-colors ${
                                showCurrRate
                                  ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                              }`}
                            >
                              <span className={`inline-block h-2 w-2 rounded-full ${showCurrRate ? 'bg-green-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></span>
                              Show current rate
                            </button>
                            <button
                              type="button"
                              aria-pressed={showReqRate}
                              onClick={() => setShowReqRate((v) => !v)}
                              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs md:text-sm transition-colors ${
                                showReqRate
                                  ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                              }`}
                            >
                              <span className={`inline-block h-2 w-2 rounded-full ${showReqRate ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></span>
                              Show required rate
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <div className="text-xs text-zinc-500">Number of charts</div>
                          <div className="flex items-center gap-2 mt-1">
                            <Button variant="outline" onClick={() => adjustMultiCount(multiCount - 1)}>-</Button>
                            <input
                              type="range"
                              min={1}
                              max={9}
                              step={1}
                              value={multiCount}
                              onChange={(e) => adjustMultiCount(e.target.value)}
                              className="w-full"
                            />
                            <Button variant="outline" onClick={() => adjustMultiCount(multiCount + 1)}>+</Button>
                            <div className="text-xs text-zinc-500 w-8 text-center">{multiCount}</div>
                          </div>
                        </div>
                        <div className="text-xs text-zinc-500">Charts</div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            aria-pressed={selectedCharts.projected}
                            onClick={() => setSelectedCharts(prev => ({ ...prev, projected: !prev.projected }))}
                            className={`inline-flex items-center rounded-md border px-3 py-1 text-xs md:text-sm transition-colors ${
                              selectedCharts.projected
                                ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >Projected total vs line</button>
                          {/* Band toggle removed per spec */}
                          <button
                            type="button"
                            aria-pressed={selectedCharts.pace}
                            onClick={() => setSelectedCharts(prev => ({ ...prev, pace: !prev.pace }))}
                            className={`inline-flex items-center rounded-md border px-3 py-1 text-xs md:text-sm transition-colors ${
                              selectedCharts.pace
                                ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >Pace vs required pace</button>
                          <button
                            type="button"
                            aria-pressed={selectedCharts.adjusted}
                            onClick={() => setSelectedCharts(prev => ({ ...prev, adjusted: !prev.adjusted }))}
                            className={`inline-flex items-center rounded-md border px-3 py-1 text-xs md:text-sm transition-colors ${
                              selectedCharts.adjusted
                                ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                            }`}
                          >Adjusted range vs line</button>
                        </div>
                        {false && (
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              type="button"
                              aria-pressed={showCurrRate}
                              onClick={() => setShowCurrRate((v) => !v)}
                              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs md:text-sm transition-colors ${
                                showCurrRate
                                  ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                              }`}
                            >
                              <span className={`inline-block h-2 w-2 rounded-full ${showCurrRate ? 'bg-green-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></span>
                              Show current rate
                            </button>
                            <button
                              type="button"
                              aria-pressed={showReqRate}
                              onClick={() => setShowReqRate((v) => !v)}
                              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs md:text-sm transition-colors ${
                                showReqRate
                                  ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                  : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                              }`}
                            >
                              <span className={`inline-block h-2 w-2 rounded-full ${showReqRate ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></span>
                              Show required rate
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                  <div className="rounded-xl border p-3 dark:border-zinc-800">
                    <div className="w-full h-[70vh]">
                      {chartMode === 'single' ? (
                        <ResponsiveContainer width="100%" height="100%">
                        {false ? (
                            <AreaChart
                              data={history.length ? [{ idx: -1, mp: 0, low: 0, high: 0, line: 0, currRate: 0, reqRate: 0 }, ...history.map((h, idx) => ({ idx, mp: h.mp, low: h.low, high: h.high, line: h.line, currRate: Number(h.mp) > 0 ? Number(h.total) / Number(h.mp) : 0, reqRate: (Number(h.fullReg || (sport === 'NBA' ? 48 : 40)) - Number(h.mp)) > 0 ? (Number(h.line) - Number(h.total)) / (Number(h.fullReg || (sport === 'NBA' ? 48 : 40)) - Number(h.mp)) : 0 }))] : []}
                            margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                          >
                            <defs>
                              {/* Band gradients removed */}
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                            <YAxis yAxisId={0} tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                            <YAxis yAxisId={1} orientation="right" tick={{ fontSize: 12 }} domain={[0, 'dataMax + 1']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                            <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                            <Legend />
                            {/* Band areas removed */}
                            <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                            {showCurrRate && (<Line yAxisId={1} type="monotone" dataKey="currRate" name="Current rate (pts/min)" stroke="#10b981" strokeWidth={2} dot />)}
                            {showReqRate && (<Line yAxisId={1} type="monotone" dataKey="reqRate" name="Required rate (pts/min)" stroke="#f59e0b" strokeWidth={2} dot />)}
                          </AreaChart>
                        ) : singleChartType === 'projected' ? (
                            <AreaChart
                              data={history.length ? [{ idx: -1, mp: 0, curr: 0, proj: 0, line: 0, reqTotalLine: 0 }, ...history.map((h, idx) => ({ idx, mp: h.mp, curr: h.total, proj: h.proj, line: h.line, reqTotalLine: (Number(h.line) / Number(h.fullReg || (sport === 'NBA' ? 48 : 40))) * Number(h.mp) }))] : []}
                            margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                          >
                            <defs>
                              <linearGradient id="ccProjCurr" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                              </linearGradient>
                              <linearGradient id="ccProjLine" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                            <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                            <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                            <Legend />
                            <Area type="monotone" dataKey="curr" name="Current total" stroke="#22c55e" fillOpacity={1} fill="url(#ccProjCurr)" />
                            <Area type="monotone" dataKey="proj" name="Projected total" stroke="#ec4899" fillOpacity={1} fill="url(#ccProjLine)" />
                            <Line type="monotone" dataKey="reqTotalLine" name="Required total (to hit line)" stroke="#f59e0b" strokeWidth={2} dot />
                            <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                          </AreaChart>
                        ) : singleChartType === 'pace' ? (
                          <LineChart
                            data={history.length ? [{ idx: -1, mp: 0, ppm: 0, reqOrig: 0, reqDisplay: 0 }, ...history.map((h, idx) => ({ idx, mp: h.mp, ppm: h.ppm, reqOrig: h.req, reqDisplay: clamp(Number(h.req) || 0, 0, REQ_CAP) }))] : []}
                            margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                            <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                            <Tooltip formatter={(value, name, item) => {
                              const lname = String(name).toLowerCase();
                              if (lname.includes('required') && item && item.payload) {
                                const orig = Number(item.payload.reqOrig);
                                if (orig < 0) return ['Negative', name];
                                if (orig > REQ_CAP) return [`${REQ_CAP}+ (capped)`, name];
                                return [Number(value).toFixed(2), name];
                              }
                              if (lname.includes('ppm')) {
                                return [Number(value).toFixed(2), name];
                              }
                              return [Math.round(Number(value) || 0), name];
                            }} />
                            <Legend />
                            <Line type="monotone" dataKey="ppm" name="Current ppm" stroke="#22c55e" strokeWidth={2} dot />
                            <Line type="monotone" dataKey="reqDisplay" name="Required ppm" stroke="#ef4444" strokeWidth={2} dot />
                          </LineChart>
                        ) : (
                          <LineChart
                            data={history.length ? (() => {
                              const gmN = Number(gm);
                              const arr = [{ mp: 0, adjLow: 0, adjHigh: 0, line: 0 }];
                              let minPPM = Number.POSITIVE_INFINITY;
                              let maxPPM = Number.NEGATIVE_INFINITY;
                              history.forEach((h) => {
                                const ppm = Number(h.ppm) || 0;
                                if (ppm < minPPM) minPPM = ppm;
                                if (ppm > maxPPM) maxPPM = ppm;
                                arr.push({ mp: h.mp, adjLow: minPPM * gmN, adjHigh: maxPPM * gmN, line: Number(h.line) });
                              });
                              return arr;
                            })() : []}
                            margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                          >
                            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                            <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                            <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                            <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                            <Legend />
                            <Line type="monotone" dataKey="adjLow" name="Adjusted Low" stroke="#22c55e" strokeWidth={2} dot={false} />
                            <Line type="monotone" dataKey="adjHigh" name="Adjusted High" stroke="#3b82f6" strokeWidth={2} dot={false} />
                            <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                          </LineChart>
                        )}
                        </ResponsiveContainer>
                      ) : (
                        <div className={`grid ${gridColsFromMultiCols(multiCols)} gap-3`}>
                          {Array.from({ length: multiCount }).map((_, i) => (
                            <div key={`tile-${i}`} className="rounded-xl border p-2 dark:border-zinc-800 min-w-0 overflow-hidden">
                              <div className="flex items-center justify-between mb-2">
                                <div className="grid grid-cols-3 gap-1">
                                  <button
                                    type="button"
                                    aria-pressed={multiChartTypes[i] === 'projected'}
                                    onClick={() => setTileType(i, 'projected')}
                                    className={`inline-flex items-center justify-center rounded-md border px-2 py-1 text-[11px] transition-colors ${
                                      multiChartTypes[i] === 'projected'
                                        ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                    }`}
                                  >Projected</button>
                                  <button
                                    type="button"
                                    aria-pressed={multiChartTypes[i] === 'adjusted'}
                                    onClick={() => setTileType(i, 'adjusted')}
                                    className={`inline-flex items-center justify-center rounded-md border px-2 py-1 text-[11px] transition-colors ${
                                      multiChartTypes[i] === 'adjusted'
                                        ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                    }`}
                                  >Adjusted</button>
                                  <button
                                    type="button"
                                    aria-pressed={multiChartTypes[i] === 'pace'}
                                    onClick={() => setTileType(i, 'pace')}
                                    className={`inline-flex items-center justify-center rounded-md border px-2 py-1 text-[11px] transition-colors ${
                                      multiChartTypes[i] === 'pace'
                                        ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                                        : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                                    }`}
                                  >Pace</button>
                                </div>
                                <button
                                  aria-label="Expand chart"
                                  className="inline-flex items-center rounded-md border px-2 py-1 text-[11px] hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                  onClick={() => setChartsCenterFullscreen({ type: multiChartTypes[i], index: i })}
                                >⛶</button>
                              </div>
                              <div className="w-full" style={{ height: `${Math.max(18, Math.floor(68 / Math.ceil(multiCount / multiCols)))}vh` }}>
                                <ResponsiveContainer width="100%" height="100%">
                                  {false ? (
                                      <AreaChart
                                      data={history.length ? [{ idx: -1, mp: 0, low: 0, high: 0, line: 0, currRate: 0, reqRate: 0 }, ...history.map((h, idx) => ({ idx, mp: h.mp, low: h.low, high: h.high, line: h.line, currRate: Number(h.mp) > 0 ? Number(h.total) / Number(h.mp) : 0, reqRate: (Number(h.fullReg || (sport === 'NBA' ? 48 : 40)) - Number(h.mp)) > 0 ? (Number(h.line) - Number(h.total)) / (Number(h.fullReg || (sport === 'NBA' ? 48 : 40)) - Number(h.mp)) : 0 }))] : []}
                                      margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                                    >
                                      <defs>
                                        {/* Band gradients removed */}
                                      </defs>
                                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                      <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                                      <YAxis yAxisId={0} tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                                      <YAxis yAxisId={1} orientation="right" tick={{ fontSize: 12 }} domain={[0, 'dataMax + 1']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                                      <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                                      <Legend />
                                      {/* Band areas removed */}
                                      <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                                      {showCurrRate && (<Line yAxisId={1} type="monotone" dataKey="currRate" name="Current rate (pts/min)" stroke="#10b981" strokeWidth={2} dot />)}
                                      {showReqRate && (<Line yAxisId={1} type="monotone" dataKey="reqRate" name="Required rate (pts/min)" stroke="#f59e0b" strokeWidth={2} dot />)}
                                    </AreaChart>
                                  ) : multiChartTypes[i] === 'adjusted' ? (
                                      <LineChart
                                      data={history.length ? (() => {
                                        const gmN = Number(gm);
                                        const arr = [{ mp: 0, adjLow: 0, adjHigh: 0, line: 0 }];
                                        let minPPM = Number.POSITIVE_INFINITY;
                                        let maxPPM = Number.NEGATIVE_INFINITY;
                                        history.forEach((h) => {
                                          const ppm = Number(h.ppm) || 0;
                                          if (ppm < minPPM) minPPM = ppm;
                                          if (ppm > maxPPM) maxPPM = ppm;
                                          arr.push({ mp: h.mp, adjLow: minPPM * gmN, adjHigh: maxPPM * gmN, line: Number(h.line) });
                                        });
                                        return arr;
                                      })() : []}
                                      margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                                    >
                                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                      <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                                      <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                                      <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                                      <Legend />
                                      <Line type="monotone" dataKey="adjLow" name="Adjusted Low" stroke="#22c55e" strokeWidth={2} dot={false} />
                                      <Line type="monotone" dataKey="adjHigh" name="Adjusted High" stroke="#3b82f6" strokeWidth={2} dot={false} />
                                      <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                                    </LineChart>
                                  ) : multiChartTypes[i] === 'projected' ? (
                                      <AreaChart
                                      data={history.length ? [{ idx: -1, mp: 0, curr: 0, proj: 0, line: 0, reqTotalLine: 0 }, ...history.map((h, idx) => ({ idx, mp: h.mp, curr: h.total, proj: h.proj, line: h.line, reqTotalLine: (Number(h.line) / Number(h.fullReg || (sport === 'NBA' ? 48 : 40))) * Number(h.mp) }))] : []}
                                      margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                                    >
                                      <defs>
                                        <linearGradient id={`mcProjCurr-${i}`} x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                                          <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                                        </linearGradient>
                                        <linearGradient id={`mcProjLine-${i}`} x1="0" y1="0" x2="0" y2="1">
                                          <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                                          <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                                        </linearGradient>
                                      </defs>
                                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                      <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                                      <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                                      <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                                      <Legend />
                                      <Area type="monotone" dataKey="curr" name="Current total" stroke="#22c55e" fillOpacity={1} fill={`url(#mcProjCurr-${i})`} />
                                      <Area type="monotone" dataKey="proj" name="Projected total" stroke="#ec4899" fillOpacity={1} fill={`url(#mcProjLine-${i})`} />
                                      <Line type="monotone" dataKey="reqTotalLine" name="Required total (to hit line)" stroke="#f59e0b" strokeWidth={2} dot />
                                      <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                                    </AreaChart>
                                  ) : (
                                    <LineChart
                                      data={history.length ? [{ idx: -1, mp: 0, ppm: 0, reqOrig: 0, reqDisplay: 0 }, ...history.map((h, idx) => ({ idx, mp: h.mp, ppm: h.ppm, reqOrig: h.req, reqDisplay: clamp(Number(h.req) || 0, 0, REQ_CAP) }))] : []}
                                      margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                                    >
                                      <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                                      <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                                      <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                                      <Tooltip formatter={(value, name, item) => {
                                        const lname = String(name).toLowerCase();
                                        if (lname.includes('required') && item && item.payload) {
                                          const orig = Number(item.payload.reqOrig);
                                          if (orig < 0) return ['Negative', name];
                                          if (orig > REQ_CAP) return [`${REQ_CAP}+ (capped)`, name];
                                          return [Number(value).toFixed(2), name];
                                        }
                                        if (lname.includes('ppm')) {
                                          return [Number(value).toFixed(2), name];
                                        }
                                        return [Math.round(Number(value) || 0), name];
                                      }} />
                                      <Legend />
                                      <Line type="monotone" dataKey="ppm" name="Current ppm" stroke="#22c55e" strokeWidth={2} dot />
                                      <Line type="monotone" dataKey="reqDisplay" name="Required ppm" stroke="#ef4444" strokeWidth={2} dot />
                                    </LineChart>
                                  )}
                                </ResponsiveContainer>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          {chartsCenterFullscreen && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70" role="dialog" aria-modal="true" onClick={() => setChartsCenterFullscreen(null)}>
              <div className="relative w-[95vw] h-[85vh] max-w-[1400px] rounded-xl border bg-white dark:bg-zinc-900 dark:border-zinc-800 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                <div className="absolute top-2 right-2 flex gap-2">
                  <button type="button" className="inline-flex items-center rounded-md border px-3 py-1 text-xs hover:bg-zinc-100 dark:hover:bg-zinc-800" onClick={() => setChartsCenterFullscreen(null)}>Close</button>
                </div>
                <div className="p-3 w-full h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    {false ? (
                      <AreaChart
                        data={history.length ? history.map((h, idx) => ({ idx, mp: h.mp, low: h.low, high: h.high, line: h.line, currRate: Number(h.mp) > 0 ? Number(h.total) / Number(h.mp) : 0, reqRate: (Number(h.fullReg || (sport === 'NBA' ? 48 : 40)) - Number(h.mp)) > 0 ? (Number(h.line) - Number(h.total)) / (Number(h.fullReg || (sport === 'NBA' ? 48 : 40)) - Number(h.mp)) : 0 })) : []}
                        margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                      >
                        <defs>
                          {/* Band gradients removed */}
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                        <YAxis yAxisId={0} tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                        <YAxis yAxisId={1} orientation="right" tick={{ fontSize: 12 }} domain={[0, 'dataMax + 1']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                        <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                        <Legend />
                        {/* Band areas removed */}
                        <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                        {showCurrRate && (<Line yAxisId={1} type="monotone" dataKey="currRate" name="Current rate (pts/min)" stroke="#10b981" strokeWidth={2} dot />)}
                        {showReqRate && (<Line yAxisId={1} type="monotone" dataKey="reqRate" name="Required rate (pts/min)" stroke="#f59e0b" strokeWidth={2} dot />)}
                      </AreaChart>
                    ) : chartsCenterFullscreen?.type === 'projected' ? (
                      <AreaChart
                        data={history.length ? history.map((h, idx) => ({ idx, mp: h.mp, curr: h.total, proj: h.proj, line: h.line, reqTotalLine: (Number(h.line) / Number(h.fullReg || (sport === 'NBA' ? 48 : 40))) * Number(h.mp) })) : []}
                        margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                      >
                        <defs>
                          <linearGradient id="fsCcProjCurr" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="fsCcProjLine" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                        <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                        <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                        <Legend />
                        <Area type="monotone" dataKey="curr" name="Current total" stroke="#22c55e" fillOpacity={1} fill="url(#fsCcProjCurr)" />
                        <Area type="monotone" dataKey="proj" name="Projected total" stroke="#ec4899" fillOpacity={1} fill="url(#fsCcProjLine)" />
                        <Line type="monotone" dataKey="reqTotalLine" name="Required total (to hit line)" stroke="#f59e0b" strokeWidth={2} dot />
                        <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                      </AreaChart>
                    ) : chartsCenterFullscreen?.type === 'adjusted' ? (
                      <LineChart
                        data={history.length ? (() => {
                          const gmN = Number(gm);
                          const arr = [{ mp: 0, adjLow: 0, adjHigh: 0, line: 0 }];
                          let minPPM = Number.POSITIVE_INFINITY;
                          let maxPPM = Number.NEGATIVE_INFINITY;
                          history.forEach((h) => {
                            const ppm = Number(h.ppm) || 0;
                            if (ppm < minPPM) minPPM = ppm;
                            if (ppm > maxPPM) maxPPM = ppm;
                            arr.push({ mp: h.mp, adjLow: minPPM * gmN, adjHigh: maxPPM * gmN, line: Number(h.line) });
                          });
                          return arr;
                        })() : []}
                        margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                        <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                        <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                        <Legend />
                        <Line type="monotone" dataKey="adjLow" name="Adjusted Low" stroke="#22c55e" strokeWidth={2} dot={false} />
                        <Line type="monotone" dataKey="adjHigh" name="Adjusted High" stroke="#3b82f6" strokeWidth={2} dot={false} />
                        <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                      </LineChart>
                    ) : (
                                    <LineChart
                                      data={history.length ? [{ idx: -1, mp: 0, ppm: 0, reqOrig: 0, reqDisplay: 0 }, ...history.map((h, idx) => ({ idx, mp: h.mp, ppm: h.ppm, reqOrig: h.req, reqDisplay: clamp(Number(h.req) || 0, 0, REQ_CAP) }))] : []}
                        margin={{ top: 20, right: 30, left: 10, bottom: 20 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                        <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                        <Tooltip formatter={(value, name, item) => {
                          if (String(name).toLowerCase().includes('required') && item && item.payload) {
                            const orig = Number(item.payload.reqOrig);
                            if (orig < 0) return ['Negative', name];
                            if (orig > REQ_CAP) return [`${REQ_CAP}+ (capped)`, name];
                          }
                          return [Math.round(Number(value) || 0), name];
                        }} />
                        <Legend />
                        <Line type="monotone" dataKey="ppm" name="Current ppm" stroke="#22c55e" strokeWidth={2} dot />
                        <Line type="monotone" dataKey="reqDisplay" name="Required ppm" stroke="#ef4444" strokeWidth={2} dot />
                      </LineChart>
                    )}
                  </ResponsiveContainer>
                </div>
                {false && (
                  <div className="absolute top-2 left-2 flex items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={showCurrRate}
                      onClick={() => setShowCurrRate((v) => !v)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs md:text-sm transition-colors ${
                        showCurrRate
                          ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                          : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className={`inline-block h-2 w-2 rounded-full ${showCurrRate ? 'bg-green-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></span>
                      Show current rate
                    </button>
                    <button
                      type="button"
                      aria-pressed={showReqRate}
                      onClick={() => setShowReqRate((v) => !v)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs md:text-sm transition-colors ${
                        showReqRate
                          ? 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700'
                          : 'hover:bg-zinc-100 dark:hover:bg-zinc-800'
                      }`}
                    >
                      <span className={`inline-block h-2 w-2 rounded-full ${showReqRate ? 'bg-amber-500' : 'bg-zinc-300 dark:bg-zinc-700'}`}></span>
                      Show required rate
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        {/* Preset Management Panel */}
        <Card className="rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <CardContent className="p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-lg font-semibold dark:text-white">Presets</div>
                <div className="text-sm text-zinc-600 dark:text-zinc-400">Save, load, rename, and delete your basketball presets.</div>
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              <div className="w-[320px]">
                <Label className="text-xs text-zinc-500">Preset name</Label>
                <Input className="mt-1" placeholder="e.g., Fast-paced game, Team A vs Team B" value={newPresetName} onChange={(e) => setNewPresetName(e.target.value)} />
              </div>
              <Button onClick={createPreset}>Save current as preset</Button>
            </div>
            <div className="mt-4">
              {presets.length === 0 ? (
                <div className="rounded-xl border p-4 text-sm opacity-70">No presets yet. Create one above.</div>
              ) : (
                <div className="space-y-3">
                  {presets.map((p) => (
                    <div key={p.id} className="flex items-center justify-between rounded-xl border p-3">
                      <div className="flex-1 min-w-0">
                        {editingId === p.id ? (
                          <div className="flex items-center gap-2">
                            <Input value={editingName} onChange={(e) => setEditingName(e.target.value)} className="w-[360px]" />
                            <Button variant="outline" onClick={() => { setEditingId(null); setEditingName(""); }}>Cancel</Button>
                            <Button onClick={saveEditName}>Save</Button>
                          </div>
                        ) : (
                          <div className="truncate">
                            <div className="font-medium dark:text-white truncate">{p.name}</div>
                            <div className="text-xs text-zinc-500">{new Date(p.ts).toLocaleString()}</div>
                          </div>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" onClick={() => loadPreset(p)}>Load</Button>
                        <Button variant="outline" onClick={() => startEditName(p)}>Rename</Button>
                        <Button variant="destructive" onClick={() => deletePreset(p.id)}>Delete</Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

