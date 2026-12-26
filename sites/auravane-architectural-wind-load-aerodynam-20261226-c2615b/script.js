document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const structType = document.getElementById('struct-type');
    const unitSystem = document.getElementById('unit-system');
    const widthInput = document.getElementById('width');
    const lengthInput = document.getElementById('length');
    const heightInput = document.getElementById('height');
    const roofPitchInput = document.getElementById('roof-pitch');
    const windSpeedInput = document.getElementById('wind-speed');
    const exposureCat = document.getElementById('exposure-cat');
    const topoFactor = document.getElementById('topo-factor');
    const importanceClass = document.getElementById('importance-class');
    const dragCoeff = document.getElementById('drag-coeff');
    const dragVal = document.getElementById('drag-val');
    const internalPressure = document.getElementById('internal-pressure');
    const internalVal = document.getElementById('internal-val');

    // Labels for dynamic unit switching
    const lblWidth = document.getElementById('lbl-width');
    const lblLength = document.getElementById('lbl-length');
    const lblHeight = document.getElementById('lbl-height');
    const lblWindSpeed = document.getElementById('lbl-wind-speed');
    const lblVelPressure = document.getElementById('lbl-vel-pressure');
    const resQdz = document.getElementById('res-qdz');
    const unitQdz = document.getElementById('unit-qdz');
    const resUplift = document.getElementById('res-uplift');
    const unitUplift = document.getElementById('unit-uplift');
    const resWindward = document.getElementById('res-windward');
    const unitWindward = document.getElementById('unit-windward');
    const resMoment = document.getElementById('res-moment');
    const unitMoment = document.getElementById('unit-moment');
    const unitTagPressure = document.querySelectorAll('.unit-tag-pressure');
    const unitTagForce = document.querySelectorAll('.unit-tag-force');
    const pressureTableBody = document.querySelector('#pressure-table tbody');
    const complianceBox = document.getElementById('compliance-status');
    const complianceText = document.getElementById('compliance-text');

    // Buttons & Modals
    const btnReset = document.getElementById('btn-reset');
    const btnExport = document.getElementById('btn-export');
    const exportModal = document.getElementById('export-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnPrintReport = document.getElementById('btn-print-report');
    const reportContent = document.getElementById('report-content');

    // Canvas
    const canvas = document.getElementById('structure-canvas');
    const ctx = canvas.getContext('2d');

    // State variables
    let currentUnits = 'imperial';

    // Exposure coefficients Kz table lookup approximations
    function getExposureCoefficient(category, heightFt) {
        // ASCE 7 velocity pressure exposure coefficient Kz approximation
        const z = Math.max(15, heightFt);
        if (category === 'B') {
            return 0.57 * Math.pow(z / 30, 2 / 7);
        } else if (category === 'C') {
            return 0.85 * Math.pow(z / 30, 2 / 9.5);
        } else {
            return 1.03 * Math.pow(z / 30, 2 / 7);
        }
    }

    function calculateWindLoads() {
        currentUnits = unitSystem.value;
        const isImperial = currentUnits === 'imperial';

        // Retrieve inputs
        let w = parseFloat(widthInput.value) || 10;
        let l = parseFloat(lengthInput.value) || 20;
        let h = parseFloat(heightInput.value) || 12;
        let pitch = parseFloat(roofPitchInput.value) || 15;
        let V = parseFloat(windSpeedInput.value) || 115;
        const exposure = exposureCat.value;
        const Kzt = parseFloat(topoFactor.value);
        const Kd = 0.85; // Wind directionality factor
        const Ke = 1.0;  // Ground elevation factor
        const Iw = parseFloat(importanceClass.value);
        const Cd = parseFloat(dragCoeff.value);
        const GCpi = parseFloat(internalPressure.value);

        // Update unit labels
        if (isImperial) {
            lblWidth.textContent = 'Width (ft)';
            lblLength.textContent = 'Length (ft)';
            lblHeight.textContent = 'Mean Roof Height (ft)';
            lblWindSpeed.textContent = 'Basic Wind Speed (mph)';
            lblVelPressure.textContent = 'Velocity Pressure (qz)';
            unitQdz.textContent = 'PSF';
            unitUplift.textContent = 'PSF';
            unitWindward.textContent = 'PSF';
            unitMoment.textContent = 'ft·lbs';
            unitTagPressure.forEach(el => el.textContent = 'PSF');
            unitTagForce.forEach(el => el.textContent = 'lbs');
        } else {
            lblWidth.textContent = 'Width (m)';
            lblLength.textContent = 'Length (m)';
            lblHeight.textContent = 'Mean Roof Height (m)';
            lblWindSpeed.textContent = 'Basic Wind Speed (km/h)';
            lblVelPressure.textContent = 'Velocity Pressure (qz)';
            unitQdz.textContent = 'kPa';
            unitUplift.textContent = 'kPa';
            unitWindward.textContent = 'kPa';
            unitMoment.textContent = 'kN·m';
            unitTagPressure.forEach(el => el.textContent = 'kPa');
            unitTagForce.forEach(el => el.textContent = 'kN');

            // Convert metric values for calculations internally to imperial or use formula directly
            // For simplicity in calculation engine, we can compute in imperial and convert results or vice versa.
            // Let's normalize calculations: if metric, convert inputs to imperial for ASCE formula then convert back.
            w = w * 3.28084;
            l = l * 3.28084;
            h = h * 3.28084;
            V = V / 1.60934; // km/h to mph
        }

        // Velocity Pressure qz calculation: qz = 0.00256 * Kz * Kzt * Kd * Ke * V^2 (PSF)
        const Kz = getExposureCoefficient(exposure, h);
        const qz = 0.00256 * Kz * Kzt * Kd * Ke * Math.pow(V, 2) * Iw;

        // External pressure coefficients (Cp) approximations based on standard low-rise buildings
        // Windward wall: +0.8
        // Leeward wall: -0.5
        // Side walls: -0.7
        // Roof windward (pitch dependent): negative suction for pitch < 30
        let roofCp = pitch < 10 ? -0.9 : (pitch < 30 ? -0.5 : 0.2);
        const windwardCp = 0.8;
        const leewardCp = -0.5;
        const sideCp = -0.7;

        // Design pressure p = q * G * Cp - q * (GCpi)
        const G = 0.85; // Gust effect factor

        const pWindward = qz * ((G * windwardCp) - GCpi);
        const pLeeward = qz * ((G * leewardCp) - GCpi);
        const pRoof = qz * ((G * roofCp) - GCpi);
        const pSide = qz * ((G * sideCp) - GCpi);

        // Total surface areas
        const wallAreaWindward = h * w;
        const wallAreaLeeward = h * w;
        const roofHypotenuse = (w / 2) / Math.cos(pitch * Math.PI / 180);
        const roofArea = roofHypotenuse * l * 2;

        // Forces
        const forceWindward = pWindward * wallAreaWindward;
        const forceLeeward = Math.abs(pLeeward * wallAreaLeeward);
        const forceRoofUplift = Math.abs(pRoof * roofArea);

        // Overturning moment = Force * moment arm (h/2)
        const totalLateralForce = forceWindward + forceLeeward;
        const overturningMoment = totalLateralForce * (h / 2);

        // Conversion factors if metric
        let displayMultiplierP = 1;
        let displayMultiplierF = 1;
        let displayMultiplierM = 1;

        if (!isImperial) {
            // PSF to kPa (1 PSF = 0.04788 kPa)
            displayMultiplierP = 0.04788;
            // lbs to kN (1 lb = 0.004448 kN)
            displayMultiplierF = 0.004448;
            // ft-lbs to kN-m (1 ft-lb = 0.00135582 kN-m)
            displayMultiplierM = 0.00135582;
        }

        // Update UI Metrics
        resQdz.textContent = (qz * displayMultiplierP).toFixed(2);
        resUplift.textContent = (pRoof * displayMultiplierP).toFixed(2);
        resWindward.textContent = (pWindward * displayMultiplierP).toFixed(2);
        resMoment.textContent = (overturningMoment * displayMultiplierM).toLocaleString(undefined, {maximumFractionDigits: 0});

        // Populate Table
        const tableData = [
            { zone: 'Windward Wall', cp: '+0.80', pressure: pWindward * displayMultiplierP, force: forceWindward * displayMultiplierF },
            { zone: 'Leeward Wall', cp: '-0.50', pressure: pLeeward * displayMultiplierP, force: forceLeeward * displayMultiplierF },
            { zone: 'Side Walls', cp: '-0.70', pressure: pSide * displayMultiplierP, force: forceSideArea(pSide, h, l) * displayMultiplierF },
            { zone: 'Roof Structure (Uplift)', cp: roofCp.toFixed(2), pressure: pRoof * displayMultiplierP, force: forceRoofUplift * displayMultiplierF }
        ];

        pressureTableBody.innerHTML = '';
        tableData.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${row.zone}</td>
                <td>${row.cp}</td>
                <td>${row.pressure.toFixed(2)}</td>
                <td>${row.force.toLocaleString(undefined, {maximumFractionDigits: 0})}</td>
            `;
            pressureTableBody.appendChild(tr);
        });

        // Structural Stability Check
        if (qz * displayMultiplierP > (isImperial ? 45 : 2.1)) {
            complianceBox.className = 'compliance-box warning';
            complianceText.textContent = 'High wind pressure detected! Standard framing requires enhanced hurricane straps, increased anchor bolt frequency, and engineered shear wall bracing.';
        } else {
            complianceBox.className = 'compliance-box';
            complianceText.textContent = 'Structure configuration is stable under current ASCE wind velocity parameters. Ensure proper anchor bolt embedment and roof tie-downs.';
        }

        // Render Canvas Blueprint
        drawBlueprint(w / 3.28084, h / 3.28084, pitch, pWindward, Math.abs(pRoof));
    }

    function forceSideArea(pSide, h, l) {
        return Math.abs(pSide * (h * l * 2));
    }

    // Canvas Visualizer
    function drawBlueprint(widthM, heightM, pitchDeg, windPressure, roofSuction) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const cx = canvas.width / 2;
        const cy = canvas.height / 2 + 30;

        // Scale building to fit canvas
        const scale = Math.min(canvas.width / (widthM * 2.5), canvas.height / (heightM * 2.5), 12);
        const bWidth = widthM * scale;
        const bHeight = heightM * scale;
        const roofRise = (bWidth / 2) * Math.tan(pitchDeg * Math.PI / 180);

        // Draw Ground Line
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, cy);
        ctx.lineTo(canvas.width - 40, cy);
        ctx.stroke();

        // Ground hatching
        ctx.fillStyle = '#1e293b';
        for (let i = 60; i < canvas.width - 40; i += 15) {
            ctx.beginPath();
            ctx.moveTo(i, cy);
            ctx.lineTo(i - 8, cy + 8);
            ctx.stroke();
        }

        // Building Walls & Roof
        const startX = cx - bWidth / 2;
        const startY = cy;
        const topWallY = cy - bHeight;
        const peakY = topWallY - roofRise;

        // Fill building interior
        ctx.fillStyle = 'rgba(30, 41, 59, 0.8)';
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX, topWallY);
        ctx.lineTo(cx, peakY);
        ctx.lineTo(startX + bWidth, topWallY);
        ctx.lineTo(startX + bWidth, startY);
        ctx.closePath();
        ctx.fill();

        // Outline structure
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();

        // Draw Wind Pressure Vectors (Arrows coming from left)
        ctx.strokeStyle = '#f43f5e';
        ctx.fillStyle = '#f43f5e';
        ctx.lineWidth = 2;

        // Wind arrows on windward wall
        for (let y = topWallY + 15; y < cy - 10; y += 25) {
            drawArrow(ctx, startX - 45, y, startX, y);
        }

        // Roof Uplift vectors (Arrows pointing up from roof)
        ctx.strokeStyle = '#a855f7';
        ctx.fillStyle = '#a855f7';
        drawArrow(ctx, startX + bWidth * 0.25, topWallY - roofRise * 0.5 - 20, startX + bWidth * 0.25, topWallY - roofRise * 0.5);
        drawArrow(ctx, startX + bWidth * 0.75, topWallY - roofRise * 0.5 - 20, startX + bWidth * 0.75, topWallY - roofRise * 0.5);

        // Leeward vectors (Suction pulling right)
        ctx.strokeStyle = '#38bdf8';
        ctx.fillStyle = '#38bdf8';
        for (let y = topWallY + 15; y < cy - 10; y += 25) {
            drawArrow(ctx, startX + bWidth, y, startX + bWidth + 35, y);
        }

        // Labels on canvas
        ctx.font = '11px system-ui';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('Wind Flow →', 45, 50);
        ctx.fillStyle = '#f43f5e';
        ctx.fillText('Windward (+)', startX - 55, topWallY - 10);
        ctx.fillStyle = '#a855f7';
        ctx.fillText('Uplift Suction', cx - 40, peakY - 10);
    }

    function drawArrow(ctx, fromX, fromY, toX, toY) {
        const headLength = 8;
        const angle = Math.atan2(toY - fromY, toX - fromX);
        ctx.beginPath();
        ctx.moveTo(fromX, fromY);
        ctx.lineTo(toX, toY);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(toX, toY);
        ctx.lineTo(toX - headLength * Math.cos(angle - Math.PI / 6), toY - headLength * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(toX - headLength * Math.cos(angle + Math.PI / 6), toY - headLength * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
    }

    // Event Listeners
    const inputs = [structType, unitSystem, widthInput, lengthInput, heightInput, roofPitchInput, windSpeedInput, exposureCat, topoFactor, importanceClass, dragCoeff, internalPressure];
    inputs.forEach(input => {
        input.addEventListener('input', () => {
            dragVal.value = dragCoeff.value;
            dragVal.textContent = parseFloat(dragCoeff.value).toFixed(2);

            const ipVal = parseFloat(internalPressure.value);
            internalVal.textContent = (ipVal >= 0 ? '+' : '') + ipVal.toFixed(2) + ' (Enclosed)';

            calculateWindLoads();
        });
    });

    // Reset Defaults
    btnReset.addEventListener('click', () => {
        structType.value = 'building';
        unitSystem.value = 'imperial';
        widthInput.value = 20;
        lengthInput.value = 30;
        heightInput.value = 15;
        roofPitchInput.value = 20;
        windSpeedInput.value = 115;
        exposureCat.value = 'C';
        topoFactor.value = '1.0';
        importanceClass.value = '1.00';
        dragCoeff.value = 1.3;
        dragVal.textContent = '1.30';
        internalPressure.value = 0.18;
        internalVal.textContent = '+0.18 (Enclosed)';
        calculateWindLoads();
    });

    // Export Report Modal
    btnExport.addEventListener('click', () => {
        const qzVal = resQdz.textContent;
        const upliftVal = resUplift.textContent;
        const windwardVal = resWindward.textContent;
        const momentVal = resMoment.textContent;
        const uStr = currentUnits === 'imperial' ? 'PSF' : 'kPa';

        reportContent.innerHTML = `
            <div class="report-section">
                <h5>Project Specifications</h5>
                <p><strong>Structure Type:</strong> ${structType.options[structType.selectedIndex].text}</p>
                <p><strong>Dimensions:</strong> ${widthInput.value} × ${lengthInput.value} × ${heightInput.value} (${currentUnits === 'imperial' ? 'ft' : 'm'})</p>
                <p><strong>Roof Pitch:</strong> ${roofPitchInput.value}&deg;</p>
                <p><strong>Wind Velocity:</strong> ${windSpeedInput.value} ${currentUnits === 'imperial' ? 'mph' : 'km/h'}</p>
                <p><strong>Exposure Category:</strong> ${exposureCat.value}</p>
            </div>
            <div class="report-section">
                <h5>Calculated Aerodynamic Results</h5>
                <p><strong>Velocity Pressure ($q_z$):</strong> ${qzVal} ${uStr}</p>
                <p><strong>Max Roof Uplift Pressure:</strong> ${upliftVal} ${uStr}</p>
                <p><strong>Windward Wall Pressure:</strong> ${windwardVal} ${uStr}</p>
                <p><strong>Overturning Moment:</strong> ${momentVal} ${currentUnits === 'imperial' ? 'ft·lbs' : 'kN·m'}</p>
            </div>
            <div class="report-section">
                <h5>ASCE 7 Compliance Note</h5>
                <p>${complianceText.textContent}</p>
            </div>
        `;
        exportModal.classList.add('active');
    });

    btnCloseModal.addEventListener('click', () => {
        exportModal.classList.remove('active');
    });

    btnPrintReport.addEventListener('click', () => {
        window.print();
    });

    window.addEventListener('click', (e) => {
        if (e.target === exportModal) {
            exportModal.classList.remove('active');
        }
    });

    // Initial calculation on load
    calculateWindLoads();
});
