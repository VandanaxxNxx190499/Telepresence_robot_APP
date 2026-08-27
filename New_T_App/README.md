# Telepresence Robot Dashboard

Modern WebRTC telepresence control station for an ESP8266 robot — **rebuilt from your original** `telepresence_app.zip` (green UI, side-by-side video, direction pad, status bar, auto-connect) with React + separated operator/mobile roles.

### Compared to `telepresence_app.zip`

| Original zip | This project |
|--------------|--------------|
| Single `index.html` + `script.js` | React + Vite components |
| Port 3000, static `public/` | Signaling on 3000/3001 + Vite dev UI |
| Both users get robot controls | **Operator only** controls; mobile is camera-only |
| Auto WebRTC when 2 users join | Auto-connect per room (`operator` + `viewer`) |
| Green gradient UI | Same green theme restored |
| Side-by-side video, click to enlarge | `SideBySideVideo` component |
| Vertical speed slider + arrow keys | Same + **WASD** + auto/E-stop/telemetry |
| Robot paths `/f` `/b` `/l` `/r` `/s` | ESP routes `/forward` `/backward` etc. |
| Mock obstacle data (no-cors) | Real `/status` JSON polling |

The **laptop operator** drives the robot and sees telemetry; the **mobile phone** on the robot acts as a camera-only viewer with no control permissions.

## Architecture

```
┌─────────────────┐     WebRTC (P2P)      ┌──────────────────┐
│  Laptop         │◄──────────────────────►│  Mobile (robot   │
│  /operator      │     video + audio      │  mount) /viewer  │
│  controls+UI    │                        │  camera only     │
└────────┬────────┘                        └────────┬─────────┘
         │ Socket.IO signaling                     │
         ▼                                         │
┌─────────────────┐                                │
│  Node signaling │◄───────────────────────────────┘
│  server :3001   │
└─────────────────┘

         │ HTTP (LAN)
         ▼
┌─────────────────┐
│  ESP8266        │
│  192.168.1.12   │
│  motors + US    │
└─────────────────┘
```

| Role | Route | Capabilities |
|------|-------|----------------|
| Operator (laptop) | `/operator` | Robot control, telemetry, keyboard teleop, dual video |
| Viewer (mobile) | `/viewer` | Video only — operator main, self PiP |

## Project structure

```
New_T_App/
├── README.md
├── backend/                    # Signaling server
│   ├── package.json
│   └── src/
│       └── server.js           # Express + Socket.IO
└── frontend/                   # React + Vite dashboard
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    └── src/
        ├── components/
        │   ├── layout/         # OperatorDashboard, ViewerDashboard
        │   ├── video/          # WebRTC UI, swap, fullscreen
        │   ├── robot/          # Controls, ultrasonic, E-stop
        │   ├── telemetry/
        │   └── ui/
        ├── hooks/              # useWebRTC, telemetry, keyboard
        ├── services/           # robotApi, signaling, rosBridge.stub
        ├── pages/
        └── utils/
```

## Prerequisites

- Node.js 18+
- ESP8266 robot firmware exposing HTTP API on `http://192.168.1.12`
- Laptop and mobile on the same network as the robot
- HTTPS or localhost for `getUserMedia` (use laptop IP over LAN; some browsers require secure context)

## Install

```bash
# Backend signaling
cd backend
npm install

# Frontend dashboard
cd ../frontend
npm install
```

## Run (development) — like opening the old app twice

**Terminal 1 — signaling (port 3001 in dev):**

```bash
cd backend
npm install
npm run dev
```

**Terminal 2 — UI:**

```bash
cd frontend
npm install
npm run dev
```

Open (same room on both):

- **Operator (laptop):** http://localhost:5173/operator?room=robot-1
- **Viewer (phone):** http://\<LAPTOP_IP\>:5173/viewer?room=robot-1

On phone, set `frontend/.env`:

```env
VITE_SIGNALING_URL=http://<LAPTOP_IP>:3001
```

## Run from project root (single server — recommended)

```bash
cd /home/vandana/New_T_App
npm run install:all
npm run start
```

`npm run start` **builds the UI automatically**, then serves everything on port **3000**.

Open these URLs (note the `#` — required for routing):

| Role | URL |
|------|-----|
| Home | http://localhost:3000/ |
| **Operator** | http://localhost:3000/#/operator?room=robot-1 |
| **Viewer** | http://localhost:3000/#/viewer?room=robot-1 |

If you see a **blank page**, you likely opened `/operator` without `#`. Use `/#/operator` instead.

For development with hot reload, use two terminals (`dev:signaling` + `dev:ui`) and http://localhost:5173/#/operator?room=robot-1

## Build for production

```bash
cd frontend
npm run build
npm run preview
```

## Environment variables

Copy `frontend/.env.example` to `frontend/.env`:

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_ROBOT_API_URL` | `http://192.168.1.12` | ESP8266 base URL |
| `VITE_SIGNALING_URL` | `http://localhost:3001` | Socket.IO server |

## Robot API (ESP8266)

| Method | Path |
|--------|------|
| GET | `/forward`, `/backward`, `/left`, `/right`, `/stop` |
| GET | `/speed?value=700` |
| GET | `/auto_on`, `/auto_off` |
| GET | `/status` |

Status JSON example:

```json
{
  "distance": 34,
  "obstacle": false,
  "speed": 650,
  "mode": "MANUAL",
  "state": "FORWARD"
}
```

## Features

- **WebRTC** peer video/audio with **Socket.IO** signaling
- Meet-style layout with **click-to-swap** main/PiP
- **Keyboard teleop:** Arrow keys + WASD, hold = move, release = stop
- Telemetry polling every **300ms**
- Ultrasonic visualization, obstacle banner, AUTO mode UI lockout
- Emergency stop always available
- Dark futuristic UI (Tailwind + Framer Motion)
- Mobile-responsive viewer (no robot controls)
- Simulation mobile camera AI control: open `/viewer?room=sim-vision` on the phone,
  then use `/simulation` to run person-follow or gesture commands into mock ROS `/cmd_vel`

### Simulation mobile camera AI

1. Start the app and vision service:

```bash
npm run start
npm run dev:vision
```

2. Open simulation on the laptop:

```text
http://localhost:3000/#/simulation
```

3. Open the phone camera viewer with the simulation room:

```text
http://<LAPTOP_IP>:3000/#/viewer?room=sim-vision
```

The Simulation page receives only the mobile camera stream. Its Mobile Camera AI Control panel can drive the simulated robot through mock ROS topics using person-follow commands or gestures: thumb up = forward, thumb down = backward, point left/right = turn, open palm/fist = stop.

## CORS note

The browser calls the ESP8266 directly. The ESP firmware must send `Access-Control-Allow-Origin` (or use a small proxy on the laptop) if you see blocked fetch errors.

## Future extensibility

- `frontend/src/services/rosBridge.stub.js` — ROS / rosbridge hook
- Modular `robotApi` — swap transport without UI changes
- Separate routes for SLAM, AI detection, voice, cloud robotics

## npm scripts reference

| Location | Command | Purpose |
|----------|---------|---------|
| `backend/` | `npm install` | Install dependencies |
| `backend/` | `npm run dev` | Signaling with file watch |
| `backend/` | `npm start` | Signaling server |
| `frontend/` | `npm install` | Install dependencies |
| `frontend/` | `npm run dev` | Vite dev server |
| `frontend/` | `npm run build` | Production build |
| `frontend/` | `npm run preview` | Preview production build |
