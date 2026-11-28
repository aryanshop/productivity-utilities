document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const currentInput = document.getElementById('currentInput');
    const currentVal = document.getElementById('currentVal');
    const tempRiseInput = document.getElementById('tempRiseInput');
    const tempRiseVal = document.getElementById('tempRiseVal');
    const ambientInput = document.getElementById('ambientInput');
    const ambientVal = document.getElementById('ambientVal');
    const copperWeight = document.getElementById('copperWeight');
    const layerType = document.getElementById('layerType');
    const traceLengthInput = document.getElementById('traceLengthInput');
    const traceLengthVal = document.getElementById('traceLengthVal');
    const safetyFactor = document.getElementById('safetyFactor');
    const safetyVal = document.getElementById('safetyVal');
    const presetSelect = document.getElementById('presetSelect');

    const resWidth = document.getElementById('resWidth');
    const resResistance = document.getElementById('resResistance');
    const resDrop = document.getElementById('resDrop');
    const resPower = document.getElementById('resPower');
    const tempStatusBadge = document.getElementById('tempStatusBadge');
    const complianceList = document.getElementById('complianceList');

    const saveLogBtn = document.getElementById('saveLogBtn');
    const exportJsonBtn = document.getElementById('exportJsonBtn');
    const clearLogBtn = document.getElementById('clearLogBtn');
    const logBody = document.getElementById('logBody');
    const thermalCanvas = document.getElementById('thermalCanvas');
    const ctx = thermalCanvas.getContext('2d');

    // State
    let sessionLogs = [];

    // Presets definitions
    const presets = {
        usb5v: { current: 0.5, tempRise: 20, copper: '1.0', layer: 'external', length: 30, safety: 1.25 },
        usb1a: { current: 1.0, tempRise: 20, copper: '1.0', layer: 'external', length: 50, safety: 1.25 },
        logic: { current: 0.05, tempRise: 10, copper: '1.0', layer: 'external', length: 20, safety: 1.1 },
        motor: { current: 3.0, tempRise: 30, copper: '2.0', layer: 'external', length: 80, safety: 1.5 },
        gate: { current: 1.5, tempRise: 20, copper: '1.0', layer: 'external', length: 40, safety: 1.25 }
    };

    // IPC-2152 formula estimation constant
    // Cross-sectional Area (mil^2) = (Current / (k * (TempRise^b)))^(1/c)
    // Simplified estimation model for standard PCB traces
    function calculateTrace() {
        const I = parseFloat(currentInput.value);
        const dT = parseFloat(tempRiseInput.value);
        const cuOz = parseFloat(copperWeight.value);
        const isInternal = layerType.value === 'internal';
        const lengthMm = parseFloat(traceLengthInput.value);
        const safety = parseFloat(safetyFactor.value);

        // Thickness in mils (1 oz = 1.378 mils = 0.035 mm)
        const thicknessMil = cuOz * 1.378;

        // IPC approximate constants for external vs internal
        const k = isInternal ? 0.024 : 0.048;
        const b = 0.44;
        const c = 0.725;

        // Required area in sq mils
        let areaMilSq = Math.pow((I / (k * Math.pow(dT, b))), (1 / c));
        
        // Apply safety margin
        areaMilSq *= safety;

        // Width in mils = Area / Thickness
        let widthMil = areaMilSq / thicknessMil;

        // Minimum manufacturing constraint (e.g. 5 mil)
        if (widthMil < 5) widthMil = 5;

        const widthMm = widthMil * 0.0254;

        // Resistance calculation: R = ρ * (L / A)
        // Copper resistivity at 20°C is ~1.68e-8 Ω*m, temperature coefficient approx 0.00393/°C
        const ambient = parseFloat(ambientInput.value);
        const operatingTemp = ambient + dT;
        const resistivity = 1.68e-8 * (1 + 0.00393 * (operatingTemp - 20)); // Ω*m
        
        // Cross-sectional area in m^2
        const areaM2 = (widthMm * 1e-3 * cuOz * 35e-6);
        const lengthM = lengthMm * 1e-3;

        const resistanceOhms = resistivity * (lengthM / areaM2);
        const resistanceMohms = resistanceOhms * 1000;

        // Voltage drop V = I * R
        const voltageDropMv = I * resistanceOhms * 1000;

        // Power dissipation P = I^2 * R
        const powerMw = Math.pow(I, 2) * resistanceOhms * 1000;

        // Update UI displays
        currentVal.toFixedCustom = (val, dec) => val.toFixed(dec);
        currentVal.textContent = I.toFixed(2);
        tempRiseVal.textContent = dT;
        ambientVal.textContent = ambient;
        traceLengthVal.textContent = lengthMm;
        safetyVal.textContent = safety.toFixed(2);

        resWidth.textContent = `${widthMil.toFixed(1)} mil (${widthMm.toFixed(2)} mm)`;
        resResistance.textContent = resistanceMohms.toFixed(2);
        resDrop.textContent = voltageDropMv.toFixed(2);
        resPower.textContent = powerMw.toFixed(2);

        // Status badge logic
        if (dT > 60 || voltageDropMv > 500) {
            tempStatusBadge.textContent = 'High Thermal Stress';
            tempStatusBadge.className = 'badge warning';
        } else {
            tempStatusBadge.textContent = 'Safe Operating Limit';
            tempStatusBadge.className = 'badge safe';
        }

        // Dynamic Compliance Notes
        complianceList.innerHTML = `
            <li>Calculated for ${cuOz} oz/ft² copper on ${isInternal ? 'Internal' : 'External'} layer.</li>
            <li>Operating temperature estimated at ${operatingTemp.toFixed(1)}°C.</li>
            <li>Recommended minimum trace spacing: ${widthMil < 8 ? '6 mil' : '8 mil'} for etch reliability.</li>
        `;

        drawThermalCanvas(widthMil, dT, I, operatingTemp);

        return {
            current: I,
            tempRise: dT,
            copper: `${cuOz} oz`,
            widthMil: widthMil.toFixed(1),
            resistanceMohms: resistanceMohms.toFixed(2),
            voltageDropMv: voltageDropMv.toFixed(2)
        };
    }

    // Canvas Visualizer
    function drawThermalCanvas(widthMil, tempRise, current, opTemp) {
        ctx.clearRect(0, 0, thermalCanvas.width, thermalCanvas.height);

        const w = thermalCanvas.width;
        const h = thermalCanvas.height;

        // Draw PCB FR4 Substrate base
        ctx.fillStyle = '#1e3a2f'; // Dark green solder mask tint
        ctx.fillRect(40, 120, w - 80, 50);
        ctx.strokeStyle = '#2d5a44';
        ctx.lineWidth = 2;
        ctx.strokeRect(40, 120, w - 80, 50);

        // Substrate label
        ctx.fillStyle = '#64748b';
        ctx.font = '11px sans-serif';
        ctx.fillText('FR4 Substrate (1.6mm)', 50, 150);

        // Trace representation proportional to width (capped for visual clarity)
        const visualWidth = Math.max(12, Math.min(140, widthMil * 1.5));
        const traceX = (w - visualWidth) / 2;

        // Draw Copper Trace
        ctx.fillStyle = '#f97316';
        ctx.fillRect(traceX, 105, visualWidth, 15);

        // Copper label
        ctx.fillStyle = '#ffffff';
        ctx.font = '10px sans-serif';
        ctx.fillText(`Trace: ${widthMil.toFixed(1)} mil`, traceX + 4, 116);

        // Thermal gradient aura above trace
        const gradient = ctx.createLinearGradient(0, 105, 0, 20);
        
        let heatColor = 'rgba(34, 197, 94, 0.2)';
        if (tempRise > 40) heatColor = 'rgba(239, 68, 68, 0.3)';
        else if (tempRise > 20) heatColor = 'rgba(245, 158, 11, 0.3)';

        gradient.addColorStop(0, heatColor);
        gradient.addColorStop(1, 'rgba(15, 23, 42, 0)');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.moveTo(traceX - 20, 105);
        ctx.lineTo(traceX + visualWidth + 20, 105);
        ctx.lineTo(traceX + visualWidth + 60, 20);
        ctx.lineTo(traceX - 60, 20);
        ctx.closePath();
        ctx.fill();

        // Heat arrows & stats
        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`I = ${current.toFixed(2)} A`, 50, 45);
        ctx.fillText(`ΔT = +${tempRise}°C`, 50, 65);
        ctx.fillStyle = '#f97316';
        ctx.fillText(`T_op = ${opTemp.toFixed(1)}°C`, 50, 85);
    }

    // Event Listeners for inputs
    [currentInput, tempRiseInput, ambientInput, copperWeight, layerType, traceLengthInput, safetyFactor].forEach(element => {
        element.addEventListener('input', () => {
            presetSelect.value = 'custom';
            calculateTrace();
        });
    });

    // Preset Selector
    presetSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (val === 'custom') return;

        const p = presets[val];
        if (p) {
            currentInput.value = p.current;
            tempRiseInput.value = p.tempRise;
            copperWeight.value = p.copper;
            layerType.value = p.layer;
            traceLengthInput.value = p.length;
            safetyFactor.value = p.safety;
            calculateTrace();
        }
    });

    // Save to Session Log
    saveLogBtn.addEventListener('click', () => {
        const data = calculateTrace();
        const timeStr = new Date().toLocaleTimeString();
        sessionLogs.unshift({ time: timeStr, ...data });
        renderLog();
    });

    function renderLog() {
        if (sessionLogs.length === 0) {
            logBody.innerHTML = `<tr class="empty-row"><td colspan="7">No saved calculations yet. Adjust parameters and click "Save Calculation to Session".</td></tr>`;
            return;
        }

        logBody.innerHTML = sessionLogs.map(row => `
            <tr>
                <td>${row.time}</td>
                <td>${row.current.toFixed(2)}</td>
                <td>${row.tempRise}</td>
                <td>${row.copper}</td>
                <td>${row.widthMil}</td>
                <td>${row.resistanceMohms}</td>
                <td>${row.voltageDropMv}</td>
            </tr>
        `).join('');
    }

    clearLogBtn.addEventListener('click', () => {
        sessionLogs = [];
        renderLog();
    });

    // Export JSON
    exportJsonBtn.addEventListener('click', () => {
        if (sessionLogs.length === 0) {
            alert('No session logs to export. Save at least one calculation first.');
            return;
        }
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(sessionLogs, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", "aurasolder_session_export.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    // Initial calculation on load
    calculateTrace();
});
