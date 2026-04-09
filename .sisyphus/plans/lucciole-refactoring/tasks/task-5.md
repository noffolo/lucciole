# Task: Add UnrealBloomPass Post-Processing

**Status:** pending
**Estimated Time:** ~3h
**Depends On:** task-4

## Goal
Integrate `EffectComposer` to add the neon glow effect.

## Files Involved
- Modify: `script.js`

## Steps
1. Initialize `EffectComposer` with the renderer.
2. Add a `RenderPass` for the main scene.
3. Add an `UnrealBloomPass`. Configure its `strength`, `radius`, and `threshold` based on UI state or sensible defaults.
4. Update the animation loop to call `composer.render()` instead of `renderer.render()`.

## Verification
The particles should now have a visible, soft glow around them.

## Rollback
Revert `script.js` to the previous commit.