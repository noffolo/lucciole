# Plan: Lucciole Refactoring

**Created:** 2026-04-09
**Status:** ready
**Complexity:** Medium
**Estimated Time:** 3-5 days

## Executive Summary
Transition the Lucciole rendering engine from 2D Canvas (p5.js) to WebGL using Three.js (`THREE.Points` and `UnrealBloomPass`). This approach maximizes performance for 100k+ particles while delivering the requested "WOW" artistic glow effect, all while maintaining the vanilla JS (no-bundler) architecture via ES modules.

## Recommended Approach
**Three.js with THREE.Points and UnrealBloomPass**
This approach provides the best balance of visual fidelity, ecosystem support, and manageable complexity. It bypasses the 2D canvas CPU bottlenecks and leverages built-in post-processing for the neon glow effect.

## Key Decisions
- **Rendering Engine:** Three.js (WebGL) instead of p5.js WEBGL or raw WebGL.
- **Architecture:** Maintain vanilla JS without a bundler by using ES modules via Import Maps.
- **Typography:** Retain `opentype.js` and the hidden 2D canvas to generate the text hit-map, extracting alpha pixels into a `Float32Array`.
- **Physics:** Keep physics on the CPU initially (updating `Float32Array` directly) to simplify migration, with a clear path to GPGPU if particle counts exceed 200k.

## Task Breakdown
| # | Task | Status | Time |
|---|------|--------|------|
| 1 | Setup Three.js via Import Maps | [ ] | ~1h |
| 2 | Port Typography Logic to Float32Array | [ ] | ~2h |
| 3 | Setup Three.js Scene & Camera | [ ] | ~2h |
| 4 | Implement THREE.Points Particle System | [ ] | ~4h |
| 5 | Add UnrealBloomPass Post-Processing | [ ] | ~3h |
| 6 | Port Physics Loop (Noise/Wiggle) | [ ] | ~8h |
| 7 | Update Export Logic (Image/Video) | [ ] | ~4h |

## Risks
- **Loss of continuous line trails:** Replicating p5's history array trails in Three.js requires `THREE.LineSegments` or a fade-out feedback shader, which is more complex than simple `THREE.Points`.
  - *Mitigation:* Start with point sprites and a feedback shader for trails, or accept a visual shift to glowing points.
- **CPU bottleneck:** If particle count exceeds ~200k, CPU-side physics (noise/wiggle) will lag.
  - *Mitigation:* Optimize array iteration. If necessary, escalate to GPGPU (ShaderMaterial) physics.
- **Export Resolution:** High-res image exports with post-processing require careful resizing of the WebGLRenderTarget.
  - *Mitigation:* Ensure `preserveDrawingBuffer: true` is set and handle resize events carefully during export.

## Next Steps
1. Review this plan.
2. Run `/start-work lucciole-refactoring` to begin execution.