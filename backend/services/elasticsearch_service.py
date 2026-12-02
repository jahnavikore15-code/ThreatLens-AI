
import os
from dotenv import load_dotenv
from elasticsearch import Elasticsearch

load_dotenv()

ELASTICSEARCH_URL = os.getenv("ELASTICSEARCH_URL")
ELASTICSEARCH_API_KEY = os.getenv("ELASTICSEARCH_API_KEY")
INDEX_NAME = os.getenv("ELASTICSEARCH_INDEX", "threatlens-events")

client = None

if ELASTICSEARCH_URL and ELASTICSEARCH_API_KEY:
    client = Elasticsearch(
        ELASTICSEARCH_URL,
        api_key=ELASTICSEARCH_API_KEY
    )


def check_connection():
    if client is None:
        return False

    try:
        return client.ping()
    except Exception:
        return False


def get_events(size=50):
    if not check_connection():
        raise ConnectionError("Elasticsearch is unavailable")

    result = client.search(
        index=INDEX_NAME,
        query={"match_all": {}},
        size=size,
        sort=[{"timestamp": {"order": "desc"}}]
    )

    return [hit["_source"] for hit in result["hits"]["hits"]]


def get_event_count():
    if not check_connection():
        raise ConnectionError("Elasticsearch is unavailable")

    result = client.count(index=INDEX_NAME)
    return result["count"]
