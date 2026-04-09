# Task: Setup Three.js Scene & Camera

**Status:** pending
**Estimated Time:** ~2h
**Depends On:** task-2

## Goal
Initialize the core Three.js components: Scene, OrthographicCamera, and WebGLRenderer.

## Files Involved
- Modify: `script.js`

## Steps
1. Create a `THREE.Scene`.
2. Create a `THREE.OrthographicCamera` configured to match the canvas dimensions (`state.canvasW`, `state.canvasH`), so coordinates map 1:1 with pixels.
3. Create a `THREE.WebGLRenderer` with `preserveDrawingBuffer: true` (needed for export later).
4. Append the renderer's DOM element to the `#canvas-container`.
5. Handle window resize events to update the camera frustum and renderer size.

## Verification
A black canvas should render in the container without errors.

## Rollback
Revert `script.js` to the previous commit.