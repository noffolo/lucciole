## Hypothesis 1: Keep p5.js but use WEBGL mode

### Description
Migrate the current 2D Canvas implementation to p5.js WEBGL mode. Use custom shaders for particle rendering and post-processing (bloom/glow) to achieve the "fireflies" effect.

### Pros
- Familiar API, minimal rewrite of the core logic.
- Built-in support for shaders in p5.js.
- Better performance than 2D Canvas for high particle counts.

### Cons
- p5.js WEBGL mode can be clunky and has limitations compared to raw WebGL or Three.js.
- Still has some overhead from the p5.js abstraction.
- Managing complex post-processing pipelines in p5.js WEBGL is not as straightforward as Three.js.

### Complexity (1-10): 6
### Risk Level (1-10): 5
### Time Estimate: 2-3 days

### Assumptions
- p5.js WEBGL mode can handle the required particle count (e.g., 10k-50k) smoothly.
- Custom shaders can achieve the desired visual fidelity.

### Validation Method
Create a small prototype in p5.js WEBGL mode with 10k particles and a simple bloom shader to test performance.