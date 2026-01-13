from typing import Iterable, List
from datetime import datetime
import requests
from ..models import Team, Player, Game, LiveScore, GameBoxscoreLine
from ..config import get_config

LEAGUE = "NCAA"


class NCAAScraper:
    def __init__(self) -> None:
        self.cfg = get_config()

    def _get(self, path: str) -> dict:
        base = self.cfg.ncaa_api_base.rstrip("/")
        url = f"{base}{path}"
        r = requests.get(url, timeout=self.cfg.request_timeout, headers={"Accept": "application/json"})
        r.raise_for_status()
        return r.json()

    def fetch_teams(self) -> Iterable[Team]:
        # Use the schools index to build a team list when available.
        try:
            data = self._get("/schools-index")
        except Exception:
            return []
        teams: List[Team] = []
        items = data if isinstance(data, list) else data.get("data") or data.get("schools") or []
        for t in items:
            name = t.get("School") or t.get("name") or t.get("SCHOOL") or t.get("full")
            sid = t.get("id") or t.get("seo") or name
            if not name or not sid:
                continue
            teams.append(Team(id=str(sid), name=str(name), league=LEAGUE))
        return teams

    def fetch_players(self) -> Iterable[Player]:
        # NCAA API does not expose rosters uniformly; leave as empty for now or extend via team pages.
        return []

    def fetch_games(self) -> Iterable[Game]:
        # Fetch today's scoreboard and map to Game entities.
        now = datetime.utcnow()
        year = now.year
        month = f"{now.month:02d}"
        try:
            data = self._get(f"/scoreboard/basketball-men/d1/{year}/{month}/all-conf")
        except Exception:
            return []
        games: List[Game] = []
        items = data.get("games") or []
        for item in items:
            g = item.get("game") or {}
            gid = g.get("gameID") or g.get("gameId") or g.get("url") or g.get("id")
            if not gid:
                continue
            home = g.get("home", {})
            away = g.get("away", {})
            home_id = home.get("names", {}).get("seo") or home.get("names", {}).get("short") or home.get("names", {}).get("full")
            away_id = away.get("names", {}).get("seo") or away.get("names", {}).get("short") or away.get("names", {}).get("full")
            date_str = g.get("startDate") or g.get("startTimeEpoch")
            try:
                if isinstance(date_str, (int, float)) or str(date_str).isdigit():
                    dt = datetime.utcfromtimestamp(int(date_str))
                else:
                    dt = datetime.strptime(str(date_str), "%m-%d-%Y")
            except Exception:
                dt = now
            if not home_id or not away_id:
                continue
            games.append(
                Game(
                    id=str(gid),
                    date=dt,
                    home_team_id=str(home_id),
                    away_team_id=str(away_id),
                    league=LEAGUE,
                )
            )
        return games

    def fetch_live_scores(self) -> Iterable[LiveScore]:
        now = datetime.utcnow()
        year = now.year
        month = f"{now.month:02d}"
        try:
            data = self._get(f"/scoreboard/basketball-men/d1/{year}/{month}/all-conf")
        except Exception:
            return []
        scores: List[LiveScore] = []
        items = data.get("games") or []
        for item in items:
            g = item.get("game") or {}
            gid = g.get("gameID") or g.get("gameId") or g.get("url") or g.get("id")
            if not gid:
                continue
            home = g.get("home", {})
            away = g.get("away", {})
            period = g.get("currentPeriod") or g.get("finalMessage")
            try:
                home_score = int(home.get("score") or 0)
                away_score = int(away.get("score") or 0)
            except Exception:
                home_score = 0
                away_score = 0
            scores.append(
                LiveScore(
                    game_id=str(gid),
                    home_score=home_score,
                    away_score=away_score,
                    period=str(period) if period else None,
                )
            )
        return scores

    def fetch_boxscore(self, game_id: str) -> Iterable[GameBoxscoreLine]:
        try:
            data = self._get(f"/game/{game_id}/boxscore")
        except Exception:
            return []
        lines: List[GameBoxscoreLine] = []
        # Expect data to contain team/player stats arrays
        players = data.get("players") or data.get("playerStats") or []
        for p in players:
            try:
                pid = str(p.get("playerId") or p.get("id") or p.get("PLAYER_ID") or "")
                tid = p.get("teamId") or p.get("TEAM_ID")
                minutes = p.get("min") or p.get("minutes") or p.get("MIN")
                if isinstance(minutes, str) and ":" in minutes:
                    try:
                        mm, ss = minutes.split(":")
                        minutes_val = int(mm) + int(ss)/60.0
                    except Exception:
                        minutes_val = None
                else:
                    minutes_val = float(minutes) if minutes is not None else None
                lines.append(
                    GameBoxscoreLine(
                        game_id=str(game_id),
                        player_id=pid,
                        team_id=str(tid) if tid is not None else None,
                        minutes=minutes_val,
                        pts=int(p.get("pts") or p.get("PTS") or 0),
                        reb=int(p.get("reb") or p.get("REB") or 0),
                        ast=int(p.get("ast") or p.get("AST") or 0),
                        fga=int(p.get("fga") or p.get("FGA") or 0),
                        fgm=int(p.get("fgm") or p.get("FGM") or 0),
                        tpa=int(p.get("tpa") or p.get("FG3A") or 0),
                        tpm=int(p.get("tpm") or p.get("FG3M") or 0),
                        fta=int(p.get("fta") or p.get("FTA") or 0),
                        ftm=int(p.get("ftm") or p.get("FTM") or 0),
                    )
                )
            except Exception:
                continue
        return lines
