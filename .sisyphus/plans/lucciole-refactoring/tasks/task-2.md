# Task: Port Typography Logic to Float32Array

**Status:** pending
**Estimated Time:** ~2h
**Depends On:** task-1

## Goal
Adapt the existing typography-to-pixel logic to output a `Float32Array` of coordinates instead of instantiating `Firefly` objects.

## Files Involved
- Modify: `script.js`

## Steps
1. Keep the `hitMap` creation logic, but use a standard 2D canvas instead of p5's `createGraphics`.
2. Rewrite `refreshWithSystemFont` and `refreshWithOpenType` to use standard Canvas 2D API methods (`fillText`, `bezierCurveTo`, etc.).
3. Rewrite `findParticlesInPixels`. Instead of pushing `new Firefly()`, calculate the total number of particles needed.
4. Create a `Float32Array` of size `particleCount * 3` (for x, y, z).
5. Populate the array with the valid coordinates found in the pixel data.

## Verification
Log the generated `Float32Array` to the console. Verify its length is correct and it contains valid coordinate numbers.

## Rollback
Revert `script.js` to the previous commit.