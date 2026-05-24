# 🗑️ WasteVision — Live Sensor Operations Platform

[![Node.js](https://img.shields.io/badge/Node.js-22.5+-43853D?style=flat&logo=node.js&logoColor=white)](https://nodejs.org/)
[![SQLite](https://img.shields.io/badge/SQLite-Built--in-003B57?style=flat&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JS-F7DF1E?style=flat&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

**WasteVision** is a smart waste management dashboard powered by real IoT sensor readings, JWT authentication, collection workflows, and sensor-derived analytics. It enables municipalities to monitor waste fill levels in real-time and automatically schedule collections.

---

## 🏗️ Project Structure

The project is built with a lightweight, native approach utilizing modern Node.js and Vanilla JavaScript, without the overhead of heavy front-end frameworks.

```text
smartwaste/
├── assets/                 # Images, logos, and static graphical assets
├── css/                    # Modular CSS (app.css, brand.css, home.css, premium.css)
├── js/                     # Frontend JavaScript (app.js, animations.js)
├── server/                 # Node.js backend logic
│   ├── auth.js             # JWT generation and validation
│   ├── db.js               # SQLite database setup and queries
│   └── api.js              # Express-like API routes
├── scripts/                # Development and utility scripts
├── data/                   # SQLite database storage (.db files)
├── index.html              # Marketing / Landing page
├── login.html              # Authentication page
├── dashboard.html          # Main SPA for waste management
├── static-server.js        # Built-in Node HTTP server
├── package.json            # Dependencies and scripts
└── README.md               # Project documentation
```

---

## 🏛️ System Architecture

WasteVision uses a monolithic Node.js backend with an integrated SQLite database, serving a Vanilla JS Single Page Application (SPA).

```mermaid
graph TD
    subgraph IoT Devices
        S1[ESP32 / Ultrasonic Sensor]
        S2[ESP32 / Ultrasonic Sensor]
    end

    subgraph Backend Server Node.js
        API[API Router]
        Auth[JWT Authentication]
        DB[(node:sqlite)]
        Static[Static File Server]
        Simulator[IoT Simulator Dev Only]
    end

    subgraph Client Web Browser
        UI[Vanilla JS SPA]
        CSS[Modular CSS]
        Charts[Chart.js]
    end

    S1 -- "POST /api/sensor/reading\n(API Key)" --> API
    S2 -- "POST /api/sensor/reading\n(API Key)" --> API
    Simulator -- "Simulated Readings" --> API
    
    API <--> DB
    Auth <--> DB
    
    Static -- "Serves HTML/CSS/JS" --> UI
    UI -- "REST API Calls\n(JWT Bearer)" --> API
    UI -- "Authentication" --> Auth
```

---

## 🔄 Process Flow: IoT Sensor to Dashboard

The following sequence diagram illustrates how a physical bin sensor updates the dashboard and triggers auto-scheduling.

```mermaid
sequenceDiagram
    participant Sensor as IoT Sensor
    participant API as WasteVision API
    participant DB as SQLite DB
    participant Client as Dashboard UI

    Sensor->>API: POST /api/sensor/reading (fill: 75%, API Key)
    API->>API: Validate API Key
    
    alt Invalid Key
        API-->>Sensor: 401 Unauthorized
    else Valid Key
        API->>DB: Check if Bin ID exists
        alt Bin Exists
            API->>DB: Insert into sensor_readings
            API->>DB: Update bins table (current_fill, last_reading)
            
            opt Fill >= 70%
                API->>DB: Auto-update status to 'scheduled'
            end
            
            API-->>Sensor: 200 OK { success: true }
        else Bin Not Found
            API-->>Sensor: 404 Not Found
        end
    end

    Note over Client: User loads or refreshes dashboard
    Client->>API: GET /api/dashboard/stats
    API->>DB: Query aggregated metrics
    DB-->>API: Return metrics
    API-->>Client: 200 OK (JSON)
    Client->>Client: Update Charts & KPIs
```

---

## 🚀 Quick Start

WasteVision requires **Node.js 22.5+** (uses built-in `node:sqlite` — no Visual Studio or native build tools required).

### 1. Install Dependencies
```bash
cd smartwaste
npm install
```

### 2. Run the Server
You have two options for running the server:

```bash
# Option A: Production-style (sensor-only mode)
npm start          

# Option B: Development mode (includes IoT simulator generating fake data)
npm run dev        
```

### 3. Access the Application
- **Home Page**: [http://localhost:3000](http://localhost:3000)
- **Dashboard**: [http://localhost:3000/dashboard.html](http://localhost:3000/dashboard.html) (Requires Login)

**Demo Login:**
- **Email**: `admin@wastevision.city`
- **Password**: `admin123`

---

## 📡 IoT Sensor API

To POST readings from physical ESP32 or ultrasonic sensors, use the following endpoint:

```http
POST /api/sensor/reading
X-Sensor-Key: wastevision-sensor-dev-key
Content-Type: application/json

{
  "binId": "B-01",
  "fillPercent": 72,
  "batteryPercent": 85,
  "wifiOnline": true,
  "rssi": -62
}
```

### Payload Specification

| Field | Required | Description |
|-------|----------|-------------|
| `binId` | **Yes** | Registered bin ID in the system |
| `fillPercent` | **Yes** | Fill level integer (0–100) |
| `batteryPercent` | No | Battery level integer (0–100) |
| `wifiOnline` | No | Connection status (boolean) |
| `rssi` | No | WiFi signal strength (dBm) |
| `timestamp` | No | ISO datetime (defaults to server current time) |

> **Note:** Set `SENSOR_API_KEY` in the environment for production. View endpoint details in **Settings** when logged in as admin.

---

## ✨ Features

- **Sensor-Driven Data**: KPIs, charts, and insights are generated exclusively from the `sensor_readings` table. No fake random front-end charts.
- **Bin Management**: Register new bins directly from the UI. Sensors immediately sync to their assigned ID.
- **Collection Workflows**: Integrated Kanban board for collection status (Needs Pickup → Scheduled → In Progress → Collected).
- **Auto-Scheduling**: Bins reporting a fill level of ≥70% are automatically moved to the "Scheduled" state.
- **Deep Analytics**: Track hero metrics, insight cards, fill trends, hourly sensor activity, and waste mix distribution.

---

## ⚙️ Environment Variables

Configuration is handled via environment variables.

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3000` | The port the server listens on. |
| `JWT_SECRET` | `dev secret` | Secret key used for signing JWTs. |
| `SENSOR_API_KEY` | `wastevision-sensor-dev-key` | API key required for IoT sensor ingestion. |
| `ENABLE_SIMULATOR`| `false` | Set to `true` (via `npm run dev`) to enable the local data simulator. |
