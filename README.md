# LandGuard Kenya — Nationwide Digital Land Title Verification, Official Search & AI Valuation

> Kenya's nationwide digital land registry, **Form LRA 85** Official Search, 47-county / 1,450-ward geospatial parcel mapping, and AI fair-market valuation platform built for **Buyers**, **Sellers**, and **Chief Land Registrars**.

---

## Overview

Real estate transactions in Kenya frequently face **information asymmetry**, tampered paper deeds, out-of-county coordinate misregistrations, double allocations, and speculative overpricing. **LandGuard** replaces opaque paper due diligence with strict role-isolated digital workflows aligned with Kenya's **Land Registration Act (No. 3 of 2012)**—combining Chief Registrar deed certification, nationwide Kenyan IEBC ward-level parcel mapping, sequential county registry numbering, tamper-evident Chain of Custody logs, and machine-learning valuation anomaly detection.

---

## Core Capabilities & Role Workspaces

### 1. Nationwide 47-County & 1,450-Ward Geospatial Registry
- **Complete Administrative Coverage:** Covers all **47 Kenyan Counties**, **287 Sub-Counties/Constituencies**, and **1,450 official IEBC wards** with WGS84 GPS coordinates compiled in `server/data/kenyaWards.json` and `client/src/data/kenyaWards.json` (sourced from `open-admin-data/kenya-administrative-divisions`, **CC BY 4.0**).
- **Canonical Ward Normalization:** Automatic server-side normalization resolves incoming ward entries to consistent official Title Case spellings across all listings and registry actions.
- **WGS84 County Boundary Enforcement:** Rejects coordinates pinned outside a selected county's bounding box (identifying the actual detected county before registration or issuance).
- **Regional Parcel Photography:** Automatic regional & land-use Unsplash photography assignment (`resolveDefaultPropertyImage`) alongside custom photo uploads (up to 4 images per parcel).

### 2. Buyer Dashboard (`/buyer`)
- **Verified Seller Marketplace:** Displays strictly **Registrar-Verified** seller-listed parcels (`isListedForSale: true`) with region/county/sub-county/ward filters, acreage pricing, and an interactive **Kenya Parcel Map** (Leaflet + OpenStreetMap + Satellite toggle).
- **Interested Properties Shortlist:** Buyers can bookmark parcels into a personal shortlist (`GET / POST / DELETE /api/properties/saved`) with a dedicated filtered map view.
- **On-Demand Title Verification Lookup (`Verify Title Number`):** Look up any exact Title / Parcel Number (including `Pending` or `Rejected` submissions) to inspect verification status, rejection alerts, AI price variance, and Chain of Custody logs.
- **Certificate of Official Search (Form LRA 85):** Buyers view and print/download a distinct single-page A4 **Certificate of Official Search** (registry search stamp, masked proprietor National ID `KE-ID-•••••201`, encumbrance clearance, and SHA-256 integrity hash) while keeping the seller's transferable Title Deed protected.

### 3. Seller Portal (`/seller`)
- **Precision Ward & Parcel Submission:** Select **County → Sub-County / Constituency → Official Ward** to snap parcel coordinates automatically (or fine-tune on the Leaflet Kenya map), upload compressed parcel photos, and attach Title Deed scans (PDF or image up to 10MB).
- **Marketplace Visibility Toggle (`List / Unlist`):** Control whether verified seller-owned parcels appear publicly on the Buyer marketplace (`PATCH /api/properties/:id/listing-status`).
- **Transparent Resubmission & Ownership Transfers:** View categorized Registrar rejection reasons, revise particulars cleanly, print A4 **Certificates of Title** for owned parcels, and initiate verified transfers.

### 4. Chief Registrar Console (`/registrar`)
- **4-Step Sequential Title Registration Studio (`Issue Title Deed`):**
  1. **01 County Jurisdiction:** Select any of the 47 counties to calculate sequential county registry numbers automatically from the previous registered entry (`LR-043/HMB/00001`, Deed Plan `DP-043-2026-00001`, Certificate `LG-043-2026-00001`).
  2. **02 Standardized Location:** Pick **Sub-County / Constituency** and **Official Ward** with live WGS84 county bounding-box validation and Leaflet map preview.
  3. **03 Parcel Particulars & Photos:** Capture tenure (`Freehold` / `Leasehold`), land use, acreage, assessed value, and optional parcel images.
  4. **04 Proprietor & Official Seal:** Assign or enter the registered proprietor and mint a live Land Registration Act **Certificate of Title** sealed by **Chief Land Registrar Tony B. Okwaro** for single-page A4 PDF export.
- **Verification Queues & Mandatory Rejection Auditing:** Real-time Pending, Verified, and Rejected queues with telemetry, lazy-loaded Deed Viewer, and required categorized rejection explanations (minimum 15 characters).
- **Registrar Support Inbox:** Centralized inquiry desk (`New`, `Reviewed`, `Resolved`) with two-way official reply threading.

### 5. Authentication, Session Lock & Security
- **3-Attempt Account Lockout & Gmail SMTP Password Reset:** Accounts automatically lock after 3 consecutive failed password attempts (`423 Locked`) and unlock cleanly after completing an email reset link delivered via **Nodemailer** SMTP (`POST /api/auth/forgot-password` → `/reset-password`).
- **5-Minute Cross-Page Inactivity Lock (`SessionLockModal`):** Automatically warns logged-in users across all Buyer, Seller, and Registrar routes with a 60-second countdown before locking the session and displaying the inactivity lock screen on return.
- **Support Desk & Ticket Tracking (`/contact`, `/about`, `/help`):** Public and dashboard inquiries receive `LG-MSG-XXXX` ticket IDs with live Registrar reply tracking.

### 6. AI Fair-Market Valuation Microservice (`ai-service/`)
- **Log-Linear Ridge Regression (`scikit-learn`):** Trained on 47-county regional benchmarks and verified Kenyan comparables.
- Flags pricing variance anomalies (`Low` / `Moderate` / `High` risk), computes a composite **Trust Score (0–100)**, and triggers `/retrain` automatically upon Registrar verification.

---

## Document & Access Security Model

| Artifact / Endpoint | Chief Registrar | Owning Seller | Prospective Buyer |
|---|---|---|---|
| Raw Seller Deed Scan (`GET /api/properties/:id/deed`) | Full access | Own parcels only | Blocked (`403`) |
| Full **Certificate of Title** (`title_deed`) | Full access | Own parcels only | Upgraded to Official Search |
| **Certificate of Official Search** (`official_search`, masked ID) | — | — | Single-page A4 Extract |
| Marketplace Browse (`GET /api/properties/marketplace`) | All non-Draft statuses | Verified & Listed only | Verified & Listed only |
| Exact Lookup (`POST /api/properties/search`) | Any status | Verified/Pending/Rejected + own Drafts | Verified/Pending/Rejected |

---

## Tech Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS v4, React Router, Axios, Leaflet (`leaflet`), Lucide Icons
- **Backend API:** Node.js, Express 5, Mongoose (MongoDB Atlas), JWT + bcryptjs RBAC, Nodemailer (SMTP)
- **AI Microservice:** Python 3, Flask, scikit-learn, NumPy

---

## Repository Structure

```text
LandGuard/
├── ai-service/        # Python/Flask ML valuation microservice (Ridge Regression & 47-county benchmarks)
├── client/            # React 19 + Vite + Tailwind CSS v4 frontend, Leaflet map & 1,450-ward JSON
├── server/            # Node.js + Express 5 + Mongoose REST API, SMTP mailer, 1,450-ward JSON & tests
├── render.yaml        # Render blueprint for server & ai-service
└── package.json       # Root workspace helper scripts
```

---

## Local Setup

### 1. Environment Variables
Copy each `.env.example` template to `.env` and configure your values:
- `server/.env` (from `server/.env.example` — includes `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and `SMTP_USER` / `SMTP_PASS` Gmail App Password for password resets)
- `client/.env` (from `client/.env.example`)
- `ai-service/.env` (from `ai-service/.env.example`)

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
pip install -r ai-service/requirements.txt
```

### 3. Seed Sample Data
```bash
# Standard seed (upserts clean baseline records)
npm run seed

# Clean database reset (wipes legacy non-Registrar users, properties, and logs before re-seeding)
cd server && node seed.js --reset
```
Seeds baseline accounts (**Registrar:** `admin@landguard.com`, **Seller:** `grace.wanjiku@landguard.co.ke`, **Buyer:** `david.ochieng@landguard.co.ke`) alongside 10 standardized nationwide Kenyan parcels across Nairobi, Kiambu, Machakos, Mombasa, Kwale, Nakuru, Kisumu, and Homa Bay.

### 4. Run Services Locally
```bash
# Terminal 1: Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2: AI Valuation Microservice (http://localhost:5001)
python ai-service/app.py

# Terminal 3: React Frontend (http://localhost:5173)
npm run dev:client
```

---

## Testing & Verification
```bash
# Backend API, RBAC, 47-county / 1,450-ward validation, lockout & sequential numbering tests (17 tests)
npm --prefix server test

# AI Microservice unit tests (8 tests)
python -m unittest ai-service/test_app.py

# Frontend ESLint & Vite production build
npm run lint:client
npm run build:client
```

---

## Deployment Guide
1. **MongoDB Atlas:** Create a cluster and configure `MONGO_URI` pointing to the `LandGuard` database.
2. **Render (`server/` & `ai-service/`):** Deploy via `render.yaml` and configure `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `AI_SERVICE_SECRET`, and `SMTP_*` environment variables.
3. **Vercel (`client/`):** Import the repository with **Root Directory** set to `client` (uses `client/vercel.json` for SPA rewrites) and set `VITE_API_URL` to your backend API origin.
