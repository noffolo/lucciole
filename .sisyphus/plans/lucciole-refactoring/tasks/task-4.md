# Task: Implement THREE.Points Particle System

**Status:** pending
**Estimated Time:** ~4h
**Depends On:** task-3

## Goal
Render the particles using `THREE.Points` based on the `Float32Array` generated from the typography.

## Files Involved
- Modify: `script.js`

## Steps
1. Create a `THREE.BufferGeometry`.
2. Add the `Float32Array` as a `position` attribute to the geometry using `THREE.BufferAttribute`.
3. Create a `THREE.PointsMaterial` (or a custom `ShaderMaterial` for better glowing sprites). Set `size`, `color`, `transparent: true`, and `blending: THREE.AdditiveBlending`.
4. Create the `THREE.Points` object and add it to the scene.
5. Ensure the points are recreated/updated when the typography changes.

## Verification
Static particles should appear on the screen, forming the shape of the text.

## Rollback
Revert `script.js` to the previous commit.