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
    """Load environment variables from ai-service/.env and selective shared keys from server/.env."""
    base_dir = Path(__file__).resolve().parent
    service_env = base_dir / '.env'
    server_env = base_dir.parent / 'server' / '.env'

    if service_env.exists():
        if load_dotenv is not None:
            load_dotenv(service_env, override=False)
        else:
            for raw_line in service_env.read_text(encoding='utf-8').splitlines():
                line = raw_line.strip()
                if not line or line.startswith('#') or '=' not in line:
                    continue
                key, value = line.split('=', 1)
                os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))

    if server_env.exists():
        shared_keys = {'MONGO_URI', 'AI_SERVICE_SECRET'}
        for raw_line in server_env.read_text(encoding='utf-8').splitlines():
            line = raw_line.strip()
                # skip empty or comments
            if not line or line.startswith('#') or '=' not in line:
                continue
            key, value = line.split('=', 1)
            clean_key = key.strip()
            if clean_key in shared_keys:
                os.environ.setdefault(clean_key, value.strip().strip('"').strip("'"))


load_env_files()

app = Flask(__name__)
allowed_origins = os.getenv('ALLOWED_ORIGINS', '*').strip()
CORS(app, resources={r"/*": {"origins": '*' if allowed_origins == '*' else [o.strip() for o in allowed_origins.split(',')]}})

# County-level benchmark median price per acre across all 47 Kenyan Counties (001 Mombasa - 047 Nairobi)
COUNTY_BENCHMARKS = {
    'Mombasa': 38000000,
    'Kwale': 11000000,
    'Kilifi': 12000000,
    'Tana River': 950000,
    'Lamu': 4200000,
    'Taita-Taveta': 1800000,
    'Garissa': 2200000,
    'Wajir': 1100000,
    'Mandera': 1200000,
    'Marsabit': 1100000,
    'Isiolo': 1900000,
    'Meru': 4800000,
    'Tharaka-Nithi': 2600000,
    'Embu': 4200000,
    'Kitui': 1600000,
    'Machakos': 7500000,
    'Makueni': 2100000,
    'Nyandarua': 2800000,
    'Nyeri': 5200000,
    'Kirinyaga': 4500000,
    "Murang'a": 4800000,
    'Kiambu': 14500000,
    'Turkana': 1100000,
    'West Pokot': 1500000,
    'Samburu': 1300000,
    'Trans-Nzoia': 3600000,
    'Uasin Gishu': 8500000,
    'Elgeyo-Marakwet': 2400000,
    'Nandi': 3400000,
    'Baringo': 1700000,
    'Laikipia': 4500000,
    'Nakuru': 7800000,
    'Narok': 2600000,
    'Kajiado': 6500000,
    'Kericho': 4000000,
    'Bomet': 2800000,
    'Kakamega': 3800000,
    'Vihiga': 3200000,
    'Bungoma': 3200000,
    'Busia': 2800000,
    'Siaya': 2300000,
    'Kisumu': 12000000,
    'Homa Bay': 2500000,
    'Migori': 2400000,
    'Kisii': 4500000,
    'Nyamira': 3400000,
    'Nairobi': 40000000,
}

# Detailed Kenyan corridor / ward comparables across the country
WARD_BENCHMARKS = {
    # Nairobi Metro
    'Kilimani': ('Nairobi', 45000000),
    'Westlands': ('Nairobi', 51000000),
    'Karen': ('Nairobi', 36000000),
    'Runda': ('Nairobi', 40000000),
    'Kileleshwa': ('Nairobi', 38000000),
    'Lavington': ('Nairobi', 41000000),
    'Mombasa Rd': ('Nairobi', 16500000),
    'South C': ('Nairobi', 28000000),
    'Langata': ('Nairobi', 26000000),
    'Kasarani': ('Nairobi', 18000000),
    # Central & Nairobi Commuter Belt
    'Ruiru': ('Kiambu', 9500000),
    'Kiambu': ('Kiambu', 14500000),
    'Thika': ('Kiambu', 7800000),
    'Juja': ('Kiambu', 6500000),
    'Kikuyu': ('Kiambu', 12000000),
    'Limuru': ('Kiambu', 8200000),
    'Tigoni': ('Kiambu', 14000000),
    'Ruaka': ('Kiambu', 21000000),
    'Syokimau': ('Machakos', 11000000),
    'Athi River': ('Machakos', 5500000),
    'Machakos': ('Machakos', 4500000),
    'Konza': ('Machakos', 3800000),
    'Mlolongo': ('Machakos', 8500000),
    'Kitengela': ('Kajiado', 5000000),
    'Ngong': ('Kajiado', 8200000),
    'Rongai': ('Kajiado', 7800000),
    'Isinya': ('Kajiado', 2400000),
    'Kiserian': ('Kajiado', 4800000),
    # Coast Region
    'Nyali': ('Mombasa', 54000000),
    'Bamburi': ('Mombasa', 24000000),
    'Shanzu': ('Mombasa', 28000000),
    'Likoni': ('Mombasa', 14000000),
    'Changamwe': ('Mombasa', 19000000),
    'Mombasa CBD': ('Mombasa', 75000000),
    'Diani': ('Kwale', 18000000),
    'Ukunda': ('Kwale', 9500000),
    'Kilifi': ('Kilifi', 8500000),
    'Malindi': ('Kilifi', 11500000),
    'Watamu': ('Kilifi', 16500000),
    'Mtwapa': ('Kilifi', 14000000),
    'Lamu': ('Lamu', 4500000),
    'Shela': ('Lamu', 12000000),
    'Voi': ('Taita-Taveta', 2200000),
    # Rift Valley & Mt Kenya West
    'Nakuru': ('Nakuru', 9500000),
    'Milimani Nakuru': ('Nakuru', 15500000),
    'Naivasha': ('Nakuru', 6500000),
    'Gilgil': ('Nakuru', 3200000),
    'Njoro': ('Nakuru', 3800000),
    'Eldoret': ('Uasin Gishu', 8800000),
    'Elgon View': ('Uasin Gishu', 14500000),
    'Kapseret': ('Uasin Gishu', 6200000),
    'Nanyuki': ('Laikipia', 4800000),
    'Rumuruti': ('Laikipia', 1600000),
    'Nyahururu': ('Laikipia', 3600000),
    'Narok': ('Narok', 2800000),
    'Kericho': ('Kericho', 4200000),
    'Kitale': ('Trans-Nzoia', 3800000),
    'Kapsabet': ('Nandi', 3400000),
    'Iten': ('Elgeyo-Marakwet', 2600000),
    'Lodwar': ('Turkana', 1200000),
    # Central & Eastern
    'Nyeri': ('Nyeri', 5400000),
    'Karatina': ('Nyeri', 4600000),
    'Kerugoya': ('Kirinyaga', 4800000),
    'Sagana': ('Kirinyaga', 3900000),
    "Murang'a": ("Murang'a", 4600000),
    'Kenol': ("Murang'a", 6800000),
    'Ol Kalou': ('Nyandarua', 2800000),
    'Meru': ('Meru', 5200000),
    'Timau': ('Meru', 3200000),
    'Chuka': ('Tharaka-Nithi', 2800000),
    'Embu': ('Embu', 4400000),
    'Kitui': ('Kitui', 1800000),
    'Wote': ('Makueni', 2200000),
    'Isiolo': ('Isiolo', 2100000),
    # Nyanza, Western & North Eastern
    'Kisumu': ('Kisumu', 12500000),
    'Milimani Kisumu': ('Kisumu', 22000000),
    'Riat Hills': ('Kisumu', 14500000),
    'Mamboleo': ('Kisumu', 9500000),
    'Kisii': ('Kisii', 4800000),
    'Homa Bay': ('Homa Bay', 2800000),
    'Migori': ('Migori', 2600000),
    'Siaya': ('Siaya', 2400000),
    'Kakamega': ('Kakamega', 4200000),
    'Bungoma': ('Bungoma', 3400000),
    'Busia': ('Busia', 2900000),
    'Garissa': ('Garissa', 2400000),
}


def build_baseline_records() -> list:
    records = []
    seen_names = set()

    for ward_name, (_county, rate) in WARD_BENCHMARKS.items():
        seen_names.add(ward_name.lower())
        for size in (0.25, 0.5, 1.0):
            # mild size elasticity ~ 0.94 on log scale
            price = round(rate * (size ** 0.94))
            records.append((ward_name, size, price))

    for county_name, rate in COUNTY_BENCHMARKS.items():
        if county_name.lower() in seen_names:
            continue
        for size in (0.25, 0.5, 1.0):
            price = round(rate * (size ** 0.94))
            records.append((county_name, size, price))

    return records


BASELINE_RECORDS = build_baseline_records()

WARD_COUNTY_LOOKUP = {ward.lower(): county for ward, (county, _) in WARD_BENCHMARKS.items()}
for _c in COUNTY_BENCHMARKS:
    WARD_COUNTY_LOOKUP.setdefault(_c.lower(), _c)

LAND_USE_MULTIPLIERS = {
    'Residential': 1.0,
    'Commercial': 1.22,
    'Mixed-Use': 1.08,
    'Agricultural': 0.72,
}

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
    'ongata rongai': 'Rongai',
    'nyali ward': 'Nyali',
    'diani beach': 'Diani',
    'elgon view estate': 'Elgon View',
    'riat hills': 'Riat Hills',
    'nanyuki town': 'Nanyuki',
    'naivasha town': 'Naivasha',
    'eldoret town': 'Eldoret',
    'kisumu city': 'Kisumu',
    'nakuru town': 'Nakuru',
}

model_lock = threading.Lock()
model_state = {
    'model': None,
    'feature_columns': [],
    'known_locations': {},
    'area_stats': {},
    'global_avg_per_acre': 8000000.0,
    'training_samples': 0,
    'live_samples': 0,
    'training_source': 'baseline',
}


def normalize_location_key(raw_location: str) -> str:
    cleaned = re.sub(r'\s+', ' ', str(raw_location or '')).strip().lower()
    cleaned = re.sub(r'\b(ward|town|county)\b', '', cleaned).strip()
    return cleaned


def _match_single_key(raw_value: str, known_locations: dict):
    raw_clean = re.sub(r'\s+', ' ', str(raw_value or '')).strip()
    if not raw_clean:
        return None

    lower_key = raw_clean.lower()
    if lower_key in LOCATION_ALIASES:
        canonical = LOCATION_ALIASES[lower_key]
        if canonical.lower() in known_locations:
            return known_locations[canonical.lower()]

    if lower_key in known_locations:
        return known_locations[lower_key]

    normalized = normalize_location_key(raw_clean)
    if normalized in LOCATION_ALIASES:
        canonical = LOCATION_ALIASES[normalized]
        if canonical.lower() in known_locations:
            return known_locations[canonical.lower()]

    if normalized in known_locations:
        return known_locations[normalized]

    for known_key, canonical in known_locations.items():
        if len(known_key) >= 4 and len(lower_key) >= 4:
            if known_key in lower_key or lower_key in known_key:
                return canonical

    return None


def resolve_location_name(raw_location: str, known_locations: dict, raw_county: str = '') -> tuple:
    raw_clean = re.sub(r'\s+', ' ', str(raw_location or '')).strip()
    county_clean = re.sub(r'\s+', ' ', str(raw_county or '')).strip()

    if not raw_clean and not county_clean:
        return ('Unknown', False, '')

    ward_match = _match_single_key(raw_clean, known_locations) if raw_clean else None
    if ward_match:
        inferred_county = WARD_COUNTY_LOOKUP.get(ward_match.lower(), county_clean or '')
        return (ward_match, True, inferred_county)

    county_match = _match_single_key(county_clean, known_locations) if county_clean else None
    if county_match:
        return (county_match, True, county_match)

    fallback_name = raw_clean.title() if raw_clean else county_clean.title()
    return (fallback_name, False, county_clean.title() if county_clean else '')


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
            {'locationWard': 1, 'county': 1, 'sizeAcres': 1, 'listingPrice': 1}
        ))

        live_rows = []
        for doc in docs:
            try:
                size = float(doc.get('sizeAcres', 0))
                price = float(doc.get('listingPrice', 0))
                loc = str(doc.get('locationWard', '')).strip()
                county = str(doc.get('county', '')).strip()
                if size > 0 and price > 0 and (loc or county):
                    live_rows.append((loc or county, county, size, price, True))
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
    """Train Log-Linear Ridge Regression on 47-county baseline + live verified data."""
    rows = [(loc, float(size), float(price), False) for loc, size, price in BASELINE_RECORDS]
    live_rows = fetch_live_verified_properties() if use_mongo else []

    baseline_lookup = {loc.lower(): loc for loc, _, _, _ in rows}
    normalized_live = []
    for raw_loc, raw_county, size, price, _ in live_rows:
        canonical, _, _ = resolve_location_name(raw_loc, baseline_lookup, raw_county)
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
            'county': WARD_COUNTY_LOOKUP.get(loc_name.lower(), ''),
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
        f"({live_count} live verified, {len(area_stats)} Kenyan wards & counties)."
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
            'modelType': 'Log-Linear Ridge Regression (47 Counties)',
            'trainingSamples': model_state['training_samples'],
            'liveSamples': model_state['live_samples'],
            'trainingSource': model_state['training_source'],
            'knownLocationsCount': len(model_state['area_stats']),
            'knownCountiesCount': len(COUNTY_BENCHMARKS),
        }), 200


@app.route('/locations', methods=['GET'])
def locations():
    with model_lock:
        items = sorted(model_state['area_stats'].values(), key=lambda x: x['location'])
        return jsonify({
            'locations': items,
            'countiesCount': len(COUNTY_BENCHMARKS),
        }), 200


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
        'knownLocationsCount': len(state['area_stats']),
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
    county_raw = str(req_data.get('county', '')).strip()
    land_use_raw = str(req_data.get('landUse', 'Residential')).strip() or 'Residential'

    if not location_raw and not county_raw:
        return jsonify({'error': 'locationWard or county is required'}), 400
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

    matched_location, area_known, matched_county = resolve_location_name(
        location_raw,
        known_locations,
        county_raw,
    )

    input_df = pd.DataFrame(0.0, index=[0], columns=feature_columns)
    input_df.at[0, 'Log_Size'] = float(np.log(size))

    loc_col = f'Location_{matched_location}'
    if area_known and loc_col in input_df.columns:
        input_df.at[0, loc_col] = 1.0

    land_use_canonical = next(
        (k for k in LAND_USE_MULTIPLIERS if k.lower() == land_use_raw.lower()),
        'Residential',
    )
    land_use_multiplier = LAND_USE_MULTIPLIERS[land_use_canonical]

    log_pred = float(model.predict(input_df)[0])
    predicted_price = max(float(np.exp(log_pred)) * land_use_multiplier, 250000.0)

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
        'matchedCounty': matched_county,
        'landUse': land_use_canonical,
        'comparablesCount': int(comparables_count),
        'trainingSource': training_source,
        'modelType': 'Log-Linear Ridge Regression (47 Counties)',
    }), 200


if __name__ == '__main__':
    port = int(os.getenv('PORT', '5001'))
    debug_mode = os.getenv('FLASK_DEBUG', 'false').lower() == 'true'
    app.run(host='0.0.0.0', port=port, debug=debug_mode)
