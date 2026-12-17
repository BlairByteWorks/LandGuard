export const KENYA_CENTER = { lat: -0.0236, lng: 37.9062 };

export const KENYA_BOUNDS = [
    [-5.2, 33.5],
    [5.6, 42.3]
];

export const KENYA_LOCATION_COORDS = {
    Kilimani: { lat: -1.2896, lng: 36.7875, county: 'Nairobi' },
    Karen: { lat: -1.3192, lng: 36.7069, county: 'Nairobi' },
    Westlands: { lat: -1.2673, lng: 36.8114, county: 'Nairobi' },
    Runda: { lat: -1.2131, lng: 36.8124, county: 'Nairobi' },
    Kileleshwa: { lat: -1.2804, lng: 36.7798, county: 'Nairobi' },
    Lavington: { lat: -1.2775, lng: 36.7667, county: 'Nairobi' },
    'Mombasa Rd': { lat: -1.3358, lng: 36.8856, county: 'Nairobi' },
    Ruiru: { lat: -1.1489, lng: 36.9606, county: 'Kiambu' },
    Kiambu: { lat: -1.1714, lng: 36.8356, county: 'Kiambu' },
    Thika: { lat: -1.0332, lng: 37.0693, county: 'Kiambu' },
    Syokimau: { lat: -1.3578, lng: 36.9258, county: 'Machakos' },
    'Athi River': { lat: -1.4563, lng: 36.9783, county: 'Machakos' },
    Machakos: { lat: -1.5177, lng: 37.2634, county: 'Machakos' },
    Kitengela: { lat: -1.4744, lng: 36.9625, county: 'Kajiado' },
    Ngong: { lat: -1.3618, lng: 36.6565, county: 'Kajiado' },
    Rongai: { lat: -1.3944, lng: 36.7436, county: 'Kajiado' },
    Kajiado: { lat: -1.8524, lng: 36.7768, county: 'Kajiado' },
    Naivasha: { lat: -0.7172, lng: 36.431, county: 'Nakuru' },
    Nakuru: { lat: -0.3031, lng: 36.08, county: 'Nakuru' },
    Mombasa: { lat: -4.0435, lng: 39.6682, county: 'Mombasa' },
    Diani: { lat: -4.2798, lng: 39.5947, county: 'Kwale' },
    Malindi: { lat: -3.2192, lng: 40.1169, county: 'Kilifi' },
    Kilifi: { lat: -3.6305, lng: 39.8499, county: 'Kilifi' },
    Kisumu: { lat: -0.0917, lng: 34.768, county: 'Kisumu' },
    Eldoret: { lat: 0.5143, lng: 35.2698, county: 'Uasin Gishu' },
    Nanyuki: { lat: 0.0066, lng: 37.0723, county: 'Laikipia' },
    Nyeri: { lat: -0.4197, lng: 36.9476, county: 'Nyeri' },
    Meru: { lat: 0.0463, lng: 37.6559, county: 'Meru' },
    Narok: { lat: -1.0783, lng: 35.8601, county: 'Narok' },
    Kakamega: { lat: 0.2827, lng: 34.7519, county: 'Kakamega' },
    Kisii: { lat: -0.6817, lng: 34.7667, county: 'Kisii' },
    Nairobi: { lat: -1.2921, lng: 36.8219, county: 'Nairobi' }
};

const ALIAS_MAP = {
    'mombasa road': 'Mombasa Rd',
    'msa road': 'Mombasa Rd',
    'msa rd': 'Mombasa Rd',
    'ongata rongai': 'Rongai',
    'kilimani ward': 'Kilimani',
    'westlands ward': 'Westlands',
    'karen ward': 'Karen',
    'syokimau ward': 'Syokimau',
    'ruiru town': 'Ruiru'
};

export function resolveKenyaCoordinates(locationWard, county) {
    const rawWard = String(locationWard || '').trim();
    const rawCounty = String(county || '').trim();
    const lowerWard = rawWard.toLowerCase();

    if (ALIAS_MAP[lowerWard] && KENYA_LOCATION_COORDS[ALIAS_MAP[lowerWard]]) {
        return { ...KENYA_LOCATION_COORDS[ALIAS_MAP[lowerWard]], matched: true };
    }

    const directKey = Object.keys(KENYA_LOCATION_COORDS).find(
        (key) =>
            key.toLowerCase() === lowerWard ||
            (lowerWard && (lowerWard.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerWard)))
    );
    if (directKey) {
        return { ...KENYA_LOCATION_COORDS[directKey], matched: true };
    }

    if (rawCounty) {
        const lowerCounty = rawCounty.toLowerCase();
        const countyKey = Object.keys(KENYA_LOCATION_COORDS).find(
            (key) => key.toLowerCase() === lowerCounty
        );
        if (countyKey) {
            return { ...KENYA_LOCATION_COORDS[countyKey], matched: false };
        }
    }

    return { ...KENYA_LOCATION_COORDS.Nairobi, matched: false };
}

export function formatCoords(lat, lng) {
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return 'Kenya Pin';
    const latDir = nLat >= 0 ? 'N' : 'S';
    const lngDir = nLng >= 0 ? 'E' : 'W';
    return `${Math.abs(nLat).toFixed(4)}° ${latDir}, ${Math.abs(nLng).toFixed(4)}° ${lngDir}`;
}
