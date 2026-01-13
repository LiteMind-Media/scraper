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

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
function fmt(n, d = 1) {
  if (!Number.isFinite(n)) return "—";
  return Number(n).toFixed(d);
}
function oversToBalls(ov) {
  const whole = Math.floor(Number(ov) || 0);
  const dec = Number(((Number(ov) || 0) - whole).toFixed(1));
  const balls = Math.round(dec * 10); // 0..5
  return whole * 6 + clamp(balls, 0, 5);
}
function ballsToOvers(balls) {
  const whole = Math.floor(balls / 6);
  const rem = balls % 6;
  return Number(`${whole}.${rem}`);
}

export default function LiveTotalsCricket() {
  const [format, setFormat] = useState("T20");
  const [totalOvers, setTotalOvers] = useState(20);
  const [oversBowled, setOversBowled] = useState(8.0);
  const [runs, setRuns] = useState(74);
  const [line, setLine] = useState(165.5);
  const [history, setHistory] = useState([]);
  const REQ_CAP = 20; // cap extreme required run rate

  const gm = Number(totalOvers);
  const ballsPlayed = oversToBalls(oversBowled);
  const overTicks = useMemo(() => {
    const arr = [];
    for (let i = 0; i <= gm; i++) arr.push(i);
    return arr;
  }, [gm]);

  const results = useMemo(() => {
    const ov = Math.floor(ballsPlayed) / 6;
    const currRR = ov > 0 ? Number(runs) / ov : 0;
    const remOvers = gm - ov;
    const reqRRRaw = remOvers > 0 ? (Number(line) - Number(runs)) / remOvers : 0;
    const reqRR = reqRRRaw;
    const reqRRDisplay = clamp(Number(reqRRRaw) || 0, 0, REQ_CAP);
    const projTotal = currRR * gm;
    const call = currRR >= reqRR ? "OVER" : "UNDER";
    const gap = Math.abs(currRR - reqRR);
    const confidence = clamp(Math.round(gap * 10) * 10, 0, 100);
    const rationale = `Curr RR ${fmt(currRR, 2)} vs Req RR ${fmt(reqRR, 2)} with ${fmt(remOvers, 1)} overs remaining.`;
    return {
      gm,
      ov,
      currRR,
      reqRR,
      reqRRDisplay,
      projTotal,
      call,
      confidence,
      rationale,
      marketLine: Number(line),
      totalRuns: Number(runs),
    };
  }, [ballsPlayed, gm, line, runs]);

  const addSnapshot = () => {
    const ov = Math.floor(ballsPlayed) / 6;
    const currRR = ov > 0 ? Number(runs) / ov : 0;
    const remOvers = gm - ov;
    const reqRRRaw = remOvers > 0 ? (Number(line) - Number(runs)) / remOvers : 0;
    const reqRRDisplay = clamp(Number(reqRRRaw) || 0, 0, REQ_CAP);
    const projTotal = currRR * gm;
    const reqTotalLine = (Number(line) / gm) * ov;
    setHistory((h) => [
      ...h,
      {
        ts: Date.now(),
        ov,
        runs: Number(runs),
        line: Number(line),
        currRR,
        reqRROrig: reqRRRaw,
        reqRRDisplay,
        projTotal,
        reqTotalLine,
      },
    ]);
  };
  const deleteLastSnapshot = () => setHistory((h) => h.slice(0, -1));

  const setExample = () => {
    const baseRR = 8 + Math.random() * 2; // 8-10 base
    const arr = [];
    let rr = baseRR;
    for (let o = 0; o <= gm; o++) {
      rr += (Math.random() - 0.5) * 0.8; // drift
      rr = clamp(rr, 4, 14);
      const runsAtO = rr * o;
      const reqRRRaw = o < gm ? (Number(line) - runsAtO) / (gm - o) : 0;
      arr.push({
        ts: Date.now(),
        ov: o,
        runs: Math.max(0, Math.round(runsAtO)),
        line: Number(line),
        currRR: rr,
        reqRROrig: reqRRRaw,
        reqRRDisplay: clamp(Number(reqRRRaw) || 0, 0, REQ_CAP),
        projTotal: rr * gm,
        reqTotalLine: (Number(line) / gm) * o,
      });
    }
    setHistory(arr);
  };

  return (
    <div className="px-4 md:px-6">
      {/* Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Format</Label>
          </div>
          <div className="mt-2 flex gap-2">
            <Button variant={format === "T20" ? "default" : "outline"} onClick={() => { setFormat("T20"); setTotalOvers(20); }}>T20</Button>
            <Button variant={format === "ODI" ? "default" : "outline"} onClick={() => { setFormat("ODI"); setTotalOvers(50); }}>ODI</Button>
            <Button variant={format === "CUSTOM" ? "default" : "outline"} onClick={() => { setFormat("CUSTOM"); }}>Custom</Button>
          </div>
          {format === "CUSTOM" && (
            <div className="mt-3">
              <Label className="text-xs">Total overs (segment)</Label>
              <Input type="number" step="1" min="1" max="50" value={totalOvers} onChange={(e) => setTotalOvers(Number(e.target.value))} />
              <div className="mt-1 text-[11px] text-zinc-500">Example: first 12 overs market → set 12.</div>
            </div>
          )}
        </div>
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <Label className="text-xs">Overs bowled (e.g., 10.4)</Label>
          <Input type="number" step="0.1" value={oversBowled} onChange={(e) => setOversBowled(Number(e.target.value))} />
        </div>
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <Label className="text-xs">Runs</Label>
          <Input type="number" step="1" value={runs} onChange={(e) => setRuns(Number(e.target.value))} />
        </div>
      </div>
      <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border bg-white p-4 shadow-sm dark:bg-zinc-900 dark:border-zinc-800">
          <Label className="text-xs">Market line (total runs)</Label>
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

      {/* Summary */}
      <div className="mt-4 rounded-2xl border bg-white p-4 dark:bg-zinc-900 dark:border-zinc-800">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="text-xs text-zinc-500">Recommendation</div>
            <div className="text-2xl font-semibold dark:text-white">{results.call}</div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">Confidence: {Math.round(results.confidence)}%</div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-sm">
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Current RR</div><div className="font-medium">{fmt(results.currRR, 2)} r/ov</div></div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Required RR</div><div className="font-medium">{fmt(results.reqRR, 2)} r/ov</div></div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Runs vs Line</div><div className="font-medium">{fmt(results.totalRuns, 0)} vs {fmt(results.marketLine, 0)}</div></div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Projected Total</div><div className="font-medium">{fmt(results.projTotal, 1)}</div></div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-800"><div className="text-xs">Overs</div><div className="font-medium">{fmt(results.ov, 1)} / {fmt(results.gm, 0)}</div></div>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
        {/* Projected total vs line */}
        <Card className="rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium dark:text-white">Projected total vs line</div>
            </div>
            <div className="h-40 md:h-56">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={history.length ? [
                    { ov: 0, curr: 0, proj: 0, line: 0, reqTotalLine: 0 },
                    ...history.map((h) => ({ ov: h.ov, curr: h.runs, proj: h.projTotal, line: h.line, reqTotalLine: h.reqTotalLine }))
                  ] : []}
                  margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="crProjCurr" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="crProjLine" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ec4899" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#ec4899" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="ov" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={overTicks} />
                  <YAxis tick={{ fontSize: 12 }} domain={[0, 'dataMax']} allowDecimals={false} tickFormatter={(v) => Math.round(v)} />
                  <Tooltip formatter={(value, name) => [Math.round(Number(value) || 0), name]} />
                  <Legend />
                  <Area type="monotone" dataKey="curr" name="Current total" stroke="#22c55e" fillOpacity={1} fill="url(#crProjCurr)" />
                  <Area type="monotone" dataKey="proj" name="Projected total" stroke="#ec4899" fillOpacity={1} fill="url(#crProjLine)" />
                  <Line type="monotone" dataKey="reqTotalLine" name="Required total (to hit line)" stroke="#f59e0b" strokeWidth={2} dot />
                  <ReferenceLine y={Number(results.marketLine)} label={`Line ${fmt(results.marketLine, 1)}`} stroke="#ef4444" strokeDasharray="4 4" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        {/* Pace vs required run rate */}
        <Card className="rounded-2xl shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-sm font-medium dark:text-white">Run rate vs required run rate</div>
            </div>
            <div className="h-48 md:h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={history.length ? history.map((h) => ({ ov: h.ov, rr: h.currRR, reqOrig: h.reqRROrig, reqDisplay: clamp(Number(h.reqRROrig) || 0, 0, REQ_CAP) })) : []}
                  margin={{ top: 10, right: 20, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="ov" tick={{ fontSize: 12 }} domain={[0, Number(gm)]} type="number" ticks={overTicks} />
                  <YAxis tick={{ fontSize: 12 }} domain={[0, REQ_CAP]} ticks={[...Array(REQ_CAP + 1).keys()]} allowDecimals={false} />
                  <Tooltip formatter={(value, name, item) => {
                    const lname = String(name).toLowerCase();
                    if (lname.includes('required') && item && item.payload) {
                      const orig = Number(item.payload.reqOrig);
                      if (orig < 0) return ['Negative', name];
                      if (orig > REQ_CAP) return [`${REQ_CAP}+ (capped)`, name];
                      return [Number(value).toFixed(2), name];
                    }
                    if (lname.includes('run rate') || lname.includes('rr') || lname.includes('curr')) {
                      return [Number(value).toFixed(2), name];
                    }
                    return [Math.round(Number(value) || 0), name];
                  }} />
                  <Legend />
                  <Line type="monotone" dataKey="rr" name="Current RR" stroke="#22c55e" strokeWidth={2} dot />
                  <Line type="monotone" dataKey="reqDisplay" name="Required RR" stroke="#ef4444" strokeWidth={2} dot />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
