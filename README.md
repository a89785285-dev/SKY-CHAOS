# SKY CHAOS

**Android · 3D · Medium City · Balanced Graphics**

SKY CHAOS is an early mobile flight-simulation prototype. This first milestone focuses on free flight and exploring a medium-sized procedural city.

## Included in milestone 1
- Procedurally generated medium-sized city.
- Simple 3D aircraft model.
- Touch joystick for steering.
- Buttons for altitude and speed.
- External follow camera and simplified cockpit viewpoint.
- Arabic HUD and mobile-first layout.

## Included in milestone 2
- Airport runway with runway center and edge markings.
- Landing gear that can be raised or lowered.
- Basic landing practice with a successful-landing status.
- Reset-flight control to return to the starting position.
- Updated Arabic flight instructions and HUD.

## Scope
This starter milestone focuses on non-combat flight and exploration. It does not implement attacks or real-world aircraft-destruction scenarios.

## Build an Android APK with GitHub Actions
1. Open the **Actions** tab in this repository.
2. Run **Build Android APK** (or push a commit to the main branch).
3. Open the completed workflow run.
4. Download the `sky-chaos-debug-apk` artifact.
5. Install the debug APK on an Android test device.

## Run locally
Requires Node.js 20 or newer:
```bash
npm install
npm run dev
```

This is a prototype and has not yet been performance-tested on physical Android devices.