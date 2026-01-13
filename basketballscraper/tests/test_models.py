from basketballscraper.models import Team, Player, Game, LiveScore
from datetime import datetime


def test_models_construct():
    t = Team(id="T1", name="Team A", league="NBA")
    p = Player(id="P1", name="Alice", team_id=t.id, position="G", league="NBA")
    g = Game(id="G1", date=datetime.utcnow(), home_team_id=t.id, away_team_id="T2", league="NBA")
    s = LiveScore(game_id=g.id, home_score=100, away_score=99, period="Q4")
    assert t.name == "Team A"
    assert p.team_id == "T1"
    assert g.home_team_id == "T1"
    assert s.away_score == 99
