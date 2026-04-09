## Hypothesis 3: Optimize 2D Canvas (Typed Arrays & OffscreenCanvas)

### Description
Stick to the current 2D Canvas approach but heavily optimize it. Replace object-oriented particles (`Firefly` class) with a Data-Oriented Design (DOD) using Typed Arrays (`Float32Array` for positions, velocities, etc.). Move physics calculations to a Web Worker. Optimize rendering by minimizing state changes and using `OffscreenCanvas`.

### Pros
- No new dependencies, keeps the project "vanilla".
- No need to learn WebGL/Shaders.
- Significant performance boost over the current object-oriented approach.

### Cons
- Hard limit on performance: 2D Canvas will never match WebGL for particle rendering.
- Achieving a true "WOW" glow effect is computationally expensive in 2D (requires multiple draw passes or expensive blur filters).
- Code becomes harder to read and maintain due to Typed Arrays and Web Workers.

### Complexity (1-10): 7
### Risk Level (1-10): 4
### Time Estimate: 3-5 days

### Assumptions
- Typed Arrays and Web Workers will provide enough of a performance boost to meet the user's expectations.
- The visual quality can be improved without tanking the framerate.

### Validation Method
Refactor a small portion of the particle system to use Typed Arrays and measure the FPS difference compared to the current implementation.