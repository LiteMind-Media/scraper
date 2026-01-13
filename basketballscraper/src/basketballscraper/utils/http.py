import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
from ..config import get_config


def build_session() -> requests.Session:
    cfg = get_config()
    session = requests.Session()
    retry = Retry(
        total=cfg.max_retries,
        backoff_factor=0.5,
        status_forcelist=(429, 500, 502, 503, 504),
        allowed_methods=("GET", "POST"),
    )
    adapter = HTTPAdapter(max_retries=retry)
    session.mount("http://", adapter)
    session.mount("https://", adapter)
    session.headers.update({
        "User-Agent": cfg.user_agent,
        "Accept": "text/html,application/json;q=0.9,*/*;q=0.8",
    })
    session.timeout = cfg.request_timeout  # type: ignore[attr-defined]
    return session
