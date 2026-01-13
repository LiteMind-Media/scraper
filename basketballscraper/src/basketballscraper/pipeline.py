from typing import Iterable
from .storage import Database
from .models import Team, Player, Game, LiveScore, TeamStats, PlayerStats, GameBoxscoreLine, Odds


class Pipeline:
    def __init__(self, db: Database) -> None:
        self.db = db

    def ingest_teams(self, teams: Iterable[Team]) -> None:
        self.db.upsert_teams(teams)

    def ingest_players(self, players: Iterable[Player]) -> None:
        self.db.upsert_players(players)

    def ingest_games(self, games: Iterable[Game]) -> None:
        self.db.upsert_games(games)

    def ingest_live_scores(self, scores: Iterable[LiveScore]) -> None:
        self.db.upsert_live_scores(scores)

    def ingest_team_stats(self, items: Iterable[TeamStats]) -> None:
        self.db.upsert_team_stats(items)

    def ingest_player_stats(self, items: Iterable[PlayerStats]) -> None:
        self.db.upsert_player_stats(items)

    def ingest_boxscores(self, items: Iterable[GameBoxscoreLine]) -> None:
        self.db.upsert_game_boxscores(items)

    def ingest_odds(self, items: Iterable[Odds]) -> None:
        self.db.insert_odds(items)
