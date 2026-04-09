# Task: Port Physics Loop (Noise/Wiggle)

**Status:** pending
**Estimated Time:** ~8h
**Depends On:** task-5

## Goal
Implement the particle movement logic (noise flow, wiggle) by updating the `Float32Array` on the CPU every frame.

## Files Involved
- Modify: `script.js`

## Steps
1. Create additional Typed Arrays if needed (e.g., for velocities, noise offsets, colors).
2. In the animation loop, iterate over the particle arrays.
3. Apply the noise-based flow and random wiggle to the velocities, then update the positions.
4. Implement boundary checking (bouncing off edges or text boundaries).
5. Set `geometry.attributes.position.needsUpdate = true` after the loop.
6. (Optional) Implement a feedback shader or `LineSegments` if continuous trails are strictly required, otherwise rely on bloom for motion blur.

## Verification
Particles should move smoothly according to the speed and wiggle parameters. Performance should remain high (60fps) for at least 50k-100k particles.

## Rollback
Revert `script.js` to the previous commit.