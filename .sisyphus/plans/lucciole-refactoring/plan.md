# Detailed Plan: Lucciole Refactoring to Three.js

## 1. Approach Comparison

| Approach | Complexity | Risk | Time | Pros | Cons |
|---|---|---|---|---|---|
| **Three.js (Recommended)** | 6/10 | 4/10 | 3-5 days | High performance (100k+), built-in bloom, industry standard. | Requires rewrite, learning curve for Three.js specifics. |
| **PixiJS (Alternative 1)** | 4/10 | 3/10 | 2-4 days | Simpler 2D WebGL API, built-in filters, faster implementation. | Less flexible for true 3D effects if needed later. |
| **WebGPU (Alternative 2)** | 10/10 | 8/10 | 2-3 weeks | Peak performance, compute shaders for physics. | High complexity, browser incompatibility risks. |
| **Raw WebGL (Alternative 3)** | 8/10 | 6/10 | 1-2 weeks | No heavy dependencies, fine-grained control. | Very verbose, requires writing all boilerplate and shaders from scratch. |

## 2. Architecture Decisions

### 2.1 Vanilla JS & ES Modules
To maintain the constraint of no build step, we will use ES modules via Import Maps in `index.html`. This allows us to import Three.js and its addons (like EffectComposer) directly from a CDN (e.g., unpkg or esm.sh).

### 2.2 Typography to Particles
The current logic using `opentype.js` to draw text to a hidden 2D canvas (`hitMap`) is solid. We will keep this. The change will be in `findParticlesInPixels()`: instead of creating `Firefly` objects, we will populate a `Float32Array` with the initial X, Y, Z coordinates.

### 2.3 Rendering: THREE.Points
We will use `THREE.BufferGeometry` and `THREE.Points`. This is the most efficient way to render thousands of particles in Three.js. We will use a custom `THREE.ShaderMaterial` or a textured `THREE.PointsMaterial` to give the particles a soft, glowing look.

### 2.4 Post-Processing: UnrealBloomPass
The "WOW" factor will come from `EffectComposer` and `UnrealBloomPass`. This will apply a high-quality bloom effect to the bright particles, creating the "fireflies in the dark" aesthetic.

### 2.5 Physics: CPU vs GPU
Initially, we will keep the physics (noise, wiggle, velocity) on the CPU. We will iterate over the `Float32Array` of positions every frame, update them, and set `geometry.attributes.position.needsUpdate = true`. This is easier to port from the current p5.js logic. If performance drops below 60fps at the target particle count, we will migrate the physics to a GPGPU approach using a custom ShaderMaterial.

## 3. Implementation Strategy

1.  **Setup:** Modify `index.html` to use Import Maps for Three.js. Remove p5.js.
2.  **Data Structure:** Refactor `script.js` to use Typed Arrays for particle data instead of the `Firefly` class.
3.  **Three.js Init:** Set up the Scene, OrthographicCamera (to match the 2D look), and WebGLRenderer.
4.  **Particle Mesh:** Create the `BufferGeometry` and `Points` object.
5.  **Post-Processing:** Add the `EffectComposer` and `UnrealBloomPass`.
6.  **Animation Loop:** Implement the `requestAnimationFrame` loop, updating the Typed Arrays and rendering the composer.
7.  **UI & Export:** Re-wire the UI controls to update Three.js materials/logic. Update the export functions to use `renderer.domElement`.

## 4. Risk Analysis & Mitigation

-   **Risk:** The continuous line trails from p5.js are hard to replicate with `THREE.Points`.
    -   **Mitigation:** We will use a feedback shader approach (rendering the previous frame with slight opacity) to create trails, or rely on the bloom effect to create a sense of motion blur.
-   **Risk:** Exporting high-resolution images with post-processing can cause WebGL context loss.
    -   **Mitigation:** Ensure `preserveDrawingBuffer: true` is set on the renderer. For high-res exports, we may need to temporarily resize the renderer, render a frame, extract the data, and resize back.