const crypto = require('crypto');

const escapeXml = (val) => String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

const generateCertificateNumber = () => {
    const year = new Date().getFullYear();
    const hex = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `LG-CERT-${year}-${hex}`;
};

const computeFingerprint = (inputString) => {
    return crypto
        .createHash('sha256')
        .update(String(inputString || ''))
        .digest('hex')
        .toUpperCase();
};

const buildOfficialDeedSvg = (data) => {
    const {
        titleNumber = 'LR-00000/NBO',
        certificateNumber = generateCertificateNumber(),
        county = 'Nairobi',
        countyCode = '',
        registrySequence = null,
        locationWard = 'Kilimani',
        tenureType = 'Freehold',
        leaseTermYears = null,
        landUse = 'Residential',
        sizeAcres = 0.5,
        listingPrice = 0,
        deedPlanNumber = 'DP-2026-001',
        ownerName = 'Registered Proprietor',
        ownerIdNumber = 'N/A',
        encumbrances = 'NIL — No registered encumbrances',
        registrarName = 'Chief Land Registrar',
        issuedAt = new Date(),
        deedFingerprint = '',
        coordinates = null
    } = data || {};

    const numericAcres = Number(sizeAcres) || 0;
    const hectares = (numericAcres * 0.404686).toFixed(4);
    const tenureLabel = tenureType === 'Leasehold' && leaseTermYears
        ? `Leasehold (${leaseTermYears} Years)`
        : tenureType || 'Freehold';
    const formattedDate = new Date(issuedAt).toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    const shortDate = new Date(issuedAt).toLocaleDateString('en-KE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
    const fullFingerprint = deedFingerprint || computeFingerprint(`${titleNumber}|${certificateNumber}|${ownerName}`);
    const formattedValue = `Ksh ${Number(listingPrice || 0).toLocaleString()}`;
    const coordsLabel = coordinates && Number.isFinite(Number(coordinates.lat)) && Number.isFinite(Number(coordinates.lng))
        ? `${Number(coordinates.lat).toFixed(4)}, ${Number(coordinates.lng).toFixed(4)}`
        : 'Ward Centroid';

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="940" height="720" viewBox="0 0 940 720" fill="none">
  <title>Certificate of Title — ${escapeXml(titleNumber)}</title>
  <rect width="940" height="720" fill="#FCF9F2" />
  <rect x="16" y="16" width="908" height="688" stroke="#002147" stroke-width="6" />
  <rect x="28" y="28" width="884" height="664" stroke="#D69500" stroke-width="2" />
  <rect x="34" y="34" width="872" height="652" stroke="#002147" stroke-opacity="0.25" stroke-width="1" />

  <!-- Top Metadata Bar -->
  <text x="56" y="64" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" letter-spacing="1.6" fill="#6E6248">${escapeXml(
      `${countyCode ? `COUNTY CODE ${countyCode} • ` : ''}${registrySequence ? `ENTRY #${String(registrySequence).padStart(5, '0')} • ` : ''}REGISTERED: ${shortDate.toUpperCase()}`
  )}</text>
  <rect x="664" y="45" width="220" height="28" rx="4" fill="#002147" />
  <text x="774" y="63" text-anchor="middle" font-family="monospace" font-size="12" font-weight="bold" fill="#F0A800">${escapeXml(certificateNumber)}</text>
  <line x1="56" y1="84" x2="884" y2="84" stroke="#E2D9C5" stroke-width="1.2" />

  <!-- Centered Sovereign Header -->
  <text x="470" y="116" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-weight="bold" letter-spacing="4" fill="#002147">REPUBLIC OF KENYA</text>
  <text x="470" y="135" text-anchor="middle" font-family="Arial, sans-serif" font-size="10.5" font-weight="bold" letter-spacing="2" fill="#8D7F5E">THE LAND REGISTRATION ACT (NO. 3 OF 2012)</text>
  <text x="470" y="170" text-anchor="middle" font-family="Georgia, serif" font-size="30" font-weight="bold" fill="#002147">CERTIFICATE OF TITLE</text>
  <line x1="340" y1="184" x2="600" y2="184" stroke="#D69500" stroke-width="1.6" />
  <line x1="56" y1="202" x2="884" y2="202" stroke="#002147" stroke-width="2" />

  <!-- Part A: Property Section -->
  <rect x="56" y="218" width="828" height="28" fill="#002147" />
  <text x="70" y="236" font-family="Arial, sans-serif" font-size="11" font-weight="bold" letter-spacing="1.8" fill="#FFFFFF">PART A — PROPERTY SECTION (DESCRIPTION OF LAND)</text>
  <rect x="56" y="246" width="828" height="148" fill="#FFFFFF" stroke="#002147" stroke-opacity="0.3" stroke-width="1" />

  <text x="70" y="268" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">TITLE / PARCEL NO</text>
  <text x="70" y="286" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#002147">${escapeXml(titleNumber)}</text>
  <text x="350" y="268" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">COUNTY REGISTRY</text>
  <text x="350" y="286" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#002147">${escapeXml(county)}</text>
  <text x="630" y="268" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">SECTION / WARD</text>
  <text x="630" y="286" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#002147">${escapeXml(locationWard)}</text>
  <line x1="56" y1="298" x2="884" y2="298" stroke="#E2D9C5" stroke-width="1" />

  <text x="70" y="318" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">TENURE</text>
  <text x="70" y="336" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#002147">${escapeXml(tenureLabel)}</text>
  <text x="350" y="318" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">LAND USE</text>
  <text x="350" y="336" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#002147">${escapeXml(landUse)}</text>
  <text x="630" y="318" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">DEED PLAN REF</text>
  <text x="630" y="336" font-family="monospace" font-size="12.5" font-weight="bold" fill="#002147">${escapeXml(deedPlanNumber || 'N/A')}</text>
  <line x1="56" y1="348" x2="884" y2="348" stroke="#E2D9C5" stroke-width="1" />

  <text x="70" y="368" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">APPROXIMATE AREA</text>
  <text x="70" y="385" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#002147">${escapeXml(numericAcres)} Acres (${escapeXml(hectares)} Ha)</text>
  <text x="350" y="368" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">ASSESSED VALUE</text>
  <text x="350" y="385" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#002147">${escapeXml(formattedValue)}</text>
  <text x="630" y="368" font-family="Arial, sans-serif" font-size="10" font-weight="bold" fill="#8D7F5E">SURVEY GPS PIN</text>
  <text x="630" y="385" font-family="monospace" font-size="12" font-weight="bold" fill="#002147">${escapeXml(coordsLabel)}</text>

  <!-- Part B: Proprietorship Section -->
  <rect x="56" y="410" width="828" height="28" fill="#002147" />
  <text x="70" y="428" font-family="Arial, sans-serif" font-size="11" font-weight="bold" letter-spacing="1.8" fill="#FFFFFF">PART B — PROPRIETORSHIP SECTION</text>
  <rect x="56" y="438" width="828" height="44" fill="#FFFFFF" stroke="#002147" stroke-opacity="0.3" stroke-width="1" />
  <text x="70" y="465" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#002147">${escapeXml(ownerName)}</text>
  <text x="450" y="465" font-family="monospace" font-size="12" font-weight="bold" fill="#6E6248">ID / REF: ${escapeXml(ownerIdNumber || 'Registry Verified')}</text>
  <text x="868" y="465" text-anchor="end" font-family="Arial, sans-serif" font-size="12" font-weight="bold" fill="#15803D">Active Proprietor</text>

  <!-- Part C: Encumbrances Section -->
  <rect x="56" y="496" width="828" height="28" fill="#002147" />
  <text x="70" y="514" font-family="Arial, sans-serif" font-size="11" font-weight="bold" letter-spacing="1.8" fill="#FFFFFF">PART C — ENCUMBRANCES &amp; SPECIAL CONDITIONS</text>
  <rect x="56" y="524" width="828" height="40" fill="#FFFFFF" stroke="#002147" stroke-opacity="0.3" stroke-width="1" />
  <text x="70" y="549" font-family="Arial, sans-serif" font-size="12.5" font-weight="bold" fill="#166534">${escapeXml(encumbrances)}</text>

  <!-- Attestation & Official Upright Circular Seal -->
  <text x="56" y="595" font-family="Georgia, serif" font-size="12.5" font-style="italic" fill="#3F3A2E">GIVEN under my hand and the Official Seal of the Chief Land Registrar on ${escapeXml(formattedDate)}.</text>
  <path d="M58 632 C72 612, 82 612, 78 628 C76 636, 94 616, 106 622 C113 626, 116 631, 128 624 C140 617, 144 610, 149 626 C153 636, 168 620, 184 625" stroke="#002147" stroke-width="2" stroke-linecap="round" />
  <line x1="56" y1="640" x2="320" y2="640" stroke="#002147" stroke-opacity="0.5" stroke-width="1" />
  <text x="56" y="657" font-family="Arial, sans-serif" font-size="13" font-weight="bold" fill="#002147">${escapeXml(registrarName)}</text>
  <text x="56" y="674" font-family="monospace" font-size="9.5" fill="#8D7F5E">SHA-256: ${escapeXml(fullFingerprint)}</text>

  <!-- Upright Official Circular Seal -->
  <g transform="translate(805, 622)">
    <defs>
      <path id="srv_top" d="M -54,0 A 54,54 0 1,1 54,0" />
      <path id="srv_bot" d="M -60,0 A 60,60 0 0,0 60,0" />
    </defs>
    <circle cx="0" cy="0" r="65" fill="#FCF9F2" stroke="#002147" stroke-width="2.8" />
    <circle cx="0" cy="0" r="61" fill="none" stroke="#F0A800" stroke-width="1.3" stroke-dasharray="2.5 2" />
    <circle cx="0" cy="0" r="41" fill="#FFFFFF" stroke="#002147" stroke-width="1.4" />
    <text font-size="6.7" font-weight="bold" letter-spacing="1.3" fill="#002147" font-family="Arial, sans-serif">
      <textPath href="#srv_top" startOffset="50%" text-anchor="middle">CHIEF LAND REGISTRAR • KENYA</textPath>
    </text>
    <text font-size="6.7" font-weight="bold" letter-spacing="1.4" fill="#B47800" font-family="Arial, sans-serif">
      <textPath href="#srv_bot" startOffset="50%" text-anchor="middle">OFFICIAL DIGITAL SEAL</textPath>
    </text>
    <g transform="translate(-22, -22) scale(0.6875)">
      <mask id="seal_m" maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
        <path d="M32 4 A28 28 0 1 1 31.99 4 Z" fill="white" />
        <g transform="translate(0 -3)">
          <path d="M0 23.7 L64 17.3" stroke="black" stroke-width="2.5" fill="none" />
          <path d="M28.45 0 L31.05 21.5" stroke="black" stroke-width="2.5" fill="none" />
          <path d="M25 64 L64 25" stroke="black" stroke-width="2.5" fill="none" />
          <polygon points="20.12,35.88 27,42.76 42.88,26.88 48.54,25.46 47.12,31.12 27,51.24 15.88,40.12" fill="black" stroke="black" stroke-width="5" stroke-linejoin="miter" />
        </g>
      </mask>
      <rect width="64" height="64" fill="#002147" mask="url(#seal_m)" />
      <polygon points="20.12,35.88 27,42.76 42.88,26.88 48.54,25.46 47.12,31.12 27,51.24 15.88,40.12" fill="#F0A800" transform="translate(0 -3)" />
    </g>
  </g>
</svg>`;

    return `data:image/svg+xml;base64,${Buffer.from(svg, 'utf-8').toString('base64')}`;
};

module.exports = {
    generateCertificateNumber,
    computeFingerprint,
    buildOfficialDeedSvg
};
