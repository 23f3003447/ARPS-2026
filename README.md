<div align="center">
  <h1>🎟️ ARPS-2026</h1>
  <p><strong>Enterprise-Grade Event Management Web Application</strong></p>

  <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Tailwind_CSS_v4-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Vite-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite" />
</div>

<br />

> **ARPS-2026** is an end-to-end operational portal designed to manage large-scale event logistics. It provides a secure, multi-tier ecosystem for handling event attendees, delegating volunteer task forces, processing travel visas, managing accommodations, and broadcasting live chronological event itineraries.

---

## ✨ Key Features

- **🔒 Multi-Tier Role-Based Access (RBAC):** Dedicated routing workflows and specialized UI views for **Admins, Participants, Volunteers (Vyavastha), Visa Team Leads, Visa Team Members, and Accompanying Guests**.
- **📱 Live QR Code Gatepass:** Built-in dynamic QR code generation and automated scanner modules (`html5-qrcode`) for instant attendee verification and check-in.
- **📄 Automated Documents & Spreadsheets:** Export complex data tables directly to Excel (`.xlsx`), generate downloadable PDF ID badges (`jspdf`), and handle safe file uploads.
- **📢 Live ShowFlow Timelines:** Publish real-time sequencing tracks (Day 1 & Day 2 workflows) and push global coordinator announcements.
- **⚡ Single-Command Dev Boot:** Concurrently spin up both the FastAPI backend and the Vite React frontend from the root directory using a single npm command.

---

## 💻 Tech Stack

| Environment   | Core Technologies                                         |
| :------------ | :-------------------------------------------------------- |
| **Frontend**  | React 19, Vite, Tailwind CSS v4, React Router v7          |
| **Backend**   | FastAPI (Python 3), Uvicorn, Alembic, SQLite / PostgreSQL |
| **Utilities** | `qrcode`, `html5-qrcode`, `jspdf`, `xlsx`, Lucide React   |

---

## 📂 Repository Structure

```text
ARPS-2026/
├── Backend/              # FastAPI Python application
│   ├── alembic/          # Database migration scripts
│   ├── uploads/          # Local storage for uploaded participant assets
│   ├── main.py           # Application entrypoint & routers
│   └── requirements.txt  # Python dependencies
│
├── Frontend/             # React 19 Vite application
│   ├── src/
│   │   ├── Components/   # Role dashboards, QR modules, Auth views
│   │   ├── context/      # Global AuthContext
│   │   └── App.jsx       # RBAC Routing stack
│   └── package.json      # Frontend dependencies
│
└── package.json          # Root orchestrator (Concurrently)
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (v18+ recommended)
- **Python** (v3.10+)

### 1. Clone the Repository

```bash
git clone [https://github.com/23f3003447/ARPS-2026.git](https://github.com/23f3003447/ARPS-2026.git)
cd ARPS-2026
```

### 2. Backend Setup

Set up your Python virtual environment inside the `/Backend` directory:

```bash
cd Backend
python -m venv .venv

# Activate virtual environment
# On Windows:
.\.venv\Scripts\activate
# On macOS/Linux:
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt
cd ..
```

### 3. Frontend Setup

Install the React client dependencies inside the `/Frontend` directory:

```bash
cd Frontend
npm install
cd ..
```

### 4. Run the Application

From the root of the project, install the orchestrator and start both servers simultaneously:

```bash
# Install concurrently at the root level
npm install

# Spin up Backend (Port 8000) & Frontend (Port 5173) together
npm start
```

- **Client Web App:** [http://localhost:5173](http://localhost:5173)
- **FastAPI Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 📡 Core API Modules

- `/auth` — JWT authentication, session validation, and user recovery.
- `/participant` — Attendee registration, ID generation, and live schedule syncing.
- `/volunteer` — Vyavastha enrollment, shift check-ins, and task monitoring.
- `/team-lead` & `/visa-member` — Specialized logistics pipeline for visa document verification and agency assignment.
- `/showflow` — Chronological sequencing data feeds for Day 1 and Day 2.
