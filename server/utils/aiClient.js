const { KENYA_COUNTIES, getCountyByName } = require('./kenyaLocations');

const KENYAN_WARD_BENCHMARKS = {
    Kilimani: 45000000,
    Westlands: 51000000,
    Karen: 36000000,
    Runda: 40000000,
    Kileleshwa: 38000000,
    Lavington: 41000000,
    'Mombasa Rd': 16500000,
    'South C': 28000000,
    Langata: 26000000,
    Kasarani: 18000000,
    Ruiru: 9500000,
    Kiambu: 14500000,
    Thika: 7800000,
    Juja: 6500000,
    Kikuyu: 12000000,
    Limuru: 8200000,
    Tigoni: 14000000,
    Ruaka: 21000000,
    Syokimau: 11000000,
    'Athi River': 5500000,
    Machakos: 4500000,
    Konza: 3800000,
    Mlolongo: 8500000,
    Kitengela: 5000000,
    Ngong: 8200000,
    Rongai: 7800000,
    Isinya: 2400000,
    Kiserian: 4800000,
    Nyali: 54000000,
    Bamburi: 24000000,
    Shanzu: 28000000,
    Likoni: 14000000,
    Changamwe: 19000000,
    'Mombasa CBD': 75000000,
    Diani: 18000000,
    Ukunda: 9500000,
    Kilifi: 8500000,
    Malindi: 11500000,
    Watamu: 16500000,
    Mtwapa: 14000000,
    Lamu: 4500000,
    Shela: 12000000,
    Voi: 2200000,
    Nakuru: 9500000,
    'Milimani Nakuru': 15500000,
    Naivasha: 6500000,
    Gilgil: 3200000,
    Njoro: 3800000,
    Eldoret: 8800000,
    'Elgon View': 14500000,
    Kapseret: 6200000,
    Nanyuki: 4800000,
    Rumuruti: 1600000,
    Nyahururu: 3600000,
    Narok: 2800000,
    Kericho: 4200000,
    Kitale: 3800000,
    Kapsabet: 3400000,
    Iten: 2600000,
    Lodwar: 1200000,
    Nyeri: 5400000,
    Karatina: 4600000,
    Kerugoya: 4800000,
    Sagana: 3900000,
    "Murang'a": 4600000,
    Kenol: 6800000,
    'Ol Kalou': 2800000,
    Meru: 5200000,
    Timau: 3200000,
    Chuka: 2800000,
    Embu: 4400000,
    Kitui: 1800000,
    Wote: 2200000,
    Isiolo: 2100000,
    Kisumu: 12500000,
    'Milimani Kisumu': 22000000,
    'Riat Hills': 14500000,
    Mamboleo: 9500000,
    Kisii: 4800000,
    'Homa Bay': 2800000,
    Migori: 2600000,
    Siaya: 2400000,
    Kakamega: 4200000,
    Bungoma: 3400000,
    Busia: 2900000,
    Garissa: 2400000
};

const KENYAN_COUNTY_BENCHMARKS = KENYA_COUNTIES.reduce((acc, item) => {
    acc[item.name] = item.benchmarkPerAcre;
    return acc;
}, {});

const LAND_USE_MULTIPLIERS = {
    Residential: 1.0,
    Commercial: 1.22,
    'Mixed-Use': 1.08,
    Agricultural: 0.72
};

const LOCATION_ALIASES = {
    'mombasa road': 'Mombasa Rd',
    'msa road': 'Mombasa Rd',
    'msa rd': 'Mombasa Rd',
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
    'nakuru town': 'Nakuru'
};

const getAiServiceBaseUrl = () => {
    const raw = process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001';
    return raw.replace(/\/+$/, '');
};

const resolveBenchmarkLocation = (locationWard, county) => {
    const raw = String(locationWard || '').trim();
    const rawCounty = String(county || '').trim();
    const lower = raw.toLowerCase();

    if (lower) {
        const aliasMatch = LOCATION_ALIASES[lower];
        if (aliasMatch && KENYAN_WARD_BENCHMARKS[aliasMatch]) {
            return {
                matched: aliasMatch,
                matchedCounty: rawCounty || '',
                ratePerAcre: KENYAN_WARD_BENCHMARKS[aliasMatch],
                areaKnown: true
            };
        }

        const directKey = Object.keys(KENYAN_WARD_BENCHMARKS).find(
            (key) =>
                key.toLowerCase() === lower ||
                (key.length >= 4 && lower.length >= 4 && (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)))
        );
        if (directKey) {
            return {
                matched: directKey,
                matchedCounty: rawCounty || '',
                ratePerAcre: KENYAN_WARD_BENCHMARKS[directKey],
                areaKnown: true
            };
        }
    }

    if (rawCounty) {
        const countyInfo = getCountyByName(rawCounty);
        if (countyInfo) {
            return {
                matched: countyInfo.name,
                matchedCounty: countyInfo.name,
                ratePerAcre: countyInfo.benchmarkPerAcre,
                areaKnown: true
            };
        }
    }

    return {
        matched: raw || rawCounty || 'Unknown',
        matchedCounty: rawCounty || '',
        ratePerAcre: 8000000,
        areaKnown: false
    };
};

const buildFallbackValuation = ({ sizeAcres, locationWard, county = '', landUse = 'Residential', askingPrice }) => {
    const size = Math.max(Number(sizeAcres) || 0.25, 0.01);
    const asking = Math.max(Number(askingPrice) || 0, 0);
    const { matched, matchedCounty, ratePerAcre, areaKnown } = resolveBenchmarkLocation(locationWard, county);

    const canonicalLandUse = Object.keys(LAND_USE_MULTIPLIERS).find(
        (key) => key.toLowerCase() === String(landUse || 'Residential').trim().toLowerCase()
    ) || 'Residential';
    const multiplier = LAND_USE_MULTIPLIERS[canonicalLandUse];

    // Mild bulk-size elasticity (0.94 exponent mirrors log-linear diminishing marginal price)
    const predictedPrice = Math.max(Math.round(ratePerAcre * Math.pow(size, 0.94) * multiplier), 250000);
    const variancePercentage = Number(((Math.abs(asking - predictedPrice) / predictedPrice) * 100).toFixed(2));
    const signedDiff = ((asking - predictedPrice) / predictedPrice) * 100;

    let varianceDirection = 'fair';
    if (Math.abs(signedDiff) > 5) {
        varianceDirection = signedDiff > 0 ? 'above' : 'below';
    }

    let riskLevel = 'Low';
    if (variancePercentage > 25) riskLevel = 'High';
    else if (variancePercentage > 15) riskLevel = 'Moderate';

    return {
        estimatedValue: predictedPrice,
        priceRangeLow: Math.round(predictedPrice * 0.88),
        priceRangeHigh: Math.round(predictedPrice * 1.12),
        predictedPricePerAcre: Math.round(predictedPrice / size),
        askingPricePerAcre: Math.round(asking / size),
        areaAvgPricePerAcre: ratePerAcre,
        variancePercentage,
        varianceDirection,
        riskLevel,
        isHighRisk: variancePercentage > 20,
        confidence: areaKnown ? 74 : 40,
        areaKnown,
        matchedLocation: matched,
        matchedCounty,
        landUse: canonicalLandUse,
        comparablesCount: areaKnown ? 3 : 0,
        trainingSource: 'benchmark_fallback',
        modelType: 'Baseline Benchmark Fallback (47 Counties)',
        aiServiceOnline: false
    };
};

const getValuation = async ({ sizeAcres, locationWard, county = '', landUse = 'Residential', askingPrice }) => {
    const url = `${getAiServiceBaseUrl()}/predict`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sizeAcres, locationWard, county, landUse, askingPrice }),
            signal: AbortSignal.timeout(5000)
        });

        if (!response.ok) {
            return buildFallbackValuation({ sizeAcres, locationWard, county, landUse, askingPrice });
        }

        const aiData = await response.json();
        return {
            estimatedValue: aiData.predictedPrice,
            priceRangeLow: aiData.priceRangeLow,
            priceRangeHigh: aiData.priceRangeHigh,
            predictedPricePerAcre: aiData.predictedPricePerAcre,
            askingPricePerAcre: aiData.askingPricePerAcre,
            areaAvgPricePerAcre: aiData.areaAvgPricePerAcre,
            variancePercentage: aiData.variancePercentage,
            varianceDirection: aiData.varianceDirection,
            riskLevel: aiData.riskLevel,
            isHighRisk: Boolean(aiData.isHighRisk),
            confidence: aiData.confidence,
            areaKnown: Boolean(aiData.areaKnown),
            matchedLocation: aiData.matchedLocation,
            matchedCounty: aiData.matchedCounty || county,
            landUse: aiData.landUse || landUse,
            comparablesCount: aiData.comparablesCount,
            trainingSource: aiData.trainingSource,
            modelType: aiData.modelType || 'Log-Linear Ridge Regression (47 Counties)',
            aiServiceOnline: true
        };
    } catch (_err) {
        return buildFallbackValuation({ sizeAcres, locationWard, county, landUse, askingPrice });
    }
};

const triggerRetrain = async () => {
    if (process.env.NODE_ENV === 'test') return;
    const url = `${getAiServiceBaseUrl()}/retrain`;
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.AI_SERVICE_SECRET) {
        headers['X-AI-Secret'] = process.env.AI_SERVICE_SECRET;
    }

    try {
        await fetch(url, {
            method: 'POST',
            headers,
            signal: AbortSignal.timeout(4000)
        });
    } catch (_err) {
        // Non-blocking: AI service may be offline during local server-only runs
    }
};

module.exports = {
    KENYAN_WARD_BENCHMARKS,
    KENYAN_COUNTY_BENCHMARKS,
    LAND_USE_MULTIPLIERS,
    getValuation,
    buildFallbackValuation,
    triggerRetrain
};
