# Galaxy Forge

Procedural political galaxy map generator — regions, sectors, star systems with planets/moons/belts, stations, Dyson spheres, megastructures, hyperlane routes, faction territories and image export.

## Install (Windows)
Download **Galaxy-Forge-Setup-x.y.z.exe** from the [Releases](../../releases) page and run it. The app checks this repository's releases on start (and every few hours) and updates itself.

## Use in a browser
Open `index.html` directly — it's a single self-contained page.

## Develop
The app is split into modules in `src/`; `./build.sh` concatenates them into `index.html`.
```
npm install
npm start        # run in Electron
```

## Ship an update
1. Edit `src/*`, run `./build.sh`, commit and push.
2. Tag a new version — the GitHub Action builds the installer and publishes it:
```
git tag v1.0.1 && git push origin v1.0.1
```
Installed copies pick the new release up automatically.
