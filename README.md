# DryBella – Smart Umbrella Dryer (React + Vite + Firebase)

Mobile-first web dashboard for the three-compartment DryBella machine (A1, A2, A3).
Customers scan a QR code and use the site in their phone browser: **no account, no app install**.

| Address | What it is |
|---|---|
| `/compartment/A1`, `/A2`, `/A3` | Customer dashboard for one compartment (available, drying, in use, completed, error) |
| `/machine` | Simulated physical machine display (QR codes, timers, lock status) |
| `/demo` | Presenter control panel (faults, network loss, sensor, resets) |
| `/qr` | Printable QR codes (they use the website's own address automatically) |

The app has **two modes**, chosen automatically:

* **Local mode** – no Firebase variables set. Everything works, but state is shared only between tabs of one browser. Good for a first test.
* **Cloud mode** – Firebase variables set. State is shared between **all phones and computers** through Firebase Realtime Database. This is what you deploy.

Simulation mode needs no ESP32 hardware.

---

## 1. What you need (all free tiers are enough)

* A computer with **Node.js 18 or newer** (https://nodejs.org – choose "LTS")
* A **GitHub** account (https://github.com)
* A **Vercel** account (https://vercel.com – sign up with GitHub)
* A **Google/Firebase** account (https://console.firebase.google.com)

## 2. Try it on your computer (optional but recommended)

```bash
npm install
npm run dev
```

Open the address it prints (usually http://localhost:5173). Open `/compartment/A1`, press **Insert umbrella**, then **Start Drying**.
Open `/machine` in a second tab to watch the same countdown.

## 3. Set up Firebase (about 10 minutes)

1. Go to the Firebase console → **Add project** → give it a name (Google Analytics is not needed).
2. **Build → Realtime Database → Create database.** Pick a region close to your users (for Malaysia, **Singapore – asia-southeast1**). Start in **locked mode**.
3. **Build → Authentication → Get started → Sign-in method → Anonymous → Enable → Save.**
   (Users never see a login; this just gives each phone a private anonymous ID so a session can belong to one user.)
4. **Realtime Database → Rules** tab → delete everything → paste the contents of `database.rules.json` from this project → **Publish**.
5. **Project settings (gear icon) → General → Your apps → Add app → Web (`</>`).** Register it (no hosting needed). Firebase shows a `firebaseConfig` block. Keep that page open.
6. **Authentication → Settings → Authorized domains:** after step 5 below gives you a Vercel address, add it here (e.g. `drybella.vercel.app`). `localhost` is already allowed.

## 4. Environment variables

Copy `.env.example` to `.env.local` and fill it from the `firebaseConfig` block:

| Variable | Where to find it |
|---|---|
| `VITE_FIREBASE_API_KEY` | `apiKey` |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_DATABASE_URL` | Realtime Database page (starts with `https://` and ends `firebasedatabase.app`) |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_APP_ID` | `appId` |
| `VITE_PUBLIC_URL` (optional) | Your custom domain, only if you want QR codes to use it |
| `VITE_SIMULATION_MODE` | `true` for the simulation; `false` when real hardware is connected |

These Firebase web values are **not secrets** (every visitor's browser receives them). Your data is protected by the **database rules**, not by hiding them. Never put service-account keys, MQTT passwords or admin keys into any `VITE_` variable. `.env.local` is already in `.gitignore`, so it is never uploaded to GitHub.

## 5. Put the project on GitHub

1. On GitHub: **New repository** → name it `drybella` → create (leave it empty).
2. In the project folder:
   ```bash
   git init
   git add .
   git commit -m "DryBella first version"
   git branch -M main
   git remote add origin https://github.com/YOUR-NAME/drybella.git
   git push -u origin main
   ```
   (GitHub shows these exact commands after you create the repository.)

## 6. Deploy on Vercel

1. In Vercel: **Add New → Project → Import** your `drybella` repository.
2. Vercel detects **Vite** automatically. `vercel.json` already contains the build settings and the rewrite that makes `/compartment/A1` open correctly when scanned or refreshed.
3. Open **Environment Variables** and add every variable from section 4 (same names, same values).
4. Press **Deploy**. When finished you get an address like `https://drybella.vercel.app`.
5. Go back to Firebase → Authentication → Settings → **Authorized domains** → add that address (without `https://`).
6. If you added variables after the first deploy: Vercel → Deployments → ⋯ → **Redeploy**.

## 7. Enable the presenter panel (`/demo`)

Faults, network loss, resets and "skip time" change machine data, so the database only allows them for devices you approve.

1. Open `https://YOUR-SITE/demo` on the device you present from. A yellow box shows that device's ID.
2. Firebase console → Realtime Database → Data → hover the root → **+** → add the key `admins`, then under it the key = that ID and the value = `true`.
3. Reload `/demo`. The buttons are now active.

This ID belongs to that browser. A new browser, private window or cleared site data needs a new entry.

## 8. QR codes

Open `https://YOUR-SITE/qr`. The three QR codes already contain the address of the site you opened (`.../compartment/A1`, `A2`, `A3`). Print the page (Print → Save as PDF) or right-click/long-press a code to save the image. Make QR codes from the **final** address (Vercel domain or custom domain), then scan each one with a phone to check.

## 9. Test checklist (use two different phones)

1. Phone 1 opens A1 → Insert umbrella → Start Drying. The countdown runs.
2. Phone 2 opens A1 → sees **Machine is Working**, cannot start or stop it.
3. Phone 1 refreshes → the countdown continues, it does not restart.
4. `/machine` shows the same time as phone 1.
5. A2 and A3 are still free and work independently.
6. On `/demo` trigger a fault → phone 1 shows **Operation Stopped**; press **Restore after error** → it resumes.
7. Let it finish → **Drying Completed** → press Umbrella Collected (remove the umbrella first) → A1 is Available.

## 10. How security works

* **No login, but not anonymous to the database:** each phone gets a private Firebase anonymous ID. A session stores that ID as its owner token.
* The rules (`database.rules.json`) let a user: create a session only when the compartment is free, an umbrella is detected, there is no fault and the machine is online; set the start time only with the **server's** clock (not the phone's); finish only their own session, and only after the umbrella is out.
* Faults, network status, timer changes and resets are **admin-only**. Ordinary users cannot bypass the safety lock state or reset faults.
* Browsers can always read compartment status (needed so people see "In Use"); nothing personal is stored.
* The timer is computed from the stored start time and the server clock, so every phone shows the same value and refreshing never restarts it.

**Important limit:** in simulation mode the sensor ("Insert umbrella") can be toggled from the customer page, so a determined person could fake it. That is acceptable for a demo only. For production use `database.rules.production.json` (see below).

## 11. Connecting the real hardware later

The ESP32-S3 must never hold Firebase admin keys and the website must never hold MQTT credentials. Recommended path:

1. ESP32-S3 ⇄ MQTT broker (Wi-Fi, per-device credentials).
2. A **Node.js backend** (not included here) subscribes to the broker and writes to Firebase with the **Firebase Admin SDK** (it bypasses rules, so keep its key only on the server). It writes the same fields this app reads, under `compartments/A1`: `umb`, `fault`, `conn`, `sess/fz` and the lock/stage data.
3. When a user creates `compartments/A1/sess`, the backend sends the start command over MQTT. The ESP32 enforces all safety shutdowns itself.
4. Publish `database.rules.production.json` (clients can then only create/finish their own session; sensors and faults come only from the backend) and set `VITE_SIMULATION_MODE=false`.

## 12. Things you must do by hand

* [ ] Create the Firebase project, Realtime Database and enable **Anonymous** sign-in
* [ ] Paste and publish `database.rules.json`
* [ ] Fill in the environment variables locally and in Vercel
* [ ] Add the Vercel address to Firebase **Authorized domains**
* [ ] Add your presenter device to `admins` in the database
* [ ] Reprint QR codes if the website address ever changes
* [ ] Build and run the Node.js/MQTT backend and ESP32 firmware (not included)

## 13. Troubleshooting

| Problem | Fix |
|---|---|
| Top bar says **cloud error** | Anonymous sign-in not enabled, wrong variables, or domain not in Authorized domains |
| Top bar says **local-only sync** on the deployed site | Variables missing in Vercel – add them and redeploy |
| Start Drying stays disabled | Insert umbrella first; wait for "cloud sync on"; no fault; machine not offline |
| 404 when scanning a QR code | `vercel.json` missing from the repository |
| "The database refused this change" | Rules not published, or the device is not in `admins` (for demo buttons) |

## Project structure

```
src/lib/logic.js      machine rules, derived timer/stage/lock (shared by both modes)
src/lib/store.jsx     state + actions; Firebase or local backend
src/lib/firebase.js   Firebase setup from environment variables
src/pages/            Customer, Home, Machine, Demo, QrSheet
src/components/ui.jsx shared UI pieces and QR generator
database.rules.json   rules for the simulation / demo
database.rules.production.json  stricter rules for real hardware
```
