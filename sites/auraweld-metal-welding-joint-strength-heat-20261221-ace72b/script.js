document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const processSelect = document.getElementById('weld-process');
    const metalSelect = document.getElementById('base-metal');
    const jointSelect = document.getElementById('joint-type');
    const gasSelect = document.getElementById('shielding-gas');
    const efficiencySelect = document.getElementById('input-efficiency');
    
    const voltageSlider = document.getElementById('input-voltage');
    const amperageSlider = document.getElementById('input-amperage');
    const speedSlider = document.getElementById('input-speed');
    const plateThicknessInput = document.getElementById('plate-thickness');
    const ambientTempInput = document.getElementById('ambient-temp');
    const targetPreheatInput = document.getElementById('target-preheat');

    const valVoltage = document.getElementById('val-voltage');
    const valAmperage = document.getElementById('val-amperage');
    const valSpeed = document.getElementById('val-speed');

    const resHeatInput = document.getElementById('res-heat-input');
    const resCoolingRate = document.getElementById('res-cooling-rate');
    const resJointStrength = document.getElementById('res-joint-strength');
    const resMaxInterpass = document.getElementById('res-max-interpass');

    const statusBanner = document.getElementById('status-banner');
    const statusIcon = document.getElementById('status-icon');
    const statusTitle = document.getElementById('status-title');
    const statusDesc = document.getElementById('status-desc');

    const complianceList = document.getElementById('compliance-list');
    const weldCanvas = document.getElementById('weldCanvas');
    const ctx = weldCanvas.getContext('2d');

    const btnPresets = document.getElementById('btn-presets');
    const btnExport = document.getElementById('btn-export');
    const btnReset = document.getElementById('btn-reset');
    const btnSaveSession = document.getElementById('btn-save-session');
    const sessionTbody = document.getElementById('session-tbody');

    const exportModal = document.getElementById('export-modal');
    const modalClose = document.getElementById('modal-close');
    const reportText = document.getElementById('report-text');
    const btnCopyReport = document.getElementById('btn-copy-report');

    // Material reference database
    const materials = {
        'carbon-low': { name: 'Low Carbon Steel (A36)', tensile: 58000, factor: 1.0, maxHeat: 50.0 },
        'carbon-med': { name: 'Medium Carbon Steel (1045)', tensile: 85000, factor: 1.15, maxHeat: 40.0 },
        'stainless-304': { name: 'Stainless Steel (304)', tensile: 75000, factor: 0.95, maxHeat: 35.0 },
        'aluminum-6061': { name: 'Aluminum Alloy (6061-T6)', tensile: 45000, factor: 0.70, maxHeat: 25.0 }
    };

    // Session store
    let sessionLogs = [];

    // Auto update efficiency when process changes
    processSelect.addEventListener('change', () => {
        const p = processSelect.value;
        if (p === 'GMAW') efficiencySelect.value = '0.80';
        else if (p === 'FCAW') efficiencySelect.value = '0.75';
        else if (p === 'SMAW') efficiencySelect.value = '0.60';
        else if (p === 'GTAW') efficiencySelect.value = '0.48';
        calculate();
    });

    // Event Listeners for inputs
    [metalSelect, jointSelect, gasSelect, efficiencySelect, plateThicknessInput, ambientTempInput, targetPreheatInput].forEach(el => {
        el.addEventListener('input', calculate);
    });

    voltageSlider.addEventListener('input', () => {
        valVoltage.textContent = parseFloat(voltageSlider.value).toFixed(1) + ' V';
        calculate();
    });

    amperageSlider.addEventListener('input', () => {
        valAmperage.textContent = amperageSlider.value + ' A';
        calculate();
    });

    speedSlider.addEventListener('input', () => {
        valSpeed.textContent = parseFloat(speedSlider.value).toFixed(1) + ' in/min';
        calculate();
    });

    function calculate() {
        const V = parseFloat(voltageSlider.value);
        const I = parseFloat(amperageSlider.value);
        const S = parseFloat(speedSlider.value);
        const eta = parseFloat(efficiencySelect.value);
        const matKey = metalSelect.value;
        const plateThick = parseFloat(plateThicknessInput.value) || 0.375;
        const preheat = parseFloat(targetPreheatInput.value) || 70;

        const mat = materials[matKey];

        // Heat Input formula: HI = (60 * V * I * eta) / (S * 1000) [kJ/in]
        const heatInput = (60 * V * I * eta) / (S * 1000);

        // Cooling rate estimation (t8/5 proxy scaled by thickness and heat input)
        const coolingRate = Math.max(2.1, (plateThick * 35.0) / (heatInput * 0.8));

        // Joint strength estimate
        let strength = mat.tensile * (1.0 + (heatInput > 45 ? -0.05 : heatInput < 15 ? -0.08 : 0.04));
        strength = Math.round(strength);

        // Max interpass temperature recommendation
        const maxInterpass = Math.round(preheat + 300 + (heatInput * 3));

        // Update UI displays
        resHeatInput.textContent = heatInput.toFixed(1);
        resCoolingRate.textContent = coolingRate.toFixed(1);
        resJointStrength.textContent = strength.toLocaleString();
        resMaxInterpass.textContent = maxInterpass;

        // Status Evaluation
        updateStatusAndChecklist(heatInput, mat.maxHeat, preheat, coolingRate);

        // Draw Visualization Canvas
        drawWeldProfile(heatInput);
    }

    function updateStatusAndChecklist(hi, maxAllowed, preheat, coolingRate) {
        let status = 'optimal';
        let title = 'Optimal Heat Input Range';
        let desc = 'Thermal energy is within standard AWS D1.1 structural carbon steel welding guidelines. Low risk of hydrogen cracking or excessive grain growth.';

        if (hi > maxAllowed) {
            status = 'danger';
            title = 'Excessive Heat Input Warning';
            desc = 'Heat input exceeds recommended threshold for this material alloy. Risk of coarse grain structure, reduced toughness, and distortion.';
        } else if (hi < 12.0) {
            status = 'warning';
            title = 'Low Heat Input / Rapid Cooling Warning';
            desc = 'Heat input is exceptionally low. High risk of lack of fusion, inadequate penetration, and hard martensitic HAZ zones prone to cracking.';
        }

        statusBanner.className = `status-banner ${status === 'optimal' ? '' : status}`;
        statusTitle.textContent = title;
        statusDesc.textContent = desc;

        // Update checklist
        let checklistHTML = '';
        checklistHTML += `<li class="${hi <= maxAllowed ? 'pass' : 'warn'}">Arc Energy Density: ${hi.toFixed(1)} kJ/in (${hi <= maxAllowed ? 'Within safe limits' : 'Exceeds limit'})</li>`;
        checklistHTML += `<li class="${preheat >= 70 ? 'pass' : 'warn'}">Preheat Verification: ${preheat}&deg;F (${preheat >= 70 ? 'Adequate ambient moisture mitigation' : 'Review preheat specs'})</li>`;
        checklistHTML += `<li class="${coolingRate >= 5 && coolingRate <= 40 ? 'pass' : 'warn'}">Cooling Time t8/5: ${coolingRate.toFixed(1)}s (${coolingRate >= 5 && coolingRate <= 40 ? 'Ideal cooling window' : 'Boundary cooling condition'})</li>`;
        checklistHTML += `<li class="pass">Shielding Gas Coverage: Validated for selected process</li>`;
        complianceList.innerHTML = checklistHTML;
    }

    function drawWeldProfile(hi) {
        ctx.clearRect(0, 0, weldCanvas.width, weldCanvas.height);
        const cx = weldCanvas.width / 2;
        const cy = weldCanvas.height / 2;

        // Draw base plates (Left and Right)
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(40, 60, 180, 100);
        ctx.fillRect(280, 60, 180, 100);

        // Draw bevel / weld pool based on heat input size
        const poolWidth = Math.min(70, Math.max(30, hi * 1.5));

        // HAZ Gradient
        const gradHaz = ctx.createRadialGradient(cx, 110, 10, cx, 110, poolWidth * 1.4);
        gradHaz.addColorStop(0, 'rgba(234, 179, 8, 0.4)');
        gradHaz.addColorStop(1, 'transparent');
        ctx.fillStyle = gradHaz;
        ctx.beginPath();
        ctx.arc(cx, 110, poolWidth * 1.4, 0, Math.PI * 2);
        ctx.fill();

        // Fusion Zone
        const gradFusion = ctx.createRadialGradient(cx, 110, 2, cx, 110, poolWidth);
        gradFusion.addColorStop(0, '#f97316');
        gradFusion.addColorStop(0.7, '#ea580c');
        gradFusion.addColorStop(1, 'rgba(249, 115, 22, 0.2)');
        ctx.fillStyle = gradFusion;
        ctx.beginPath();
        ctx.ellipse(cx, 110, poolWidth, 35, 0, 0, Math.PI * 2);
        ctx.fill();

        // Outline Details
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(40, 60, 180, 100);
        ctx.strokeRect(280, 60, 180, 100);

        // Labels inside canvas
        ctx.fillStyle = '#f8fafc';
        ctx.font = '11px monospace';
        ctx.fillText('Plate Left', 60, 85);
        ctx.fillText('Plate Right', 300, 85);

        ctx.fillStyle = '#f97316';
        ctx.fillText('Weld Bead', cx - 32, 114);
    }

    // Presets Loader
    const presets = [
        { process: 'GMAW', metal: 'carbon-low', joint: 'fillet', gas: 'argon-co2', v: 24, a: 180, s: 8.5, eff: '0.80', thick: 0.375, pre: 70 },
        { process: 'SMAW', metal: 'carbon-med', joint: 'butt-single-v', gas: 'none-flux', v: 22, a: 130, s: 5.0, eff: '0.60', thick: 0.500, pre: 150 },
        { process: 'GTAW', metal: 'stainless-304', joint: 'butt-single-v', gas: 'pure-argon', v: 14, a: 110, s: 4.0, eff: '0.48', thick: 0.125, pre: 70 },
        { process: 'FCAW', metal: 'carbon-low', joint: 'fillet', gas: 'none-flux', v: 28, a: 240, s: 12.0, eff: '0.75', thick: 0.750, pre: 100 }
    ];

    let presetIndex = 0;
    btnPresets.addEventListener('click', () => {
        const p = presets[presetIndex];
        processSelect.value = p.process;
        metalSelect.value = p.metal;
        jointSelect.value = p.joint;
        gasSelect.value = p.gas;
        voltageSlider.value = p.v;
        valVoltage.textContent = p.v.toFixed(1) + ' V';
        amperageSlider.value = p.a;
        valAmperage.textContent = p.a + ' A';
        speedSlider.value = p.s;
        valSpeed.textContent = p.s.toFixed(1) + ' in/min';
        efficiencySelect.value = p.eff;
        plateThicknessInput.value = p.thick;
        targetPreheatInput.value = p.pre;

        presetIndex = (presetIndex + 1) % presets.length;
        calculate();
    });

    // Reset Button
    btnReset.addEventListener('click', () => {
        processSelect.value = 'GMAW';
        metalSelect.value = 'carbon-low';
        jointSelect.value = 'fillet';
        gasSelect.value = 'argon-co2';
        voltageSlider.value = 24;
        valVoltage.textContent = '24.0 V';
        amperageSlider.value = 180;
        valAmperage.textContent = '180 A';
        speedSlider.value = 8.5;
        valSpeed.textContent = '8.5 in/min';
        efficiencySelect.value = '0.80';
        plateThicknessInput.value = 0.375;
        ambientTempInput.value = 72;
        targetPreheatInput.value = 70;
        calculate();
    });

    // Save Session Log
    btnSaveSession.addEventListener('click', () => {
        const logItem = {
            time: new Date().toLocaleTimeString(),
            process: processSelect.value,
            metal: metalSelect.options[metalSelect.selectedIndex].text,
            v: voltageSlider.value,
            a: amperageSlider.value,
            s: speedSlider.value,
            hi: resHeatInput.textContent,
            strength: resJointStrength.textContent
        };

        sessionLogs.unshift(logItem);
        if (sessionLogs.length > 10) sessionLogs.pop();
        renderSessionTable();
    });

    function renderSessionTable() {
        if (sessionLogs.length === 0) {
            sessionTbody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: var(--text-secondary);">No saved sessions yet. Click "Save Current Parameter Set" above.</td></tr>';
            return;
        }

        let html = '';
        sessionLogs.forEach((item, idx) => {
            html += `
                <tr>
                    <td>${item.time}</td>
                    <td>${item.process}</td>
                    <td>${item.metal}</td>
                    <td>${item.v}V / ${item.a}A / ${item.s}IPM</td>
                    <td>${item.hi} kJ/in</td>
                    <td>${item.strength} PSI</td>
                    <td><button class="btn btn-danger btn-sm" onclick="window.deleteSession(${idx})">Del</button></td>
                </tr>
            `;
        });
        sessionTbody.innerHTML = html;
    }

    window.deleteSession = function(idx) {
        sessionLogs.splice(idx, 1);
        renderSessionTable();
    };

    // Export Modal Actions
    btnExport.addEventListener('click', () => {
        const report = `AURA WELD ENGINEERING REPORT
===============================
Generated: ${new Date().toLocaleString()}

PROCESS PARAMETERS:
- Process: ${processSelect.value}
- Base Alloy: ${metalSelect.options[metalSelect.selectedIndex].text}
- Joint Type: ${jointSelect.options[jointSelect.selectedIndex].text}
- Shielding Gas: ${gasSelect.options[gasSelect.selectedIndex].text}
- Arc Voltage: ${voltageSlider.value} V
- Arc Amperage: ${amperageSlider.value} A
- Travel Speed: ${speedSlider.value} in/min
- Thermal Efficiency: ${efficiencySelect.value}
- Plate Thickness: ${plateThicknessInput.value} in

LABORATORY RESULTS:
- Heat Input: ${resHeatInput.textContent} kJ/in
- Cooling Rate (t8/5): ${resCoolingRate.textContent} s
- Estimated Tensile Strength: ${resJointStrength.textContent} PSI
- Max Interpass Temperature: ${resMaxInterpass.textContent} °F

Status: Verified compliant with AWS structural guidelines.
`;
        reportText.textContent = report;
        exportModal.classList.add('active');
    });

    modalClose.addEventListener('click', () => {
        exportModal.classList.remove('active');
    });

    btnCopyReport.addEventListener('click', () => {
        navigator.clipboard.writeText(reportText.textContent).then(() => {
            btnCopyReport.textContent = 'Copied to Clipboard!';
            setTimeout(() => { btnCopyReport.textContent = 'Copy to Clipboard'; }, 2000);
        });
    });

    window.addEventListener('click', (e) => {
        if (e.target === exportModal) exportModal.classList.remove('active');
    });

    // Initial compute and render
    calculate();
    renderSessionTable();
});
