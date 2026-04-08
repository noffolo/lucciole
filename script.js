/**
 * Lucciole v3.9 - Decoupled Controls & Continuous Trails
 * Independent Speed/Wiggle, continuous light paths, and total animation stop.
 */

let font = null;
let particles = [];
let hitMap;
let mainCanvas;
let compositeCanvas;
let compositeCtx;
// MediaRecorder state
let mediaRecorder;
let recordedChunks = [];
let isRecording = false;

function getRandomYellowHex() {
    const h = Math.floor(Math.random() * 20) + 40; 
    const s = Math.floor(Math.random() * 30) + 70; 
    const l = Math.floor(Math.random() * 20) + 45; 
    
    const l_norm = l / 100;
    const a = s * Math.min(l_norm, 1 - l_norm) / 100;
    const f = n => {
        const k = (n + h / 30) % 12;
        const color = l_norm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
        return Math.round(255 * color).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
}

const state = {
    text: "come\nlucciole\nnelle\ntenebre",
    fontSize: 300,
    lineHeight: 0.85,
    particleCount: 600,
    particleSpeed: 0,
    trailLength: 5,
    particleRadius: 6,
    wiggle: 6.8,
    escapeRate: 26,
    blinkRate: 40,
    isAnimated: true,
    canvasW: 1080,
    canvasH: 1350,
    previewZoom: 0.4,
    bgColor: "#050505",
    palette: [getRandomYellowHex(), getRandomYellowHex(), getRandomYellowHex(), getRandomYellowHex()],
    trailColor: "#ffd700",
    exportFormat: "png",
    exportScale: 1,
    videoDuration: 5,
    videoFps: 30
};

function setup() {
    const canvasElement = createCanvas(state.canvasW, state.canvasH);
    canvasElement.parent('canvas-container');
    mainCanvas = canvasElement.elt;
    mainCanvas.style.position = 'absolute';
    mainCanvas.style.top = '0';
    mainCanvas.style.left = '0';
    mainCanvas.style.zIndex = '2';
    
    document.getElementById('canvas-container').style.backgroundColor = state.bgColor;
    
    compositeCanvas = document.createElement('canvas');
    compositeCanvas.width = state.canvasW;
    compositeCanvas.height = state.canvasH;
    compositeCtx = compositeCanvas.getContext('2d', { willReadFrequently: true });
    
    blurLayer = createGraphics(state.canvasW, state.canvasH);
    let blurCanvasElt = blurLayer.elt;
    blurCanvasElt.id = 'blur-canvas';
    blurCanvasElt.style.position = 'absolute';
    blurCanvasElt.style.top = '0';
    blurCanvasElt.style.left = '0';
    blurCanvasElt.style.zIndex = '1';
    blurCanvasElt.style.filter = 'blur(4px)';
    document.getElementById('canvas-container').appendChild(blurCanvasElt);
    
    recreateHitMap();
    initUI();
    
    for(let i = 0; i < 4; i++) {
        const el = document.getElementById('shape-color-' + (i+1));
        if(el) el.value = state.palette[i];
    }
    
    frameRate(60);
    updatePreviewZoom();

    setTimeout(() => {
        refreshTypography();
        hideOverlay();
    }, 600); 
}

function recreateHitMap() {
    const c = document.createElement('canvas');
    c.width = state.canvasW;
    c.height = state.canvasH;
    c.getContext('2d', { willReadFrequently: true });
    
    hitMap = createGraphics(state.canvasW, state.canvasH, P2D, c);
    hitMap.pixelDensity(1);
}

function hideOverlay() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => { overlay.style.display = 'none'; }, 500);
    }
}

function draw() {
    clear(); 

    for (let p of particles) {
        if (state.isAnimated) {
            p.update();
            p.checkBoundaries();
        }
        if (p.isBlurred) {
            p.display(blurLayer);
        } else {
            p.display(window);
        }
    }
    
    if (isRecording) {
        compositeCtx.fillStyle = state.bgColor;
        compositeCtx.fillRect(0, 0, compositeCanvas.width, compositeCanvas.height);
        compositeCtx.filter = 'blur(4px)';
        compositeCtx.drawImage(blurLayer.canvas, 0, 0);
        compositeCtx.filter = 'none';
        compositeCtx.drawImage(mainCanvas, 0, 0);
    }
}

/**
 * Particle Class
 */
class Firefly {
    constructor(x, y) {
        this.pos = createVector(x, y);
        this.vel = p5.Vector.random2D().mult(random(0.5, 1.5) * state.particleSpeed);
        this.acc = createVector(0, 0);
        this.history = [];
        this.noiseOffset = random(1000);
        this.blinkOffset = random(2000);
        this.size = random(0.8, 1.2) * state.particleRadius;
        this.canEscape = (random(100) < state.escapeRate);
        
        this.myColor = random(state.palette);
        
        this.isBlurred = random(100) < 2;
        this.sizeMultiplier = random(0.97, 1.03);
    }

    update() {
        // DECOUPLED PHYSICS
        // 1. Directional Flow (controlled by Speed)
        let n = noise(this.pos.x * 0.01, this.pos.y * 0.01, frameCount * 0.02 + this.noiseOffset);
        let angle = n * TWO_PI * 4;
        let flow = p5.Vector.fromAngle(angle).mult(0.15 * state.particleSpeed);
        
        // 2. Local Agitation (controlled by Wiggle)
        let wiggleForce = p5.Vector.random2D().mult(state.wiggle);
        
        this.acc.add(flow);
        this.acc.add(wiggleForce);
        
        this.vel.add(this.acc);
        // Limit speed strictly to the speed parameter
        this.vel.limit(1.5 * state.particleSpeed + state.wiggle);
        this.pos.add(this.vel);
        this.acc.mult(0);

        this.history.push(this.pos.copy());
        while (this.history.length > state.trailLength) {
            this.history.shift();
        }
    }

    checkBoundaries() {
        if (this.pos.x < 0 || this.pos.x >= hitMap.width || this.pos.y < 0 || this.pos.y >= hitMap.height) {
            this.vel.mult(-0.8);
            return;
        }

        if (!this.canEscape) {
            let nextX = Math.floor(this.pos.x + this.vel.x * 2);
            let nextY = Math.floor(this.pos.y + this.vel.y * 2);
            
            if (nextX >= 0 && nextX < hitMap.width && nextY >= 0 && nextY < hitMap.height) {
                let index = (nextY * hitMap.width + nextX) * 4;
                if (hitMap.pixels && hitMap.pixels[index + 3] < 128) {
                    this.vel.mult(-0.8);
                    this.pos.add(this.vel);
                }
            }
        }
    }

    display() {
        // Blink logic only runs if animated
        let blinkAlpha = 255;
        if (state.isAnimated && state.blinkRate > 0) {
            let bNoise = noise(frameCount * 0.08 + this.blinkOffset);
            let threshold = state.blinkRate / 100;
            blinkAlpha = map(bNoise, threshold, threshold + 0.2, 0, 255);
            blinkAlpha = constrain(blinkAlpha, 0, 255);
        }
        
        if (blinkAlpha <= 0) return;

        let headCol = color(this.myColor);
        let tailCol = color(state.trailColor);
        
        let currentSize = this.size * this.sizeMultiplier;
        
        // CONTINUOUS TRAIL RENDERING (Line-based)
        if (this.history.length > 1) {
            noFill();
            strokeCap(ROUND);
            strokeWeight(currentSize);
            for (let i = 0; i < this.history.length - 1; i++) {
                let p1 = this.history[i];
                let p2 = this.history[i + 1];
                let pct = i / (this.history.length - 1);
                
                let currentCol = lerpColor(tailCol, headCol, pct);
                let alpha = map(i, 0, this.history.length, 0, 150) * (blinkAlpha / 255);
                stroke(red(currentCol), green(currentCol), blue(currentCol), alpha);
                line(p1.x, p1.y, p2.x, p2.y);
            }
        }

        // HEAD
        noStroke();
        fill(this.myColor);
        
        let targetX = this.pos.x;
        let targetY = this.pos.y;
        
        // Apply visual jitter only if animated
        if (state.isAnimated) {
            targetX += random(-state.wiggle, state.wiggle);
            targetY += random(-state.wiggle, state.wiggle);
        }
        
        // Final alpha from blink
        let c = color(this.myColor);
        fill(red(c), green(c), blue(c), blinkAlpha);
        ellipse(targetX, targetY, currentSize);
    }
}

/**
 * Font Engine
 */
async function loadCustomFont(urlOrBuffer) {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) { overlay.style.display = 'flex'; overlay.style.opacity = '1'; }

    try {
        if (typeof urlOrBuffer === 'string') {
            font = await opentype.load(urlOrBuffer);
        } else {
            font = opentype.parse(urlOrBuffer);
        }
        refreshTypography();
    } catch (e) {
        console.error("Font Loading Failed", e);
        alert("Errore font.");
    } finally {
        hideOverlay();
    }
}

function refreshTypography() {
    if (!hitMap) return;
    particles = [];
    hitMap.clear();
    hitMap.background(0, 0); 

    if (font) {
        refreshWithOpenType();
    } else {
        refreshWithSystemFont();
    }
}

function refreshWithSystemFont() {
    hitMap.fill(255);
    hitMap.noStroke();
    hitMap.textAlign(LEFT, CENTER);
    hitMap.textSize(state.fontSize);
    hitMap.textFont('sans-serif');
    
    const lines = state.text.split('\n');
    const lineH = state.fontSize * state.lineHeight;
    const totalHeight = lines.length * lineH;
    let startY = (hitMap.height - totalHeight) / 2 + (lineH / 2);
    
    lines.forEach((line, i) => {
        let y = startY + (i * lineH);
        hitMap.text(line, 80, y);
    });
    
    hitMap.loadPixels();
    findParticlesInPixels();
}

function refreshWithOpenType() {
    const lines = state.text.split('\n');
    const lineH = state.fontSize * state.lineHeight;
    
    const ascender = font.ascender || 800;
    const descender = font.descender || -200;
    const unitsPerEm = font.unitsPerEm || 1000;
    const fontScale = state.fontSize / unitsPerEm;
    const trueFontHeight = (ascender - descender) * fontScale;
    
    const totalHeight = ((lines.length - 1) * lineH) + trueFontHeight;
    let startY = (hitMap.height - totalHeight) / 2 + (ascender * fontScale);
    
    hitMap.fill(255);
    hitMap.noStroke();
    
    lines.forEach((line, lineIndex) => {
        if (!line.trim()) return;
        const glyphs = font.stringToGlyphs(line);
        let xOffset = 0;
        
        const lineStartX = 80; 
        const lineY = startY + lineIndex * state.fontSize * state.lineHeight;
        
        glyphs.forEach((glyph) => {
            if (glyph.unicode === 32) {
                xOffset += glyph.advanceWidth * (state.fontSize / font.unitsPerEm);
                return;
            }
            const glyphPath = glyph.getPath(lineStartX + xOffset, lineY, state.fontSize);
            const ctx = hitMap.drawingContext;
            ctx.save();
            ctx.beginPath();
            glyphPath.commands.forEach(cmd => {
                if (cmd.type === 'M') ctx.moveTo(cmd.x, cmd.y);
                else if (cmd.type === 'L') ctx.lineTo(cmd.x, cmd.y);
                else if (cmd.type === 'C') ctx.bezierCurveTo(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y);
                else if (cmd.type === 'Q') ctx.quadraticCurveTo(cmd.x1, cmd.y1, cmd.x, cmd.y);
                else if (cmd.type === 'Z') ctx.closePath();
            });
            ctx.fill();
            ctx.restore();
            xOffset += glyph.advanceWidth * (state.fontSize / font.unitsPerEm);
        });
    });
    
    hitMap.loadPixels();
    findParticlesInPixels();
}

function findParticlesInPixels() {
    const availablePixels = [];
    const step = Math.max(1, Math.floor(400 / state.particleCount)); 
    
    for (let y = 0; y < hitMap.height; y += step) {
        for (let x = 0; x < hitMap.width; x += step) {
            let index = (y * hitMap.width + x) * 4;
            if (hitMap.pixels && hitMap.pixels[index + 3] > 128) {
                availablePixels.push({x, y});
            }
        }
    }
    
    if (availablePixels.length === 0) return;

    const charCount = state.text.replace(/\s/g, '').length || 1;
    const targetCount = state.particleCount * charCount;
    for (let i = 0; i < targetCount; i++) {
        let p = random(availablePixels);
        particles.push(new Firefly(p.x + random(-step/2, step/2), p.y + random(-step/2, step/2)));
    }
}

/**
 * UI & Events
 */
function initUI() {
    const inputs = {
        'text-input': 'text', 'font-size': 'fontSize', 'line-height': 'lineHeight',
        'particle-count': 'particleCount', 'particle-speed': 'particleSpeed',
        'trail-length': 'trailLength', 'particle-radius': 'particleRadius',
        'wiggle': 'wiggle', 'escape-rate': 'escapeRate', 'blink-rate': 'blinkRate',
        'is-animated': 'isAnimated', 'canvas-w': 'canvasW', 'canvas-h': 'canvasH',
        'bg-color': 'bgColor', 'trail-color': 'trailColor',
        'shape-color-1': 'palette_0', 'shape-color-2': 'palette_1',
        'shape-color-3': 'palette_2', 'shape-color-4': 'palette_3',
        'export-format': 'exportFormat', 'export-scale': 'exportScale', 'preview-zoom': 'previewZoom',
        'video-duration': 'videoDuration', 'video-fps': 'videoFps'
    };

    for (let id in inputs) {
        const el = document.getElementById(id);
        if (!el) continue;
        const prop = inputs[id];
        el.addEventListener('input', (e) => {
            let val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
            if (e.target.type === 'number' || e.target.type === 'range') val = parseFloat(val);
            
            if (prop.startsWith('palette_')) {
                const idx = parseInt(prop.split('_')[1]);
                state.palette[idx] = val;
            } else {
                state[prop] = val;
                if (id === 'bg-color') {
                    document.getElementById('canvas-container').style.backgroundColor = val;
                }
            }
            
            const valSpan = document.getElementById('val-' + id);
            if (valSpan) valSpan.innerText = val;
            
            if (id === 'preview-zoom') {
                updatePreviewZoom();
                const v = document.getElementById('zoom-value');
                if (v) v.innerText = Math.round(val * 100) + '%';
            } else if (id === 'canvas-w' || id === 'canvas-h') {
                resizeCanvas(state.canvasW, state.canvasH);
                recreateHitMap();
                refreshTypography();
            } else {
                refreshTypography();
            }
        });
    }

    document.getElementById('export-format').addEventListener('change', (e) => {
        const vidSettings = document.getElementById('video-settings');
        const rasSettings = document.getElementById('raster-settings');
        
        if (e.target.value === 'webm' || e.target.value === 'mp4') {
            vidSettings.style.display = 'flex';
            if (rasSettings) rasSettings.style.display = 'none';
        } else if (e.target.value === 'png' || e.target.value === 'jpg') {
            vidSettings.style.display = 'none';
            if (rasSettings) rasSettings.style.display = 'flex';
        } else {
            vidSettings.style.display = 'none';
            if (rasSettings) rasSettings.style.display = 'none';
        }
    });

    document.getElementById('font-facade').addEventListener('click', () => document.getElementById('font-upload').click());

    document.getElementById('font-upload').addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            document.getElementById('font-facade').innerText = file.name;
            const reader = new FileReader();
            reader.onload = (event) => loadCustomFont(event.target.result);
            reader.readAsArrayBuffer(file);
        }
    });

    document.getElementById('export-btn').addEventListener('click', handleExport);
    
    document.getElementById('save-state-btn').addEventListener('click', saveState);
    document.getElementById('load-state-upload').addEventListener('change', loadState);

    const mainArea = document.getElementById('main-area');
    mainArea.addEventListener('wheel', (e) => {
        e.preventDefault();
        const zoomChange = e.deltaY * -0.01;
        state.previewZoom = Math.max(0.05, Math.min(3, state.previewZoom + zoomChange));
        
        document.getElementById('preview-zoom').value = state.previewZoom;
        updatePreviewZoom();
        const v = document.getElementById('zoom-value');
        if (v) v.innerText = Math.round(state.previewZoom * 100) + '%';
    }, { passive: false });
}

function saveState() {
    const stateStr = JSON.stringify(state, null, 2);
    const blob = new Blob([stateStr], { type: "application/json" });
    saveAs(blob, "lucciole_preset.json");
}

function loadState(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const newState = JSON.parse(e.target.result);
            Object.assign(state, newState);
            
            // Update UI elements to reflect new state
            const inputs = {
                'text-input': 'text', 'font-size': 'fontSize', 'line-height': 'lineHeight',
                'particle-count': 'particleCount', 'particle-speed': 'particleSpeed',
                'trail-length': 'trailLength', 'particle-radius': 'particleRadius',
                'wiggle': 'wiggle', 'escape-rate': 'escapeRate', 'blink-rate': 'blinkRate',
                'is-animated': 'isAnimated', 'canvas-w': 'canvasW', 'canvas-h': 'canvasH',
                'bg-color': 'bgColor', 'trail-color': 'trailColor',
                'export-format': 'exportFormat', 'export-scale': 'exportScale', 'preview-zoom': 'previewZoom',
                'video-duration': 'videoDuration', 'video-fps': 'videoFps'
            };

            for (let id in inputs) {
                const el = document.getElementById(id);
                if (!el) continue;
                const prop = inputs[id];
                
                if (el.type === 'checkbox') {
                    el.checked = state[prop];
                } else {
                    el.value = state[prop];
                }
                
                const valSpan = document.getElementById('val-' + id);
                if (valSpan) valSpan.innerText = state[prop];
            }

            // Update palette UI
            for(let i = 0; i < 4; i++) {
                const el = document.getElementById('shape-color-' + (i+1));
                if(el) el.value = state.palette[i];
            }

            // Update visual properties
            document.getElementById('canvas-container').style.backgroundColor = state.bgColor;
            updatePreviewZoom();
            const v = document.getElementById('zoom-value');
            if (v) v.innerText = Math.round(state.previewZoom * 100) + '%';
            
            // Trigger visual updates
            resizeCanvas(state.canvasW, state.canvasH);
            if(blurLayer) blurLayer.resizeCanvas(state.canvasW, state.canvasH);
            if(compositeCanvas) { compositeCanvas.width = state.canvasW; compositeCanvas.height = state.canvasH; }
            
            recreateHitMap();
            refreshTypography();

            // Reset input so same file can be loaded again if needed
            document.getElementById('load-state-upload').value = '';

        } catch (err) {
            console.error("Error loading preset:", err);
            alert("File JSON non valido o corrotto.");
        }
    };
    reader.readAsText(file);
}

function updatePreviewZoom() {
    const c = document.querySelector('canvas');
    if (c) c.style.transform = `scale(${state.previewZoom})`;
}

function handleExport() {
    if (state.exportFormat === 'png' || state.exportFormat === 'jpg') {
        exportRaster();
    } else if (state.exportFormat === 'svg') {
        exportSVG();
    } else if (state.exportFormat === 'webm' || state.exportFormat === 'mp4') {
        startRecording(state.exportFormat);
    }
}

function exportRaster() {
    const mimeType = state.exportFormat === 'jpg' ? 'image/jpeg' : 'image/png';
    const quality = state.exportFormat === 'jpg' ? 0.98 : 1.0; 
    const scale = parseInt(state.exportScale) || 1;
    
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = state.canvasW * scale;
    exportCanvas.height = state.canvasH * scale;
    const ctx = exportCanvas.getContext('2d');
    
    ctx.fillStyle = state.bgColor;
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    
    if (scale > 1) {
        let hrGfx = createGraphics(state.canvasW * scale, state.canvasH * scale, P2D);
        hrGfx.pixelDensity(1);
        let hrBlur = createGraphics(state.canvasW * scale, state.canvasH * scale, P2D);
        hrBlur.pixelDensity(1);
        
        hrGfx.background(state.bgColor);
        
        for (let p of particles) {
            let targetCtx = p.isBlurred ? hrBlur : hrGfx;
            
            let headCol = color(p.myColor);
            let tailCol = color(state.trailColor);
            let blinkAlpha = 255;
            
            if (state.isAnimated && state.blinkRate > 0) {
                let bNoise = noise(frameCount * 0.08 + p.blinkOffset);
                let threshold = state.blinkRate / 100;
                blinkAlpha = map(bNoise, threshold, threshold + 0.2, 0, 255);
                blinkAlpha = constrain(blinkAlpha, 0, 255);
            }
            if (blinkAlpha <= 0) continue;
            
            let currentSize = p.size * p.sizeMultiplier * scale;
            
            if (p.history.length > 1) {
                targetCtx.noFill();
                targetCtx.strokeCap(ROUND);
                targetCtx.strokeWeight(currentSize);
                for (let i = 0; i < p.history.length - 1; i++) {
                    let p1 = p.history[i];
                    let p2 = p.history[i + 1];
                    let pct = i / (p.history.length - 1);
                    
                    let currentCol = lerpColor(tailCol, headCol, pct);
                    let alpha = map(i, 0, p.history.length, 0, 150) * (blinkAlpha / 255);
                    targetCtx.stroke(red(currentCol), green(currentCol), blue(currentCol), alpha);
                    
                    let p1Next = p.history[i+1];
                    targetCtx.line(p1.x * scale, p1.y * scale, p1Next.x * scale, p1Next.y * scale);
                }
            }

            targetCtx.noStroke();
            targetCtx.fill(red(headCol), green(headCol), blue(headCol), blinkAlpha);
            targetCtx.ellipse(p.pos.x * scale, p.pos.y * scale, currentSize);
        }
        
        ctx.filter = `blur(${4 * scale}px)`;
        ctx.drawImage(hrBlur.canvas, 0, 0, exportCanvas.width, exportCanvas.height);
        
        ctx.filter = 'none';
        ctx.drawImage(hrGfx.canvas, 0, 0, exportCanvas.width, exportCanvas.height);
        
        hrGfx.remove();
        hrBlur.remove();
        
    } else {
        ctx.filter = `blur(4px)`;
        ctx.drawImage(blurLayer.canvas, 0, 0, exportCanvas.width, exportCanvas.height);
        ctx.filter = 'none';
        ctx.drawImage(mainCanvas, 0, 0, exportCanvas.width, exportCanvas.height);
    }
    
    exportCanvas.toBlob((blob) => {
        saveAs(blob, `lucciole_${scale}x.${state.exportFormat}`);
    }, mimeType, quality);
}

function exportSVG() {
    let svg = `<svg width="${state.canvasW}" height="${state.canvasH}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="100%" height="100%" fill="${state.bgColor}"/>`;

    const tCol = color(state.trailColor);
    
    
    particles.forEach(p => {
        if (p.history.length > 1) {
            for (let i = 0; i < p.history.length - 1; i++) {
                let p1 = p.history[i];
                let p2 = p.history[i+1];
                let pct = i / p.history.length;
                let op = map(i, 0, p.history.length, 0, 0.7);
                let headCol = color(p.myColor);
                let c = lerpColor(tCol, headCol, pct);
                let h = "#" + hex(Math.round(red(c)), 2) + hex(Math.round(green(c)), 2) + hex(Math.round(blue(c)), 2);
                svg += `<line x1="${p1.x.toFixed(2)}" y1="${p1.y.toFixed(2)}" x2="${p2.x.toFixed(2)}" y2="${p2.y.toFixed(2)}" stroke="${h}" stroke-width="${p.size.toFixed(2)}" stroke-opacity="${op.toFixed(2)}" stroke-linecap="round" />`;
            }
        }
        svg += `<circle cx="${p.pos.x.toFixed(2)}" cy="${p.pos.y.toFixed(2)}" r="${(p.size/2).toFixed(2)}" fill="${p.myColor}" />`;
    });

    svg += `</svg>`;
    saveAs(new Blob([svg], {type: "image/svg+xml"}), "lucciole.svg");
}

function startRecording(format) {
    if (isRecording) return;
    recordedChunks = [];
    const stream = compositeCanvas.captureStream(state.videoFps);
    
    let mimeType = format === 'mp4' ? 'video/mp4' : 'video/webm';
    
    // Controlla se il browser supporta l'export nativo in MP4, altrimenti fallback a WebM
    if (format === 'mp4' && !MediaRecorder.isTypeSupported('video/mp4')) {
        alert('Il formato MP4 non è supportato nativamente da questo browser per la registrazione diretta. Verrà utilizzato WebM come fallback. Per esportare in MP4 prova a utilizzare Safari o versioni recenti di Edge.');
        mimeType = 'video/webm';
        format = 'webm';
    }

    // Forza Bitrate Video Altissimo (12 Mbps) per evitare compressione scadente del rumore
    mediaRecorder = new MediaRecorder(stream, { 
        mimeType: mimeType,
        videoBitsPerSecond: 12000000 
    });

    mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunks, { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `lucciole.${format}`;
        a.click();
    };

    mediaRecorder.start();
    isRecording = true;
    
    const exportBtn = document.getElementById('export-btn');
    exportBtn.disabled = true;
    
    let timeLeft = state.videoDuration;
    exportBtn.innerText = `REGISTRAZIONE (${timeLeft}s)...`;
    
    const interval = setInterval(() => {
        timeLeft--;
        if (timeLeft > 0) {
            exportBtn.innerText = `REGISTRAZIONE (${timeLeft}s)...`;
        }
    }, 1000);

    setTimeout(() => {
        clearInterval(interval);
        mediaRecorder.stop();
        isRecording = false;
        exportBtn.innerText = "Renderizza & Esporta";
        exportBtn.disabled = false;
    }, state.videoDuration * 1000);
}
