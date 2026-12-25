/* AuraStitch Script */

const DMC_PALETTE = [
    { code: 'DMC 666', name: 'Bright Red', hex: '#c93b2b' },
    { code: 'DMC 321', name: 'Christmas Red', hex: '#b81424' },
    { code: 'DMC 3341', name: 'Apricot', hex: '#f09b84' },
    { code: 'DMC 725', name: 'Topaz', hex: '#f8d242' },
    { code: 'DMC 907', name: 'Parrot Green', hex: '#58d348' },
    { code: 'DMC 701', name: 'Christmas Green', hex: '#318c34' },
    { code: 'DMC 3848', name: 'Teal Medium', hex: '#26919e' },
    { code: 'DMC 798', name: 'Delft Blue Dark', hex: '#235d9e' },
    { code: 'DMC 553', name: 'Violet', hex: '#87429e' },
    { code: 'DMC 310', name: 'Black', hex: '#111111' },
    { code: 'DMC B5200', name: 'Snow White', hex: '#ffffff' },
    { code: 'DMC 415', name: 'Pearl Gray', hex: '#c8cbd0' }
];

let state = {
    projectName: 'Botanical Meadow Sampler',
    fabricCount: 14,
    unit: 'inches',
    targetWidth: 6.0,
    targetHeight: 6.0,
    strands: 2,
    seamAllowance: 2.5,
    activeColor: DMC_PALETTE[0].hex,
    zoom: 1.0,
    gridWidth: 84,
    gridHeight: 84,
    stitches: {} // key: "x,y", value: hex
};

// DOM Elements
const projectNameInput = document.getElementById('projectName');
const fabricCountSelect = document.getElementById('fabricCount');
const unitSelect = document.getElementById('unitSelect');
const targetWidthInput = document.getElementById('targetWidth');
const targetHeightInput = document.getElementById('targetHeight');
const strandsCountSelect = document.getElementById('strandsCount');
const seamAllowanceInput = document.getElementById('seamAllowance');
const recalcBtn = document.getElementById('recalcBtn');
const resetGridBtn = document.getElementById('resetGridBtn');

const resStitches = document.getElementById('resStitches');
const resStitchesSub = document.getElementById('resStitchesSub');
const resFabricSize = document.getElementById('resFabricSize');
const resSkeins = document.getElementById('resSkeins');

const paletteContainer = document.getElementById('paletteContainer');
const activeColorDot = document.getElementById('activeColorDot');
const activeColorName = document.getElementById('activeColorName');

const zoomInBtn = document.getElementById('zoomInBtn');
const zoomOutBtn = document.getElementById('zoomOutBtn');
const exportJsonBtn = document.getElementById('exportJsonBtn');
const importJsonBtn = document.getElementById('importJsonBtn');
const importFile = document.getElementById('importFile');

const canvas = document.getElementById('stitchCanvas');
const ctx = canvas.getContext('2d');

function init() {
    loadFromLocalStorage();
    renderPalette();
    setupEventListeners();
    recalculate();
}

function renderPalette() {
    paletteContainer.innerHTML = '';
    DMC_PALETTE.forEach(item => {
        const div = document.createElement('div');
        div.className = `palette-item ${state.activeColor === item.hex ? 'active' : ''}`;
        div.innerHTML = `
            <span class="palette-color-dot" style="background-color: ${item.hex};"></span>
            <span class="palette-text">${item.code}</span>
        `;
        div.addEventListener('click', () => {
            state.activeColor = item.hex;
            activeColorDot.style.backgroundColor = item.hex;
            activeColorName.textContent = `${item.code} (${item.name})`;
            renderPalette();
        });
        paletteContainer.appendChild(div);
    });
}

function recalculate() {
    state.projectName = projectNameInput.value || 'Untitled Project';
    state.fabricCount = parseInt(fabricCountSelect.value, 10);
    state.unit = unitSelect.value;
    state.targetWidth = parseFloat(targetWidthInput.value) || 1;
    state.targetHeight = parseFloat(targetHeightInput.value) || 1;
    state.strands = parseInt(strandsCountSelect.value, 10);
    state.seamAllowance = parseFloat(seamAllowanceInput.value) || 0;

    // Calculate grid dimensions
    state.gridWidth = Math.round(state.targetWidth * state.fabricCount);
    state.gridHeight = Math.round(state.targetHeight * state.fabricCount);

    const totalStitches = state.gridWidth * state.gridHeight;
    resStitches.textContent = totalStitches.toLocaleString();
    resStitchesSub.textContent = `${state.gridWidth} × ${state.gridHeight} grid`;

    // Fabric cut size including seam allowance on both sides
    const cutWidthVal = state.targetWidth + (state.seamAllowance * 2);
    const cutHeightVal = state.targetHeight + (state.seamAllowance * 2);
    const unitLabel = state.unit === 'inches' ? 'in' : 'cm';
    resFabricSize.textContent = `${cutWidthVal.toFixed(1)} × ${cutHeightVal.toFixed(1)} ${unitLabel}`;

    // Floss estimation: ~1 skein (8m) per 2000 stitches with 2 strands approx, scaled by strands
    // Standard DMC skein has 8 meters (~315 inches). 1 cross-stitch takes about 2 inches of floss per strand.
    const inchesPerStitch = state.strands * 2.0;
    const totalInchesNeeded = totalStitches * inchesPerStitch;
    const inchesPerSkein = 315;
    const estSkeins = Math.max(1, Math.ceil(totalInchesNeeded / inchesPerSkein));
    resSkeins.textContent = `${estSkeins} skeins total`;

    resizeCanvas();
    drawCanvas();
    saveToLocalStorage();
}

function resizeCanvas() {
    const cellSize = Math.max(8, Math.round(16 * state.zoom));
    canvas.width = state.gridWidth * cellSize;
    canvas.height = state.gridHeight * cellSize;
    drawCanvas();
}

function drawCanvas() {
    const cellSize = Math.max(8, Math.round(16 * state.zoom));
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw filled stitches
    for (const key in state.stitches) {
        const [x, y] = key.split(',').map(Number);
        if (x < state.gridWidth && y < state.gridHeight) {
            ctx.fillStyle = state.stitches[key];
            ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
            
            // Draw an X pattern inside for cross-stitch realism if zoom is large enough
            if (cellSize >= 14) {
                ctx.strokeStyle = 'rgba(0,0,0,0.15)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x * cellSize, y * cellSize);
                ctx.lineTo((x + 1) * cellSize, (y + 1) * cellSize);
                ctx.moveTo((x + 1) * cellSize, y * cellSize);
                ctx.lineTo(x * cellSize, (y + 1) * cellSize);
                ctx.stroke();
            }
        }
    }

    // Draw Grid Lines
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 0.5;
    ctx.beginPath();

    for (let x = 0; x <= state.gridWidth; x++) {
        ctx.moveTo(x * cellSize, 0);
        ctx.lineTo(x * cellSize, canvas.height);
    }
    for (let y = 0; y <= state.gridHeight; y++) {
        ctx.moveTo(0, y * cellSize);
        ctx.lineTo(canvas.width, y * cellSize);
    }
    ctx.stroke();

    // Draw 10x10 bold grid markers
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = 0; x <= state.gridWidth; x += 10) {
        ctx.moveTo(x * cellSize, 0);
        ctx.lineTo(x * cellSize, canvas.height);
    }
    for (let y = 0; y <= state.gridHeight; y += 10) {
        ctx.moveTo(0, y * cellSize);
        ctx.lineTo(canvas.width, y * cellSize);
    }
    ctx.stroke();
}

let isDrawing = false;

function handleCanvasInteraction(e, isErasing) {
    const rect = canvas.getBoundingClientRect();
    const cellSize = Math.max(8, Math.round(16 * state.zoom));
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const gridX = Math.floor(mouseX / cellSize);
    const gridY = Math.floor(mouseY / cellSize);

    if (gridX >= 0 && gridX < state.gridWidth && gridY >= 0 && gridY < state.gridHeight) {
        const key = `${gridX},${gridY}`;
        if (isErasing || e.shiftKey) {
            delete state.stitches[key];
        } else {
            state.stitches[key] = state.activeColor;
        }
        drawCanvas();
    }
}

function setupEventListeners() {
    recalcBtn.addEventListener('click', recalculate);
    
    resetGridBtn.addEventListener('click', () => {
        if (confirm('Clear all stitches on the design canvas?')) {
            state.stitches = {};
            drawCanvas();
            saveToLocalStorage();
        }
    });

    zoomInBtn.addEventListener('click', () => {
        if (state.zoom < 2.5) {
            state.zoom += 0.25;
            resizeCanvas();
        }
    });

    zoomOutBtn.addEventListener('click', () => {
        if (state.zoom > 0.5) {
            state.zoom -= 0.25;
            resizeCanvas();
        }
    });

    canvas.addEventListener('mousedown', (e) => {
        isDrawing = true;
        handleCanvasInteraction(e, e.button === 2);
    });

    canvas.addEventListener('mousemove', (e) => {
        if (isDrawing) {
            handleCanvasInteraction(e, e.buttons === 2);
        }
    });

    window.addEventListener('mouseup', () => {
        if (isDrawing) {
            isDrawing = false;
            saveToLocalStorage();
        }
    });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    exportJsonBtn.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `${state.projectName.toLowerCase().replace(/\s+/g, '-')}-aurastitch.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    importJsonBtn.addEventListener('click', () => {
        importFile.click();
    });

    importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(event) {
            try {
                const parsed = JSON.parse(event.target.result);
                if (parsed && parsed.gridWidth && parsed.stitches) {
                    state = parsed;
                    projectNameInput.value = state.projectName;
                    fabricCountSelect.value = state.fabricCount;
                    unitSelect.value = state.unit;
                    targetWidthInput.value = state.targetWidth;
                    targetHeightInput.value = state.targetHeight;
                    strandsCountSelect.value = state.strands;
                    seamAllowanceInput.value = state.seamAllowance;
                    renderPalette();
                    recalculate();
                    alert('Pattern successfully imported!');
                } else {
                    alert('Invalid pattern file format.');
                }
            } catch (err) {
                alert('Error parsing JSON file.');
            }
        };
        reader.readAsText(file);
    });
}

function saveToLocalStorage() {
    try {
        localStorage.setItem('aurastitch_state', JSON.stringify(state));
    } catch (e) {
        // Storage disabled or quota exceeded
    }
}

function loadFromLocalStorage() {
    try {
        const saved = localStorage.getItem('aurastitch_state');
        if (saved) {
            const parsed = JSON.parse(saved);
            state = { ...state, ...parsed };
            projectNameInput.value = state.projectName;
            fabricCountSelect.value = state.fabricCount;
            unitSelect.value = state.unit;
            targetWidthInput.value = state.targetWidth;
            targetHeightInput.value = state.targetHeight;
            strandsCountSelect.value = state.strands;
            seamAllowanceInput.value = state.seamAllowance;
            if (state.activeColor) {
                const matched = DMC_PALETTE.find(p => p.hex === state.activeColor);
                if (matched) {
                    activeColorDot.style.backgroundColor = matched.hex;
                    activeColorName.textContent = `${matched.code} (${matched.name})`;
                }
            }
        }
    } catch (e) {
        // Fallback to default state
    }
}

window.addEventListener('DOMContentLoaded', init);
