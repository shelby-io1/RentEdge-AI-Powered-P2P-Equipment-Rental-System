# ⚡ RentEdge — AI-Powered P2P Equipment Rental System

![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-61DAFB?style=flat-square&logo=react&logoColor=black)
![TailwindCSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)
![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933?style=flat-square&logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/Database-MongoDB%20%2B%20Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Python](https://img.shields.io/badge/AI%20Service-Python%20Flask%20%2B%20Scikit--Learn-3776AB?style=flat-square&logo=python&logoColor=white)
![JWT](https://img.shields.io/badge/Auth-JWT%20%2B%20Bcrypt-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)

**RentEdge** is a full-stack, AI-powered **Peer-to-Peer (P2P) Equipment Rental Marketplace** (Final Year Project) designed to let individuals and businesses rent out idle equipment—cameras, power tools, generators, construction gear, audio/AV equipment, and tech—safely with escrow protection, verified profiles, real-time messaging, two-way reviews, and a dedicated Admin Control Center.

---

## Table of Contents
- [Key Features](#-key-features)
- [System Architecture](#-system-architecture)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Database Collections](#-database-collections)
- [API Reference](#-api-reference)
- [Environment Variables](#-environment-variables)
- [Local Development Setup](#-local-development-setup)
- [Cloud Deployment (Atlas + Render + Vercel)](#-cloud-deployment-atlas--render--vercel)
- [Git Branching Workflow](#-git-branching-workflow)
- [UI Screenshots](#-ui-screenshots)

---

## ✨ Key Features

### 🔐 Authentication, Privacy & Account Security
- **Email or `@username` Sign In:** Users choose a unique `@username` at sign-up with live availability checking (`3–20` chars: lowercase letters, numbers, dots, underscores).
- **Strong Password Enforcement & Visibility Toggle:** Enforces 8+ chars, 1 uppercase, 1 number, and 1 special character; hashed with `bcryptjs` (10 salt rounds) and signed with 7-day `JWT` tokens.
- **Show / Hide Password Toggles:** Available on Sign In, Sign Up, and Admin Sign In.
- **Edit Profile & Privacy Controls:** Update first/middle/last name, `@username`, email, and password (requires current password verification), plus toggle public visibility for email, phone, address, age, and gender.
- **Real-Time Forced Logout:** Global backend middleware (`enforceActiveAccount`) + live session heartbeat immediately logs out any user whose account is suspended or deleted by an Admin, displaying the exact reason on `/login`.
- **Dynamic Verification Badges:** New accounts default to `Unverified` until approved by an Administrator, synced live across all views.

### 🛒 Marketplace & Equipment Listings
- **6 Equipment Categories:** `Photography`, `Power tools`, `Generators`, `Construction`, `Audio / AV`, and `Tech`.
- **Smart Discovery:** Search, category filters, newest-first sorting, 18-item pagination, and an interactive **Leaflet Map View**.
- **Drag-and-Drop Multi-Photo Upload:** Upload up to **8 photos** per listing with automatic client-side compression, Cover photo selection, remove controls, live card preview, and a clickable gallery on the Equipment Detail page.
- **Public User Profiles (`/user/:id`):** Click any owner/user name or `@username` to view their verified status, privacy-filtered details, listed gear with category filters, reviews, and direct message shortcut.

### 💼 Bookings, Escrow Wallet & Order Tracking
- **End-to-End Booking & Escrow Checkout:** Date selection, daily/weekly pricing, security deposits, and simulated Pakistani payment channels (`JazzCash`, `EasyPaisa`, `Debit/Credit Card`).
- **Compact `K / M / B` Wallet:** Escrow balance & Recharge Wallet support shorthand input (`5K`, `1.5M`, `1B`) and compact formatting with exact hover tooltips.
- **Clickable Rental Cards & Order Details Modal:** View complete rental timelines, payment/escrow status, transaction IDs, and owner contact info from Profile → Overview and My Rentals.

### 💬 Direct Messaging
- **Privacy-First `+ New Chat`:** Discovers users **only** when their complete, exact `@username` is entered (live auto-search), preventing account scraping or spam.
- **Listing Context & Real-Time Polling:** Launch chats directly via **Message Owner** on equipment listings or user profiles, with 3-second polling, live red unread counters in the navbar, highlighted unread threads, and `✓` / `✓✓` read receipts.

### ⭐ Two-Way Permanent Reviews
- **Renter ↔ Owner Reviews:** Both renters and equipment owners can rate completed rentals across multiple criteria; reviews are permanent once submitted (only Admin can moderate visibility).
- **Profile Reviews Hub:** Dedicated sidebar section displaying **Reviews Received**, **Reviews Posted**, and a **Pending Reviews** reminder for unrated completed orders.

### 🛡️ Dedicated Admin Control Center (`/admin-login` & `/admin`)
- Full-screen Admin sidebar workspace protected by `AdminRoute` and backend `requireAdmin` JWT middleware:
  - **Overview:** Live platform KPIs, revenue & booking charts, and quick operational summaries.
  - **Users:** Search, status filters, pagination, Verify/Unverify toggle, Suspend/Unsuspend, Delete, and 1-click **Export CSV**.
  - **Equipment:** Search, category/city filters, Featured toggle, Delete, and **Export CSV**.
  - **Orders & Escrow:** Filterable orders ledger, booking status management, payment tracking, and **Export CSV**.
  - **Disputes:** Resolve open disputes with admin resolution notes and synchronized payment updates.
  - **Reviews Moderation:** Hide or restore inappropriate reviews while preserving audit history.

### 🤖 AI Recommendation Microservice (`ai-service/`)
- Standalone Python Flask service (`POST /recommend`) powered by **Scikit-Learn TF-IDF Vectorization & Cosine Similarity** to recommend similar equipment listings based on title, category, description, and specs.

---

## 🏗️ System Architecture

```text
┌──────────────────────────────────────────────────────────┐
│        Frontend: React 18 + Vite + Tailwind CSS          │
│         (Hosted on Vercel / Local: localhost:3001)       │
└───────────────────────────┬──────────────────────────────┘
                            │ HTTPS / Axios (/api/*)
                            ▼
┌──────────────────────────────────────────────────────────┐
│      Backend API: Node.js + Express + Mongoose + JWT     │
│        (Hosted on Render / Local: localhost:5000)        │
└─────────────┬──────────────────────────┬─────────────────┘
              │ Mongoose ODM             │ HTTP REST
              ▼                          ▼
┌────────────────────────────┐  ┌──────────────────────────┐
│  MongoDB ("rentedge" DB)   │  │  Python Flask AI Service │
│  Atlas Cloud / :27017      │  │  TF-IDF + Cosine Sim.    │
│  6 Collections             │  │  (localhost:5001)        │
└────────────────────────────┘  └──────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, React Router v6, Axios, Lucide React, Leaflet & React-Leaflet |
| **Backend** | Node.js, Express 4, Mongoose 8, `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`, `multer` |
| **AI Service** | Python 3, Flask, `flask-cors`, `scikit-learn`, `pandas`, `numpy`, `gunicorn` |
| **Database** | MongoDB (Local MongoDB 8.x for dev, MongoDB Atlas M0 for cloud) |
| **Deployment** | Vercel (Frontend), Render / Railway (Backend & AI), MongoDB Atlas (Database) |

---

## 📁 Project Structure

```text
RentEdge-AI-Powered-P2P-Equipment-Rental-System/
├── client/                        # React + Vite Frontend (Vercel Root Directory)
│   ├── public/
│   ├── src/
│   │   ├── components/            # Navbar, Footer, MapView, ChatbotWidget
│   │   ├── context/               # AuthContext (JWT, Axios interceptor, live session check)
│   │   ├── pages/                 # Landing, Login, Register, AdminLogin, Home,
│   │   │                          # EquipmentDetail, ListEquipment, Booking, Dashboard,
│   │   │                          # UserProfile, Messages, Rating, AdminDashboard
│   │   ├── App.jsx                # Route definitions & ProtectedRoute / AdminRoute guards
│   │   └── main.jsx               # Entry point & VITE_API_URL Axios baseURL setup
│   ├── .env.example
│   ├── vercel.json                # SPA rewrite rules for React Router on Vercel
│   ├── vite.config.js             # Local /api -> localhost:5000 proxy
│   └── package.json
│
├── server/                        # Node.js + Express API (Render Root Directory)
│   ├── config/
│   │   └── db.js                  # MongoDB connection via MONGODB_URI
│   ├── models/
│   │   ├── User.js
│   │   ├── Equipment.js
│   │   ├── Booking.js
│   │   ├── Payment.js
│   │   ├── Review.js
│   │   └── Message.js
│   ├── server.js                  # Express app, middleware, all REST endpoints & admin seed
│   ├── seed.js / realSeed.js      # Sample data seed scripts
│   ├── seedDummyUsers.js          # Seeds 50 dummy accounts (dummy1..dummy50@gmail.com)
│   ├── seedDummyEquipment.js      # Seeds 600 equipment listings across 6 categories
│   ├── clearDb.js / clearUsers.js # Database cleanup utilities
│   ├── .env.example
│   └── package.json
│
├── ai-service/                    # Python Flask AI Recommendation Microservice
│   ├── app.py                     # Flask routes (/, /health, POST /recommend)
│   ├── recommender.py             # HybridRecommender (TF-IDF + Cosine Similarity)
│   └── requirements.txt
│
├── sc/                            # Application UI screenshots
├── render.yaml                    # Render Blueprint for backend & AI service
├── RentEdge_FYP_Proposal_final.pdf
└── README.md
```

---

## 🗄️ Database Collections

All collections live inside the **`rentedge`** MongoDB database:

1. **`users`** — `firstName`, `middleName`, `lastName`, `username` (unique), `email` (unique), `passwordHash`, `phone`, `age`, `gender`, `address`, `role` (`renter` | `owner` | `both` | `admin`), `isVerified`, `isSuspended`, `avatar`, `escrowBalance`, `totalEarned`, `avgRating`, `totalRentals`, `publicProfileSettings`.
2. **`equipments`** — `owner` (ref `User`), `title`, `description`, `category`, `dailyRate`, `weeklyRate`, `securityDeposit`, `images[]`, `icon`, `location` (with GeoJSON `2dsphere` coordinates), `specsTags[]`, `unavailableDates[]`, `rating`, `totalReviews`, `isFeaturedForYou`, `isVerifiedOwner`.
3. **`bookings`** — `equipment`, `renter`, `owner`, `startDate`, `endDate`, `totalDays`, `totalAmount`, `status` (`pending` | `confirmed` | `active` | `completed` | `disputed` | `cancelled`), `adminResolutionNote`.
4. **`payments`** — `booking`, `payer`, `payee`, `amount`, `serviceFee`, `escrowStatus`, `paymentMethod`, `transactionId`.
5. **`reviews`** — `booking`, `reviewer`, `targetUser`, `equipment`, `rating`, `criteriaRatings`, `comment`, `isHidden`.
6. **`messages`** — `sender`, `recipient`, `equipment` (optional), `text`, `read`, timestamps.

---

## 🔌 API Reference

### Auth & Session (`/api/auth/*`)
| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Register a new user with required unique `@username`, email & strong password |
| `POST` | `/api/auth/login` | Sign in using Email or `@username` (checks suspension, returns 7-day JWT) |
| `POST` | `/api/auth/admin-login` | Dedicated Administrator sign-in |
| `GET` | `/api/auth/check-username` | Live `@username` format & uniqueness check |
| `GET` | `/api/auth/session` | Live session heartbeat (detects deletion/suspension & syncs `isVerified`) |
| `PUT` | `/api/auth/profile/:id` | Update profile details, `@username`, email, password, and privacy settings |

### Users, Marketplace & Orders
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/users/:id/public` | Fetch privacy-filtered public user profile & listed equipment |
| `GET` | `/api/users/search` | Exact complete `@username` lookup for `+ New Chat` |
| `GET / POST` | `/api/equipment` | Browse paginated newest-first listings or publish a new listing |
| `GET / PUT / DELETE` | `/api/equipment/:id` | View, update, or remove a specific listing |
| `POST` | `/api/bookings` | Create a rental booking |
| `GET` | `/api/bookings/user/:userId` | Fetch user's rentals & incoming orders with linked payment details |
| `POST` | `/api/payments/checkout` | Complete simulated escrow checkout |

### Messaging & Reviews
| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/messages/user/:userId` | Fetch all direct message threads for a user |
| `GET` | `/api/messages/unread/:userId` | Get total unread message count |
| `PUT` | `/api/messages/read/:senderId/:recipientId` | Mark a conversation as read |
| `POST` | `/api/messages` | Send a direct message (with optional equipment context) |
| `GET` | `/api/reviews/user/:userId` | Fetch reviews received & posted by a user |
| `POST` | `/api/reviews` | Submit a permanent two-way review and recalculate ratings |

### Admin Console (`/api/admin/*` — requires `Authorization: Bearer <admin_jwt>`)
- `GET /api/admin/overview` — KPI metrics & analytics charts
- `GET /api/admin/users`, `PUT /api/admin/users/:id/verify`, `PUT /api/admin/users/:id/suspend`, `DELETE /api/admin/users/:id`
- `GET /api/admin/equipment`, `PUT /api/admin/equipment/:id/feature`, `DELETE /api/admin/equipment/:id`
- `GET /api/admin/bookings`, `PUT /api/admin/bookings/:id/status`, `GET /api/admin/payments`
- `GET /api/admin/disputes`, `PUT /api/admin/disputes/:id/resolve`
- `GET /api/admin/reviews`, `PUT /api/admin/reviews/:id/visibility`

### Health & AI Service
- `GET /api/health` (Node API) — Returns API status & MongoDB connection state (`connected` / `disconnected`).
- `GET /health` & `POST /recommend` (Python AI Service on `:5001`) — Returns top-N similar equipment items.

---

## ⚙️ Environment Variables

### Backend (`server/.env`) — see [server/.env.example](server/.env.example)
| Variable | Required | Description |
| --- | --- | --- |
| `PORT` | No | Server port (default `5000`; auto-injected by Render/Railway) |
| `MONGODB_URI` | Yes (Cloud) | MongoDB connection URI (defaults to `mongodb://127.0.0.1:27017/rentedge`) |
| `JWT_SECRET` | Yes (Cloud) | Secret key for signing and verifying JWT tokens |
| `ADMIN_EMAIL` | No | Designated admin email seeded automatically on startup |
| `ADMIN_PASSWORD` | No | Designated admin password |
| `CORS_ORIGIN` | No | Optional comma-separated allowed frontend URLs (empty allows all origins) |

### Frontend (`client/.env`) — see [client/.env.example](client/.env.example)
| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | Yes (Cloud) | Deployed backend URL (e.g. `https://your-api.onrender.com`). Leave empty locally to use Vite's `/api` proxy. |

---

## 💻 Local Development Setup

### Prerequisites
- **Node.js** v18+ & **npm**
- **MongoDB** Community Server running locally on `127.0.0.1:27017` (or a MongoDB Atlas URI in `server/.env`)
- **Python** 3.9+ (for the AI Recommendation Microservice)

### 1. Clone the Repository
```bash
git clone https://github.com/shelby-io1/RentEdge-AI-Powered-P2P-Equipment-Rental-System.git
cd RentEdge-AI-Powered-P2P-Equipment-Rental-System
```

### 2. Start the Backend Server (`http://localhost:5000`)
```bash
cd server
npm install
npm start
```
> On first startup, the server connects to MongoDB and automatically ensures the Admin account exists.

*(Optional)* Populate demo users & 600 sample listings:
```bash
npm run seed:dummy
npm run seed:dummy-equipment
```

### 3. Start the Frontend Client (`http://localhost:3001`)
```bash
cd client
npm install
npm run dev
```

### 4. Start the Python AI Service (`http://localhost:5001`)
```bash
cd ai-service
pip install -r requirements.txt
python app.py
```

Open **http://localhost:3001** in your browser.

---

## ☁️ Cloud Deployment (Atlas + Render + Vercel)

1. **Database — MongoDB Atlas:**
   - Create a free **M0** cluster, add a database user, whitelist `0.0.0.0/0` under **Network Access**, and copy your `mongodb+srv://.../rentedge?retryWrites=true&w=majority` connection string.
2. **Backend — Render:**
   - Create a **Web Service** linked to this repo (`Branch: main`, `Root Directory: server`, `Build Command: npm install`, `Start Command: node server.js`).
   - Add `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` under **Environment Variables**.
   - Verify `https://<your-render-url>/api/health` returns `"database": "connected"`.
3. **Frontend — Vercel:**
   - Import the repo and select the **`client`** (`Vite`) project (`Root Directory: client`).
   - Add `VITE_API_URL=https://<your-render-url>` under **Environment Variables** and click **Deploy**.
   - Client-side routes are handled automatically by `client/vercel.json`.

---

## 🌿 Git Branching Workflow

- **`main`** — Production-ready code (auto-deploys to Vercel & Render).
- **`development`** — Active development and testing branch before merging into `main`.
- **`feature/*`** — Short-lived branches for larger standalone features (e.g., `feature/cloud-deployment`).

---

## 📸 UI Screenshots

| Sign Up | Marketplace Home | Equipment Detail |
| :---: | :---: | :---: |
| ![Sign Up](sc/rentedge_1_signup.png) | ![Home](sc/rentedge_2_home_browse.png) | ![Detail](sc/rentedge_3_equipment_detail.png) |

| Booking & Escrow | User Dashboard | List Equipment |
| :---: | :---: | :---: |
| ![Booking](sc/rentedge_4_booking.png) | ![Dashboard](sc/rentedge_6_dashboard.png) | ![List Equipment](sc/rentedge_8_list_equipment.png) |

---

## 📄 License

Developed as a Final Year Project (**RentEdge**). All rights reserved.
