const API = "https://www.balldontlie.io/api/v1";

async function getJSON(url) {
  const res = await fetch(url, { headers: { accept: "application/json" }, cache: "no-store" });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return res.json();
}

export async function teams() {
  const data = await getJSON(`${API}/teams`);
  return (data?.data || []).map(t => ({ id: t.id, name: t.full_name, abbreviation: t.abbreviation, conference: t.conference, division: t.division }));
}

export async function players({ limit = 200 } = {}) {
  const pageSize = 100;
  const pages = Math.ceil(limit / pageSize);
  const out = [];
  for (let p = 1; p <= pages; p++) {
    const data = await getJSON(`${API}/players?per_page=${pageSize}&page=${p}`);
    for (const x of (data?.data || [])) {
      out.push({
        id: x.id,
        name: `${x.first_name} ${x.last_name}`.trim(),
        first_name: x.first_name,
        last_name: x.last_name,
        position: x.position,
        team_name: x.team?.full_name,
        team: { id: x.team?.id, name: x.team?.full_name, abbreviation: x.team?.abbreviation },
      });
      if (out.length >= limit) break;
    }
    if (out.length >= limit) break;
    if (!data?.meta || data.meta.current_page >= data.meta.total_pages) break;
  }
  return out;
}

export async function games({ date } = {}) {
  const day = date || new Date().toISOString().slice(0, 10);
  const data = await getJSON(`${API}/games?dates[]=${encodeURIComponent(day)}&per_page=100`);
  return (data?.data || []).map(g => ({
    id: g.id,
    date: g.date?.slice(0,10),
    tipoff: g.date,
    season: g.season,
    status: g.status,
    period: g.period,
    home_team: { id: g.home_team?.id, name: g.home_team?.full_name },
    away_team: { id: g.visitor_team?.id, name: g.visitor_team?.full_name },
    home_score: g.home_team_score,
    away_score: g.visitor_team_score,
  }));
}

export async function liveScores() {
  // Balldontlie does not provide live state; approximate by returning today's games
  return games({});
}

export async function playerStats({ window = 10 } = {}) {
  // No rolling window endpoint; approximate using season averages if needed.
  // This returns empty to avoid misleading stats. Scanner will fallback.
  return [];
}

export async function matchups() {
  // No specific matchup endpoint; return today's games as basic pairs without metrics.
  const list = await games({});
  return list.map(g => ({
    game_id: g.id,
    home_team: g.home_team,
    away_team: g.away_team,
    pace_projection: null,
    home_ortg: null,
    away_ortg: null,
    home_drtg: null,
    away_drtg: null,
  }));
}

export async function boxscore(game_id) {
  // Not available; return minimal shell for the requested game
  const list = await games({});
  const g = list.find(x => String(x.id) === String(game_id));
  if (!g) return null;
  return {
    game_id: g.id,
    home_team: g.home_team,
    away_team: g.away_team,
    pace_projection: null,
    home_ortg: null,
    away_ortg: null,
    home_drtg: null,
    away_drtg: null,
    notes: "Balldontlie provider: detailed boxscore metrics not available.",
  };
}
