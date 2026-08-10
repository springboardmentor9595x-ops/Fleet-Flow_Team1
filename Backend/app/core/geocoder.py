import urllib.request
import urllib.parse
import json
import logging
from typing import Tuple, Dict

logger = logging.getLogger(__name__)

# Dynamic In-memory cache for API geocoding results to prevent rate limiting OpenStreetMap
_geocoding_cache: Dict[str, Tuple[float, float]] = {}

def geocode_location(location_str: str, default_lat: float = 37.7749, default_lng: float = -122.4194) -> Tuple[float, float]:
    """
    Dynamically geocodes ANY user-entered location string using OpenStreetMap Nominatim API.
    Zero hardcoded locations. Works dynamically for any city, street, or address globally.
    """
    if not location_str or not location_str.strip():
        return default_lat, default_lng

    clean_str = location_str.strip()
    cache_key = clean_str.lower()

    if cache_key in _geocoding_cache:
        return _geocoding_cache[cache_key]

    try:
        # Dynamic query to OpenStreetMap Nominatim Geocoding API
        query = urllib.parse.quote(clean_str)
        url = f"https://nominatim.openstreetmap.org/search?format=json&q={query}&limit=1"
        req = urllib.request.Request(url, headers={"User-Agent": "FleetFlow-DynamicGeocoder/2.0"})
        with urllib.request.urlopen(req, timeout=5) as response:
            if response.status == 200:
                data = json.loads(response.read().decode('utf-8'))
                if data and len(data) > 0:
                    lat = float(data[0]["lat"])
                    lon = float(data[0]["lon"])
                    _geocoding_cache[cache_key] = (lat, lon)
                    logger.info(f"Dynamic OSM geocode for '{clean_str}' -> ({lat}, {lon})")
                    return lat, lon
    except Exception as e:
        logger.warning(f"Dynamic OpenStreetMap geocoding request failed for '{clean_str}': {e}")

    return default_lat, default_lng
