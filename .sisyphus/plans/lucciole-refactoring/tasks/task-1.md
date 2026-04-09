# Task: Setup Three.js via Import Maps

**Status:** pending
**Estimated Time:** ~1h
**Depends On:** none

## Goal
Replace p5.js with Three.js using ES modules and Import Maps to maintain the vanilla, no-bundler architecture.

## Files Involved
- Modify: `index.html`
- Modify: `script.js`

## Steps
1. Remove the p5.js CDN link from `index.html`.
2. Add an `<script type="importmap">` to `index.html` mapping `three` and `three/addons/` to a CDN like `unpkg` or `esm.sh`.
3. Change the main script tag to `<script type="module" src="script.js"></script>`.
4. In `script.js`, import `THREE` and necessary addons (EffectComposer, UnrealBloomPass).
5. Remove p5.js specific setup functions (`setup()`, `draw()`).

## Verification
Open `index.html` in a browser. Check the console to ensure Three.js objects can be logged without errors and there are no 404s for the imports.

## Rollback
Revert `index.html` and `script.js` to the previous commit.