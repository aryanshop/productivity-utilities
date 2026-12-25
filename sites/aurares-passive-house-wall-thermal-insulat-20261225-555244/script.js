// Material Database: name, conductivity (W/mK), vapor resistance factor (mu) or default R per mm
const MATERIALS = {
    'drywall': { name: 'Gypsum Board', lambda: 0.21, mu: 10 },
    'vapor': { name: 'Poly Vapor Barrier', lambda: 0.33, mu: 50000 },
    'mineral': { name: 'Mineral Wool / Fiberglass', lambda: 0.035, mu: 1.3 },
    'eps': { name: 'Expanded Polystyrene (EPS)', lambda: 0.038, mu: 40 },
    'xps': { name: 'Extruded Polystyrene (XPS)', lambda: 0.034, mu: 100 },
    'osb': { name: 'OSB Board', lambda: 0.13, mu: 200 },
    'concrete': { name: 'Heavyweight Concrete', lambda: 2.10, mu: 80 },
    'brick': { name: 'Clay Brick Masonry', lambda: 0.70, mu: 10 },
    'air': { name: 'Air Gap (Unventilated)', lambda: 0.16, mu: 1 }
};

let wallLayers = [
    { type: 'drywall', thickness: 12.5 },
    { type: 'vapor', thickness: 0.2 },
    { type: 'mineral', thickness: 140 },
    { type: 'osb', thickness: 15 },
    { type: 'brick', thickness: 100 }
];

// DOM Elements
const extTempInput = document.getElementById('ext-temp');
const extRhInput = document.getElementById('ext-rh');
const intTempInput = document.getElementById('int-temp');
const intRhInput = document.getElementById('int-rh');
const layersContainer = document.getElementById('layers-container');
const btnAddLayer = document.getElementById('btn-add-layer');
const btnPresetStandard = document.getElementById('btn-preset-standard');
const btnExportReport = document.getElementById('btn-export-report');
const exportModal = document.getElementById('export-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCopyReport = document.getElementById('btn-copy-report');
const reportOutput = document.getElementById('report-output');

const valRTotal = document.getElementById('val-r-total');
const valUTotal = document.getElementById('val-u-total');
const valCondStatus = document.getElementById('val-cond-status');
const valCondDesc = document.getElementById('val-cond-desc');
const breakdownTableBody = document.querySelector('#breakdown-table tbody');
const canvas = document.getElementById('thermal-canvas');
const ctx = canvas.getContext('2d');

// Helper: Calculate Dew Point using Magnus-Tetens formula
function calculateDewPoint(tempC, rhPct) {
    const a = 17.27;
    const b = 237.7;
    const alpha = ((a * tempC) / (b + tempC)) + Math.log(rhPct / 100.0);
    return (b * alpha) / (a - alpha);
}

// Helper: Calculate saturation vapor pressure
function saturationVaporPressure(tempC) {
    return 610.78 * Math.exp((17.27 * tempC) / (tempC + 237.3));
}

function init() {
    setupEventListeners();
    renderLayers();
    runSimulation();
}

function setupEventListeners() {
    [extTempInput, extRhInput, intTempInput, intRhInput].forEach(input => {
        input.addEventListener('input', runSimulation);
    });

    btnAddLayer.addEventListener('click', () => {
        wallLayers.push({ type: 'mineral', thickness: 50 });
        renderLayers();
        runSimulation();
    });

    btnPresetStandard.addEventListener('click', () => {
        wallLayers = [
            { type: 'drywall', thickness: 12.5 },
            { type: 'mineral', thickness: 100 },
            { type: 'osb', thickness: 15 },
            { type: 'brick', thickness: 100 }
        ];
        renderLayers();
        runSimulation();
    });

    document.querySelectorAll('.chip').forEach(chip => {
        chip.addEventListener('click', () => {
            const matKey = chip.getAttribute('data-mat');
            let defaultThick = 50;
            if (matKey === 'drywall') defaultThick = 12.5;
            if (matKey === 'vapor') defaultThick = 0.2;
            if (matKey === 'osb') defaultThick = 15;
            if (matKey === 'brick') defaultThick = 100;
            
            wallLayers.push({ type: matKey, thickness: defaultThick });
            renderLayers();
            runSimulation();
        });
    });

    btnExportReport.addEventListener('click', () => {
        generateReportText();
        exportModal.classList.remove('hidden');
    });

    btnCloseModal.addEventListener('click', () => {
        exportModal.classList.add('hidden');
    });

    btnCopyReport.addEventListener('click', () => {
        reportOutput.select();
        navigator.clipboard.writeText(reportOutput.value);
        btnCopyReport.textContent = 'Copied!';
        setTimeout(() => btnCopyReport.textContent = 'Copy to Clipboard', 2000);
    });

    window.addEventListener('click', (e) => {
        if (e.target === exportModal) exportModal.classList.add('hidden');
    });
}

function renderLayers() {
    layersContainer.innerHTML = '';
    wallLayers.forEach((layer, index) => {
        const div = document.createElement('div');
        div.className = 'layer-item';
        
        let optionsHtml = '';
        for (const [key, val] of Object.entries(MATERIALS)) {
            optionsHtml += `<option value="${key}" ${layer.type === key ? 'selected' : ''}>${val.name}</option>`;
        }

        div.innerHTML = `
            <div class="layer-row">
                <select class="layer-type" data-index="${index}">${optionsHtml}</select>
                <input type="number" class="layer-thick" data-index="${index}" value="${layer.thickness}" min="0.1" step="0.1">
            </div>
            <div class="layer-actions">
                <span>Layer #${index + 1}</span>
                <button class="btn-delete" data-index="${index}">Remove</button>
            </div>
        `;
        layersContainer.appendChild(div);
    });

    // Bind dynamic inputs
    document.querySelectorAll('.layer-type').forEach(sel => {
        sel.addEventListener('change', (e) => {
            const idx = parseInt(e.target.getAttribute('data-index'));
            wallLayers[idx].type = e.target.value;
            runSimulation();
        });
    });

    document.querySelectorAll('.layer-thick').forEach(inp => {
        inp.addEventListener('input', (e) => {
            const idx = parseInt(e.target.getAttribute('data-index'));
            wallLayers[idx].thickness = parseFloat(e.target.value) || 0;
            runSimulation();
        });
    });

    document.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = parseInt(e.target.getAttribute('data-index'));
            wallLayers.splice(idx, 1);
            renderLayers();
            runSimulation();
        });
    });
}

function runSimulation() {
    const T_int = parseFloat(intTempInput.value) || 20;
    const RH_int = parseFloat(intRhInput.value) || 50;
    const T_ext = parseFloat(extTempInput.value) || -10;
    const RH_ext = parseFloat(extRhInput.value) || 80;

    // Surface resistances (Rsi, Rse) in m²K/W
    const R_si = 0.13;
    const R_se = 0.04;

    let totalResistance = R_si + R_se;
    let layerData = [];

    wallLayers.forEach(layer => {
        const mat = MATERIALS[layer.type] || MATERIALS['mineral'];
        const thicknessM = layer.thickness / 1000.0; // mm to m
        const resistance = thicknessM / mat.lambda;
        totalResistance += resistance;
        layerData.push({
            name: mat.name,
            thicknessMm: layer.thickness,
            lambda: mat.lambda,
            resistance: resistance
        });
    });

    const U_value = 1.0 / totalResistance;

    // Calculate temperature at each interface
    let accumulatedR = R_si;
    let currentTemp = T_int;
    const deltaT = T_int - T_ext;

    let interfacePoints = [];
    interfacePoints.push({ x: 0, temp: T_int, dewPoint: calculateDewPoint(T_int, RH_int) });

    layerData.forEach((ld, idx) => {
        // Temp drop across this layer
        const drop = (ld.resistance / totalResistance) * deltaT;
        currentTemp -= drop;
        accumulatedR += ld.resistance;
        
        // Estimate local dew point based on indoor moisture profile diffusion
        // Simplified robust estimation: dew point drops slightly across resistance
        const localRH = Math.min(99, Math.max(10, RH_int + (RH_ext - RH_int) * (accumulatedR / totalResistance)));
        const dp = calculateDewPoint(currentTemp, localRH);

        ld.tempAtEnd = currentTemp;
        ld.dewPointAtEnd = dp;
        ld.condRisk = currentTemp < dp;

        interfacePoints.push({ x: accumulatedR, temp: currentTemp, dewPoint: dp });
    });

    // Check overall condensation risk
    let hasCondensation = layerData.some(l => l.condRisk);

    // Update UI Metrics
    valRTotal.textContent = totalResistance.toFixed(2);
    valUTotal.textContent = U_value.toFixed(2);
    
    if (hasCondensation) {
        valCondStatus.textContent = 'RISK DETECTED';
        valCondStatus.className = 'metric-value highlight text-danger';
        valCondDesc.textContent = 'Interstitial condensation likely!';
    } else {
        valCondStatus.textContent = 'SAFE';
        valCondStatus.className = 'metric-value highlight text-safe';
        valCondDesc.textContent = 'No condensation predicted.';
    }

    // Update Table Breakdown
    breakdownTableBody.innerHTML = '';
    layerData.forEach((ld, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${i + 1}</td>
            <td>${ld.name}</td>
            <td>${ld.thicknessMm}</td>
            <td>${ld.resistance.toFixed(3)}</td>
            <td>${ld.tempAtEnd.toFixed(1)} °C</td>
            <td>${ld.dewPointAtEnd.toFixed(1)} °C</td>
            <td><span class="badge-status ${ld.condRisk ? 'badge-danger' : 'badge-safe'}">${ld.condRisk ? 'Condensation' : 'Pass'}</span></td>
        `;
        breakdownTableBody.appendChild(tr);
    });

    drawCanvas(interfacePoints, T_int, T_ext);
}

function drawCanvas(points, T_int, T_ext) {
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Background grid & axes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;

    // Padding
    const padL = 50;
    const padR = 30;
    const padT = 30;
    const padB = 40;

    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Temp min/max bounds
    const minTemp = Math.min(T_ext - 5, -15);
    const maxTemp = Math.max(T_int + 5, 25);

    function scaleX(val, maxVal) {
        return padL + (val / maxVal) * plotW;
    }

    function scaleY(temp) {
        return padT + plotH - ((temp - minTemp) / (maxTemp - minTemp)) * plotH;
    }

    const maxR = points[points.length - 1].x;

    // Draw horizontal grid lines
    for (let t = Math.ceil(minTemp / 5) * 5; t <= maxTemp; t += 5) {
        const y = scaleY(t);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.strokeStyle = '#334155';
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(t + '°C', padL - 8, y + 4);
    }

    // Draw Temperature Line (Red)
    ctx.beginPath();
    points.forEach((pt, i) => {
        const x = scaleX(pt.x, maxR);
        const y = scaleY(pt.temp);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw Dew Point Line (Blue)
    ctx.beginPath();
    points.forEach((pt, i) => {
        const x = scaleX(pt.x, maxR);
        const y = scaleY(pt.dewPoint);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Data Points
    points.forEach(pt => {
        const x = scaleX(pt.x, maxR);
        
        // Temp point
        ctx.beginPath();
        ctx.arc(x, scaleY(pt.temp), 4, 0, Math.PI * 2);
        ctx.fillStyle = '#f43f5e';
        ctx.fill();

        // Dew point
        ctx.beginPath();
        ctx.arc(x, scaleY(pt.dewPoint), 3, 0, Math.PI * 2);
        ctx.fillStyle = '#38bdf8';
        ctx.fill();
    });
}

function generateReportText() {
    const rTot = valRTotal.textContent;
    const uTot = valUTotal.textContent;
    const status = valCondStatus.textContent;
    
    let text = `=== AURARES THERMAL ASSEMBLY REPORT ===\n`;
    text += `Generated: ${new Date().toISOString().split('T')[0]}\n\n`;
    text += `Boundary Conditions:\n`;
    text += `- Interior Temp: ${intTempInput.value}°C | Humidity: ${intRhInput.value}%\n`;
    text += `- Exterior Temp: ${extTempInput.value}°C | Humidity: ${extRhInput.value}%\n\n`;
    text += `Performance Metrics:\n`;
    text += `- Total Thermal Resistance (R): ${rTot} m²·K/W\n`;
    text += `- Thermal Transmittance (U): ${uTot} W/(m²·K)\n`;
    text += `- Condensation Status: ${status}\n\n`;
    text += `Wall Assembly Stack (Inside to Outside):\n`;
    
    wallLayers.forEach((l, idx) => {
        const mat = MATERIALS[l.type];
        text += `${idx + 1}. ${mat.name} - ${l.thickness}mm (Lambda: ${mat.lambda})\n`;
    });

    reportOutput.value = text;
}

document.addEventListener('DOMContentLoaded', init);
