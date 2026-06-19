# ARCHITECTURE.md

## 1. Architecture Overview

The Attendance Dashboard is a full-stack monolithic client-server application designed to allow students from specific university campuses (AUS, AEC, ACET) to track their attendance.

The primary purpose of the system is to act as a proxy and data parser. It accepts user credentials from the frontend, relays them to the respective university portals, parses the raw HTML responses into structured JSON data, and returns the summarized attendance information to the client. The application does not store user credentials or attendance records in a centralized database, opting instead for encrypted local storage on the user's device.

## 2. High-Level System Flow

Data flows from the user's browser to the backend Node.js server, which in turn acts as a client requesting data from external university portals. Admin and telemetry data interact with a MongoDB instance.

```text
User Device (Web Browser / Encrypted LocalStorage)
       │
       │ (JSON via HTTPS)
       ▼
Frontend (React)
       │
       │ (REST API calls)
       ▼
Backend API (Node.js / Express proxy) ──────────► MongoDB (Telemetry & Audit Logs)
       │
       │ (HTTP POST/GET with credentials & cookie jars)
       ▼
External University Servers (AUS, AEC, ACET)

```

## 3. Components

* **Frontend**: A Single Page Application (SPA) built with React and Vite. It handles the user interface, routing, data visualization (Recharts), animations (GSAP), and client-side encryption/decryption of user credentials via the browser's local storage.
* **Backend**: A Node.js and Express server. It handles incoming verification requests, rate limiting, route protection, and external HTTP requests. It uses `axios` and `cheerio` to scrape and parse data from the campus portals.
* **Database**: MongoDB (via Mongoose). Exclusively used for administrative functions, storing application configurations, telemetry data, and audit logs.

**Authentication**:
* *User Authentication*: Stateless pass-through. User credentials are verified directly against the university portals in real-time.
* *Admin Authentication*: Handled via custom middleware (`adminAuth.js`) checking for an `x-admin-key` header.
* *Bot Protection*: Handled via `guardian.js` middleware verifying Turnstile tokens from the frontend.


**External Services**:

* Discord Webhooks (for system logging and alerts).
* Cloudflare Turnstile (for bot mitigation).
* AUS, AEC, and ACET University Servers.



## 4. Request Flow

* **When a user links/saves a new login**:
1. The user inputs their Roll Number, Password, and Campus on the Frontend.
2. The Frontend sends a POST request with these credentials and a Turnstile token to the Backend (`/api/verify`).
3. The Backend's `guardian` middleware validates the Turnstile token.
4. The request is routed to the specific campus controller (`ausController`, `aecController`, or `acetController`).
5. The backend initiates a session with the respective university portal, submits the credentials, and evaluates the response.
6. The Backend returns a success or failure status to the Frontend.
7. Upon success, the Frontend encrypts the credentials and saves them to `localStorage`.


* **When a user requests attendance data (Dashboard View)**:
1. Upon opening the dashboard, the Frontend decrypts the default saved credentials from `localStorage`.
2. The credentials are sent to the Backend via the `/api/verify` endpoint.
3. The Backend logs into the external portal, extracts the HTML, parses the attendance table using `cheerio`, and structures it into a JSON response.
4. The Frontend receives the JSON and renders the data using Recharts.
5. *Exception Handling*: If the backend returns an "invalid credentials" error (e.g., password changed on the university site), the Frontend marks the saved login row as invalid and prompts the user to edit the credentials.


* **Admin Operations**:
1. An admin sends a request to `/api/admin/*` endpoints with the `x-admin-key` header.
2. The `adminAuth` middleware validates the key against the `ADMIN_PASSPHRASE` environment variable.
3. Upon success, the admin controller retrieves data from MongoDB or modifies application state (e.g., locking campus access).



## 5. Deployment Architecture

* **Hosting environment**: Self-hosted on a personal Linux server.
* **PM2 usage**: PM2 is used for process management, automatic restarts, monitoring, and service persistence across server reboots.
* **Cloudflare Tunnel usage**: Cloudflare Tunnel provides secure public access to the application without requiring port forwarding, enabling deployment behind CGNAT.
* **Frontend Domain**: `https://attendance.sandyy.in`; **Backend API**: `https://attendance-api.sandyy.in`

## 6. Database Design Overview

The database (MongoDB) is used strictly for application administration and telemetry. It does not store user profiles or attendance data.

* **Collections**:

* `AppConfig`: Stores application-wide settings, such as toggles to temporarily disable access to specific campus routes.
* `AuditLog`: Records administrative actions (e.g., when a campus was locked/unlocked).
* `Telemetry`: Logs system usage metrics, errors, and request statistics for dashboard monitoring.


* **Relationships**: Collections are primarily independent, event-driven records with no complex relational mapping required.

## 7. Security Considerations

* **Authentication**: The system does not maintain user sessions. Every data request requires the client to send credentials, which are utilized ephemerally by the backend and discarded.
* **Environment Variables**: Sensitive data such as AES encryption keys, MongoDB URIs, Discord Webhook URLs, and Admin passphrases are kept out of source code using `.env` files.

**Access Control**:

* Cross-Origin Resource Sharing (CORS) is strictly configured to allow only specific frontend domains.
* The `helmet` package is implemented to secure Express application HTTP headers.
* `express-rate-limit` is used to mitigate brute-force and DDoS attacks.


* **Client-Side Encryption**: Credentials are encrypted before being stored in local storage, reducing exposure compared to storing them in plaintext.
* **Limitations**: The security model relies heavily on the end-user's device security, as credentials reside in browser storage.

## 8. Scalability Considerations

* **Current design decisions**: The monolithic Node.js backend handles all requests concurrently. `axios-cookiejar-support` and `tough-cookie` are used to manage the isolated sessions required for each concurrent external scraping request.
* **Potential bottlenecks**: The architecture is inherently IO-bound and reliant on the response times of the external university servers.
* **Future improvements**: Implementing a temporary Redis caching layer for parsed attendance data (with a short TTL) could significantly reduce the load on both the proxy backend and the external university servers for users who refresh frequently.

## 9. Technology Stack Summary

* **Frontend**: React, Vite, Tailwind CSS 4, React Router DOM, Recharts, GSAP, Cloudflare Turnstile.
* **Backend**: Node.js, Express, Axios, Cheerio (HTML Parsing), Tough-Cookie (Session Management).
* **Database**: MongoDB, Mongoose.
* **Security & Utility**: Crypto-JS (Encryption), Helmet, Express Rate Limit, Cors, Dotenv.