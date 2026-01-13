import subprocess, sys


def test_cli_help_runs():
    p = subprocess.run([sys.executable, "-m", "basketballscraper.cli", "--help"], capture_output=True)
    assert p.returncode == 0
    assert b"Basketball Scraper CLI" in p.stdout
