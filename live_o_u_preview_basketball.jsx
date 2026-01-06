import React, { useMemo, useState } from "react";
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

    // Adjustment band
    // College tends to cool off from early pace; we haircut the projection.
    // We also nudge guidance based on toggles.
    let lowHaircut = 0.10;
    let highHaircut = 0.20;

    // If foul-heavy or pressing, reduce haircut (pace more likely to hold)
    if (foulHeavy) {
      lowHaircut -= 0.03;
      highHaircut -= 0.05;
    }
    if (pressing) {
      lowHaircut -= 0.03;
      highHaircut -= 0.05;
    }

    // If hot 3s, increase haircut (more likely to regress)
    if (hot3s) {
      lowHaircut += 0.05;
      highHaircut += 0.07;
    }

    lowHaircut = clamp(lowHaircut, 0.0, 0.35);
    highHaircut = clamp(highHaircut, 0.0, 0.45);

    // adjLow is the conservative lower estimate, adjHigh is the optimistic higher estimate
    const adjHigh = projReg * (1 - lowHaircut);
    const adjLow = projReg * (1 - highHaircut);

    // Required pace to hit OVER from now
    const needed = Number(line) - total;
    const reqPPM = needed / Math.max(mr, eps);

    // Current pace vs required
    const paceGap = reqPPM - ppm;

    // Recommendation logic
    // If the entire adjusted range is above the line → OVER
    // If the entire adjusted range is below the line → UNDER
    // Otherwise → PASS/WAIT
    let call = "PASS / WAIT";
    let rationale = [];

    if (adjLow > Number(line)) {
      call = "LEAN OVER";
      rationale.push("Even the conservative projection band clears the line.");
    } else if (adjHigh < Number(line)) {
      call = "LEAN UNDER";
      rationale.push("Even the optimistic projection band stays below the line.");
    } else {
      rationale.push("Projection range overlaps the line (borderline). Re-check in 2–3 minutes.");
    }

    // Add interpretive notes
    if (Number.isFinite(paceGap)) {
      if (paceGap > 0.6) rationale.push("To go OVER, the game must speed up A LOT from here.");
      else if (paceGap > 0.25) rationale.push("To go OVER, the game needs a noticeable pace increase.");
      else if (paceGap < -0.25) rationale.push("OVER is more likely if current pace holds.");
    }

    if (includeOT) rationale.push("Line includes OT (small inflation; OT is still relatively rare). ");

    if (foulHeavy) rationale.push("Foul-heavy context supports higher totals (FTs stop the clock).");
    if (pressing) rationale.push("Pressing/turnovers can create easy buckets (supports higher totals).");
    if (hot3s) rationale.push("Hot 3-point shooting often regresses (be cautious on OVER).");

    // Confidence score (simple heuristic)
    const distance = Math.min(
      Math.abs(adjLow - Number(line)),
      Math.abs(adjHigh - Number(line))
    );
    let confidence = 50;
    if (call !== "PASS / WAIT") {
      confidence = clamp(55 + distance * 2, 55, 90);
      if (hot3s && call === "LEAN OVER") confidence = clamp(confidence - 10, 40, 90);
      if ((foulHeavy || pressing) && call === "LEAN OVER") confidence = clamp(confidence + 5, 40, 90);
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
    <div className="min-h-screen w-full bg-gradient-to-b from-zinc-50 to-white p-4 md:p-8">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">
            Live Over/Under Preview (Basketball)
          </h1>
          <p className="text-sm text-zinc-600">
            Enter the live score + time + line. This returns a math-based lean (Over/Under/Pass)
            with a conservative college adjustment.
          </p>
        </div>

        <Card className="rounded-2xl shadow-sm">
          <CardContent className="p-4 md:p-6 space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label>Home score</Label>
                <Input
                  type="number"
                  value={home}
                  onChange={(e) => setHome(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Away score</Label>
                <Input
                  type="number"
                  value={away}
                  onChange={(e) => setAway(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Game minutes</Label>
                <Select value={gameMinutes} onValueChange={setGameMinutes}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="40">40 (College)</SelectItem>
                    <SelectItem value="48">48 (NBA/Pro)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>O/U line</Label>
                <Input
                  type="number"
                  step="0.5"
                  value={line}
                  onChange={(e) => setLine(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label>Time input</Label>
                <Select value={timeMode} onValueChange={setTimeMode}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="remaining">Minutes remaining</SelectItem>
                    <SelectItem value="played">Minutes played</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {timeMode === "played" ? (
                <div className="space-y-1">
                  <Label>Minutes played</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={minutesPlayed}
                    onChange={(e) => setMinutesPlayed(Number(e.target.value))}
                  />
                </div>
              ) : (
                <div className="space-y-1">
                  <Label>Minutes remaining</Label>
                  <Input
                    type="number"
                    step="0.5"
                    value={minutesRemaining}
                    onChange={(e) => setMinutesRemaining(Number(e.target.value))}
                  />
                </div>
              )}

              <div className="flex items-end gap-2">
                <Button variant={includeOT ? "default" : "outline"} onClick={() => setIncludeOT((v) => !v)}>
                  {includeOT ? "OT included" : "OT not included"}
                </Button>
                <Button variant="outline" onClick={setExample}>Load example</Button>
              </div>
            </div>

            <div className="rounded-2xl border bg-white p-4">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                <div>
                  <div className="text-xs text-zinc-500">Recommendation</div>
                  <div className="text-2xl font-semibold">{results.call}</div>
                  <div className="text-sm text-zinc-600">Confidence: {Math.round(results.confidence)}%</div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-zinc-50 p-3">
                    <div className="text-xs text-zinc-500">Current total</div>
                    <div className="font-medium">{results.total}</div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3">
                    <div className="text-xs text-zinc-500">Pace so far</div>
                    <div className="font-medium">{fmt(results.ppm, 3)} pts/min</div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3">
                    <div className="text-xs text-zinc-500">Projected (reg)</div>
                    <div className="font-medium">{fmt(results.projReg, 1)}</div>
                  </div>
                  <div className="rounded-xl bg-zinc-50 p-3">
                    <div className="text-xs text-zinc-500">Adj range (college)</div>
                    <div className="font-medium">{fmt(results.adjLow, 1)}–{fmt(results.adjHigh, 1)}</div>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl border p-3">
                  <div className="text-xs text-zinc-500">Minutes played / remaining</div>
                  <div className="font-medium">{fmt(results.mp, 1)} / {fmt(results.mr, 1)}</div>
                </div>
                <div className="rounded-xl border p-3">
                  <div className="text-xs text-zinc-500">Points needed to hit line</div>
                  <div className="font-medium">{fmt(results.needed, 1)} in {fmt(results.mr, 1)} min</div>
                </div>
                <div className="rounded-xl border p-3">
                  <div className="text-xs text-zinc-500">Required pace from now</div>
                  <div className="font-medium">{fmt(results.reqPPM, 3)} pts/min</div>
                </div>
              </div>

              <div className="mt-4">
                <div className="text-xs text-zinc-500 mb-2">Quick context toggles</div>
                <div className="flex flex-wrap gap-2">
                  <Button variant={foulHeavy ? "default" : "outline"} onClick={() => setFoulHeavy((v) => !v)}>
                    {foulHeavy ? "Foul-heavy ✓" : "Foul-heavy"}
                  </Button>
                  <Button variant={pressing ? "default" : "outline"} onClick={() => setPressing((v) => !v)}>
                    {pressing ? "Pressing/TOs ✓" : "Pressing/TOs"}
                  </Button>
                  <Button variant={hot3s ? "default" : "outline"} onClick={() => setHot3s((v) => !v)}>
                    {hot3s ? "Hot 3s ✓" : "Hot 3s"}
                  </Button>
                </div>
              </div>

              <div className="mt-4 rounded-xl bg-zinc-50 p-3">
                <div className="text-xs text-zinc-500 mb-1">Why</div>
                <ul className="list-disc pl-5 text-sm text-zinc-700 space-y-1">
                  {results.rationale.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="text-xs text-zinc-500">
              Note: This is a math-based helper, not a guarantee. It’s strongest when you re-check every 2–3 minutes
              and avoid forcing bets on borderline situations.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
