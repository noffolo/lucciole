/**
 * Lucciole v3.9 - Decoupled Controls & Continuous Trails
 * Independent Speed/Wiggle, continuous light paths, and total animation stop.
 */

let font = null;
let particles = [];
let hitMap;
let mainCanvas;

// MediaRecorder state
let mediaRecorder;
let recordedChunks = [];
let isRecording = false;

// UI State
const state = {
    text: "come\nlucciole\nnelle\ntenebre",
    fontSize: 300,
    lineHeight: 0.85,
    particleCount: 600,
    particleSpeed: 1.5,
    trailLength: 3,
    particleRadius: 4,
    wiggle: 0.8,
    escapeRate: 1,
    blinkRate: 50,
    isAnimated: true,
    canvasW: 1080,
    canvasH: 1350,
    previewZoom: 0.4,
    bgColor: "#050505",
    shapeColor: "#ffd700",
    trailColor: "#ffd700",
    exportFormat: "png",
    videoDuration: 5,
    videoFps: 30
};

function setup() {
    pixelDensity(1);

    const canvasElement = createCanvas(state.canvasW, state.canvasH);
    canvasElement.parent('canvas-container');
    mainCanvas = canvasElement.elt;
    
    recreateHitMap();
    initUI();
    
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
    background(state.bgColor);

    // Update and draw particles
    for (let p of particles) {
        if (state.isAnimated) {
            p.update();
            p.checkBoundaries();
        }
        p.display();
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

        let headCol = color(state.shapeColor);
        let tailCol = color(state.trailColor);
        
        // CONTINUOUS TRAIL RENDERING (Line-based)
        if (this.history.length > 1) {
            noFill();
            strokeCap(ROUND);
            strokeWeight(this.size);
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
        fill(state.shapeColor);
        
        let targetX = this.pos.x;
        let targetY = this.pos.y;
        
        // Apply visual jitter only if animated
        if (state.isAnimated) {
            targetX += random(-state.wiggle, state.wiggle);
            targetY += random(-state.wiggle, state.wiggle);
        }
        
        // Final alpha from blink
        let c = color(state.shapeColor);
        fill(red(c), green(c), blue(c), blinkAlpha);
        ellipse(targetX, targetY, this.size);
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
    
    lines.forEach((line, i) => {
        let y = hitMap.height/2 + (i - lines.length/2 + 0.5) * lineH;
        hitMap.text(line, 80, y);
    });
    
    hitMap.loadPixels();
    findParticlesInPixels();
}

function refreshWithOpenType() {
    const lines = state.text.split('\n');
    let totalHeight = lines.length * state.fontSize * state.lineHeight;
    let startY = (hitMap.height - totalHeight) / 2 + state.fontSize * 0.8;
    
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
        'bg-color': 'bgColor', 'shape-color': 'shapeColor', 'trail-color': 'trailColor',
        'export-format': 'exportFormat', 'preview-zoom': 'previewZoom',
        'video-duration': 'videoDuration', 'video-fps': 'videoFps'
    };

    for (let id in inputs) {
        const el = document.getElementById(id);
        if (!el) continue;
        const prop = inputs[id];
        el.addEventListener('input', (e) => {
            let val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
            if (e.target.type === 'number' || e.target.type === 'range') val = parseFloat(val);
            state[prop] = val;
            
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
        if (e.target.value === 'webm' || e.target.value === 'mp4') {
            vidSettings.style.display = 'flex';
        } else {
            vidSettings.style.display = 'none';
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

    const mainArea = document.getElementById('main-area');
    mainArea.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const zoomChange = e.deltaY * -0.01;
            state.previewZoom = Math.max(0.05, Math.min(3, state.previewZoom + zoomChange));
            
            document.getElementById('preview-zoom').value = state.previewZoom;
            updatePreviewZoom();
            const v = document.getElementById('zoom-value');
            if (v) v.innerText = Math.round(state.previewZoom * 100) + '%';
        }
    }, { passive: false });
}

function updatePreviewZoom() {
    const c = document.querySelector('canvas');
    if (c) c.style.transform = `scale(${state.previewZoom})`;
}

function handleExport() {
    if (state.exportFormat === 'png' || state.exportFormat === 'jpg') {
        saveCanvas('lucciole_export', state.exportFormat);
    } else if (state.exportFormat === 'svg') {
        exportSVG();
    } else if (state.exportFormat === 'webm' || state.exportFormat === 'mp4') {
        startRecording(state.exportFormat);
    }
}

function exportSVG() {
    let svg = `<svg width="${state.canvasW}" height="${state.canvasH}" xmlns="http://www.w3.org/2000/svg">`;
    svg += `<rect width="100%" height="100%" fill="${state.bgColor}"/>`;
    const tCol = color(state.trailColor);
    const headCol = color(state.shapeColor);
    
    particles.forEach(p => {
        if (p.history.length > 1) {
            for (let i = 0; i < p.history.length - 1; i++) {
                let p1 = p.history[i];
                let p2 = p.history[i+1];
                let pct = i / p.history.length;
                let op = map(i, 0, p.history.length, 0, 0.7);
                let c = lerpColor(tCol, headCol, pct);
                let h = "#" + hex(Math.round(red(c)), 2) + hex(Math.round(green(c)), 2) + hex(Math.round(blue(c)), 2);
                svg += `<line x1="${p1.x.toFixed(2)}" y1="${p1.y.toFixed(2)}" x2="${p2.x.toFixed(2)}" y2="${p2.y.toFixed(2)}" stroke="${h}" stroke-width="${p.size.toFixed(2)}" stroke-opacity="${op.toFixed(2)}" stroke-linecap="round" />`;
            }
        }
        svg += `<circle cx="${p.pos.x.toFixed(2)}" cy="${p.pos.y.toFixed(2)}" r="${(p.size/2).toFixed(2)}" fill="${state.shapeColor}" />`;
    });
    svg += `</svg>`;
    saveAs(new Blob([svg], {type: "image/svg+xml"}), "lucciole.svg");
}

function startRecording(format) {
    if (isRecording) return;
    recordedChunks = [];
    const stream = mainCanvas.captureStream(state.videoFps);
    
    let mimeType = format === 'mp4' ? 'video/mp4' : 'video/webm';
    
    // Controlla se il browser supporta l'export nativo in MP4, altrimenti fallback a WebM
    if (format === 'mp4' && !MediaRecorder.isTypeSupported('video/mp4')) {
        alert('Il formato MP4 non è supportato nativamente da questo browser per la registrazione diretta. Verrà utilizzato WebM come fallback. Per esportare in MP4 prova a utilizzare Safari o versioni recenti di Edge.');
        mimeType = 'video/webm';
        format = 'webm';
    }

    mediaRecorder = new MediaRecorder(stream, { mimeType: mimeType });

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
