const KENYAN_WARD_BENCHMARKS = {
    Kilimani: 45000000,
    Westlands: 51000000,
    Karen: 36000000,
    Runda: 40000000,
    Kileleshwa: 38000000,
    Lavington: 41000000,
    Ruiru: 9500000,
    Kiambu: 14000000,
    Syokimau: 11000000,
    Kitengela: 5000000,
    'Mombasa Rd': 16500000,
    Ngong: 8200000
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
    'ngong hills': 'Ngong'
};

const getAiServiceBaseUrl = () => {
    const raw = process.env.AI_SERVICE_URL || 'http://127.0.0.1:5001';
    return raw.replace(/\/+$/, '');
};

const resolveBenchmarkLocation = (locationWard) => {
    const raw = String(locationWard || '').trim();
    if (!raw) return { matched: 'Unknown', ratePerAcre: 15000000, areaKnown: false };

    const lower = raw.toLowerCase();
    const aliasMatch = LOCATION_ALIASES[lower];
    if (aliasMatch && KENYAN_WARD_BENCHMARKS[aliasMatch]) {
        return {
            matched: aliasMatch,
            ratePerAcre: KENYAN_WARD_BENCHMARKS[aliasMatch],
            areaKnown: true
        };
    }

    const directKey = Object.keys(KENYAN_WARD_BENCHMARKS).find(
        (key) => key.toLowerCase() === lower || lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)
    );
    if (directKey) {
        return {
            matched: directKey,
            ratePerAcre: KENYAN_WARD_BENCHMARKS[directKey],
            areaKnown: true
        };
    }

    return {
        matched: raw,
        ratePerAcre: 15000000,
        areaKnown: false
    };
};

const buildFallbackValuation = ({ sizeAcres, locationWard, askingPrice }) => {
    const size = Math.max(Number(sizeAcres) || 0.25, 0.01);
    const asking = Math.max(Number(askingPrice) || 0, 0);
    const { matched, ratePerAcre, areaKnown } = resolveBenchmarkLocation(locationWard);

    // Mild bulk-size elasticity (0.93 exponent mirrors log-linear diminishing marginal price)
    const predictedPrice = Math.max(Math.round(ratePerAcre * Math.pow(size, 0.93)), 250000);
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
        comparablesCount: areaKnown ? 3 : 0,
        trainingSource: 'benchmark_fallback',
        modelType: 'Baseline Benchmark Fallback',
        aiServiceOnline: false
    };
};

const getValuation = async ({ sizeAcres, locationWard, askingPrice }) => {
    const url = `${getAiServiceBaseUrl()}/predict`;
    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sizeAcres, locationWard, askingPrice }),
            signal: AbortSignal.timeout(5000)
        });

        if (!response.ok) {
            return buildFallbackValuation({ sizeAcres, locationWard, askingPrice });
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
            comparablesCount: aiData.comparablesCount,
            trainingSource: aiData.trainingSource,
            modelType: aiData.modelType || 'Log-Linear Ridge Regression',
            aiServiceOnline: true
        };
    } catch (_err) {
        return buildFallbackValuation({ sizeAcres, locationWard, askingPrice });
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
    getValuation,
    buildFallbackValuation,
    triggerRetrain
};
