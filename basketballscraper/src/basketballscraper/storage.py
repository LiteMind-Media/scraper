import sqlite3
from typing import Iterable
from .models import Team, Player, Game, LiveScore, TeamStats, PlayerStats, GameBoxscoreLine, Odds
from .config import get_config


class Database:
    def __init__(self, db_path: str | None = None) -> None:
        cfg = get_config()
        self.db_path = db_path or cfg.db_path
        self.conn = sqlite3.connect(self.db_path, check_same_thread=False)
        self.conn.execute("PRAGMA journal_mode=WAL")
        self.conn.execute("PRAGMA foreign_keys=ON")
        self._migrate()

    def has_column(self, table: str, column: str) -> bool:
        cur = self.conn.cursor()
        cur.execute(f"PRAGMA table_info({table})")
        cols = [r[1] for r in cur.fetchall()]
        return column in cols

    def _migrate(self) -> None:
        # Ensure tables exist before attempting to add columns
        cur = self.conn.cursor()
        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS teams (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                league TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS players (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                team_id TEXT,
                position TEXT,
                league TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS games (
                id TEXT PRIMARY KEY,
                date TEXT NOT NULL,
                home_team_id TEXT NOT NULL,
                away_team_id TEXT NOT NULL,
                league TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS live_scores (
                game_id TEXT PRIMARY KEY,
                home_score INTEGER NOT NULL,
                away_score INTEGER NOT NULL,
                period TEXT
            );
            """
        )
        self.conn.commit()
        # Add new columns for enriched game metadata if missing
        if not self.has_column("games", "tipoff_utc"):
            self.conn.execute("ALTER TABLE games ADD COLUMN tipoff_utc TEXT")
        if not self.has_column("games", "status_text"):
            self.conn.execute("ALTER TABLE games ADD COLUMN status_text TEXT")
        if not self.has_column("games", "status_id"):
            self.conn.execute("ALTER TABLE games ADD COLUMN status_id INTEGER")
        self.conn.commit()

    def close(self) -> None:
        self.conn.close()

    def init(self) -> None:
        cur = self.conn.cursor()
        cur.executescript(
            """
            CREATE TABLE IF NOT EXISTS teams (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                league TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS players (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                team_id TEXT,
                position TEXT,
                league TEXT NOT NULL,
                FOREIGN KEY(team_id) REFERENCES teams(id)
            );
            CREATE TABLE IF NOT EXISTS games (
                id TEXT PRIMARY KEY,
                date TEXT NOT NULL,
                home_team_id TEXT NOT NULL,
                away_team_id TEXT NOT NULL,
                league TEXT NOT NULL,
                tipoff_utc TEXT,
                status_text TEXT,
                status_id INTEGER,
                FOREIGN KEY(home_team_id) REFERENCES teams(id),
                FOREIGN KEY(away_team_id) REFERENCES teams(id)
            );
            CREATE TABLE IF NOT EXISTS live_scores (
                game_id TEXT PRIMARY KEY,
                home_score INTEGER NOT NULL,
                away_score INTEGER NOT NULL,
                period TEXT,
                FOREIGN KEY(game_id) REFERENCES games(id)
            );
            CREATE TABLE IF NOT EXISTS team_stats (
                team_id TEXT NOT NULL,
                season TEXT NOT NULL,
                gp INTEGER NOT NULL,
                ppg REAL,
                opp_ppg REAL,
                ortg REAL,
                drtg REAL,
                pace REAL,
                league TEXT NOT NULL,
                PRIMARY KEY (team_id, season),
                FOREIGN KEY(team_id) REFERENCES teams(id)
            );
            CREATE TABLE IF NOT EXISTS player_stats (
                player_id TEXT NOT NULL,
                season TEXT NOT NULL,
                gp INTEGER NOT NULL,
                mpg REAL,
                ppg REAL,
                rpg REAL,
                apg REAL,
                ts_pct REAL,
                usg_pct REAL,
                team_id TEXT,
                league TEXT NOT NULL,
                PRIMARY KEY (player_id, season),
                FOREIGN KEY(team_id) REFERENCES teams(id)
            );
            CREATE TABLE IF NOT EXISTS game_boxscores (
                game_id TEXT NOT NULL,
                player_id TEXT NOT NULL,
                team_id TEXT,
                minutes REAL,
                pts INTEGER,
                reb INTEGER,
                ast INTEGER,
                fga INTEGER,
                fgm INTEGER,
                tpa INTEGER,
                tpm INTEGER,
                fta INTEGER,
                ftm INTEGER,
                PRIMARY KEY (game_id, player_id),
                FOREIGN KEY(game_id) REFERENCES games(id),
                FOREIGN KEY(team_id) REFERENCES teams(id),
                FOREIGN KEY(player_id) REFERENCES players(id)
            );
            CREATE TABLE IF NOT EXISTS odds (
                game_id TEXT NOT NULL,
                book TEXT NOT NULL,
                market TEXT NOT NULL,
                line REAL,
                price REAL,
                captured_at TEXT NOT NULL,
                PRIMARY KEY (game_id, book, market, captured_at),
                FOREIGN KEY(game_id) REFERENCES games(id)
            );
            """
        )
        self.conn.commit()

    def upsert_teams(self, teams: Iterable[Team]) -> None:
        self.conn.executemany(
            """
            INSERT INTO teams (id, name, league) VALUES (?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET name=excluded.name, league=excluded.league
            """,
            [(t.id, t.name, t.league) for t in teams],
        )
        self.conn.commit()

    def upsert_players(self, players: Iterable[Player]) -> None:
        self.conn.executemany(
            """
            INSERT INTO players (id, name, team_id, position, league)
            VALUES (?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                name=excluded.name,
                team_id=excluded.team_id,
                position=excluded.position,
                league=excluded.league
            """,
            [
                (p.id, p.name, p.team_id, p.position, p.league)
                for p in players
            ],
        )
        self.conn.commit()

    def upsert_games(self, games: Iterable[Game]) -> None:
        has_tip = self.has_column("games", "tipoff_utc")
        has_status_text = self.has_column("games", "status_text")
        has_status_id = self.has_column("games", "status_id")
        if has_tip and has_status_text and has_status_id:
            self.conn.executemany(
                """
                INSERT INTO games (id, date, home_team_id, away_team_id, league, tipoff_utc, status_text, status_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    date=excluded.date,
                    home_team_id=excluded.home_team_id,
                    away_team_id=excluded.away_team_id,
                    league=excluded.league,
                    tipoff_utc=excluded.tipoff_utc,
                    status_text=excluded.status_text,
                    status_id=excluded.status_id
                """,
                [
                    (
                        g.id,
                        g.date.isoformat(),
                        g.home_team_id,
                        g.away_team_id,
                        g.league,
                        g.tipoff_utc.isoformat() if getattr(g, "tipoff_utc", None) else None,
                        getattr(g, "status_text", None),
                        int(getattr(g, "status_id", 0)) if getattr(g, "status_id", None) is not None else None,
                    )
                    for g in games
                ],
            )
        else:
            self.conn.executemany(
                """
                INSERT INTO games (id, date, home_team_id, away_team_id, league)
                VALUES (?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    date=excluded.date,
                    home_team_id=excluded.home_team_id,
                    away_team_id=excluded.away_team_id,
                    league=excluded.league
                """,
                [
                    (g.id, g.date.isoformat(), g.home_team_id, g.away_team_id, g.league)
                    for g in games
                ],
            )
        self.conn.commit()

    def upsert_live_scores(self, scores: Iterable[LiveScore]) -> None:
        self.conn.executemany(
            """
            INSERT INTO live_scores (game_id, home_score, away_score, period)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(game_id) DO UPDATE SET
                home_score=excluded.home_score,
                away_score=excluded.away_score,
                period=excluded.period
            """,
            [
                (s.game_id, s.home_score, s.away_score, s.period)
                for s in scores
            ],
        )
        self.conn.commit()

    def upsert_team_stats(self, items: Iterable[TeamStats]) -> None:
        self.conn.executemany(
            """
            INSERT INTO team_stats (team_id, season, gp, ppg, opp_ppg, ortg, drtg, pace, league)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(team_id, season) DO UPDATE SET
                gp=excluded.gp,
                ppg=excluded.ppg,
                opp_ppg=excluded.opp_ppg,
                ortg=excluded.ortg,
                drtg=excluded.drtg,
                pace=excluded.pace,
                league=excluded.league
            """,
            [
                (t.team_id, t.season, t.gp, t.ppg, t.opp_ppg, t.ortg, t.drtg, t.pace, t.league)
                for t in items
            ],
        )
        self.conn.commit()

    def upsert_player_stats(self, items: Iterable[PlayerStats]) -> None:
        self.conn.executemany(
            """
            INSERT INTO player_stats (player_id, season, gp, mpg, ppg, rpg, apg, ts_pct, usg_pct, team_id, league)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(player_id, season) DO UPDATE SET
                gp=excluded.gp,
                mpg=excluded.mpg,
                ppg=excluded.ppg,
                rpg=excluded.rpg,
                apg=excluded.apg,
                ts_pct=excluded.ts_pct,
                usg_pct=excluded.usg_pct,
                team_id=excluded.team_id,
                league=excluded.league
            """,
            [
                (
                    p.player_id,
                    p.season,
                    p.gp,
                    p.mpg,
                    p.ppg,
                    p.rpg,
                    p.apg,
                    p.ts_pct,
                    p.usg_pct,
                    p.team_id,
                    p.league,
                )
                for p in items
            ],
        )
        self.conn.commit()

    def upsert_game_boxscores(self, items: Iterable[GameBoxscoreLine]) -> None:
        self.conn.executemany(
            """
            INSERT INTO game_boxscores (
                game_id, player_id, team_id, minutes, pts, reb, ast, fga, fgm, tpa, tpm, fta, ftm
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(game_id, player_id) DO UPDATE SET
                team_id=excluded.team_id,
                minutes=excluded.minutes,
                pts=excluded.pts,
                reb=excluded.reb,
                ast=excluded.ast,
                fga=excluded.fga,
                fgm=excluded.fgm,
                tpa=excluded.tpa,
                tpm=excluded.tpm,
                fta=excluded.fta,
                ftm=excluded.ftm
            """,
            [
                (
                    b.game_id, b.player_id, b.team_id, b.minutes, b.pts, b.reb, b.ast,
                    b.fga, b.fgm, b.tpa, b.tpm, b.fta, b.ftm
                )
                for b in items
            ],
        )
        self.conn.commit()

    def insert_odds(self, items: Iterable[Odds]) -> None:
        self.conn.executemany(
            """
            INSERT OR IGNORE INTO odds (game_id, book, market, line, price, captured_at)
            VALUES (?, ?, ?, ?, ?, ?)
            """,
            [
                (
                    o.game_id, o.book, o.market, o.line, o.price, o.captured_at.isoformat()
                )
                for o in items
            ],
        )
        self.conn.commit()
