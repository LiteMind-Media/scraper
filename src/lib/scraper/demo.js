export function liveScores() {
  return [
    {
      id: "gm1",
      home_team: { id: "t1", name: "Lakers" },
      away_team: { id: "t2", name: "Celtics" },
      status: "Q3 05:42",
      home_score: 78,
      away_score: 73,
    },
    {
      id: "gm2",
      home_team: { id: "t3", name: "Warriors" },
      away_team: { id: "t4", name: "Suns" },
      status: "Q2 02:11",
      home_score: 52,
      away_score: 49,
    },
  ];
}

export function teams() {
  return [
    { id: "t1", name: "Lakers", conference: "West" },
    { id: "t2", name: "Celtics", conference: "East" },
    { id: "t3", name: "Warriors", conference: "West" },
    { id: "t4", name: "Suns", conference: "West" },
  ];
}

export function players() {
  return [
    { id: "p1", name: "LeBron James", team_name: "Lakers", points_per_game: 25.4, assists_per_game: 8.1, rebounds_per_game: 7.9, minutes_per_game: 34.1, true_shooting: 0.62, usage: 30.1 },
    { id: "p2", name: "Jayson Tatum", team_name: "Celtics", points_per_game: 27.2, assists_per_game: 4.5, rebounds_per_game: 8.4, minutes_per_game: 36.2, true_shooting: 0.60, usage: 30.5 },
    { id: "p3", name: "Stephen Curry", team_name: "Warriors", points_per_game: 29.7, assists_per_game: 6.3, rebounds_per_game: 5.1, minutes_per_game: 35.0, true_shooting: 0.65, usage: 31.8 },
    { id: "p4", name: "Devin Booker", team_name: "Suns", points_per_game: 26.3, assists_per_game: 5.6, rebounds_per_game: 4.4, minutes_per_game: 35.5, true_shooting: 0.61, usage: 29.4 },
  ];
}

export function games() {
  const today = new Date().toISOString().slice(0, 10);
  return [
    { id: "gm1", home_team: { id: "t1", name: "Lakers" }, away_team: { id: "t2", name: "Celtics" }, date: today, tipoff: `${today}T23:00:00Z` },
    { id: "gm2", home_team: { id: "t3", name: "Warriors" }, away_team: { id: "t4", name: "Suns" }, date: today, tipoff: `${today}T01:30:00Z` },
  ];
}

export function matchups() {
  return games().map((g) => ({
    game_id: g.id,
    home_team: g.home_team,
    away_team: g.away_team,
    pace_projection: 98.4,
    home_ortg: 115.2,
    away_ortg: 112.7,
    home_drtg: 111.0,
    away_drtg: 113.2,
  }));
}

export function playerStats(window = 10) {
  // For demo, return players with same values; a real provider would roll last-N
  return players().map((p) => ({
    id: p.id,
    name: p.name,
    team: p.team_name,
    points: p.points_per_game,
    assists: p.assists_per_game,
    rebounds: p.rebounds_per_game,
    minutes: p.minutes_per_game,
    ts: p.true_shooting,
    usage: p.usage,
    window,
  }));
}

export function boxscore(game_id) {
  const g = games().find((x) => x.id === game_id) || games()[0];
  return {
    game_id: g.id,
    home_team: g.home_team,
    away_team: g.away_team,
    pace_projection: 99.1,
    home_ortg: 116.4,
    away_ortg: 110.3,
    home_drtg: 109.9,
    away_drtg: 112.5,
    notes: "Demo data: boxscore and matchup metrics are illustrative.",
  };
}
