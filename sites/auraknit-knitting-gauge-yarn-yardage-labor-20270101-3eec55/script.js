document.addEventListener('DOMContentLoaded', () => {
    // Form inputs
    const projectNameInput = document.getElementById('project-name');
    const yarnWeightSelect = document.getElementById('yarn-weight');
    const unitSelect = document.getElementById('measurement-unit');
    const swatchStitchesInput = document.getElementById('swatch-stitches');
    const swatchRowsInput = document.getElementById('swatch-rows');
    const targetBustInput = document.getElementById('target-bust');
    const easeInchesInput = document.getElementById('ease-inches');
    const targetLengthInput = document.getElementById('target-length');
    const sleeveLengthInput = document.getElementById('sleeve-length');
    const ballYardageInput = document.getElementById('ball-yardage');
    const safetyBufferInput = document.getElementById('safety-buffer');

    // Output displays
    const resCaston = document.getElementById('res-caston');
    const resRows = document.getElementById('res-rows');
    const resYardage = document.getElementById('res-yardage');
    const resSkeins = document.getElementById('res-skeins');
    const unitLabel1 = document.getElementById('unit-label-1');
    const breakdownList = document.getElementById('breakdown-list');
    
    // Blueprint elements
    const bpChestText = document.getElementById('bp-chest-text');
    const bpLengthText = document.getElementById('bp-length-text');
    const bpSleeveText = document.getElementById('bp-sleeve-text');

    // Action buttons
    const btnExport = document.getElementById('btn-export');
    const btnReset = document.getElementById('btn-reset');

    // Load saved data from localStorage if available
    function loadSavedState() {
        const saved = localStorage.getItem('auraknit_state');
        if (!saved) return;
        try {
            const data = JSON.parse(saved);
            if (data.projectName) projectNameInput.value = data.projectName;
            if (data.yarnWeight) yarnWeightSelect.value = data.yarnWeight;
            if (data.unit) unitSelect.value = data.unit;
            if (data.swatchStitches) swatchStitchesInput.value = data.swatchStitches;
            if (data.swatchRows) swatchRowsInput.value = data.swatchRows;
            if (data.targetBust) targetBustInput.value = data.targetBust;
            if (data.easeInches) easeInchesInput.value = data.easeInches;
            if (data.targetLength) targetLengthInput.value = data.targetLength;
            if (data.sleeveLength) sleeveLengthInput.value = data.sleeveLength;
            if (data.ballYardage) ballYardageInput.value = data.ballYardage;
            if (data.safetyBuffer) safetyBufferInput.value = data.safetyBuffer;
        } catch (e) {
            console.error('Failed to parse saved state', e);
        }
    }

    // Save current state to localStorage
    function saveState() {
        const data = {
            projectName: projectNameInput.value,
            yarnWeight: yarnWeightSelect.value,
            unit: unitSelect.value,
            swatchStitches: swatchStitchesInput.value,
            swatchRows: swatchRowsInput.value,
            targetBust: targetBustInput.value,
            easeInches: easeInchesInput.value,
            targetLength: targetLengthInput.value,
            sleeveLength: sleeveLengthInput.value,
            ballYardage: ballYardageInput.value,
            safetyBuffer: safetyBufferInput.value
        };
        localStorage.setItem('auraknit_state', JSON.stringify(data));
    }

    // Core calculation logic
    function calculate() {
        const isMetric = unitSelect.value === 'metric';
        const swatchBlockSize = isMetric ? 10 : 4; // inches or cm
        
        const stsPerBlock = parseFloat(swatchStitchesInput.value) || 0;
        const rowsPerBlock = parseFloat(swatchRowsInput.value) || 0;
        
        if (stsPerBlock <= 0 || rowsPerBlock <= 0) return;

        // Convert units to per-inch / per-cm for calculations
        const stsPerUnit = stsPerBlock / swatchBlockSize;
        const rowsPerUnit = rowsPerBlock / swatchBlockSize;

        const bust = parseFloat(targetBustInput.value) || 0;
        const ease = parseFloat(easeInchesInput.value) || 0;
        const length = parseFloat(targetLengthInput.value) || 0;
        const sleeveLen = parseFloat(sleeveLengthInput.value) || 0;
        const ballYd = parseFloat(ballYardageInput.value) || 200;
        const bufferPct = parseFloat(safetyBufferInput.value) || 0;

        const totalCircumference = bust + ease;
        const totalStitches = Math.round(totalCircumference * stsPerUnit);
        const totalBodyRows = Math.round(length * rowsPerUnit);
        const totalSleeveRows = Math.round(sleeveLen * rowsPerUnit);

        // Yardage estimation formula based on surface area approximation
        // Approximate body surface + sleeve surface in square units
        const bodySurfaceArea = totalCircumference * length;
        const avgSleeveCircumference = totalCircumference * 0.4; // rough taper average
        const sleeveSurfaceArea = 2 * (avgSleeveCircumference * sleeveLen);
        const totalArea = bodySurfaceArea + sleeveSurfaceArea;

        // Yardage multiplier dependent on gauge & yarn weight density
        let stitchDensityFactor = (stsPerUnit * rowsPerUnit) * 0.035;
        const rawYardage = totalArea * stitchDensityFactor;
        const bufferedYardage = Math.round(rawYardage * (1 + bufferPct / 100));
        const requiredSkeins = Math.ceil(bufferedYardage / (ballYd > 0 ? ballYd : 200));

        // Render outputs
        resCaston.textContent = totalStitches;
        resRows.textContent = totalBodyRows;
        resYardage.textContent = `${bufferedYardage} yd`;
        resSkeins.textContent = requiredSkeins;
        
        const unitSymbol = isMetric ? 'cm' : '"';
        unitLabel1.textContent = `For ${totalCircumference}${unitSymbol} finished circumference`;

        // Update breakdown list
        breakdownList.innerHTML = `
            <li><span>Finished Circumference</span> <strong>${totalCircumference} ${unitSymbol}</strong></li>
            <li><span>Gauge Stitch Density</span> <strong>${stsPerUnit.toFixed(2)} sts / ${unitSymbol}</strong></li>
            <li><span>Gauge Row Density</span> <strong>${rowsPerUnit.toFixed(2)} rows / ${unitSymbol}</strong></li>
            <li><span>Body Length Rows</span> <strong>${totalBodyRows} rows (${length} ${unitSymbol})</strong></li>
            <li><span>Sleeve Length Rows</span> <strong>${totalSleeveRows} rows (${sleeveLen} ${unitSymbol})</strong></li>
        `;

        // Update blueprint preview text
        bpChestText.textContent = `Circumference: ${totalCircumference}${unitSymbol} (${totalStitches} sts)`;
        bpLengthText.textContent = `Body Length: ${length}${unitSymbol} (${totalBodyRows} rows)`;
        bpSleeveText.textContent = `Sleeve: ${sleeveLen}${unitSymbol} (${totalSleeveRows} rows)`;

        saveState();
    }

    // Event Listeners for inputs
    const inputs = [
        projectNameInput, yarnWeightSelect, unitSelect, swatchStitchesInput,
        swatchRowsInput, targetBustInput, easeInchesInput, targetLengthInput,
        sleeveLengthInput, ballYardageInput, safetyBufferInput
    ];

    inputs.forEach(input => {
        if (input) {
            input.addEventListener('input', calculate);
            input.addEventListener('change', calculate);
        }
    });

    // Export JSON action
    if (btnExport) {
        btnExport.addEventListener('click', () => {
            const state = {
                projectName: projectNameInput.value,
                yarnWeight: yarnWeightSelect.value,
                unit: unitSelect.value,
                swatchStitches: swatchStitchesInput.value,
                swatchRows: swatchRowsInput.value,
                targetBust: targetBustInput.value,
                easeInches: easeInchesInput.value,
                targetLength: targetLengthInput.value,
                sleeveLength: sleeveLengthInput.value,
                ballYardage: ballYardageInput.value,
                safetyBuffer: safetyBufferInput.value,
                calculatedStitches: resCaston.textContent,
                calculatedYardage: resYardage.textContent,
                requiredSkeins: resSkeins.textContent
            };
            const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${projectNameInput.value.toLowerCase().replace(/\s+/g, '-')}-auraknit.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        });
    }

    // Reset defaults action
    if (btnReset) {
        btnReset.addEventListener('click', () => {
            localStorage.removeItem('auraknit_state');
            projectNameInput.value = 'Classic Top-Down Sweater';
            yarnWeightSelect.value = 'dk';
            unitSelect.value = 'imperial';
            swatchStitchesInput.value = '20';
            swatchRowsInput.value = '28';
            targetBustInput.value = '38';
            easeInchesInput.value = '2';
            targetLengthInput.value = '15';
            sleeveLengthInput.value = '17';
            ballYardageInput.value = '230';
            safetyBufferInput.value = '15';
            calculate();
        });
    }

    // Initial setup
    loadSavedState();
    calculate();
});
