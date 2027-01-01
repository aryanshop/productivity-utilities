document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const chemistrySelect = document.getElementById('chemistry');
    const nominalVoltInput = document.getElementById('nominal-volt');
    const capacityAhInput = document.getElementById('capacity-ah');
    const loadAmpsInput = document.getElementById('load-amps');
    const tempCInput = document.getElementById('temp-c');
    const peukertInput = document.getElementById('peukert-exp');
    const dodRange = document.getElementById('depth-discharge');
    const dodValSpan = document.getElementById('dod-val');
    
    const resCRate = document.getElementById('res-c-rate');
    const cRateDesc = document.getElementById('c-rate-desc');
    const resEffectiveAh = document.getElementById('res-effective-ah');
    const resRuntime = document.getElementById('res-runtime');
    const resUsableTime = document.getElementById('res-usable-time');
    const resPowerWatts = document.getElementById('res-power-watts');
    const resEnergyWh = document.getElementById('res-energy-wh');
    
    const diagnosticList = document.getElementById('diagnostic-list');
    const dischargeCanvas = document.getElementById('dischargeCanvas');
    const logTbody = document.getElementById('log-tbody');
    
    const btnCalculate = document.getElementById('btn-calculate');
    const btnSaveLog = document.getElementById('btn-save-log');
    const btnReset = document.getElementById('btn-reset');
    
    const presetLiIon = document.getElementById('preset-li-ion');
    const presetLiFePO4 = document.getElementById('preset-lifepo4');
    const presetLeadAcid = document.getElementById('preset-lead-acid');

    let savedLogs = [];

    // Update Peukert & Volt defaults on chemistry change
    chemistrySelect.addEventListener('change', () => {
        const selectedOption = chemistrySelect.options[chemistrySelect.selectedIndex];
        const peukert = selectedOption.getAttribute('data-peukert');
        const volt = selectedOption.getAttribute('data-volt');
        
        if (peukert) peukertInput.value = peukert;
        if (volt) nominalVoltInput.value = volt;
        calculateBattery();
    });

    dodRange.addEventListener('input', () => {
        dodValSpan.textContent = dodRange.value + '%';
        calculateBattery();
    });

    // Preset Handlers
    presetLiIon.addEventListener('click', () => {
        chemistrySelect.value = 'li-ion';
        nominalVoltInput.value = 14.8;
        capacityAhInput.value = 50;
        loadAmpsInput.value = 10;
        peukertInput.value = 1.02;
        tempCInput.value = 25;
        dodRange.value = 90;
        dodValSpan.textContent = '90%';
        calculateBattery();
    });

    presetLiFePO4.addEventListener('click', () => {
        chemistrySelect.value = 'lifepo4';
        nominalVoltInput.value = 12.8;
        capacityAhInput.value = 200;
        loadAmpsInput.value = 30;
        peukertInput.value = 1.05;
        tempCInput.value = 20;
        dodRange.value = 80;
        dodValSpan.textContent = '80%';
        calculateBattery();
    });

    presetLeadAcid.addEventListener('click', () => {
        chemistrySelect.value = 'agm';
        nominalVoltInput.value = 12.0;
        capacityAhInput.value = 100;
        loadAmpsInput.value = 15;
        peukertInput.value = 1.20;
        tempCInput.value = 25;
        dodRange.value = 50;
        dodValSpan.textContent = '50%';
        calculateBattery();
    });

    btnReset.addEventListener('click', () => {
        chemistrySelect.value = 'agm';
        nominalVoltInput.value = 12.0;
        capacityAhInput.value = 100;
        loadAmpsInput.value = 15;
        tempCInput.value = 25;
        peukertInput.value = 1.20;
        dodRange.value = 80;
        dodValSpan.textContent = '80%';
        calculateBattery();
    });

    btnCalculate.addEventListener('click', calculateBattery);

    // Main calculation logic
    function calculateBattery() {
        const nominalV = parseFloat(nominalVoltInput.value) || 12;
        const ratedAh = parseFloat(capacityAhInput.value) || 100;
        const loadA = parseFloat(loadAmpsInput.value) || 10;
        const tempC = parseFloat(tempCInput.value) || 25;
        const k = parseFloat(peukertInput.value) || 1.15;
        const dod = (parseFloat(dodRange.value) || 80) / 100;

        // 1. C-Rate calculation (C-Rate = Load Current / Rated Capacity)
        const cRate = loadA / ratedAh;
        resCRate.value = cRate.toFixed(2) + 'C';
        resCRate.textContent = cRate.toFixed(2) + 'C';
        
        if (cRate <= 0.1) {
            cRateDesc.textContent = 'Very slow / Eco discharge';
        } else if (cRate <= 0.5) {
            cRateDesc.textContent = 'Moderate standard discharge';
        } else if (cRate <= 1.0) {
            cRateDesc.textContent = 'High current draw (1C)';
        } else {
            cRateDesc.textContent = 'Heavy load (High stress)';
        }

        // 2. Temperature capacity multiplier (simplified rule of thumb: capacity drops below 0C)
        let tempFactor = 1.0;
        if (tempC < 0) {
            tempFactor = 1.0 - ((0 - tempC) * 0.015); // ~1.5% loss per degree below freezing
            if (tempFactor < 0.5) tempFactor = 0.5;
        } else if (tempC > 40) {
            tempFactor = 0.95; // slight degradation at high heat
        }

        const adjustedRatedAh = ratedAh * tempFactor;

        // 3. Peukert's Law: T = I^(-k) * H^(k-1) * C^k OR Effective Ah = Rated * (I_rated / I_actual)^(k-1)
        // Standard formulation for available capacity at current I: 
        // Ah_eff = Rated * ( (Rated / 20) / I )^(k-1)  assuming rated Ah is at 20-hour rate
        const i20 = ratedAh / 20.0;
        let effectiveAh = adjustedRatedAh * Math.pow((i20 / loadA), (k - 1));
        if (effectiveAh > adjustedRatedAh * 1.5) effectiveAh = adjustedRatedAh; // cap theoretical over-efficiency
        
        resEffectiveAh.textContent = effectiveAh.toFixed(1) + ' Ah';

        // 4. Run time calculation (hours)
        const totalRunHours = effectiveAh / loadA;
        const usableRunHours = totalRunHours * dod;

        resRuntime.textContent = formatHoursToTime(totalRunHours);
        resUsableTime.textContent = formatHoursToTime(usableRunHours) + ' to target ' + (dod * 100) + '% DoD';

        // 5. Power & Energy
        const powerW = nominalV * loadA;
        const totalWh = nominalV * ratedAh;
        resPowerWatts.textContent = powerW.toFixed(1) + ' W';
        resEnergyWh.textContent = totalWh.toLocaleString('en-US', {maximumFractionDigits: 0}) + ' Wh Total Energy';

        // 6. Diagnostics & warnings
        generateDiagnostics(cRate, tempC, k, loadA, ratedAh, nominalV);

        // 7. Draw Discharge Curve
        drawDischargeCurve(totalRunHours, nominalV);
    }

    function formatHoursToTime(decimalHours) {
        if (isNaN(decimalHours) || !isFinite(decimalHours) || decimalHours <= 0) return '0m';
        const hrs = Math.floor(decimalHours);
        const mins = Math.round((decimalHours - hrs) * 60);
        if (hrs === 0) return `${mins}m`;
        return `${hrs}h ${mins}m`;
    }

    function generateDiagnostics(cRate, tempC, k, loadA, ratedAh, nominalV) {
        diagnosticList.innerHTML = '';
        const items = [];

        if (cRate > 1.0) {
            items.push({ text: 'High C-rate (>1C) detected. Expect severe voltage sag and reduced total cycle life.', type: 'danger' });
        } else if (cRate > 0.5) {
            items.push({ text: 'Moderate-high current draw. Ensure adequate cable gauge and fuse ratings.', type: 'warn' });
        } else {
            items.push({ text: 'Load current is well within safe operating limits for standard battery health.', type: 'success' });
        }

        if (tempC < 0) {
            items.push({ text: `Low ambient temperature (${tempC}°C) reduces electrolyte mobility and effective capacity.`, type: 'warn' });
        } else if (tempC > 40) {
            items.push({ text: `Elevated ambient temperature (${tempC}°C) may accelerate calendar aging and chemical wear.`, type: 'warn' });
        } else {
            items.push({ text: `Temperature (${tempC}°C) is within optimal operational range.`, type: 'success' });
        }

        if (k > 1.3) {
            items.push({ text: 'High Peukert exponent indicates significant capacity loss under heavy loads.', type: 'info' });
        }

        items.forEach(item => {
            const li = document.createElement('li');
            li.textContent = item.text;
            if (item.type === 'danger') li.style.color = '#ef4444';
            if (item.type === 'warn') li.style.color = '#f59e0b';
            if (item.type === 'success') li.style.color = '#10b981';
            diagnosticList.appendChild(li);
        });
    }

    function drawDischargeCurve(maxHours, nominalV) {
        if (!dischargeCanvas.getContext) return;
        const ctx = dischargeCanvas.getContext('2d');
        const width = dischargeCanvas.width;
        const height = dischargeCanvas.height;

        ctx.clearRect(0, 0, width, height);

        // Background Grid
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = 0; x < width; x += 60) {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
        }
        for (let y = 0; y < height; y += 40) {
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
        }
        ctx.stroke();

        // Draw simulated discharge curve
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        const points = 50;
        const minV = nominalV * 0.75; // Cutoff voltage approx
        const maxV = nominalV * 1.15; // Fully charged resting

        for (let i = 0; i <= points; i++) {
            const progress = i / points;
            const x = progress * width;
            
            // Non-linear discharge curve simulation (initial drop, flat plateau, steep cliff)
            const voltageDrop = Math.pow(progress, 2.5) * (maxV - minV);
            const yVal = maxV - voltageDrop;
            const normalizedY = height - ((yVal - minV) / (maxV - minV)) * (height - 30) - 15;

            if (i === 0) {
                ctx.moveTo(x, normalizedY);
            } else {
                ctx.lineTo(x, normalizedY);
            }
        }
        ctx.stroke();

        // Axis labels
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px system-ui';
        ctx.fillText('0% (Start)', 10, height - 8);
        ctx.fillText('100% (Depleted)', width - 95, height - 8);
        ctx.fillText(maxV.toFixed(1) + 'V Max', 10, 15);
    }

    // Save to Log Handler
    btnSaveLog.addEventListener('click', () => {
        const chem = chemistrySelect.options[chemistrySelect.selectedIndex].text;
        const volt = nominalVoltInput.value + 'V';
        const cap = capacityAhInput.value + 'Ah';
        const load = loadAmpsInput.value + 'A';
        const runtime = resRuntime.textContent;

        savedLogs.push({ chem, volt, cap, load, runtime });
        renderLogTable();
    });

    function renderLogTable() {
        logTbody.innerHTML = '';
        if (savedLogs.length === 0) {
            logTbody.innerHTML = '<tr class="empty-row"><td colspan="6">No saved runs yet. Click "Save to Log" to record.</td></tr>';
            return;
        }

        savedLogs.forEach((item, index) => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.chem}</td>
                <td>${item.volt}</td>
                <td>${item.cap}</td>
                <td>${item.load}</td>
                <td><strong>${item.runtime}</strong></td>
                <td><button class="btn-delete" data-index="${index}">Delete</button></td>
            `;
            logTbody.appendChild(tr);
        });

        // Attach delete listeners
        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-index'));
                savedLogs.splice(idx, 1);
                renderLogTable();
            });
        });
    }

    // Initial run
    calculateBattery();
});
