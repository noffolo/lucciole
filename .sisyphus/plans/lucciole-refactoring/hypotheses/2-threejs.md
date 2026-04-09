## Hypothesis 2: Move to Three.js (WebGL)

### Description
Completely rewrite the rendering engine using Three.js. Utilize `InstancedMesh` or `Points` for rendering particles, and implement a GPGPU (General-Purpose computing on Graphics Processing Units) approach for particle physics (FBO particles) to handle hundreds of thousands of particles. Use Three.js post-processing (EffectComposer, UnrealBloomPass) for the "WOW" glow effect.

### Pros
- Maximum performance: can handle 100k+ particles at 60fps.
- Industry-standard for 3D/WebGL in the browser.
- Built-in, high-quality post-processing effects (Bloom, Trails).
- True "WOW" factor is easily achievable.

### Cons
- Complete rewrite of the rendering and physics logic.
- Steeper learning curve for GPGPU and Three.js specifics.
- Adds a heavier dependency (Three.js), though it can be loaded via CDN.

### Complexity (1-10): 8
### Risk Level (1-10): 6
### Time Estimate: 4-6 days

### Assumptions
- The target audience/devices can support WebGL2 (required for modern GPGPU).
- The typography-to-particle logic can be adapted to generate initial positions for the GPU.

### Validation Method
Build a proof-of-concept Three.js scene with `Points` and `UnrealBloomPass` to verify the visual quality and performance with 50k particles.