# Attendance Dashboard

## Project Overview

The Attendance Dashboard is a full-stack web application that allows students from supported campuses (AUS, AEC, ACET) to check and manage their college attendance. The application lets users link their university credentials, verifies them against the respective campus portals. Credentials are encrypted before being stored locally in the browser for account persistence. Users can save multiple accounts, set a default profile to bypass the login screen on subsequent visits, and view their attendance data through a central interface.

- Used by 5000+ students
- Over 1,50,000 total visits
- Supports AUS, AEC, and ACET campuses
- Self-hosted on personal infrastructure

## Features

* **Campus Integration:** Verifies student credentials and retrieves data for AUS, AEC, and ACET campuses.
* **Account Management:** Users can link multiple accounts, switch between them, and edit or delete saved credentials.
* **Default Login:** Allows users to set a primary account that automatically loads the dashboard upon opening the application.
* **Local Encryption:** User credentials are encrypted and stored in the browser's local storage rather than a central database.
* **Invalid Credential Handling:** If backend verification fails on a saved account, the UI marks the row as invalid and prompts the user to update their password.
* **Admin Dashboard:** Includes protected endpoints for administrators to view telemetry, access audit logs, and toggle access to specific campuses.
* **Discord Logging:** Sends backend system events to a designated Discord channel via webhooks.

## Tech Stack

**Frontend:**

* React
* Vite
* Tailwind CSS 4
* React Router DOM
* Recharts (Data visualization)
* GSAP & React Number Flow (Animations)
* Axios (HTTP client)
* Cloudflare Turnstile (Bot protection)

**Backend:**

* Node.js & Express
* MongoDB
* Cheerio (HTML parsing)
* Axios & tough-cookie (Session management and requests)
* Crypto-JS (Encryption)
* Helmet & Express Rate Limit (API Security)

## Architecture Overview

The system follows a client-server architecture. The **frontend** handles the user interface, routing, animation, and the encrypted storage of user credentials via the browser's local storage. When a user requests their attendance, the frontend sends the credentials to the **backend** API. The backend acts as a proxy and verification layer; it utilizes `axios` and `cheerio` to programmatically log into the specific university portal (AUS, AEC, or ACET), parse the returned HTML, and return the structured attendance data back to the client. Administrative actions and basic application telemetry are stored in a MongoDB database.

For a detailed system design explanation, see [ARCHITECTURE.md](ARCHITECTURE.md).

## Project Structure

```text
Attendance-Portal/
├── frontend/
│   ├── public/              # Static assets (logos, icons)
│   ├── src/
│   │   ├── assets/          # Fonts and internal assets
│   │   ├── components/      # React components (Dashboard, AdminDashboard, Preloader, etc.)
│   │   ├── utils/           # Helper functions (vault.js, useDragScroll.js)
│   │   ├── App.jsx          # Main application component
│   │   └── main.jsx         # Entry point
│   ├── package.json
│   ├── vite.config.js
│   └── tailwind.config.js
├── backend/
│   ├── config/
│   │   └── db.js            # MongoDB connection setup
│   ├── controllers/
│   │   ├── acetController.js
│   │   ├── adminController.js
│   │   ├── aecController.js
│   │   └── ausController.js
│   ├── middleware/
│   │   ├── adminAuth.js     # Middleware for verifying admin passphrase
│   │   └── guardian.js      # Middleware for general request validation
│   ├── models/
│   │   ├── AppConfig.js
│   │   ├── AuditLog.js
│   │   └── Telemetry.js
│   ├── utils/
│   │   └── discord.js       # Webhook integration
│   ├── package.json
│   └── server.js            # Express application entry point
├── screenshots/
│   ├── 1-preloader.png
│   ├── 2-login.png
│   ├── 3-attendance.png
│   ├── 4-timetable.png
│   ├── 5-exams.png
│   ├── 6-admin-control-center.png
│   ├── 7-admin-traffic-logs.png
│   ├── 8-admin-audit-logs.png
│   └── 9-mobile-view.png
├── README.md
├── ARCHITECTURE.md
├── .gitignore
├── AP Flow Chart.txt
└── AP Flowchart.png
```

## Installation Instructions

### Prerequisites

* Node.js (v18 or higher recommended)
* MongoDB instance (local or Atlas)

### Backend Setup

1. Navigate to the backend directory:
```bash
cd Attendance-Portal/backend

```


2. Install dependencies:
```bash
npm install

```


3. Set up environment variables (see next section).
4. Start the development server:
```bash
npm run dev

```



### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd Attendance-Portal/frontend

```


2. Install dependencies:
```bash
npm install

```


3. Set up environment variables.
4. Start the Vite development server:
```bash
npm run dev

```



## Environment Variables

Create a `.env` file in the root of both the `frontend` and `backend` directories based on the provided examples.

**Frontend (`Attendance-Portal/frontend/.env`):**

```env
VITE_API_URL=http://localhost:5000  # Or https://attendance-api.sandyy.in for production

```

**Backend (`Attendance-Portal/backend/.env`):**

```env
AES_KEY=your_aes_encryption_key
AES_IV=your_aes_initialization_vector
PORT=5000
MONGO_URI=mongodb://localhost:27017/aap
ADMIN_PASSPHRASE=your_admin_password
DISCORD_WEBHOOK_URL=your_discord_webhook_url
FRONTEND_URL=http://localhost:5173  # Or https://attendance.sandyy.in for production

```

## Deployment

Frontend and backend are self-hosted on a Linux server.

Deployment stack:

- PM2 (Process Management)
- Cloudflare Tunnel (Secure Public Access)
- MongoDB

## Screenshots

### Preloader

![Preloader](screenshots/1-preloader.png)

### Login

![Login](screenshots/2-login.png)

### Attendance Dashboard

![Attendance Dashboard](screenshots/3-attendance.png)

### Timetable

![Timetable](screenshots/4-timetable.png)

### Exams

![Exams](screenshots/5-exams.png)

### Admin Control Center

![Admin Control Center](screenshots/6-admin-control-center.png)

### Admin Traffic Logs

![Admin Traffic Logs](screenshots/7-admin-traffic-logs.png)

### Admin Audit Logs

![Admin Audit Logs](screenshots/8-admin-audit-logs.png)

### Mobile View

![Mobile View](screenshots/9-mobile-view.png)

## Future Improvements

* Implementation of a password reset flow for locked accounts.
* Support for additional college campuses.
* Export feature for students to download their attendance reports as PDF/CSV.
* Detailed historical tracking of daily attendance changes.

## Author

* **[Sandeep Reddy](https://sandyy.in)** (Project Website: [attendance.sandyy.in](https://attendance.sandyy.in))
* GitHub: [Sandeep-Reddy-18](https://github.com/Sandeep-Reddy-18)