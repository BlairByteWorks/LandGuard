import os
import re
import threading
from pathlib import Path

try:
    from flask import Flask, request, jsonify  # pyright: ignore[reportMissingImports]
    from flask_cors import CORS  # pyright: ignore[reportMissingImports]
    import numpy as np  # pyright: ignore[reportMissingImports]
    import pandas as pd  # pyright: ignore[reportMissingImports]
    from sklearn.linear_model import Ridge  # pyright: ignore[reportMissingImports]
    from pymongo import MongoClient  # pyright: ignore[reportMissingImports]
except ImportError as exc:
    raise SystemExit(f"Missing required dependencies: {exc}") from exc

try:
    from dotenv import load_dotenv  # pyright: ignore[reportMissingImports]
except ImportError:
    load_dotenv = None


def load_env_files():
    """Load environment variables from ai-service/.env or fallback server/.env."""
    base_dir = Path(__file__).resolve().parent
    candidates = [base_dir / '.env', base_dir.parent / 'server' / '.env']

    for env_path in candidates:
        if not env_path.exists():
            continue
        if load_dotenv is not None:
            load_dotenv(env_path, override=False)
        else:
            for raw_line in env_path.read_text(encoding='utf-8').splitlines():
                line = raw_line.strip()
                if not line or line.startswith('#') or '=' not in line:
                    continue
                key, value = line.split('=', 1)
                os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


load_env_files()

app = Flask(__name__)
allowed_origins = os.getenv('ALLOWED_ORIGINS', '*').strip()
CORS(app, resources={r"/*": {"origins": '*' if allowed_origins == '*' else [o.strip() for o in allowed_origins.split(',')]}})

# Realistic baseline Kenyan real estate comparables across 12 major wards/corridors (36 records)
BASELINE_RECORDS = [
    # Kilimani (~Ksh 42M-50M / acre equivalent in urban plots)
    ('Kilimani', 0.125, 6200000),
    ('Kilimani', 0.25, 11800000),
    ('Kilimani', 0.5, 22500000),
    # Westlands (~Ksh 48M-56M / acre)
    ('Westlands', 0.25, 13500000),
    ('Westlands', 0.5, 26000000),
    ('Westlands', 1.0, 50000000),
    # Karen (~Ksh 34M-40M / acre)
    ('Karen', 0.5, 19500000),
    ('Karen', 1.0, 36000000),
    ('Karen', 2.0, 68000000),
    # Runda (~Ksh 38M-44M / acre)
    ('Runda', 0.5, 21500000),
    ('Runda', 1.0, 40000000),
    ('Runda', 1.5, 58000000),
    # Kileleshwa (~Ksh 36M-42M / acre)
    ('Kileleshwa', 0.25, 10200000),
    ('Kileleshwa', 0.5, 19800000),
    ('Kileleshwa', 1.0, 38000000),
    # Lavington (~Ksh 38M-45M / acre)
    ('Lavington', 0.25, 11200000),
    ('Lavington', 0.5, 21000000),
    ('Lavington', 1.0, 40500000),
    # Ruiru (~Ksh 8M-11M / acre)
    ('Ruiru', 0.125, 1350000),
    ('Ruiru', 0.5, 4800000),
    ('Ruiru', 1.0, 9200000),
    # Kiambu (~Ksh 12M-16M / acre)
    ('Kiambu', 0.25, 3900000),
    ('Kiambu', 0.5, 7200000),
    ('Kiambu', 1.0, 14000000),
    # Syokimau (~Ksh 9M-13M / acre)
    ('Syokimau', 0.125, 1650000),
    ('Syokimau', 0.5, 5600000),
    ('Syokimau', 1.0, 10800000),
    # Kitengela (~Ksh 4M-6M / acre)
    ('Kitengela', 0.125, 750000),
    ('Kitengela', 0.5, 2600000),
    ('Kitengela', 1.0, 4900000),
    # Mombasa Rd (~Ksh 14M-19M / acre)
    ('Mombasa Rd', 0.5, 9200000),
    ('Mombasa Rd', 2.0, 33000000),
    ('Mombasa Rd', 4.5, 68000000),
    # Ngong (~Ksh 7M-10M / acre)
    ('Ngong', 0.125, 1250000),
    ('Ngong', 0.5, 4200000),
    ('Ngong', 1.0, 8100000),
]

LOCATION_ALIASES = {
    'mombasa road': 'Mombasa Rd',
    'msa road': 'Mombasa Rd',
    'msa rd': 'Mombasa Rd',
    'mombasa rd': 'Mombasa Rd',
    'kilimani ward': 'Kilimani',
    'westlands ward': 'Westlands',
    'karen ward': 'Karen',
    'runda estate': 'Runda',
    'ruiru town': 'Ruiru',
    'kiambu road': 'Kiambu',
    'syokimau ward': 'Syokimau',
    'kitengela town': 'Kitengela',
    'ngong hills': 'Ngong',
}

model_lock = threading.Lock()
model_state = {
    'model': None,
    'feature_columns': [],
    'known_locations': {},
    'area_stats': {},
    'global_avg_per_acre': 15000000.0,
    'training_samples': 0,
    'live_samples': 0,
    'training_source': 'baseline',
}


def normalize_location_key(raw_location: str) -> str:
    cleaned = re.sub(r'\s+', ' ', str(raw_location or '')).strip().lower()
    cleaned = re.sub(r'\bward\b', '', cleaned).strip()
    return cleaned


def resolve_location_name(raw_location: str, known_locations: dict) -> tuple:
    raw_clean = re.sub(r'\s+', ' ', str(raw_location or '')).strip()
    if not raw_clean:
        return ('Unknown', False)

    lower_key = raw_clean.lower()
    if lower_key in LOCATION_ALIASES:
        canonical = LOCATION_ALIASES[lower_key]
        if canonical.lower() in known_locations:
            return (known_locations[canonical.lower()], True)

    if lower_key in known_locations:
        return (known_locations[lower_key], True)

    normalized = normalize_location_key(raw_clean)
    if normalized in LOCATION_ALIASES:
        canonical = LOCATION_ALIASES[normalized]
        if canonical.lower() in known_locations:
            return (known_locations[canonical.lower()], True)

    if normalized in known_locations:
        return (known_locations[normalized], True)

    for known_key, canonical in known_locations.items():
        if known_key in lower_key or lower_key in known_key:
            return (canonical, True)

    return (raw_clean.title(), False)


def fetch_live_verified_properties() -> list:
    mongo_uri = os.getenv('MONGO_URI', '').strip()
    if not mongo_uri:
        return []

    client = None
    try:
        client = MongoClient(mongo_uri, serverSelectionTimeoutMS=4000)
        db = client.get_default_database(default='LandGuard')
        properties_collection = db['properties']
        docs = list(properties_collection.find(
            {'status': 'Verified'},
            {'locationWard': 1, 'sizeAcres': 1, 'listingPrice': 1}
        ))

        live_rows = []
        for doc in docs:
            try:
                size = float(doc.get('sizeAcres', 0))
                price = float(doc.get('listingPrice', 0))
                loc = str(doc.get('locationWard', '')).strip()
                if size > 0 and price > 0 and loc:
                    live_rows.append((loc, size, price, True))
            except (TypeError, ValueError):
                continue
        return live_rows
    except Exception as exc:
        print(f"MongoDB sync skipped ({exc}). Using baseline comparables.")
        return []
    finally:
        if client is not None:
            client.close()


def train_model(use_mongo: bool = True) -> dict:
    """Train Log-Linear Ridge Regression on Kenyan baseline + live verified data."""
    rows = [(loc, float(size), float(price), False) for loc, size, price in BASELINE_RECORDS]
    live_rows = fetch_live_verified_properties() if use_mongo else []

    baseline_lookup = {loc.lower(): loc for loc, _, _, _ in rows}
    normalized_live = []
    for raw_loc, size, price, _ in live_rows:
        canonical, _ = resolve_location_name(raw_loc, baseline_lookup)
        normalized_live.append((canonical, size, price, True))

    all_rows = rows + normalized_live
    df = pd.DataFrame(all_rows, columns=['Location', 'Size_Acres', 'Price_Ksh', 'Is_Live'])
    df['Log_Size'] = np.log(df['Size_Acres'])
    df['Log_Price'] = np.log(df['Price_Ksh'])
    df['Price_Per_Acre'] = df['Price_Ksh'] / df['Size_Acres']

    # Weight live verified records higher so real market listings steer predictions
    sample_weights = np.where(df['Is_Live'], 2.5, 1.0)

    X_dummies = pd.get_dummies(df['Location'], prefix='Location', dtype=float)
    X = pd.concat([df[['Log_Size']], X_dummies], axis=1)
    y = df['Log_Price']

    ridge = Ridge(alpha=1.0)
    ridge.fit(X, y, sample_weight=sample_weights)

    known_locations = {}
    area_stats = {}
    for loc_name, group in df.groupby('Location'):
        known_locations[loc_name.lower()] = loc_name
        area_stats[loc_name] = {
            'location': loc_name,
            'avgPricePerAcre': round(float(group['Price_Per_Acre'].median()), 2),
            'sampleCount': int(len(group)),
            'liveCount': int(group['Is_Live'].sum()),
        }

    live_count = len(normalized_live)
    training_source = 'hybrid_live_and_baseline' if live_count > 0 else 'baseline'

    new_state = {
        'model': ridge,
        'feature_columns': list(X.columns),
        'known_locations': known_locations,
        'area_stats': area_stats,
        'global_avg_per_acre': round(float(df['Price_Per_Acre'].median()), 2),
        'training_samples': int(len(df)),
        'live_samples': int(live_count),
        'training_source': training_source,
    }

    with model_lock:
        model_state.update(new_state)

    print(
        f"LandGuard AI ready: {new_state['training_samples']} samples "
        f"({live_count} live verified, {len(area_stats)} locations)."
    )
    return new_state


# Initialize model at import time so gunicorn workers start warm
train_model(use_mongo=os.getenv('SKIP_MONGO_ON_INIT', 'false').lower() != 'true')


@app.route('/health', methods=['GET'])
def health():
    with model_lock:
        return jsonify({
            'status': 'ok',
            'modelReady': model_state['model'] is not None,
            'modelType': 'Log-Linear Ridge Regression',
            'trainingSamples': model_state['training_samples'],
            'liveSamples': model_state['live_samples'],
            'trainingSource': model_state['training_source'],
            'knownLocationsCount': len(model_state['area_stats']),
        }), 200


@app.route('/locations', methods=['GET'])
def locations():
    with model_lock:
        items = sorted(model_state['area_stats'].values(), key=lambda x: x['location'])
        return jsonify({'locations': items}), 200


@app.route('/retrain', methods=['POST'])
def retrain():
    expected_secret = os.getenv('AI_SERVICE_SECRET', '').strip()
    if expected_secret:
        provided = request.headers.get('X-AI-Secret', '').strip()
        if provided != expected_secret:
            return jsonify({'error': 'Unauthorized retrain request'}), 401

    state = train_model(use_mongo=True)
    return jsonify({
        'message': 'Model retrained successfully',
        'trainingSamples': state['training_samples'],
        'liveSamples': state['live_samples'],
        'trainingSource': state['training_source'],
    }), 200


@app.route('/predict', methods=['POST'])
def predict():
    req_data = request.get_json(silent=True) or {}

    try:
        size = float(req_data.get('sizeAcres'))
        asking_price = float(req_data.get('askingPrice'))
    except (TypeError, ValueError):
        return jsonify({'error': 'sizeAcres and askingPrice must be valid numbers'}), 400

    location_raw = str(req_data.get('locationWard', '')).strip()
    if not location_raw:
        return jsonify({'error': 'locationWard is required'}), 400
    if size <= 0:
        return jsonify({'error': 'sizeAcres must be greater than 0'}), 400
    if asking_price < 0:
        return jsonify({'error': 'askingPrice cannot be negative'}), 400

    with model_lock:
        model = model_state['model']
        feature_columns = model_state['feature_columns']
        known_locations = model_state['known_locations']
        area_stats = model_state['area_stats']
        global_avg_per_acre = model_state['global_avg_per_acre']
        training_source = model_state['training_source']

    if model is None:
        return jsonify({'error': 'Valuation model is not initialized'}), 503

    matched_location, area_known = resolve_location_name(location_raw, known_locations)

    input_df = pd.DataFrame(0.0, index=[0], columns=feature_columns)
    input_df.at[0, 'Log_Size'] = float(np.log(size))

    loc_col = f'Location_{matched_location}'
    if area_known and loc_col in input_df.columns:
        input_df.at[0, loc_col] = 1.0

    log_pred = float(model.predict(input_df)[0])
    predicted_price = max(float(np.exp(log_pred)), 250000.0)

    variance_percentage = abs(asking_price - predicted_price) / predicted_price * 100.0
    signed_diff = (asking_price - predicted_price) / predicted_price * 100.0
    if abs(signed_diff) <= 5.0:
        variance_direction = 'fair'
    elif signed_diff > 0:
        variance_direction = 'above'
    else:
        variance_direction = 'below'

    if variance_percentage <= 15.0:
        risk_level = 'Low'
    elif variance_percentage <= 25.0:
        risk_level = 'Moderate'
    else:
        risk_level = 'High'

    if area_known and matched_location in area_stats:
        stats = area_stats[matched_location]
        comparables_count = stats['sampleCount']
        area_avg_per_acre = stats['avgPricePerAcre']
        confidence = min(95, 72 + comparables_count * 4 + stats['liveCount'] * 3)
    else:
        comparables_count = 0
        area_avg_per_acre = global_avg_per_acre
        confidence = 45

    return jsonify({
        'predictedPrice': round(predicted_price, 2),
        'priceRangeLow': round(predicted_price * 0.88, 2),
        'priceRangeHigh': round(predicted_price * 1.12, 2),
        'predictedPricePerAcre': round(predicted_price / size, 2),
        'askingPricePerAcre': round(asking_price / size, 2),
        'areaAvgPricePerAcre': round(area_avg_per_acre, 2),
        'variancePercentage': round(variance_percentage, 2),
        'varianceDirection': variance_direction,
        'riskLevel': risk_level,
        'isHighRisk': bool(variance_percentage > 20.0),
        'confidence': int(confidence),
        'areaKnown': bool(area_known),
        'matchedLocation': matched_location,
        'comparablesCount': int(comparables_count),
        'trainingSource': training_source,
        'modelType': 'Log-Linear Ridge Regression',
    }), 200


if __name__ == '__main__':
    port = int(os.getenv('PORT', '5001'))
    debug_mode = os.getenv('FLASK_DEBUG', 'false').lower() == 'true'
    app.run(host='0.0.0.0', port=port, debug=debug_mode)
