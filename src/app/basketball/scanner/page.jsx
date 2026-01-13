"use client";
import React, { useEffect, useMemo, useState } from "react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from "recharts";
import { Header } from "@/components/layout/Header";

export default function BasketballScannerPage() {
  const [tab, setTab] = useState("live");
  const [baseError, setBaseError] = useState(null);
  const [live, setLive] = useState({ loading: true, data: null, err: null });
  const [teams, setTeams] = useState({ loading: true, data: null, err: null });
  const [games, setGames] = useState({ loading: true, data: null, err: null });
  const [players, setPlayers] = useState({ loading: true, data: null, err: null });
  const [filters, setFilters] = useState({ season: "current", league: "All", date: "" });
  const [leadersConfig, setLeadersConfig] = useState({ window: 10, metric: "points" });
  const [leaders, setLeaders] = useState({ loading: false, data: null, err: null });
  const [matchups, setMatchups] = useState({ loading: false, data: null, err: null });
  const [selectedGame, setSelectedGame] = useState(null);
  const [gameDetail, setGameDetail] = useState({ loading: false, data: null, err: null });
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [playerDetail, setPlayerDetail] = useState({ loading: false, data: null, err: null });
  const [playerChartMetrics, setPlayerChartMetrics] = useState(["pts","reb","ast"]);

  const teamsById = useMemo(() => {
    const map = new Map();
    const arr = Array.isArray(teams.data) ? teams.data : [];
    arr.forEach((t) => map.set(String(t.id ?? t.team_id ?? t.name), t));
    return map;
  }, [teams.data]);
  const liveByGameId = useMemo(() => {
    const map = new Map();
    const arr = Array.isArray(live.data) ? live.data : [];
    arr.forEach((s) => map.set(String(s.game_id ?? s.id), s));
    return map;
  }, [live.data]);
  const playersById = useMemo(() => {
    const map = new Map();
    const arr = Array.isArray(players.data) ? players.data : [];
    arr.forEach((p) => map.set(String(p.id ?? p.player_id ?? p.name), p));
    return map;
  }, [players.data]);
  const gamesById = useMemo(() => {
    const map = new Map();
    const arr = Array.isArray(games.data) ? games.data : [];
    arr.forEach((g) => map.set(String(g.id ?? g.game_id), g));
    return map;
  }, [games.data]);

  const fetcher = async (path) => {
    try {
      const res = await fetch(`/api/scraper/${path}`, { cache: "no-store" });
      const ct = res.headers.get("content-type") || "";
      if (!res.ok) {
        let detail = "";
        if (ct.includes("application/json")) {
          try { const j = await res.json(); detail = j?.error || j?.detail || res.statusText; } catch {}
        } else {
          try { const t = await res.text(); detail = t?.slice?.(0,200) || res.statusText; } catch {}
        }
        throw new Error(`${res.status} ${detail}`.trim());
      }
      if (!ct.includes("application/json")) {
        const t = await res.text();
        throw new Error(`Invalid content-type: ${ct || "unknown"}. Body: ${t.slice(0,200)}`);
      }
      return await res.json();
    } catch (e) {
      throw e;
    }
  };

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const leagueQ = filters.league && filters.league !== "All" ? `?league=${encodeURIComponent(filters.league)}` : "";
        const gameQs = (() => {
          const q = new URLSearchParams();
          if (filters.league && filters.league !== "All") q.set("league", filters.league);
          if (filters.date) q.set("date", filters.date);
          const s = q.toString();
          return s ? `?${s}` : "";
        })();
        const [liveScores, teamList, gameList, playerList] = await Promise.allSettled([
          fetcher(`live-scores${leagueQ}`),
          fetcher(`teams${leagueQ}`),
          fetcher(`games${gameQs}`),
          fetcher(`players${leagueQ}`),
        ]);
        if (!mounted) return;
        setLive({ loading: false, data: liveScores.value || null, err: liveScores.status === "rejected" ? String(liveScores.reason) : null });
        setTeams({ loading: false, data: teamList.value || null, err: teamList.status === "rejected" ? String(teamList.reason) : null });
        setGames({ loading: false, data: gameList.value || null, err: gameList.status === "rejected" ? String(gameList.reason) : null });
        setPlayers({ loading: false, data: playerList.value || null, err: playerList.status === "rejected" ? String(playerList.reason) : null });
      } catch (e) {
        if (!mounted) return;
        setBaseError(String(e));
      }
    })();
    return () => { mounted = false; };
  }, [filters]);

  // Fetch leaders based on window
  useEffect(() => {
    let active = true;
    const loadLeaders = async () => {
      setLeaders({ loading: true, data: null, err: null });
      try {
        // Try upstream rolling player-stats first
        const res = await fetch(`/api/scraper/player-stats?window=${leadersConfig.window}`, { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (active) setLeaders({ loading: false, data: json, err: null });
          return;
        }
        throw new Error(`Upstream ${res.status}`);
      } catch (e) {
        // Fallback: basic ranking using players list if available
        try {
          const list = Array.isArray(players.data) ? players.data : [];
          const enriched = list.map((p) => ({
            id: p.id ?? p.player_id ?? `${p.first_name ?? ""}${p.last_name ?? ""}`,
            name: p.name ?? `${p.first_name ?? ""} ${p.last_name ?? ""}`.trim(),
            team: p.team?.name ?? p.team_name ?? "",
            points: p.points_per_game ?? p.ppg ?? p.avg_points ?? 0,
            assists: p.assists_per_game ?? p.apg ?? p.avg_assists ?? 0,
            rebounds: p.rebounds_per_game ?? p.rpg ?? p.avg_rebounds ?? 0,
            minutes: p.minutes_per_game ?? p.mpg ?? p.avg_minutes ?? 0,
            ts: p.true_shooting ?? p.ts ?? 0,
            usage: p.usage ?? p.usg ?? 0,
          }));
          if (active) setLeaders({ loading: false, data: enriched, err: null });
        } catch (err2) {
          if (active) setLeaders({ loading: false, data: null, err: String(err2) });
        }
      }
    };
    loadLeaders();
    return () => { active = false; };
  }, [leadersConfig.window, players.data]);

  // Fetch basic matchups list on demand when tab opened
  useEffect(() => {
    if (tab !== "matchups" || matchups.loading || matchups.data) return;
    let active = true;
    (async () => {
      try {
        setMatchups({ loading: true, data: null, err: null });
        const res = await fetch(`/api/scraper/matchups`, { cache: "no-store" });
        if (!res.ok) throw new Error(`${res.status}`);
        const json = await res.json();
        if (active) setMatchups({ loading: false, data: json, err: null });
      } catch (e) {
        if (active) setMatchups({ loading: false, data: null, err: String(e) });
      }
    })();
    return () => { active = false; };
  }, [tab]);

  const openGameDetail = async (g) => {
    setSelectedGame(g);
    setGameDetail({ loading: true, data: null, err: null });
    const id = g?.id ?? g?.game_id ?? g?.match_id ?? null;
    try {
      const homeId = String(g?.home_team_id ?? g?.home_team?.id ?? "");
      const awayId = String(g?.away_team_id ?? g?.away_team?.id ?? "");
      const league = g?.league ?? (filters.league && filters.league !== "All" ? filters.league : "NBA");
        const [bsRes, homeStatsRes, awayStatsRes, muRes, homeTopRes, awayTopRes] = await Promise.allSettled([
        id ? fetch(`/api/scraper/boxscore?game_id=${id}`, { cache: "no-store" }) : Promise.resolve({ ok: false }),
        homeId ? fetch(`/api/scraper/team-stats?team_id=${homeId}`, { cache: "no-store" }) : Promise.resolve({ ok: false }),
        awayId ? fetch(`/api/scraper/team-stats?team_id=${awayId}`, { cache: "no-store" }) : Promise.resolve({ ok: false }),
        homeId && awayId ? fetch(`/api/scraper/matchups?league=${encodeURIComponent(league)}&team_a=${encodeURIComponent(homeId)}&team_b=${encodeURIComponent(awayId)}`, { cache: "no-store" }) : Promise.resolve({ ok: false }),
          homeId ? fetch(`/api/scraper/team-top-players?team_id=${homeId}&limit=3`, { cache: "no-store" }) : Promise.resolve({ ok: false }),
          awayId ? fetch(`/api/scraper/team-top-players?team_id=${awayId}&limit=3`, { cache: "no-store" }) : Promise.resolve({ ok: false }),
      ]);
      const jsonOrNull = async (r) => (r && r.ok ? r.json() : null);
      const box = bsRes.status === "fulfilled" ? await jsonOrNull(bsRes.value) : null;
      const hStats = homeStatsRes.status === "fulfilled" ? await jsonOrNull(homeStatsRes.value) : null;
      const aStats = awayStatsRes.status === "fulfilled" ? await jsonOrNull(awayStatsRes.value) : null;
      const mus = muRes.status === "fulfilled" ? await jsonOrNull(muRes.value) : null;
        const homeTop = homeTopRes.status === "fulfilled" ? await jsonOrNull(homeTopRes.value) : null;
        const awayTop = awayTopRes.status === "fulfilled" ? await jsonOrNull(awayTopRes.value) : null;
        setGameDetail({ loading: false, data: { boxscore: box, homeStats: hStats, awayStats: aStats, matchups: mus, homeTop, awayTop }, err: null });
    } catch (e) {
      setGameDetail({ loading: false, data: null, err: String(e) });
    }
  };

  const TabButton = ({ id, label }) => (
    <button
      type="button"
      className={`px-3 py-2 rounded-md text-sm font-medium border ${tab === id ? "bg-violet-600 text-white border-violet-700" : "bg-white hover:bg-zinc-50 dark:bg-zinc-900 dark:hover:bg-zinc-800 border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200"}`}
      onClick={() => setTab(id)}
    >
      {label}
    </button>
  );

  const Section = ({ title, children, actions }) => (
    <div className="rounded-xl border p-4 dark:border-zinc-800 bg-white dark:bg-zinc-900">
      <div className="flex items-center justify-between mb-3">
        <div className="text-sm font-semibold dark:text-white">{title}</div>
        {actions}
      </div>
      {children}
    </div>
  );

  const Stat = ({ k, v }) => (
    <div className="rounded-lg bg-violet-50 dark:bg-violet-900/20 p-3">
      <div className="text-[11px] text-violet-700 dark:text-violet-300">{k}</div>
      <div className="text-sm font-semibold dark:text-white">{v}</div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Scanner keeps Header, omits Sidebar for full-bleed workspace */}
      <Header />
      <main className="p-4 md:p-6">
        {/* Global Filters */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="text-xs uppercase tracking-wide text-zinc-500">Filters</div>
          <select
            className="rounded-md border px-2 py-1 text-sm dark:bg-zinc-900 dark:border-zinc-800"
            value={filters.season}
            onChange={(e) => setFilters((f) => ({ ...f, season: e.target.value }))}
          >
            <option value="current">Current Season</option>
            <option value="2024-25">2024-25</option>
            <option value="2023-24">2023-24</option>
          </select>
          <select
            className="rounded-md border px-2 py-1 text-sm dark:bg-zinc-900 dark:border-zinc-800"
            value={filters.league}
            onChange={(e) => setFilters((f) => ({ ...f, league: e.target.value }))}
          >
            <option>All</option>
            <option>NBA</option>
            <option>EuroLeague</option>
            <option>NCAA</option>
          </select>
          <input
            type="date"
            className="rounded-md border px-2 py-1 text-sm dark:bg-zinc-900 dark:border-zinc-800"
            value={filters.date}
            onChange={(e) => setFilters((f) => ({ ...f, date: e.target.value }))}
          />
          <div className="ml-auto flex items-center gap-2 text-xs text-zinc-500">
            <span>Leaders window</span>
            <select
              className="rounded-md border px-2 py-1 text-xs dark:bg-zinc-900 dark:border-zinc-800"
              value={leadersConfig.window}
              onChange={(e) => setLeadersConfig((c) => ({ ...c, window: Number(e.target.value) }))}
            >
              {[3,5,10,15,20,50,100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-extrabold uppercase tracking-wider bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 bg-clip-text text-transparent dark:from-violet-400 dark:via-fuchsia-400 dark:to-pink-400">Basketball Scanner</h1>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">Deep analysis powered by the Basketball Scraper API.</div>
          </div>
          <div className="flex gap-2">
            <TabButton id="live" label="Live" />
            <TabButton id="games" label="Games" />
            <TabButton id="teams" label="Teams" />
            <TabButton id="players" label="Players" />
            <TabButton id="matchups" label="Matchups" />
            <TabButton id="leaders" label="Leaders" />
            <TabButton id="compare" label="Compare" />
            <TabButton id="trends" label="Trends" />
          </div>
        </div>

        {!process.env.NEXT_PUBLIC_DUMMY && (
          <div className="mb-4 text-xs text-zinc-600 dark:text-zinc-400">
            Upstream base: <code>SCRAPER_API_BASE</code> (configure in environment). Proxy: <code>/api/scraper/*</code>.
          </div>
        )}

        {baseError && (
          <div className="mb-4 rounded-md border border-rose-300/50 bg-rose-50 p-3 text-rose-700 dark:bg-rose-900/20 dark:text-rose-200 dark:border-rose-800">
            Upstream error: {baseError}
          </div>
        )}

        {tab === "live" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <Section title="Live Scores" actions={<span className="text-xs text-zinc-500">auto-refresh off</span>}>
              {live.loading ? (
                <div className="text-sm opacity-70">Loading live scores…</div>
              ) : live.err ? (
                <div className="text-sm text-rose-600">Failed to load live scores.<div className="mt-1 text-xs opacity-70">{String(live.err)}</div></div>
              ) : (
                <div className="space-y-2 max-h-[60vh] overflow-auto">
                  {(Array.isArray(live.data) ? live.data : []).map((s, i) => {
                    const gm = gamesById.get(String(s.game_id ?? s.id));
                    const homeId = String(gm?.home_team_id ?? gm?.home_team?.id ?? "");
                    const awayId = String(gm?.away_team_id ?? gm?.away_team?.id ?? "");
                    const homeName = teamsById.get(homeId)?.name || gm?.home_team?.name || homeId || "Home";
                    const awayName = teamsById.get(awayId)?.name || gm?.away_team?.name || awayId || "Away";
                    return (
                      <div key={i} className="rounded-lg border p-2 dark:border-zinc-800">
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-medium dark:text-white">{homeName} vs {awayName}</div>
                          <div className="text-[11px] rounded px-1.5 py-0.5 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">Live</div>
                        </div>
                        <div className="text-xs text-zinc-600 dark:text-zinc-400">{(s?.period ? `Q${s.period}` : "")} {s?.home_score ?? "?"}:{s?.away_score ?? "?"}</div>
                      </div>
                    );
                  })}
                  {!live.data?.length && <div className="text-sm opacity-70">No live games reported.</div>}
                </div>
              )}
            </Section>

            <Section title="Quick Stats">
              <div className="grid grid-cols-2 gap-2">
                <Stat k="Teams" v={teams.loading ? "…" : (teams.data?.length ?? 0)} />
                <Stat k="Players" v={players.loading ? "…" : (players.data?.length ?? 0)} />
                <Stat k="Games" v={games.loading ? "…" : (games.data?.length ?? 0)} />
                <Stat k="Live Games" v={live.loading ? "…" : (live.data?.length ?? 0)} />
              </div>
            </Section>

            <Section title="Ideas">
              <ul className="list-disc pl-5 text-sm space-y-1">
                <li>Leaders by last 3/5/10/15/all games (pts/min, usage, TS%).</li>
                <li>Matchup edges: pace, ORtg/DRtg splits, 3PT volume/defense.</li>
                <li>Player comparison (same team/position): minutes trends, lines vs form.</li>
                <li>Game trends: live pace vs closing total, in-game drift, buyback windows.</li>
              </ul>
            </Section>
          </div>
        )}

        {tab === "games" && (
          <Section title="Games">
            {games.loading ? (
              <div className="text-sm opacity-70">Loading games…</div>
            ) : games.err ? (
              <div className="text-sm text-rose-600">Failed to load games.<div className="mt-1 text-xs opacity-70">{String(games.err)}</div></div>
            ) : (
              <div className="relative">
                <div className="space-y-2 max-h-[70vh] overflow-auto pr-2">
                  {(Array.isArray(games.data) ? games.data : []).map((g, i) => {
                    const homeId = String(g?.home_team_id ?? g?.home_team?.id ?? "");
                    const awayId = String(g?.away_team_id ?? g?.away_team?.id ?? "");
                    const homeName = teamsById.get(homeId)?.name || g?.home_team?.name || homeId || "Home";
                    const awayName = teamsById.get(awayId)?.name || g?.away_team?.name || awayId || "Away";
                    const s = liveByGameId.get(String(g?.id ?? g?.game_id ?? ""));
                    const score = s ? `${s.home_score ?? 0}:${s.away_score ?? 0}` : "";
                    const tip = g?.tipoff_utc ? new Date(g.tipoff_utc) : (g?.date ? new Date(g.date) : null);
                    const timeStr = tip && !isNaN(tip.getTime())
                      ? new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(tip)
                      : (g?.date?.slice?.(0,10) ?? "");
                    return (
                      <button
                        key={i}
                        onClick={() => openGameDetail(g)}
                        className="w-full text-left rounded-lg border p-2 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                      >
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-medium dark:text-white">{homeName} vs {awayName}</div>
                          {score && <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{score}</div>}
                        </div>
                        <div className="text-xs text-zinc-600 dark:text-zinc-400">
                          {timeStr}{g?.status_text ? ` — ${g.status_text}` : ""}
                        </div>
                      </button>
                    );
                  })}
                  {!games.data?.length && <div className="text-sm opacity-70">No games found.</div>}
                </div>

                {selectedGame && (
                  <div className="fixed inset-y-0 right-0 w-full sm:w-[28rem] bg-white dark:bg-zinc-900 border-l dark:border-zinc-800 shadow-xl p-4 z-20 overflow-y-auto">
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-sm font-semibold dark:text-white">Matchup Detail</div>
                      <button
                        onClick={() => { setSelectedGame(null); setGameDetail({ loading: false, data: null, err: null }); }}
                        className="rounded-md border px-2 py-1 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 dark:border-zinc-800"
                      >Close</button>
                    </div>
                    {(() => {
                      const homeId = String(selectedGame?.home_team_id ?? selectedGame?.home_team?.id ?? "");
                      const awayId = String(selectedGame?.away_team_id ?? selectedGame?.away_team?.id ?? "");
                      const homeName = teamsById.get(homeId)?.name || selectedGame?.home_team?.name || homeId || "Home";
                      const awayName = teamsById.get(awayId)?.name || selectedGame?.away_team?.name || awayId || "Away";
                      const s = liveByGameId.get(String(selectedGame?.id ?? selectedGame?.game_id ?? ""));
                      const score = s ? `${s.home_score ?? 0}:${s.away_score ?? 0}` : "";
                      const tip = selectedGame?.tipoff_utc ? new Date(selectedGame.tipoff_utc) : (selectedGame?.date ? new Date(selectedGame.date) : null);
                      const timeStr = tip && !isNaN(tip.getTime())
                        ? new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(tip)
                        : (selectedGame?.date?.slice?.(0,10) ?? "");
                      return (
                        <div className="mb-2 text-sm dark:text-white">
                          <div className="flex items-center justify-between">
                            <div>{homeName} vs {awayName}</div>
                            {score && <div className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{score}</div>}
                          </div>
                          <div className="text-[11px] text-zinc-500 mt-0.5">{timeStr}{selectedGame?.status_text ? ` — ${selectedGame.status_text}` : ""}</div>
                        </div>
                      );
                    })()}
                    {gameDetail.loading ? (
                      <div className="text-sm opacity-70">Loading details…</div>
                    ) : gameDetail.err ? (
                      <div className="text-sm text-rose-600">Failed to load details.</div>
                    ) : gameDetail.data ? (
                      <div className="space-y-3 text-sm">
                        {/* Pace and Ratings */}
                        <div className="grid grid-cols-3 gap-2">
                          <Stat k="Home Pace" v={Array.isArray(gameDetail.data?.homeStats) && gameDetail.data.homeStats[0]?.pace != null ? gameDetail.data.homeStats[0].pace : "-"} />
                          <Stat k="Away Pace" v={Array.isArray(gameDetail.data?.awayStats) && gameDetail.data.awayStats[0]?.pace != null ? gameDetail.data.awayStats[0].pace : "-"} />
                          <Stat k="Matchups" v={Array.isArray(gameDetail.data?.matchups) ? gameDetail.data.matchups.length : 0} />
                        </div>

                        {/* Team Averages */}
                        <div className="rounded-lg border p-2 dark:border-zinc-800">
                          <div className="text-xs uppercase tracking-wide text-zinc-500 mb-2">Team Averages</div>
                          {(() => {
                            const hs = Array.isArray(gameDetail.data?.homeStats) ? gameDetail.data.homeStats[0] : null;
                            const as = Array.isArray(gameDetail.data?.awayStats) ? gameDetail.data.awayStats[0] : null;
                            const Row = ({ label, hv, av, fmt }) => {
                              const h = Number(hv) || 0; const a = Number(av) || 0; const mx = Math.max(h, a) || 1;
                              const hw = Math.round((h/mx)*100);
                              const aw = Math.round((a/mx)*100);
                              const fmtVal = (v) => typeof fmt === 'function' ? fmt(v) : (v?.toFixed?.(1) ?? v ?? '-');
                              return (
                                <div className="py-1">
                                  <div className="flex items-center justify-between text-[12px] text-zinc-500">
                                    <span>{label}</span>
                                    <span>{fmtVal(h)} vs {fmtVal(a)}</span>
                                  </div>
                                  <div className="mt-1 grid grid-cols-2 gap-1 items-center">
                                    <div className="h-2 rounded bg-violet-200 dark:bg-violet-900/40" style={{ position:'relative' }}>
                                      <div className="h-2 rounded bg-violet-600 dark:bg-violet-500" style={{ width: hw + '%' }} />
                                    </div>
                                    <div className="h-2 rounded bg-zinc-200 dark:bg-zinc-800" style={{ position:'relative' }}>
                                      <div className="h-2 rounded bg-zinc-600 dark:bg-zinc-300" style={{ width: aw + '%' }} />
                                    </div>
                                  </div>
                                </div>
                              );
                            };
                            const pct = (v) => (v==null? '-' : `${Math.round((Number(v)||0)*1000)/10}%`);
                            return (
                              <div>
                                <Row label="PPG" hv={hs?.ppg} av={as?.ppg} />
                                <Row label="Opp PPG" hv={hs?.opp_ppg} av={as?.opp_ppg} />
                                <Row label="ORtg" hv={hs?.ortg} av={as?.ortg} />
                                <Row label="DRtg" hv={hs?.drtg} av={as?.drtg} />
                                <Row label="Pace" hv={hs?.pace} av={as?.pace} />
                                <Row label="APG" hv={hs?.apg} av={as?.apg} />
                                <Row label="RPG" hv={hs?.rpg} av={as?.rpg} />
                                <Row label="FGM / G" hv={hs?.fgm_pg} av={as?.fgm_pg} />
                                <Row label="FGA / G" hv={hs?.fga_pg} av={as?.fga_pg} />
                                <Row label="FG%" hv={hs?.fg_pct} av={as?.fg_pct} fmt={pct} />
                                <Row label="3PM / G" hv={hs?.tpm_pg} av={as?.tpm_pg} />
                                <Row label="3PA / G" hv={hs?.tpa_pg} av={as?.tpa_pg} />
                                <Row label="3P%" hv={hs?.tp_pct} av={as?.tp_pct} fmt={pct} />
                                <Row label="FTM / G" hv={hs?.ftm_pg} av={as?.ftm_pg} />
                                <Row label="FTA / G" hv={hs?.fta_pg} av={as?.fta_pg} />
                                <Row label="FT%" hv={hs?.ft_pct} av={as?.ft_pct} fmt={pct} />
                              </div>
                            );
                          })()}
                        </div>

                        {/* Top Players */}
                        <div className="rounded-lg border p-2 dark:border-zinc-800">
                          <div className="text-xs uppercase tracking-wide text-zinc-500 mb-2">Top Players</div>
                          {(() => {
                            const renderTop = (list, align) => {
                              const arr = Array.isArray(list) ? list : [];
                              const maxPPG = Math.max(...arr.map(x=>Number(x.ppg)||0), 1);
                              return (
                                <div className={`space-y-2 ${align==='right' ? 'text-right' : ''}`}>
                                  {arr.map((r, idx) => {
                                    const ppg = Number(r.ppg)||0;
                                    const apg = Number(r.apg)||0;
                                    const rpg = Number(r.rpg)||0;
                                    const width = Math.round((ppg/maxPPG)*100);
                                    return (
                                      <div key={idx} className="text-sm">
                                        <div className="flex items-center justify-between">
                                          <div className="truncate text-zinc-700 dark:text-zinc-300">{r.name}</div>
                                          <div className="ml-2 text-xs font-medium">{ppg.toFixed(1)} PPG</div>
                                        </div>
                                        <div className="mt-1 h-2 rounded bg-zinc-200 dark:bg-zinc-800">
                                          <div className="h-2 rounded bg-fuchsia-600 dark:bg-fuchsia-500" style={{ width: width + '%' }} />
                                        </div>
                                        <div className="mt-1 grid grid-cols-2 gap-2 text-[11px] text-zinc-500">
                                          <div>APG: <span className="font-medium text-zinc-700 dark:text-zinc-300">{apg.toFixed(1)}</span></div>
                                          <div>RPG: <span className="font-medium text-zinc-700 dark:text-zinc-300">{rpg.toFixed(1)}</span></div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            };
                            const left = gameDetail.data?.homeTop || [];
                            const right = gameDetail.data?.awayTop || [];
                            return (
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <div className="text-[11px] text-zinc-500 mb-1">Home leaders</div>
                                  {renderTop(left, 'left')}
                                </div>
                                <div>
                                  <div className="text-[11px] text-zinc-500 mb-1">Away leaders</div>
                                  {renderTop(right, 'right')}
                                </div>
                              </div>
                            );
                          })()}
                        </div>

                        {/* Head-to-Head */}
                        <div className="rounded-lg border p-2 dark:border-zinc-800">
                          <div className="text-xs uppercase tracking-wide text-zinc-500 mb-2">Head-to-Head (Recent)</div>
                          {Array.isArray(gameDetail.data?.matchups) && gameDetail.data.matchups.length > 0 ? (
                            <div className="space-y-1 max-h-40 overflow-auto">
                              {gameDetail.data.matchups.slice(0, 10).map((m, idx) => (
                                <div key={idx} className="text-[12px] text-zinc-600 dark:text-zinc-400">
                                  {m.date?.slice?.(0,10)} — {m.home_team_id} vs {m.away_team_id}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="text-sm opacity-70">No recent matchups found.</div>
                          )}
                        </div>

                        {/* Top Scorers (if boxscore present) */}
                        {Array.isArray(gameDetail.data?.boxscore) && gameDetail.data.boxscore.length > 0 && (
                          <div className="rounded-lg border p-2 dark:border-zinc-800">
                            <div className="text-xs uppercase tracking-wide text-zinc-500 mb-1">Top Scorers</div>
                            <div className="space-y-1">
                              {gameDetail.data.boxscore
                                .slice()
                                .sort((a,b)=> (b.pts||0)-(a.pts||0))
                                .slice(0,5)
                                .map((r, idx)=>{
                                  const p = playersById.get(String(r.player_id ?? r.id ?? ""));
                                  const display = p?.name || r.player_id;
                                  return (
                                  <div key={idx} className="flex items-center justify-between text-sm">
                                    <div className="text-zinc-700 dark:text-zinc-300">{display}</div>
                                    <div className="font-semibold">{r.pts ?? 0} pts</div>
                                  </div>
                                  );
                                })}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                                        <div className="text-sm font-medium dark:text-white">{homeName} vs {awayName}</div>
                    )}
                  </div>
                )}
              </div>
            )}
          </Section>
        )}

        {tab === "teams" && (
          <Section title="Teams">
            {teams.loading ? (
              <div className="text-sm opacity-70">Loading teams…</div>
            ) : teams.err ? (
              <div className="text-sm text-rose-600">Failed to load teams.<div className="mt-1 text-xs opacity-70">{String(teams.err)}</div></div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-[70vh] overflow-auto">
                {(Array.isArray(teams.data) ? teams.data : []).map((t, i) => (
                  <div key={i} className="rounded-lg border p-2 dark:border-zinc-800">
                    <div className="text-sm font-medium dark:text-white">{t?.name ?? t?.team_name ?? "Team"}</div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">{t?.conference ?? t?.league ?? ""}</div>
                  </div>
                ))}
                {!teams.data?.length && <div className="text-sm opacity-70">No teams found.</div>}
              </div>
            )}
          </Section>
        )}

        {tab === "players" && (
          <Section title="Players">
            {players.loading ? (
              <div className="text-sm opacity-70">Loading players…</div>
            ) : players.err ? (
              <div className="text-sm text-rose-600">Failed to load players.<div className="mt-1 text-xs opacity-70">{String(players.err)}</div></div>
            ) : (
              <div className="space-y-2 max-h-[70vh] overflow-auto">
                {(Array.isArray(players.data) ? players.data : []).slice(0, 200).map((p, i) => (
                  <button
                    key={i}
                    onClick={async () => {
                      setSelectedPlayer(p);
                      setPlayerDetail({ loading: true, data: null, err: null });
                      try {
                        const pid = p?.id ?? p?.player_id;
                        const res = await fetch(`/api/scraper/player-game-logs?player_id=${encodeURIComponent(pid)}&limit=20`, { cache: 'no-store' });
                        const js = res.ok ? await res.json() : [];
                        setPlayerDetail({ loading: false, data: js, err: null });
                      } catch (e) {
                        setPlayerDetail({ loading: false, data: null, err: String(e) });
                      }
                    }}
                    className="w-full text-left rounded-lg border p-2 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <div className="text-sm font-medium dark:text-white">{p?.name ?? `${p?.first_name ?? ""} ${p?.last_name ?? ""}`}</div>
                    <div className="text-xs text-zinc-600 dark:text-zinc-400">{p?.team?.name ?? p?.team_name ?? ""}</div>
                  </button>
                ))}
                {!players.data?.length && <div className="text-sm opacity-70">No players found.</div>}
              </div>
            )}
          </Section>
        )}

        {selectedPlayer && (
          <div className="fixed inset-y-0 right-0 w-full sm:w-[32rem] bg-white dark:bg-zinc-900 border-l dark:border-zinc-800 shadow-xl p-4 z-30 overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <div className="text-sm font-semibold dark:text-white">Player Detail</div>
              <button
                onClick={() => { setSelectedPlayer(null); setPlayerDetail({ loading: false, data: null, err: null }); }}
                className="rounded-md border px-2 py-1 text-xs hover:bg-zinc-50 dark:hover:bg-zinc-800 dark:border-zinc-800"
              >Close</button>
            </div>
            {(() => {
              const name = selectedPlayer?.name ?? `${selectedPlayer?.first_name ?? ''} ${selectedPlayer?.last_name ?? ''}`.trim();
              return <div className="text-sm dark:text-white mb-2">{name}</div>;
            })()}
            {playerDetail.loading ? (
              <div className="text-sm opacity-70">Loading logs…</div>
            ) : playerDetail.err ? (
              <div className="text-sm text-rose-600">Failed to load logs.</div>
            ) : Array.isArray(playerDetail.data) ? (
              <div className="space-y-3">
                <div className="rounded-lg border p-2 dark:border-zinc-800">
                  <div className="flex items-center justify-between mb-2">
                    <div className="text-xs uppercase tracking-wide text-zinc-500">Last Games — Select metrics</div>
                    <div className="flex items-center gap-2 text-xs">
                      {[
                        {k:"pts", label:"PTS"},
                        {k:"reb", label:"REB"},
                        {k:"ast", label:"AST"},
                        {k:"fgm", label:"FGM"},
                        {k:"fga", label:"FGA"},
                        {k:"tpm", label:"3PM"},
                        {k:"tpa", label:"3PA"},
                        {k:"ftm", label:"FTM"},
                        {k:"fta", label:"FTA"},
                        {k:"minutes", label:"MIN"},
                      ].map((opt)=> (
                        <label key={opt.k} className="inline-flex items-center gap-1">
                          <input
                            type="checkbox"
                            checked={playerChartMetrics.includes(opt.k)}
                            onChange={(e)=>{
                              setPlayerChartMetrics((prev)=>{
                                const on = e.target.checked;
                                if (on) return Array.from(new Set([...prev, opt.k]));
                                return prev.filter(x=>x!==opt.k);
                              });
                            }}
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      {(() => {
                        const data = [...playerDetail.data].reverse().map((r) => ({
                          label: (r.date || '').slice(5, 10),
                          pts: Number(r.pts) || 0,
                          reb: Number(r.reb) || 0,
                          ast: Number(r.ast) || 0,
                          fgm: Number(r.fgm) || 0,
                          fga: Number(r.fga) || 0,
                          tpm: Number(r.tpm) || 0,
                          tpa: Number(r.tpa) || 0,
                          ftm: Number(r.ftm) || 0,
                          fta: Number(r.fta) || 0,
                          minutes: Number(r.minutes) || 0,
                        }));
                        const colors = {
                          pts: "#f97316",
                          reb: "#22c55e",
                          ast: "#6366f1",
                          fgm: "#10b981",
                          fga: "#0ea5e9",
                          tpm: "#ef4444",
                          tpa: "#f59e0b",
                          ftm: "#a855f7",
                          fta: "#64748b",
                          minutes: "#14b8a6",
                        };
                        return (
                          <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                        <Tooltip />
                        <Legend />
                            {playerChartMetrics.includes("pts") && <Bar dataKey="pts" name="PTS" fill={colors.pts} />}
                            {playerChartMetrics.includes("reb") && <Bar dataKey="reb" name="REB" fill={colors.reb} />}
                            {playerChartMetrics.includes("ast") && <Bar dataKey="ast" name="AST" fill={colors.ast} />}
                            {playerChartMetrics.includes("fgm") && <Bar dataKey="fgm" name="FGM" fill={colors.fgm} />}
                            {playerChartMetrics.includes("fga") && <Bar dataKey="fga" name="FGA" fill={colors.fga} />}
                            {playerChartMetrics.includes("tpm") && <Bar dataKey="tpm" name="3PM" fill={colors.tpm} />}
                            {playerChartMetrics.includes("tpa") && <Bar dataKey="tpa" name="3PA" fill={colors.tpa} />}
                            {playerChartMetrics.includes("ftm") && <Bar dataKey="ftm" name="FTM" fill={colors.ftm} />}
                            {playerChartMetrics.includes("fta") && <Bar dataKey="fta" name="FTA" fill={colors.fta} />}
                            {playerChartMetrics.includes("minutes") && <Bar dataKey="minutes" name="MIN" fill={colors.minutes} />}
                          </BarChart>
                        );
                      })()}
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-sm opacity-70">No logs.</div>
            )}
          </div>
        )}

        {tab === "matchups" && (
          <Section
            title="Matchups (Planner)"
            actions={<span className="text-xs text-zinc-500">source: /matchups</span>}
          >
            {matchups.loading ? (
              <div className="text-sm opacity-70">Loading matchups…</div>
            ) : matchups.err ? (
              <div className="text-sm text-rose-600">Failed to load matchups.</div>
            ) : (
              <div className="space-y-2 max-h-[70vh] overflow-auto">
                {(Array.isArray(matchups.data) ? matchups.data : []).map((m, i) => (
                  <div key={i} className="rounded-lg border p-2 dark:border-zinc-800">
                    <div className="text-sm font-medium dark:text-white">{m?.home_team?.name ?? m?.home} vs {m?.away_team?.name ?? m?.away}</div>
                    <div className="mt-1 grid grid-cols-3 gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                      <div>pace: <span className="font-medium">{m?.pace_projection ?? "-"}</span></div>
                      <div>ORtg H/A: <span className="font-medium">{m?.home_ortg ?? "-"}/{m?.away_ortg ?? "-"}</span></div>
                      <div>DRtg H/A: <span className="font-medium">{m?.home_drtg ?? "-"}/{m?.away_drtg ?? "-"}</span></div>
                    </div>
                  </div>
                ))}
                {!matchups.data?.length && <div className="text-sm opacity-70">No matchups found.</div>}
              </div>
            )}
          </Section>
        )}
        {tab === "leaders" && (
          <Section
            title={`Leaders (Last ${leadersConfig.window} Games)`}
            actions={(
              <div className="flex items-center gap-2 text-xs">
                <span>Metric</span>
                <select
                  className="rounded-md border px-2 py-1 text-xs dark:bg-zinc-900 dark:border-zinc-800"
                  value={leadersConfig.metric}
                  onChange={(e) => setLeadersConfig((c) => ({ ...c, metric: e.target.value }))}
                >
                  <option value="points">Points</option>
                  <option value="assists">Assists</option>
                  <option value="rebounds">Rebounds</option>
                  <option value="minutes">Minutes</option>
                  <option value="ts">TS%</option>
                  <option value="usage">Usage</option>
                </select>
              </div>
            )}
          >
            {leaders.loading ? (
              <div className="text-sm opacity-70">Computing leaders…</div>
            ) : leaders.err ? (
              <div className="text-sm text-rose-600">Failed to compute leaders.</div>
            ) : (
              <div className="max-h-[70vh] overflow-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-zinc-500">
                      <th className="py-2 pr-2">#</th>
                      <th className="py-2 pr-2">Player</th>
                      <th className="py-2 pr-2">Team</th>
                      <th className="py-2 pr-2">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(() => {
                      const arr = Array.isArray(leaders.data) ? leaders.data : [];
                      const key = leadersConfig.metric;
                      const sorted = [...arr].sort((a, b) => (Number(b[key]) || 0) - (Number(a[key]) || 0)).slice(0, 50);
                      return sorted.map((row, idx) => (
                        <tr key={row.id ?? idx} className="border-t dark:border-zinc-800">
                          <td className="py-2 pr-2 text-zinc-500">{idx + 1}</td>
                          <td className="py-2 pr-2 dark:text-white">{row.name}</td>
                          <td className="py-2 pr-2 text-zinc-600 dark:text-zinc-400">{row.team}</td>
                          <td className="py-2 pr-2 font-semibold">{key === "ts" ? `${Math.round((Number(row[key])||0)*100)}%` : (Number(row[key])||0).toFixed(key==="minutes"?1:1)}</td>
                        </tr>
                      ));
                    })()}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        )}
        {tab === "compare" && (
          <Section title="Compare (Players/Teams)">
            <div className="text-sm opacity-80">Coming soon: compare players on same team/position or across teams, with minutes trends, line vs form deltas, and matchup adjustments.</div>
          </Section>
        )}
        {tab === "trends" && (
          <Section title="Trends (Markets)">
            <div className="text-sm opacity-80">Coming soon: projected pace vs closing total, in-game line drift heatmaps, and suggested buyback/entry timings.</div>
          </Section>
        )}
      </main>
    </div>
  );
}
