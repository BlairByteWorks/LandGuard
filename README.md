# LandGuard Kenya — Digital Land Title Verification, Official Search & AI Valuation

> Kenya's digital land verification, Form LRA 85 Official Search, geospatial parcel mapping, and AI fair-market valuation platform built for **Buyers**, **Sellers**, and **Chief Land Registrars**.

---

## Overview

Real estate transactions in Kenya frequently suffer from **information asymmetry**, tampered paper deeds, double allocations, and speculative overpricing. **LandGuard** replaces opaque paper due diligence with strict role-isolated digital workflows under Kenya's **Land Registration Act (No. 3 of 2012)** structure—combining Chief Registrar deed certification, interactive Kenyan parcel mapping, tamper-evident Chain of Custody logs, and machine-learning valuation anomaly detection.

---

## Core Capabilities & Role Workspaces

### 1. Buyer Dashboard (`/buyer`)
- **Verified-Only Browse Directory:** Displays strictly **Registrar-Verified** seller listings alongside parcel photography, acreage pricing, and an interactive **Kenya Parcel Map** (Leaflet + OpenStreetMap).
- **My Interested Properties Shortlist:** Buyers can bookmark verified or researched parcels into a personal shortlist tab (`GET / POST /api/properties/saved`) with a dedicated filtered map to compare options side by side.
- **On-Demand Title Verification Lookup (`Verify Title Number`):** Look up *any* exact Title / Parcel Number (including `Pending` or `Rejected` submissions) to inspect Registrar verification status, rejection warnings, AI price variance, and Chain of Custody history.
- **Certificate of Official Search (Form LRA 85):** Buyers view and download a distinct single-page A4 **Certificate of Official Search** (with rectangular registry verification stamp, masked proprietor National ID `KE-ID-•••••022`, encumbrance status, and SHA-256 digest) rather than the Seller's transferable Title Deed.

### 2. Seller Portal (`/seller`)
- **Structured Parcel & Deed Submission:** Create drafts or live listings with parcel particulars, county/ward coordinates pinned on the Kenya map, compressed property photos, and Title Deed scans (PDF or image up to 10MB).
- **Transparent Resubmission Workflow:** View categorized Chief Registrar rejection grounds and audit notes, fix documentation or particulars, and resubmit cleanly.
- **Official Title Certificates & Transfers:** View/print single-page A4 **Certificates of Title** for your own verified parcels and initiate verified ownership transfers.

### 3. Chief Registrar Console (`/registrar`)
- **Verification Queues & Telemetry:** Real-time pending, verified, and rejected queues with processing turnaround metrics and a zoomable lazy-loaded Deed Viewer.
- **Mandatory Rejection Auditing:** Rejecting a submission requires selecting an official rejection ground category and entering a documented explanation (at least 15 characters) visible to the Seller.
- **Official Title Deed Issuance Studio (`Issue Title Deed`):** Structured live template that populates Land Registration Act sections (Part A Property, Part B Proprietorship, Part C Encumbrances), mints a serialized certificate (`LG-CERT-...`) with a deterministic SHA-256 integrity hash, and applies the **Official Chief Land Registrar Seal** for single-page A4 PDF printing.
- **Registrar Support Inbox:** Centralized ticket inbox with status filtering (`New`, `Reviewed`, `Resolved`) and two-way official reply threading.

### 4. In-App Support Desk & Ticket Tracking (`/contact`, `/about`, `/help`)
- Inquiries submitted on the public Contact page or inside Buyer/Seller **Support & Inquiries** panels route straight into the Registrar Support Inbox under a unique `LG-MSG-XXXX` ticket reference.
- Logged-in members can send follow-ups from their dashboard, and guests can inspect live status and official Registrar replies via the **Track Ticket & Replies** tab.

### 5. AI Fair-Market Valuation Microservice (`ai-service/`)
- **Log-Linear Ridge Regression (`scikit-learn`):** Trained on verified Kenyan comparables and county/ward per-acre benchmarks.
- Flags pricing anomalies exceeding 20% variance (`Low` / `Moderate` / `High` risk), computes a composite **Trust Score (0–100)**, and automatically triggers `/retrain` when the Registrar verifies new parcels.

---

## Document & Access Security Model

| Artifact / Endpoint | Chief Registrar | Owning Seller | Prospective Buyer |
|---|---|---|---|
| Raw Seller Deed Scan (`GET /api/properties/:id/deed`) | Full access | Own parcels only | Blocked (`403`) |
| Full **Certificate of Title** (`title_deed`) | Full access | Own parcels only | Upgraded to Official Search |
| **Certificate of Official Search** (`official_search`, masked ID) | — | — | Single-page A4 Extract |
| Browse Feed (`GET /api/properties/marketplace`) | All non-Draft statuses | `Verified` only | `Verified` only |
| Exact Lookup (`POST /api/properties/search`) | Any status | Verified/Pending/Rejected + own Drafts | Verified/Pending/Rejected |

---

## Tech Stack

- **Frontend:** React 19, Vite 7, Tailwind CSS v4, React Router, Axios, Leaflet (`leaflet`), Lucide Icons
- **Backend API:** Node.js, Express 5, Mongoose (MongoDB Atlas), JWT + bcryptjs RBAC
- **AI Microservice:** Python 3, Flask, scikit-learn, NumPy

---

## Repository Structure

```text
LandGuard/
├── ai-service/        # Python/Flask ML valuation microservice (Ridge Regression)
├── client/            # React 19 + Vite + Tailwind CSS v4 frontend & Leaflet Kenya map
├── server/            # Node.js + Express 5 + Mongoose REST API & Node test suite
├── render.yaml        # Render blueprint for server & ai-service
└── package.json       # Root workspace helper scripts
```

---

## Local Setup

### 1. Environment Variables
Copy each `.env.example` template to `.env` and populate your local values:
- `server/.env` (from `server/.env.example`)
- `client/.env` (from `client/.env.example`)
- `ai-service/.env` (from `ai-service/.env.example`)

### 2. Install Dependencies
```bash
npm --prefix server install
npm --prefix client install
pip install -r ai-service/requirements.txt
```

### 3. Seed Sample Data (Optional)
```bash
npm run seed
```
Seeds demo Chief Registrar, Seller, and Buyer accounts alongside sample Kenyan parcels across Kilimani, Karen, Westlands, Ruiru, Syokimau, and Mombasa Rd (set `SEED_ADMIN_PASSWORD` or review `server/.env.example`).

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
# Backend API, RBAC, PII masking, shortlist & valuation tests
npm test --prefix server

# AI Microservice unit tests
python -m unittest ai-service/test_app.py

# Frontend ESLint & production build
npm run lint:client
npm run build:client
```

---

## Deployment Guide
1. **MongoDB Atlas:** Create a cluster and configure `MONGO_URI` pointing to the `LandGuard` database.
2. **Render (`server/` & `ai-service/`):** Deploy via `render.yaml` and configure `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, and `AI_SERVICE_SECRET`.
3. **Vercel (`client/`):** Import the repository with **Root Directory** set to `client` (uses `client/vercel.json` for SPA rewrites) and set `VITE_API_URL` to your backend API origin.
