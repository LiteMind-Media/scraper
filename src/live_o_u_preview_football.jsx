"use client";
import React, { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
function fmt(n, d = 1) { if (!Number.isFinite(n)) return "—"; return Number(n).toFixed(d); }

export default function LiveTotalsFootball() {
  const [minutes, setMinutes] = useState(90);
  const [minutesPlayed, setMinutesPlayed] = useState(30);
  const [home, setHome] = useState(1);
  const [away, setAway] = useState(0);
  const [line, setLine] = useState(2.5);
  const [history, setHistory] = useState([]);
  const REQ_CAP = 1; // goals per minute; 1 gpm is already extreme

  const gm = Number(minutes);
  const mp = Number(minutesPlayed);
  const goals = Number(home) + Number(away);

  const minuteTicks = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= gm; i += 5) arr.push(i);
    if (arr[arr.length - 1] !== gm) arr.push(gm);
    return arr;
  }, [gm]);

  const results = useMemo(() => {
    const currGPM = mp > 0 ? goals / mp : 0;
    const rem = Math.max(0, gm - mp);
    const reqGPMraw = rem > 0 ? (Number(line) - goals) / rem : 0;
    const reqGPMdisplay = clamp(Number(reqGPMraw) || 0, 0, REQ_CAP);
    const projTotal = currGPM * gm;
    const call = currGPM >= reqGPMraw ? "OVER" : "UNDER";
    const gap = Math.abs(currGPM - reqGPMraw);
    const confidence = clamp(Math.round(gap * 100), 0, 100);
    return { gm, mp, currGPM, reqGPMraw, reqGPMdisplay, projTotal, goals, marketLine: Number(line), call, confidence };
  }, [gm, mp, goals, line]);

  const addSnapshot = () => {
    const currGPM = mp > 0 ? goals / mp : 0;
    const rem = Math.max(0, gm - mp);
    const reqGPMraw = rem > 0 ? (Number(line) - goals) / rem : 0;
    setHistory((h) => [
      ...h,
      { mp, goals, line: Number(line), currGPM, reqGPMraw, reqGPMdisplay: clamp(Number(reqGPMraw) || 0, 0, REQ_CAP), projTotal: currGPM * gm, reqTotalLine: (Number(line) / gm) * mp },
    ]);
  };
  const deleteLastSnapshot = () => setHistory((h) => h.slice(0, -1));

  const setExample = () => {
    const baseGPM = 0.02 + Math.random() * 0.02; // 0.02-0.04
    const arr = [];
    let gpm = baseGPM;
    for (let m = 0; m <= gm; m += 5) {
      gpm += (Math.random() - 0.5) * 0.01; gpm = clamp(gpm, 0, 0.1);
      const goalsAt = gpm * m;
      const reqGPMraw = m < gm ? (Number(line) - goalsAt) / (gm - m) : 0;
      arr.push({ mp: m, goals: Math.max(0, Math.round(goalsAt)), line: Number(line), currGPM: gpm, reqGPMraw, reqGPMdisplay: clamp(Number(reqGPMraw) || 0, 0, REQ_CAP), projTotal: gpm * gm, reqTotalLine: (Number(line) / gm) * m });
    }
    setHistory(arr);
  };

  return (
    <div className="px-4 md:px-6">
      {/* Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <Label className="text-xs">Minutes (regulation)</Label>
          <Input type="number" step="1" min="60" max="120" value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} />
        </div>
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <Label className="text-xs">Minutes played</Label>
          <Input type="number" step="1" value={minutesPlayed} onChange={(e) => setMinutesPlayed(Number(e.target.value))} />
        </div>
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <Label className="text-xs">Score (Home / Away)</Label>
          <div className="flex gap-2">
            <Input type="number" step="1" value={home} onChange={(e) => setHome(Number(e.target.value))} />
            <Input type="number" step="1" value={away} onChange={(e) => setAway(Number(e.target.value))} />
          </div>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <Label className="text-xs">Market line (total goals)</Label>
          <Input type="number" step="0.5" value={line} onChange={(e) => setLine(Number(e.target.value))} />
        </div>
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <Button variant="outline" onClick={setExample}>Load example</Button>
        </div>
      </div>

      {/* Action row */}
      <div className="mt-4 w-full">
        <div className="flex w-full gap-3">
          <div className="w-3/4">
            <Button variant="success" onClick={addSnapshot} className="w-full px-6 py-4 text-lg md:text-xl rounded-xl uppercase tracking-wide font-semibold">ADD TO CHART</Button>
          </div>
          <div className="w-1/4">
            <Button variant="destructive" onClick={deleteLastSnapshot} className="w-full px-6 py-4 text-lg md:text-xl rounded-xl uppercase tracking-wide font-semibold">REMOVE FROM CHART</Button>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="mt-4 rounded-2xl border bg-white p-4 dark:bg-zinc-900 dark:border-zinc-800">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="text-xs text-zinc-500">Recommendation</div>
            <div className="text-2xl font-semibold dark:text-white">{results.call}</div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">Confidence: {Math.round(results.confidence)}%</div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Current GPM</div><div className="font-medium">{fmt(results.currGPM, 3)}</div></div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Required GPM</div><div className="font-medium">{fmt(results.reqGPMraw, 3)}</div></div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Goals vs Line</div><div className="font-medium">{fmt(results.goals, 0)} vs {fmt(results.marketLine, 1)}</div></div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Projected Total</div><div className="font-medium">{fmt(results.projTotal, 2)}</div></div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Time</div><div className="font-medium">{fmt(results.mp, 0)} / {fmt(results.gm, 0)} mins</div></div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        <Card className="rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium dark:text-white">Projected total vs line</div>
            </div>
            <div className="h-40 md:h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={history.length ? [{ mp: 0, curr: 0, proj: 0, line: 0, reqTotalLine: 0 }, ...history.map((h) => ({ mp: h.mp, curr: h.goals, proj: h.projTotal, line: h.line, reqTotalLine: h.reqTotalLine }))] : []} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fbProjCurr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="fbProjLine" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                  <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                  <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                  <Legend />
                  <Area type="monotone" dataKey="curr" name="Current total" stroke="#22c55e" fillOpacity={1} fill="url(#fbProjCurr)" />
                  <Area type="monotone" dataKey="proj" name="Projected total" stroke="#ec4899" fillOpacity={1} fill="url(#fbProjLine)" />
                  <Line type="monotone" dataKey="reqTotalLine" name="Required total (to hit line)" stroke="#f59e0b" strokeWidth={2} dot />
                  <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium dark:text-white">Goals/min vs required goals/min</div>
            </div>
            <div className="h-48 md:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={history.length ? history.map((h) => ({ mp: h.mp, gpm: h.currGPM, reqOrig: h.reqGPMraw, reqDisplay: clamp(Number(h.reqGPMraw) || 0, 0, REQ_CAP) })) : []} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="mp" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={minuteTicks} />
                  <YAxis tick={{ fontSize: 12 }} domain={[0, REQ_CAP]} ticks={[...Array(REQ_CAP + 1).keys()]} allowDecimals={false} />
                  <Tooltip formatter={(value, name, item) => {
                    const lname = String(name).toLowerCase();
                    if (lname.includes('required') && item && item.payload) {
                      const orig = Number(item.payload.reqOrig);
                      if (orig < 0) return ['Negative', name];
                      if (orig > REQ_CAP) return [`${REQ_CAP}+ (capped)`, name];
                      return [Number(value).toFixed(3), name];
                    }
                    if (lname.includes('gpm') || lname.includes('goals')) return [Number(value).toFixed(3), name];
                    return [Math.round(Number(value) || 0), name];
                  }} />
                  <Legend />
                  <Line type="monotone" dataKey="gpm" name="Current GPM" stroke="#22c55e" strokeWidth={2} dot />
                  <Line type="monotone" dataKey="reqDisplay" name="Required GPM" stroke="#ef4444" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
