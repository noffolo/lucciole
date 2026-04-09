# Task: Update Export Logic (Image/Video)

**Status:** pending
**Estimated Time:** ~4h
**Depends On:** task-6

## Goal
Adapt the export functions to work with the Three.js renderer.

## Files Involved
- Modify: `script.js`

## Steps
1. Update `exportRaster()`: Use `renderer.domElement.toDataURL()` or `toBlob()` to capture the image. Handle high-res scaling by temporarily resizing the renderer and composer, rendering a frame, and resizing back.
2. Update `startRecording()`: Use `renderer.domElement.captureStream()` for video export.
3. Ensure UI controls correctly trigger these updated functions.

## Verification
Test exporting PNG, JPG, and WebM/MP4. The exported files should match the visual output on the canvas.

## Rollback
Revert `script.js` to the previous commit.