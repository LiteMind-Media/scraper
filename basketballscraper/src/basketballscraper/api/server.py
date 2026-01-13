from fastapi import FastAPI, Query, HTTPException
from typing import Optional, List
from ..storage import Database
from ..models import Team, Player, Game, LiveScore
from datetime import datetime

app = FastAPI(title="Basketball Scraper API")

db = Database()


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/teams")
def get_teams(league: Optional[str] = Query(None)):
    cur = db.conn.cursor()
    if league:
        cur.execute("SELECT id, name, league FROM teams WHERE league = ?", (league,))
    else:
        cur.execute("SELECT id, name, league FROM teams")
    rows = cur.fetchall()
    return [{"id": r[0], "name": r[1], "league": r[2]} for r in rows]


@app.get("/players")
def get_players(league: Optional[str] = Query(None), team_id: Optional[str] = Query(None)):
    cur = db.conn.cursor()
    if league and team_id:
        cur.execute(
            "SELECT id, name, team_id, position, league FROM players WHERE league = ? AND team_id = ?",
            (league, team_id),
        )
    elif league:
        cur.execute("SELECT id, name, team_id, position, league FROM players WHERE league = ?", (league,))
    elif team_id:
        cur.execute("SELECT id, name, team_id, position, league FROM players WHERE team_id = ?", (team_id,))
    else:
        cur.execute("SELECT id, name, team_id, position, league FROM players")
    rows = cur.fetchall()
    return [
        {"id": r[0], "name": r[1], "team_id": r[2], "position": r[3], "league": r[4]}
        for r in rows
    ]


@app.get("/games")
def get_games(league: Optional[str] = Query(None), date: Optional[str] = Query(None)):
    cur = db.conn.cursor()
    # Determine available columns
    has_tip = db.has_column("games", "tipoff_utc")
    has_status_text = db.has_column("games", "status_text")
    has_status_id = db.has_column("games", "status_id")
    select_extra = []
    if has_tip:
        select_extra.append("g.tipoff_utc")
    if has_status_text:
        select_extra.append("g.status_text")
    if has_status_id:
        select_extra.append("g.status_id")
    extra_sql = (", " + ", ".join(select_extra)) if select_extra else ""
    sql = (
        "SELECT g.id, g.date, g.home_team_id, g.away_team_id, g.league, "
        "th.name as home_name, ta.name as away_name" + extra_sql + " "
        "FROM games g "
        "LEFT JOIN teams th ON th.id = g.home_team_id "
        "LEFT JOIN teams ta ON ta.id = g.away_team_id "
    )
    params: List[str] = []
    conds = []
    if league:
        conds.append("g.league = ?")
        params.append(league)
    if date:
        conds.append("g.date LIKE ?")
        params.append(f"{date}%")
    if conds:
        sql += " WHERE " + " AND ".join(conds)
    sql += " ORDER BY g.date DESC"
    cur.execute(sql, tuple(params))
    rows = cur.fetchall()
    out = []
    for r in rows:
        base = {
            "id": r[0],
            "date": r[1],
            "home_team_id": r[2],
            "away_team_id": r[3],
            "league": r[4],
            "home_team": {"id": r[2], "name": r[5]},
            "away_team": {"id": r[3], "name": r[6]},
        }
        idx = 7
        if has_tip:
            base["tipoff_utc"] = r[idx]; idx += 1
        if has_status_text:
            base["status_text"] = r[idx]; idx += 1
        if has_status_id:
            base["status_id"] = r[idx]; idx += 1
        out.append(base)
    return out


@app.get("/live-scores")
def get_live_scores(league: Optional[str] = Query(None), include_all: bool = Query(False)):
    cur = db.conn.cursor()
    has_tip = db.has_column("games", "tipoff_utc")
    has_status_text = db.has_column("games", "status_text")
    has_status_id = db.has_column("games", "status_id")
    extra = []
    if has_tip:
        extra.append("g.tipoff_utc")
    if has_status_text:
        extra.append("g.status_text")
    if has_status_id:
        extra.append("g.status_id")
    extra_sql = (", " + ", ".join(extra)) if extra else ""
    # Build dynamic SQL with optional league and live-only filters (status_id = 2 indicates live)
    where_clauses = []
    params: List[str] = []
    join_type = "JOIN" if league or has_status_id else "LEFT JOIN"
    if league:
        where_clauses.append("g.league = ?")
        params.append(league)
    if has_status_id and not include_all:
        where_clauses.append("g.status_id = 2")
    where_sql = (" WHERE " + " AND ".join(where_clauses)) if where_clauses else ""
    sql = (
        f"SELECT ls.game_id, ls.home_score, ls.away_score, ls.period{extra_sql} "
        f"FROM live_scores ls {join_type} games g ON g.id = ls.game_id" + where_sql
    )
    cur.execute(sql, tuple(params))
    rows = cur.fetchall()
    out = []
    for r in rows:
        item = {
            "game_id": r[0],
            "home_score": r[1],
            "away_score": r[2],
            "period": r[3],
        }
        idx = 4
        if has_tip:
            item["tipoff_utc"] = r[idx]; idx += 1
        if has_status_text:
            item["status_text"] = r[idx]; idx += 1
        if has_status_id:
            item["status_id"] = r[idx]; idx += 1
        out.append(item)
    return out


@app.get("/matchups")
def get_matchups(league: str, team_a: str, team_b: str, limit: int = 50):
    cur = db.conn.cursor()
    cur.execute(
        """
        SELECT id, date, home_team_id, away_team_id
        FROM games
        WHERE league = ?
          AND (
            (home_team_id = ? AND away_team_id = ?) OR
            (home_team_id = ? AND away_team_id = ?)
          )
        ORDER BY date DESC LIMIT ?
        """,
        (league, team_a, team_b, team_b, team_a, limit),
    )
    rows = cur.fetchall()
    return [
        {"id": r[0], "date": r[1], "home_team_id": r[2], "away_team_id": r[3]}
        for r in rows
    ]


@app.get("/team-stats")
def api_team_stats(team_id: str, season: Optional[str] = None):
    cur = db.conn.cursor()
    if season:
        cur.execute(
            "SELECT team_id, season, gp, ppg, opp_ppg, ortg, drtg, pace, league FROM team_stats WHERE team_id = ? AND season = ?",
            (team_id, season),
        )
    else:
        cur.execute(
            "SELECT team_id, season, gp, ppg, opp_ppg, ortg, drtg, pace, league FROM team_stats WHERE team_id = ? ORDER BY season DESC",
            (team_id,),
        )
    rows = cur.fetchall()
    # Compute extended per-game averages from boxscores (across all available games for this team)
    cur.execute(
        """
        SELECT COUNT(DISTINCT game_id) as gp,
               COALESCE(SUM(pts),0),
               COALESCE(SUM(reb),0),
               COALESCE(SUM(ast),0),
               COALESCE(SUM(fgm),0),
               COALESCE(SUM(fga),0),
               COALESCE(SUM(tpm),0),
               COALESCE(SUM(tpa),0),
               COALESCE(SUM(ftm),0),
               COALESCE(SUM(fta),0)
        FROM game_boxscores
        WHERE team_id = ?
        """,
        (team_id,),
    )
    agg = cur.fetchone()
    ext = {}
    if agg:
        gp = agg[0] or 0
        def per_game(i):
            return (agg[i] / gp) if gp else None
        fgm, fga = agg[4] or 0, agg[5] or 0
        tpm, tpa = agg[6] or 0, agg[7] or 0
        ftm, fta = agg[8] or 0, agg[9] or 0
        ext = {
            "apg": per_game(3),
            "rpg": per_game(2),
            "pts_pg": per_game(1),
            "fgm_pg": per_game(4),
            "fga_pg": per_game(5),
            "tpm_pg": per_game(6),
            "tpa_pg": per_game(7),
            "ftm_pg": per_game(8),
            "fta_pg": per_game(9),
            "fg_pct": (fgm / fga) if fga else None,
            "tp_pct": (tpm / tpa) if tpa else None,
            "ft_pct": (ftm / fta) if fta else None,
        }
    out = []
    if rows:
        for r in rows:
            item = {
                "team_id": r[0],
                "season": r[1],
                "gp": r[2],
                "ppg": r[3],
                "opp_ppg": r[4],
                "ortg": r[5],
                "drtg": r[6],
                "pace": r[7],
                "league": r[8],
            }
            # Merge extended metrics for convenience (non-season-specific)
            item.update(ext)
            out.append(item)
    else:
        # No team_stats row found; still return a single aggregated item using boxscores-derived metrics
        out.append({
            "team_id": team_id,
            "season": season or None,
            "gp": ext.get("gp", None),
            "ppg": None,
            "opp_ppg": None,
            "ortg": None,
            "drtg": None,
            "pace": None,
            "league": None,
            **ext,
        })
    return out


@app.get("/player-game-logs")
def api_player_game_logs(player_id: str, limit: int = Query(20, ge=1, le=100)):
    cur = db.conn.cursor()
    # Join boxscores with games for date and opponent
    cur.execute(
        """
        SELECT b.game_id, g.date, b.team_id, g.home_team_id, g.away_team_id,
               b.minutes, b.pts, b.reb, b.ast, b.fgm, b.fga, b.tpm, b.tpa, b.ftm, b.fta
        FROM game_boxscores b
        JOIN games g ON g.id = b.game_id
        WHERE b.player_id = ?
        ORDER BY g.date DESC
        LIMIT ?
        """,
        (player_id, limit),
    )
    rows = cur.fetchall()
    out = []
    for r in rows:
        game_id, date, team_id, home_id, away_id = r[0], r[1], r[2], r[3], r[4]
        opp = away_id if team_id == home_id else home_id
        out.append({
            "game_id": game_id,
            "date": date,
            "team_id": team_id,
            "opp_team_id": opp,
            "minutes": r[5],
            "pts": r[6],
            "reb": r[7],
            "ast": r[8],
            "fgm": r[9],
            "fga": r[10],
            "tpm": r[11],
            "tpa": r[12],
            "ftm": r[13],
            "fta": r[14],
        })
    return out


@app.get("/player-stats")
def api_player_stats(player_id: str, season: Optional[str] = None):
    cur = db.conn.cursor()
    if season:
        cur.execute(
            "SELECT player_id, season, gp, mpg, ppg, rpg, apg, ts_pct, usg_pct, team_id, league FROM player_stats WHERE player_id = ? AND season = ?",
            (player_id, season),
        )
    else:
        cur.execute(
            "SELECT player_id, season, gp, mpg, ppg, rpg, apg, ts_pct, usg_pct, team_id, league FROM player_stats WHERE player_id = ? ORDER BY season DESC",
            (player_id,),
        )
    rows = cur.fetchall()
    return [
        {
            "player_id": r[0],
            "season": r[1],
            "gp": r[2],
            "mpg": r[3],
            "ppg": r[4],
            "rpg": r[5],
            "apg": r[6],
            "ts_pct": r[7],
            "usg_pct": r[8],
            "team_id": r[9],
            "league": r[10],
        }
        for r in rows
    ]


@app.get("/boxscore")
def api_boxscore(game_id: str):
    cur = db.conn.cursor()
    cur.execute(
        "SELECT game_id, player_id, team_id, minutes, pts, reb, ast, fga, fgm, tpa, tpm, fta, ftm FROM game_boxscores WHERE game_id = ?",
        (game_id,),
    )
    rows = cur.fetchall()
    return [
        {
            "game_id": r[0],
            "player_id": r[1],
            "team_id": r[2],
            "minutes": r[3],
            "pts": r[4],
            "reb": r[5],
            "ast": r[6],
            "fga": r[7],
            "fgm": r[8],
            "tpa": r[9],
            "tpm": r[10],
            "fta": r[11],
            "ftm": r[12],
        }
        for r in rows
    ]


@app.get("/team-top-players")
def api_team_top_players(team_id: str, season: Optional[str] = None, limit: int = Query(3, ge=1, le=10)):
    cur = db.conn.cursor()
    if season:
        cur.execute(
            """
            SELECT p.id, p.name, ps.ppg, ps.apg, ps.rpg, ps.mpg, ps.ts_pct, ps.usg_pct
            FROM player_stats ps
            JOIN players p ON p.id = ps.player_id
            WHERE ps.team_id = ? AND ps.season = ?
            ORDER BY ps.ppg DESC
            LIMIT ?
            """,
            (team_id, season, limit),
        )
    else:
        cur.execute(
            """
            SELECT p.id, p.name, ps.ppg, ps.apg, ps.rpg, ps.mpg, ps.ts_pct, ps.usg_pct
            FROM player_stats ps
            JOIN players p ON p.id = ps.player_id
            WHERE ps.team_id = ? AND ps.season = (
                SELECT MAX(season) FROM player_stats WHERE team_id = ?
            )
            ORDER BY ps.ppg DESC
            LIMIT ?
            """,
            (team_id, team_id, limit),
        )
    rows = cur.fetchall()
    return [
        {
            "player_id": r[0],
            "name": r[1],
            "ppg": r[2],
            "apg": r[3],
            "rpg": r[4],
            "mpg": r[5],
            "ts_pct": r[6],
            "usg_pct": r[7],
        }
        for r in rows
    ]


# Note: uvicorn run should be done via CLI or command line
