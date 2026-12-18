const KENYA_WARDS_BY_COUNTY = require('../data/kenyaWards.json');

const KENYA_CENTER = { lat: -0.0236, lng: 37.9062 };

const KENYA_BOUNDS = {
    minLat: -5.5,
    maxLat: 5.8,
    minLng: 33.0,
    maxLng: 42.5
};

const KENYA_REGIONS = [
    { id: 'All Kenya', label: 'All Kenya (47 Counties)', lat: -0.0236, lng: 37.9062, zoom: 6 },
    { id: 'Nairobi', label: 'Nairobi Metropolitan', lat: -1.2921, lng: 36.8219, zoom: 11 },
    { id: 'Coast', label: 'Coast Region', lat: -3.55, lng: 39.75, zoom: 8 },
    { id: 'Rift Valley', label: 'Rift Valley Region', lat: 0.25, lng: 35.85, zoom: 7 },
    { id: 'Central', label: 'Central Region', lat: -0.65, lng: 36.95, zoom: 8 },
    { id: 'Eastern', label: 'Eastern Region', lat: -0.6, lng: 37.95, zoom: 7 },
    { id: 'Nyanza', label: 'Nyanza Region', lat: -0.35, lng: 34.65, zoom: 9 },
    { id: 'Western', label: 'Western Region', lat: 0.35, lng: 34.6, zoom: 9 },
    { id: 'North Eastern', label: 'North Eastern Region', lat: 1.5, lng: 40.3, zoom: 7 }
];

const KENYA_COUNTIES = [
    { code: '001', abbr: 'MSA', name: 'Mombasa', region: 'Coast', capital: 'Mombasa CBD', lat: -4.0435, lng: 39.6682, bounds: { minLat: -4.19, maxLat: -3.88, minLng: 39.51, maxLng: 39.83 }, isUrbanDefault: true, benchmarkPerAcre: 38000000, wards: ['Nyali', 'Bamburi', 'Shanzu', 'Mombasa CBD', 'Likoni', 'Changamwe', 'Kisauni'] },
    { code: '002', abbr: 'KWL', name: 'Kwale', region: 'Coast', capital: 'Kwale', lat: -4.1737, lng: 39.4521, bounds: { minLat: -4.75, maxLat: -3.69, minLng: 38.74, maxLng: 39.70 }, isUrbanDefault: false, benchmarkPerAcre: 11000000, wards: ['Diani', 'Ukunda', 'Msambweni', 'Kwale'] },
    { code: '003', abbr: 'KLF', name: 'Kilifi', region: 'Coast', capital: 'Kilifi', lat: -3.6305, lng: 39.8499, bounds: { minLat: -4.03, maxLat: -2.73, minLng: 39.27, maxLng: 40.25 }, isUrbanDefault: false, benchmarkPerAcre: 12000000, wards: ['Kilifi', 'Malindi', 'Watamu', 'Mtwapa', 'Mariakani'] },
    { code: '004', abbr: 'TNR', name: 'Tana River', region: 'Coast', capital: 'Hola', lat: -1.4994, lng: 40.0309, bounds: { minLat: -2.75, maxLat: -0.27, minLng: 38.90, maxLng: 40.65 }, isUrbanDefault: false, benchmarkPerAcre: 950000, wards: ['Hola', 'Garsen', 'Bura'] },
    { code: '005', abbr: 'LMU', name: 'Lamu', region: 'Coast', capital: 'Lamu', lat: -2.2717, lng: 40.902, bounds: { minLat: -2.49, maxLat: -1.65, minLng: 40.33, maxLng: 41.45 }, isUrbanDefault: false, benchmarkPerAcre: 4200000, wards: ['Lamu', 'Shela', 'Mpeketoni'] },
    { code: '006', abbr: 'TTV', name: 'Taita-Taveta', region: 'Coast', capital: 'Voi', lat: -3.3961, lng: 38.5561, bounds: { minLat: -4.15, maxLat: -2.95, minLng: 37.55, maxLng: 39.25 }, isUrbanDefault: false, benchmarkPerAcre: 1800000, wards: ['Voi', 'Wundanyi', 'Taveta'] },
    { code: '007', abbr: 'GRS', name: 'Garissa', region: 'North Eastern', capital: 'Garissa', lat: -0.4532, lng: 39.646, bounds: { minLat: -2.05, maxLat: 0.87, minLng: 38.69, maxLng: 41.45 }, isUrbanDefault: true, benchmarkPerAcre: 2200000, wards: ['Garissa', 'Garissa Township'] },
    { code: '008', abbr: 'WJR', name: 'Wajir', region: 'North Eastern', capital: 'Wajir', lat: 1.7471, lng: 40.0573, bounds: { minLat: 0.45, maxLat: 3.49, minLng: 39.05, maxLng: 41.15 }, isUrbanDefault: false, benchmarkPerAcre: 1100000, wards: ['Wajir', 'Wajir East'] },
    { code: '009', abbr: 'MDR', name: 'Mandera', region: 'North Eastern', capital: 'Mandera', lat: 3.9366, lng: 41.867, bounds: { minLat: 2.35, maxLat: 4.30, minLng: 39.83, maxLng: 42.10 }, isUrbanDefault: false, benchmarkPerAcre: 1200000, wards: ['Mandera', 'Mandera East'] },
    { code: '010', abbr: 'MRS', name: 'Marsabit', region: 'Eastern', capital: 'Marsabit', lat: 2.3284, lng: 37.9899, bounds: { minLat: 1.25, maxLat: 4.55, minLng: 36.15, maxLng: 39.65 }, isUrbanDefault: false, benchmarkPerAcre: 1100000, wards: ['Marsabit', 'Moyale'] },
    { code: '011', abbr: 'ISL', name: 'Isiolo', region: 'Eastern', capital: 'Isiolo', lat: 0.3546, lng: 37.5822, bounds: { minLat: 0.15, maxLat: 1.63, minLng: 37.05, maxLng: 39.25 }, isUrbanDefault: false, benchmarkPerAcre: 1900000, wards: ['Isiolo', 'Bulapesa'] },
    { code: '012', abbr: 'MRU', name: 'Meru', region: 'Eastern', capital: 'Meru', lat: 0.0463, lng: 37.6559, bounds: { minLat: -0.26, maxLat: 0.59, minLng: 37.12, maxLng: 38.45 }, isUrbanDefault: true, benchmarkPerAcre: 4800000, wards: ['Meru', 'Makutano Meru', 'Timau', 'Maua'] },
    { code: '013', abbr: 'THN', name: 'Tharaka-Nithi', region: 'Eastern', capital: 'Chuka', lat: -0.3332, lng: 37.6459, bounds: { minLat: -0.55, maxLat: 0.08, minLng: 37.42, maxLng: 38.25 }, isUrbanDefault: false, benchmarkPerAcre: 2600000, wards: ['Chuka', 'Kathwana', 'Marimanti'] },
    { code: '014', abbr: 'EBU', name: 'Embu', region: 'Eastern', capital: 'Embu', lat: -0.5389, lng: 37.4596, bounds: { minLat: -0.90, maxLat: -0.24, minLng: 37.25, maxLng: 37.95 }, isUrbanDefault: true, benchmarkPerAcre: 4200000, wards: ['Embu', 'Dallas Embu', 'Runyenjes'] },
    { code: '015', abbr: 'KTU', name: 'Kitui', region: 'Eastern', capital: 'Kitui', lat: -1.367, lng: 38.0106, bounds: { minLat: -2.95, maxLat: -0.17, minLng: 37.55, maxLng: 39.15 }, isUrbanDefault: false, benchmarkPerAcre: 1600000, wards: ['Kitui', 'Mwingi', 'Mutomo'] },
    { code: '016', abbr: 'MKS', name: 'Machakos', region: 'Eastern', capital: 'Machakos', lat: -1.5177, lng: 37.2634, bounds: { minLat: -1.85, maxLat: -0.81, minLng: 36.85, maxLng: 37.84 }, isUrbanDefault: true, benchmarkPerAcre: 7500000, wards: ['Syokimau', 'Athi River', 'Machakos', 'Konza', 'Mlolongo', 'Kangundo'] },
    { code: '017', abbr: 'MKN', name: 'Makueni', region: 'Eastern', capital: 'Wote', lat: -1.7808, lng: 37.6288, bounds: { minLat: -3.05, maxLat: -1.45, minLng: 37.10, maxLng: 38.45 }, isUrbanDefault: false, benchmarkPerAcre: 2100000, wards: ['Wote', 'Makindu', 'Emali', 'Mtito Andei'] },
    { code: '018', abbr: 'NYD', name: 'Nyandarua', region: 'Central', capital: 'Ol Kalou', lat: -0.2643, lng: 36.3788, bounds: { minLat: -0.94, maxLat: 0.14, minLng: 36.15, maxLng: 36.85 }, isUrbanDefault: false, benchmarkPerAcre: 2800000, wards: ['Ol Kalou', 'Engineer', 'Ndunyu Njeru'] },
    { code: '019', abbr: 'NYR', name: 'Nyeri', region: 'Central', capital: 'Nyeri', lat: -0.4197, lng: 36.9476, bounds: { minLat: -0.69, maxLat: 0.01, minLng: 36.60, maxLng: 37.35 }, isUrbanDefault: true, benchmarkPerAcre: 5200000, wards: ['Nyeri', 'Karatina', 'Chaka', 'Othaya'] },
    { code: '020', abbr: 'KRG', name: 'Kirinyaga', region: 'Central', capital: 'Kerugoya', lat: -0.4989, lng: 37.2803, bounds: { minLat: -0.81, maxLat: -0.20, minLng: 37.05, maxLng: 37.55 }, isUrbanDefault: false, benchmarkPerAcre: 4500000, wards: ['Kerugoya', 'Sagana', 'Mwea', 'Kutus'] },
    { code: '021', abbr: 'MRG', name: "Murang'a", region: 'Central', capital: "Murang'a", lat: -0.721, lng: 37.1526, bounds: { minLat: -1.11, maxLat: -0.50, minLng: 36.70, maxLng: 37.45 }, isUrbanDefault: false, benchmarkPerAcre: 4800000, wards: ["Murang'a", 'Kenol', 'Makuyu', 'Kangema'] },
    { code: '022', abbr: 'KBU', name: 'Kiambu', region: 'Central', capital: 'Kiambu', lat: -1.1714, lng: 36.8356, bounds: { minLat: -1.35, maxLat: -0.78, minLng: 36.45, maxLng: 37.38 }, isUrbanDefault: true, benchmarkPerAcre: 14500000, wards: ['Ruiru', 'Kiambu', 'Thika', 'Juja', 'Kikuyu', 'Limuru', 'Tigoni', 'Ruaka'] },
    { code: '023', abbr: 'TRK', name: 'Turkana', region: 'Rift Valley', capital: 'Lodwar', lat: 3.1191, lng: 35.5973, bounds: { minLat: 1.42, maxLat: 5.40, minLng: 34.11, maxLng: 36.85 }, isUrbanDefault: false, benchmarkPerAcre: 1100000, wards: ['Lodwar', 'Kakuma', 'Lokichoggio'] },
    { code: '024', abbr: 'WPK', name: 'West Pokot', region: 'Rift Valley', capital: 'Kapenguria', lat: 1.2389, lng: 35.1119, bounds: { minLat: 1.00, maxLat: 2.48, minLng: 34.70, maxLng: 35.80 }, isUrbanDefault: false, benchmarkPerAcre: 1500000, wards: ['Kapenguria', 'Makutano West Pokot'] },
    { code: '025', abbr: 'SBR', name: 'Samburu', region: 'Rift Valley', capital: 'Maralal', lat: 1.0968, lng: 36.698, bounds: { minLat: 0.45, maxLat: 2.40, minLng: 36.20, maxLng: 37.90 }, isUrbanDefault: false, benchmarkPerAcre: 1300000, wards: ['Maralal', 'Archer Post'] },
    { code: '026', abbr: 'TNZ', name: 'Trans-Nzoia', region: 'Rift Valley', capital: 'Kitale', lat: 1.0157, lng: 35.0062, bounds: { minLat: 0.76, maxLat: 1.35, minLng: 34.65, maxLng: 35.40 }, isUrbanDefault: true, benchmarkPerAcre: 3600000, wards: ['Kitale', 'Kiminini', 'Endebess'] },
    { code: '027', abbr: 'UGS', name: 'Uasin Gishu', region: 'Rift Valley', capital: 'Eldoret', lat: 0.5143, lng: 35.2698, bounds: { minLat: 0.08, maxLat: 0.97, minLng: 34.86, maxLng: 35.65 }, isUrbanDefault: true, benchmarkPerAcre: 8500000, wards: ['Eldoret', 'Elgon View', 'Kapseret', 'Moiben', 'Langas'] },
    { code: '028', abbr: 'EGM', name: 'Elgeyo-Marakwet', region: 'Rift Valley', capital: 'Iten', lat: 0.6703, lng: 35.5081, bounds: { minLat: 0.13, maxLat: 1.29, minLng: 35.18, maxLng: 35.80 }, isUrbanDefault: false, benchmarkPerAcre: 2400000, wards: ['Iten', 'Kapsowar'] },
    { code: '029', abbr: 'NND', name: 'Nandi', region: 'Rift Valley', capital: 'Kapsabet', lat: 0.2039, lng: 35.105, bounds: { minLat: -0.11, maxLat: 0.60, minLng: 34.73, maxLng: 35.45 }, isUrbanDefault: false, benchmarkPerAcre: 3400000, wards: ['Kapsabet', 'Nandi Hills', 'Mosoriot'] },
    { code: '030', abbr: 'BRG', name: 'Baringo', region: 'Rift Valley', capital: 'Kabarnet', lat: 0.4919, lng: 35.743, bounds: { minLat: -0.17, maxLat: 1.49, minLng: 35.50, maxLng: 36.47 }, isUrbanDefault: false, benchmarkPerAcre: 1700000, wards: ['Kabarnet', 'Eldama Ravine', 'Marigat'] },
    { code: '031', abbr: 'LKP', name: 'Laikipia', region: 'Rift Valley', capital: 'Rumuruti', lat: 0.0066, lng: 37.0723, bounds: { minLat: -0.25, maxLat: 0.85, minLng: 36.20, maxLng: 37.40 }, isUrbanDefault: false, benchmarkPerAcre: 4500000, wards: ['Nanyuki', 'Rumuruti', 'Nyahururu'] },
    { code: '032', abbr: 'NKR', name: 'Nakuru', region: 'Rift Valley', capital: 'Nakuru', lat: -0.3031, lng: 36.08, bounds: { minLat: -1.09, maxLat: 0.19, minLng: 35.43, maxLng: 36.65 }, isUrbanDefault: true, benchmarkPerAcre: 7800000, wards: ['Nakuru', 'Milimani Nakuru', 'Naivasha', 'Gilgil', 'Njoro', 'Molo'] },
    { code: '033', abbr: 'NRK', name: 'Narok', region: 'Rift Valley', capital: 'Narok', lat: -1.0783, lng: 35.8601, bounds: { minLat: -2.05, maxLat: -0.45, minLng: 34.63, maxLng: 36.50 }, isUrbanDefault: false, benchmarkPerAcre: 2600000, wards: ['Narok', 'Kilgoris', 'Suswa'] },
    { code: '034', abbr: 'KJD', name: 'Kajiado', region: 'Rift Valley', capital: 'Kajiado', lat: -1.8524, lng: 36.7768, bounds: { minLat: -3.20, maxLat: -1.22, minLng: 36.05, maxLng: 37.85 }, isUrbanDefault: false, benchmarkPerAcre: 6500000, wards: ['Kitengela', 'Ngong', 'Rongai', 'Isinya', 'Kajiado', 'Kiserian', 'Namanga'] },
    { code: '035', abbr: 'KRC', name: 'Kericho', region: 'Rift Valley', capital: 'Kericho', lat: -0.3677, lng: 35.2831, bounds: { minLat: -0.71, maxLat: 0.04, minLng: 35.00, maxLng: 35.75 }, isUrbanDefault: true, benchmarkPerAcre: 4000000, wards: ['Kericho', 'Litein', 'Londiani'] },
    { code: '036', abbr: 'BMT', name: 'Bomet', region: 'Rift Valley', capital: 'Bomet', lat: -0.7813, lng: 35.3416, bounds: { minLat: -1.05, maxLat: -0.39, minLng: 35.00, maxLng: 35.65 }, isUrbanDefault: false, benchmarkPerAcre: 2800000, wards: ['Bomet', 'Sotik'] },
    { code: '037', abbr: 'KKM', name: 'Kakamega', region: 'Western', capital: 'Kakamega', lat: 0.2827, lng: 34.7519, bounds: { minLat: 0.05, maxLat: 0.95, minLng: 34.32, maxLng: 35.20 }, isUrbanDefault: true, benchmarkPerAcre: 3800000, wards: ['Kakamega', 'Mumias', 'Lurambi', 'Malava'] },
    { code: '038', abbr: 'VHG', name: 'Vihiga', region: 'Western', capital: 'Mbale', lat: 0.0807, lng: 34.722, bounds: { minLat: -0.09, maxLat: 0.25, minLng: 34.48, maxLng: 34.96 }, isUrbanDefault: false, benchmarkPerAcre: 3200000, wards: ['Mbale', 'Chavakali', 'Luanda'] },
    { code: '039', abbr: 'BGM', name: 'Bungoma', region: 'Western', capital: 'Bungoma', lat: 0.5635, lng: 34.5606, bounds: { minLat: 0.40, maxLat: 1.15, minLng: 34.33, maxLng: 35.11 }, isUrbanDefault: true, benchmarkPerAcre: 3200000, wards: ['Bungoma', 'Webuye', 'Kimilili'] },
    { code: '040', abbr: 'BSA', name: 'Busia', region: 'Western', capital: 'Busia', lat: 0.4608, lng: 34.1115, bounds: { minLat: -0.05, maxLat: 0.85, minLng: 33.89, maxLng: 34.48 }, isUrbanDefault: true, benchmarkPerAcre: 2800000, wards: ['Busia', 'Malaba', 'Nambale'] },
    { code: '041', abbr: 'SYA', name: 'Siaya', region: 'Nyanza', capital: 'Siaya', lat: 0.0612, lng: 34.2881, bounds: { minLat: -0.42, maxLat: 0.35, minLng: 33.96, maxLng: 34.61 }, isUrbanDefault: false, benchmarkPerAcre: 2300000, wards: ['Siaya', 'Bondo', 'Ugunja'] },
    { code: '042', abbr: 'KSM', name: 'Kisumu', region: 'Nyanza', capital: 'Kisumu', lat: -0.0917, lng: 34.768, bounds: { minLat: -0.46, maxLat: 0.12, minLng: 34.38, maxLng: 35.35 }, isUrbanDefault: true, benchmarkPerAcre: 12000000, wards: ['Kisumu', 'Milimani Kisumu', 'Riat Hills', 'Mamboleo', 'Ahero'] },
    { code: '043', abbr: 'HMB', name: 'Homa Bay', region: 'Nyanza', capital: 'Homa Bay', lat: -0.5273, lng: 34.4571, bounds: { minLat: -0.95, maxLat: -0.25, minLng: 33.94, maxLng: 35.03 }, isUrbanDefault: false, benchmarkPerAcre: 2500000, wards: ['Homa Bay', 'Mbita', 'Oyugis'] },
    { code: '044', abbr: 'MGR', name: 'Migori', region: 'Nyanza', capital: 'Migori', lat: -1.0634, lng: 34.4731, bounds: { minLat: -1.45, maxLat: -0.61, minLng: 33.98, maxLng: 34.80 }, isUrbanDefault: false, benchmarkPerAcre: 2400000, wards: ['Migori', 'Awendo', 'Rongo', 'Kehancha'] },
    { code: '045', abbr: 'KSI', name: 'Kisii', region: 'Nyanza', capital: 'Kisii', lat: -0.6817, lng: 34.7667, bounds: { minLat: -1.01, maxLat: -0.45, minLng: 34.55, maxLng: 35.05 }, isUrbanDefault: true, benchmarkPerAcre: 4500000, wards: ['Kisii', 'Suneka', 'Ogembo'] },
    { code: '046', abbr: 'NYM', name: 'Nyamira', region: 'Nyanza', capital: 'Nyamira', lat: -0.5633, lng: 34.9358, bounds: { minLat: -0.89, maxLat: -0.35, minLng: 34.75, maxLng: 35.15 }, isUrbanDefault: false, benchmarkPerAcre: 3400000, wards: ['Nyamira', 'Keroka'] },
    { code: '047', abbr: 'NBO', name: 'Nairobi', region: 'Nairobi', capital: 'Nairobi', lat: -1.2921, lng: 36.8219, bounds: { minLat: -1.46, maxLat: -1.10, minLng: 36.62, maxLng: 37.10 }, isUrbanDefault: true, benchmarkPerAcre: 40000000, wards: ['Kilimani', 'Karen', 'Westlands', 'Runda', 'Kileleshwa', 'Lavington', 'Mombasa Rd', 'South C', 'Langata', 'Kasarani'] }
];

const KENYA_LOCATION_COORDS = {
    // Nairobi Metro
    Kilimani: { lat: -1.2896, lng: 36.7875, county: 'Nairobi' },
    Karen: { lat: -1.3192, lng: 36.7069, county: 'Nairobi' },
    Westlands: { lat: -1.2673, lng: 36.8114, county: 'Nairobi' },
    Runda: { lat: -1.2131, lng: 36.8124, county: 'Nairobi' },
    Kileleshwa: { lat: -1.2804, lng: 36.7798, county: 'Nairobi' },
    Lavington: { lat: -1.2775, lng: 36.7667, county: 'Nairobi' },
    'Mombasa Rd': { lat: -1.3358, lng: 36.8856, county: 'Nairobi' },
    'South C': { lat: -1.3168, lng: 36.8322, county: 'Nairobi' },
    Langata: { lat: -1.3666, lng: 36.7429, county: 'Nairobi' },
    Kasarani: { lat: -1.221, lng: 36.8965, county: 'Nairobi' },
    Nairobi: { lat: -1.2921, lng: 36.8219, county: 'Nairobi' },

    // Central & Nairobi Commuter Belt
    Ruiru: { lat: -1.1489, lng: 36.9606, county: 'Kiambu' },
    Kiambu: { lat: -1.1714, lng: 36.8356, county: 'Kiambu' },
    Thika: { lat: -1.0332, lng: 37.0693, county: 'Kiambu' },
    Juja: { lat: -1.1025, lng: 37.0144, county: 'Kiambu' },
    Kikuyu: { lat: -1.2464, lng: 36.6629, county: 'Kiambu' },
    Limuru: { lat: -1.1136, lng: 36.6421, county: 'Kiambu' },
    Tigoni: { lat: -1.1325, lng: 36.6881, county: 'Kiambu' },
    Ruaka: { lat: -1.2041, lng: 36.7834, county: 'Kiambu' },
    Syokimau: { lat: -1.3578, lng: 36.9258, county: 'Machakos' },
    'Athi River': { lat: -1.4563, lng: 36.9783, county: 'Machakos' },
    Machakos: { lat: -1.5177, lng: 37.2634, county: 'Machakos' },
    Konza: { lat: -1.6908, lng: 37.1856, county: 'Machakos' },
    Mlolongo: { lat: -1.3919, lng: 36.9428, county: 'Machakos' },
    Kitengela: { lat: -1.4744, lng: 36.9625, county: 'Kajiado' },
    Ngong: { lat: -1.3618, lng: 36.6565, county: 'Kajiado' },
    Rongai: { lat: -1.3944, lng: 36.7436, county: 'Kajiado' },
    Isinya: { lat: -1.6761, lng: 36.8475, county: 'Kajiado' },
    Kiserian: { lat: -1.4258, lng: 36.6897, county: 'Kajiado' },
    Kajiado: { lat: -1.8524, lng: 36.7768, county: 'Kajiado' },

    // Coast Region
    Nyali: { lat: -4.0273, lng: 39.7115, county: 'Mombasa' },
    Bamburi: { lat: -3.9974, lng: 39.7279, county: 'Mombasa' },
    Shanzu: { lat: -3.9631, lng: 39.7495, county: 'Mombasa' },
    Likoni: { lat: -4.0846, lng: 39.6604, county: 'Mombasa' },
    Changamwe: { lat: -4.0258, lng: 39.6223, county: 'Mombasa' },
    'Mombasa CBD': { lat: -4.0435, lng: 39.6682, county: 'Mombasa' },
    Mombasa: { lat: -4.0435, lng: 39.6682, county: 'Mombasa' },
    Diani: { lat: -4.2798, lng: 39.5947, county: 'Kwale' },
    Ukunda: { lat: -4.2877, lng: 39.5665, county: 'Kwale' },
    Kwale: { lat: -4.1737, lng: 39.4521, county: 'Kwale' },
    Malindi: { lat: -3.2192, lng: 40.1169, county: 'Kilifi' },
    Watamu: { lat: -3.3526, lng: 40.0221, county: 'Kilifi' },
    Mtwapa: { lat: -3.9474, lng: 39.7429, county: 'Kilifi' },
    Kilifi: { lat: -3.6305, lng: 39.8499, county: 'Kilifi' },
    Lamu: { lat: -2.2717, lng: 40.902, county: 'Lamu' },
    Shela: { lat: -2.2974, lng: 40.9102, county: 'Lamu' },
    Voi: { lat: -3.3961, lng: 38.5561, county: 'Taita-Taveta' },
    Hola: { lat: -1.4994, lng: 40.0309, county: 'Tana River' },

    // Rift Valley & Mt Kenya West
    Nakuru: { lat: -0.3031, lng: 36.08, county: 'Nakuru' },
    'Milimani Nakuru': { lat: -0.2747, lng: 36.0772, county: 'Nakuru' },
    Naivasha: { lat: -0.7172, lng: 36.431, county: 'Nakuru' },
    Gilgil: { lat: -0.4936, lng: 36.3177, county: 'Nakuru' },
    Njoro: { lat: -0.331, lng: 35.9437, county: 'Nakuru' },
    Eldoret: { lat: 0.5143, lng: 35.2698, county: 'Uasin Gishu' },
    'Elgon View': { lat: 0.4947, lng: 35.2804, county: 'Uasin Gishu' },
    Kapseret: { lat: 0.4648, lng: 35.2286, county: 'Uasin Gishu' },
    Nanyuki: { lat: 0.0066, lng: 37.0723, county: 'Laikipia' },
    Rumuruti: { lat: 0.2725, lng: 36.5364, county: 'Laikipia' },
    Nyahururu: { lat: 0.0381, lng: 36.3634, county: 'Laikipia' },
    Narok: { lat: -1.0783, lng: 35.8601, county: 'Narok' },
    Kericho: { lat: -0.3677, lng: 35.2831, county: 'Kericho' },
    Bomet: { lat: -0.7813, lng: 35.3416, county: 'Bomet' },
    Kitale: { lat: 1.0157, lng: 35.0062, county: 'Trans-Nzoia' },
    Iten: { lat: 0.6703, lng: 35.5081, county: 'Elgeyo-Marakwet' },
    Kapsabet: { lat: 0.2039, lng: 35.105, county: 'Nandi' },
    Kabarnet: { lat: 0.4919, lng: 35.743, county: 'Baringo' },
    Maralal: { lat: 1.0968, lng: 36.698, county: 'Samburu' },
    Kapenguria: { lat: 1.2389, lng: 35.1119, county: 'West Pokot' },
    Lodwar: { lat: 3.1191, lng: 35.5973, county: 'Turkana' },

    // Central Highlands & Eastern
    Nyeri: { lat: -0.4197, lng: 36.9476, county: 'Nyeri' },
    Karatina: { lat: -0.4832, lng: 37.1274, county: 'Nyeri' },
    Kerugoya: { lat: -0.4989, lng: 37.2803, county: 'Kirinyaga' },
    Sagana: { lat: -0.6693, lng: 37.2067, county: 'Kirinyaga' },
    "Murang'a": { lat: -0.721, lng: 37.1526, county: "Murang'a" },
    Kenol: { lat: -0.9465, lng: 37.1243, county: "Murang'a" },
    'Ol Kalou': { lat: -0.2643, lng: 36.3788, county: 'Nyandarua' },
    Meru: { lat: 0.0463, lng: 37.6559, county: 'Meru' },
    Timau: { lat: 0.0875, lng: 37.2435, county: 'Meru' },
    Chuka: { lat: -0.3332, lng: 37.6459, county: 'Tharaka-Nithi' },
    Embu: { lat: -0.5389, lng: 37.4596, county: 'Embu' },
    Kitui: { lat: -1.367, lng: 38.0106, county: 'Kitui' },
    Wote: { lat: -1.7808, lng: 37.6288, county: 'Makueni' },
    Isiolo: { lat: 0.3546, lng: 37.5822, county: 'Isiolo' },
    Marsabit: { lat: 2.3284, lng: 37.9899, county: 'Marsabit' },

    // Nyanza, Western & North Eastern
    Kisumu: { lat: -0.0917, lng: 34.768, county: 'Kisumu' },
    'Milimani Kisumu': { lat: -0.1059, lng: 34.7544, county: 'Kisumu' },
    'Riat Hills': { lat: -0.0586, lng: 34.7495, county: 'Kisumu' },
    Mamboleo: { lat: -0.0628, lng: 34.7897, county: 'Kisumu' },
    Siaya: { lat: 0.0612, lng: 34.2881, county: 'Siaya' },
    'Homa Bay': { lat: -0.5273, lng: 34.4571, county: 'Homa Bay' },
    Migori: { lat: -1.0634, lng: 34.4731, county: 'Migori' },
    Kisii: { lat: -0.6817, lng: 34.7667, county: 'Kisii' },
    Nyamira: { lat: -0.5633, lng: 34.9358, county: 'Nyamira' },
    Kakamega: { lat: 0.2827, lng: 34.7519, county: 'Kakamega' },
    Mbale: { lat: 0.0807, lng: 34.722, county: 'Vihiga' },
    Bungoma: { lat: 0.5635, lng: 34.5606, county: 'Bungoma' },
    Busia: { lat: 0.4608, lng: 34.1115, county: 'Busia' },
    Garissa: { lat: -0.4532, lng: 39.646, county: 'Garissa' },
    Wajir: { lat: 1.7471, lng: 40.0573, county: 'Wajir' },
    Mandera: { lat: 3.9366, lng: 41.867, county: 'Mandera' }
};

for (const county of KENYA_COUNTIES) {
    if (!KENYA_LOCATION_COORDS[county.name]) {
        KENYA_LOCATION_COORDS[county.name] = {
            lat: county.lat,
            lng: county.lng,
            county: county.name
        };
    }
}

const ALIAS_MAP = {
    'mombasa road': 'Mombasa Rd',
    'msa road': 'Mombasa Rd',
    'msa rd': 'Mombasa Rd',
    'ongata rongai': 'Rongai',
    'kilimani ward': 'Kilimani',
    'westlands ward': 'Westlands',
    'karen ward': 'Karen',
    'syokimau ward': 'Syokimau',
    'ruiru town': 'Ruiru',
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

const getCountyByName = (countyName) => {
    const clean = String(countyName || '').trim().toLowerCase();
    if (!clean) return null;
    return KENYA_COUNTIES.find((c) => c.name.toLowerCase() === clean) || null;
};

const getCountiesByRegion = (region) => {
    const clean = String(region || '').trim();
    if (!clean || clean === 'All Kenya') return KENYA_COUNTIES;
    return KENYA_COUNTIES.filter((c) => c.region.toLowerCase() === clean.toLowerCase());
};

const getWardEntriesForCounty = (countyName) => {
    const found = getCountyByName(countyName);
    if (!found) return [];
    const list = KENYA_WARDS_BY_COUNTY[found.code] || [];
    return list.map((item) => ({
        name: item.w,
        subCounty: item.s,
        lat: item.lat,
        lng: item.lng
    }));
};

const getSubCountiesForCounty = (countyName) => {
    const entries = getWardEntriesForCounty(countyName);
    return Array.from(new Set(entries.map((entry) => entry.subCounty).filter(Boolean))).sort();
};

const getWardsForCounty = (countyName) => {
    const found = getCountyByName(countyName);
    if (!found) return Object.keys(KENYA_LOCATION_COORDS);
    const officialNames = getWardEntriesForCounty(found.name).map((e) => e.name);
    const legacyNames = Array.isArray(found.wards) ? found.wards : [];
    return Array.from(new Set([...officialNames, ...legacyNames]));
};

const getAllOfficialWardsCount = () => (
    Object.values(KENYA_WARDS_BY_COUNTY).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0)
);

const normalizeWardName = (locationWard, county) => {
    const cleaned = String(locationWard || '').trim().replace(/\s+/g, ' ');
    if (!cleaned) return '';
    const lower = cleaned.toLowerCase();

    const matchedCounty = getCountyByName(county);
    if (matchedCounty) {
        const official = getWardEntriesForCounty(matchedCounty.name).find(
            (entry) => entry.name.toLowerCase() === lower
        );
        if (official) return official.name;
    }

    if (ALIAS_MAP[lower] && KENYA_LOCATION_COORDS[ALIAS_MAP[lower]]) {
        return ALIAS_MAP[lower];
    }

    const exactCurated = Object.keys(KENYA_LOCATION_COORDS).find((k) => k.toLowerCase() === lower);
    if (exactCurated) return exactCurated;

    return lower
        .replace(/(^|[\s\-/(])([a-z])/g, (_, sep, ch) => `${sep}${ch.toUpperCase()}`)
        .replace(/\bCbd\b/g, 'CBD');
};

const findOfficialWardEntry = (wardEntries, lowerWard) => {
    const exact = wardEntries.find((entry) => entry.name.toLowerCase() === lowerWard);
    if (exact) return exact;
    return wardEntries.find(
        (entry) => entry.name.toLowerCase().includes(lowerWard) || lowerWard.includes(entry.name.toLowerCase())
    ) || null;
};

const isWithinKenyaBounds = (lat, lng) => {
    const nLat = Number(lat);
    const nLng = Number(lng);
    if (!Number.isFinite(nLat) || !Number.isFinite(nLng)) return false;
    return (
        nLat >= KENYA_BOUNDS.minLat &&
        nLat <= KENYA_BOUNDS.maxLat &&
        nLng >= KENYA_BOUNDS.minLng &&
        nLng <= KENYA_BOUNDS.maxLng
    );
};

const resolveKenyaCoordinates = (locationWard, county) => {
    const rawWard = String(locationWard || '').trim();
    const rawCounty = String(county || '').trim();
    const lowerWard = rawWard.toLowerCase();
    const matchedCounty = getCountyByName(rawCounty);

    // Priority 1: Resolve inside the explicitly selected county (official 1,450 wards first)
    if (matchedCounty && lowerWard) {
        const countyWards = getWardEntriesForCounty(matchedCounty.name);
        const officialMatch = findOfficialWardEntry(countyWards, lowerWard);
        if (officialMatch) {
            return {
                lat: officialMatch.lat,
                lng: officialMatch.lng,
                county: matchedCounty.name,
                subCounty: officialMatch.subCounty,
                matched: true
            };
        }

        if (ALIAS_MAP[lowerWard] && KENYA_LOCATION_COORDS[ALIAS_MAP[lowerWard]]) {
            const aliasEntry = KENYA_LOCATION_COORDS[ALIAS_MAP[lowerWard]];
            if (aliasEntry.county.toLowerCase() === matchedCounty.name.toLowerCase()) {
                return { lat: aliasEntry.lat, lng: aliasEntry.lng, county: aliasEntry.county, matched: true };
            }
        }

        const exactInCounty = Object.keys(KENYA_LOCATION_COORDS).find((key) => {
            const entry = KENYA_LOCATION_COORDS[key];
            return entry.county.toLowerCase() === matchedCounty.name.toLowerCase() && key.toLowerCase() === lowerWard;
        });
        if (exactInCounty) {
            const entry = KENYA_LOCATION_COORDS[exactInCounty];
            return { lat: entry.lat, lng: entry.lng, county: entry.county, matched: true };
        }

        const partialInCounty = Object.keys(KENYA_LOCATION_COORDS).find((key) => {
            const entry = KENYA_LOCATION_COORDS[key];
            return (
                entry.county.toLowerCase() === matchedCounty.name.toLowerCase() &&
                (lowerWard.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerWard))
            );
        });
        if (partialInCounty) {
            const entry = KENYA_LOCATION_COORDS[partialInCounty];
            return { lat: entry.lat, lng: entry.lng, county: entry.county, matched: true };
        }

        // Stay inside the chosen county rather than jumping across Kenya
        return {
            lat: matchedCounty.lat,
            lng: matchedCounty.lng,
            county: matchedCounty.name,
            matched: false
        };
    }

    // Priority 2: County omitted — resolve across curated famous wards, then all 1,450 official wards
    if (lowerWard && ALIAS_MAP[lowerWard] && KENYA_LOCATION_COORDS[ALIAS_MAP[lowerWard]]) {
        const entry = KENYA_LOCATION_COORDS[ALIAS_MAP[lowerWard]];
        return { lat: entry.lat, lng: entry.lng, county: entry.county, matched: true };
    }

    if (lowerWard) {
        const exactKey = Object.keys(KENYA_LOCATION_COORDS).find((key) => key.toLowerCase() === lowerWard);
        if (exactKey) {
            const entry = KENYA_LOCATION_COORDS[exactKey];
            return { lat: entry.lat, lng: entry.lng, county: entry.county, matched: true };
        }

        const partialKey = Object.keys(KENYA_LOCATION_COORDS).find(
            (key) => lowerWard.includes(key.toLowerCase()) || key.toLowerCase().includes(lowerWard)
        );
        if (partialKey) {
            const entry = KENYA_LOCATION_COORDS[partialKey];
            return { lat: entry.lat, lng: entry.lng, county: entry.county, matched: true };
        }

        for (const c of KENYA_COUNTIES) {
            const official = findOfficialWardEntry(getWardEntriesForCounty(c.name), lowerWard);
            if (official) {
                return {
                    lat: official.lat,
                    lng: official.lng,
                    county: c.name,
                    subCounty: official.subCounty,
                    matched: true
                };
            }
        }
    }

    if (matchedCounty) {
        return {
            lat: matchedCounty.lat,
            lng: matchedCounty.lng,
            county: matchedCounty.name,
            matched: false
        };
    }

    return {
        lat: KENYA_CENTER.lat,
        lng: KENYA_CENTER.lng,
        county: rawCounty || 'Nairobi',
        matched: false
    };
};

const UNSPLASH_PROPERTY_IMAGES = {
    residential: [
        'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1613977257592-4871e5fcd7c4?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1494526585095-c41746248156?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1560448204-603b3fc33ddc?auto=format&fit=crop&w=1200&q=80'
    ],
    commercial: [
        'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1554469384-e58fac16e23a?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1514565131-fce0801e5785?auto=format&fit=crop&w=1200&q=80'
    ],
    agricultural: [
        'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1500595046743-cd271d694d30?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=80'
    ],
    coastal: [
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80'
    ]
};

const hashSeed = (input) => {
    const str = String(input || 'LG');
    let hash = 0;
    for (let i = 0; i < str.length; i += 1) {
        hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return hash;
};

const resolveDefaultPropertyImage = ({ titleNumber = '', locationWard = '', county = '', landUse = '' } = {}) => {
    const ward = String(locationWard || '').trim().toLowerCase();
    const resolvedCounty = String(county || '').trim() || resolveKenyaCoordinates(locationWard, county).county;
    const countyInfo = getCountyByName(resolvedCounty);
    const region = countyInfo?.region || '';
    const use = String(landUse || '').trim();
    const seed = hashSeed(`${titleNumber}|${locationWard}|${resolvedCounty}`);

    const isCoastalWard =
        /(nyali|diani|kilifi|malindi|watamu|lamu|bamburi|shanzu|ukunda|mtwapa|likoni)/.test(ward) ||
        (ward.includes('mombasa') && !ward.includes('rd') && !ward.includes('road'));

    if (region === 'Coast' || isCoastalWard) {
        const pool = UNSPLASH_PROPERTY_IMAGES.coastal;
        return pool[seed % pool.length];
    }

    if (use === 'Commercial' || /(westlands|mombasa rd|mombasa road|cbd)/.test(ward)) {
        const pool = UNSPLASH_PROPERTY_IMAGES.commercial;
        return pool[seed % pool.length];
    }

    if (use === 'Agricultural') {
        const pool = UNSPLASH_PROPERTY_IMAGES.agricultural;
        return pool[seed % pool.length];
    }

    if (
        use === 'Mixed-Use' ||
        /(naivasha|nanyuki|athi river|kitengela|syokimau|ruiru|ngong|konza|nakuru|kericho|meru|narok|kisumu|riat)/.test(ward)
    ) {
        const pool = use === 'Mixed-Use'
            ? [...UNSPLASH_PROPERTY_IMAGES.agricultural, ...UNSPLASH_PROPERTY_IMAGES.residential]
            : UNSPLASH_PROPERTY_IMAGES.agricultural;
        return pool[seed % pool.length];
    }

    const pool = UNSPLASH_PROPERTY_IMAGES.residential;
    return pool[seed % pool.length];
};

const formatCountyBounds = (bounds) => {
    if (!bounds) return '';
    return `Lat ${bounds.minLat.toFixed(2)}° to ${bounds.maxLat.toFixed(2)}°, Lng ${bounds.minLng.toFixed(2)}° to ${bounds.maxLng.toFixed(2)}°`;
};

const detectCountyForCoordinates = (lat, lng, excludeCountyName = '') => {
    const excludeLower = String(excludeCountyName || '').trim().toLowerCase();
    const candidates = KENYA_COUNTIES.filter((c) => {
        if (excludeLower && c.name.toLowerCase() === excludeLower) return false;
        const b = c.bounds;
        return b && lat >= b.minLat && lat <= b.maxLat && lng >= b.minLng && lng <= b.maxLng;
    });

    const pool = candidates.length > 0
        ? candidates
        : KENYA_COUNTIES.filter((c) => !excludeLower || c.name.toLowerCase() !== excludeLower);

    let closest = null;
    let bestDistSq = Infinity;
    for (const c of pool) {
        const dLat = lat - c.lat;
        const dLng = lng - c.lng;
        const distSq = dLat * dLat + dLng * dLng;
        if (distSq < bestDistSq) {
            bestDistSq = distSq;
            closest = c;
        }
    }
    return closest ? closest.name : 'another Kenyan county';
};

const validateCoordinatesForCounty = (lat, lng, countyName) => {
    const nLat = Number(lat);
    const nLng = Number(lng);
    const countyInfo = getCountyByName(countyName);

    if (!Number.isFinite(nLat) || !Number.isFinite(nLng) || !isWithinKenyaBounds(nLat, nLng)) {
        return {
            valid: false,
            expectedCounty: countyInfo?.name || String(countyName || ''),
            expectedCode: countyInfo?.code || '',
            detectedCounty: 'Outside Kenya',
            bounds: countyInfo?.bounds || null,
            message: 'Coordinates must be valid WGS84 latitude/longitude values inside Kenya (Lat -5.50° to 5.80°, Lng 33.00° to 42.50°).'
        };
    }

    if (!countyInfo || !countyInfo.bounds) {
        return {
            valid: false,
            expectedCounty: String(countyName || ''),
            expectedCode: '',
            detectedCounty: '',
            bounds: null,
            message: `Unrecognized Kenyan county "${countyName}". Please select one of the 47 counties.`
        };
    }

    const b = countyInfo.bounds;
    const inside = nLat >= b.minLat && nLat <= b.maxLat && nLng >= b.minLng && nLng <= b.maxLng;
    if (!inside) {
        const detectedCounty = detectCountyForCoordinates(nLat, nLng, countyInfo.name);
        return {
            valid: false,
            expectedCounty: countyInfo.name,
            expectedCode: countyInfo.code,
            detectedCounty,
            bounds: b,
            message: `Coordinates (${nLat.toFixed(4)}°, ${nLng.toFixed(4)}°) fall within ${detectedCounty} rather than ${countyInfo.name} County (Code ${countyInfo.code}). Select ${detectedCounty} or pin within ${formatCountyBounds(b)}.`
        };
    }

    return {
        valid: true,
        expectedCounty: countyInfo.name,
        expectedCode: countyInfo.code,
        detectedCounty: countyInfo.name,
        bounds: b,
        lat: Number(nLat.toFixed(6)),
        lng: Number(nLng.toFixed(6)),
        message: ''
    };
};

const sanitizePropertyImages = (images) => {
    if (!Array.isArray(images)) return [];
    const allowedPrefixes = ['/properties/', 'data:image/', 'https://', 'http://'];
    return images
        .filter((item) => typeof item === 'string' && allowedPrefixes.some((p) => item.trim().startsWith(p)))
        .map((item) => item.trim())
        .slice(0, 4);
};

module.exports = {
    KENYA_CENTER,
    KENYA_BOUNDS,
    KENYA_REGIONS,
    KENYA_COUNTIES,
    KENYA_LOCATION_COORDS,
    KENYA_WARDS_BY_COUNTY,
    UNSPLASH_PROPERTY_IMAGES,
    getCountyByName,
    getCountiesByRegion,
    getWardEntriesForCounty,
    getSubCountiesForCounty,
    getWardsForCounty,
    getAllOfficialWardsCount,
    normalizeWardName,
    isWithinKenyaBounds,
    validateCoordinatesForCounty,
    formatCountyBounds,
    resolveKenyaCoordinates,
    resolveDefaultPropertyImage,
    sanitizePropertyImages
};
