document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const structureType = document.getElementById('structureType');
    const windSpeed = document.getElementById('windSpeed');
    const windSpeedUnitLabel = document.getElementById('windSpeedUnitLabel');
    const unitSystem = document.getElementById('unitSystem');
    const dimWidth = document.getElementById('dimWidth');
    const dimLength = document.getElementById('dimLength');
    const dimHeight = document.getElementById('dimHeight');
    const roofPitch = document.getElementById('roofPitch');
    const roofPitchVal = document.getElementById('roofPitchVal');
    const terrainCat = document.getElementById('terrainCat');
    const importanceClass = document.getElementById('importanceClass');
    
    const labelWidth = document.getElementById('labelWidth');
    const labelLength = document.getElementById('labelLength');
    const labelHeight = document.getElementById('labelHeight');
    
    const btnCalculate = document.getElementById('btnCalculate');
    const btnReset = document.getElementById('btnReset');
    
    const resVelocityPressure = document.getElementById('resVelocityPressure');
    const resDesignLoad = document.getElementById('resDesignLoad');
    const resTotalUplift = document.getElementById('resTotalUplift');
    const unitPressure1 = document.getElementById('unitPressure1');
    const unitPressure2 = document.getElementById('unitPressure2');
    const unitForce = document.getElementById('unitForce');
    
    const breakdownBody = document.getElementById('breakdownBody');
    const recList = document.getElementById('recList');
    const structureCanvas = document.getElementById('structureCanvas');
    
    // Tabs
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            tabButtons.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
            if (targetId === 'tab-diagram') {
                drawDiagram();
            }
        });
    });

    // Roof pitch range slider display update
    roofPitch.addEventListener('input', () => {
        roofPitchVal.innerHTML = roofPitch.value + '&deg;';
    });

    // Unit system change handling
    unitSystem.addEventListener('change', () => {
        const isMetric = unitSystem.value === 'metric';
        if (isMetric) {
            windSpeedUnitLabel.textContent = 'km/h';
            windSpeed.value = Math.round(Number(windSpeed.value) * 1.60934);
            windSpeed.min = 50;
            windSpeed.max = 320;
            
            labelWidth.textContent = 'Width (m)';
            labelLength.textContent = 'Length (m)';
            labelHeight.textContent = 'Mean Height (m)';
            
            dimWidth.value = (Number(dimWidth.value) * 0.3048).toFixed(1);
            dimLength.value = (Number(dimLength.value) * 0.3048).toFixed(1);
            dimHeight.value = (Number(dimHeight.value) * 0.3048).toFixed(1);
            
            unitPressure1.textContent = 'Pa';
            unitPressure2.textContent = 'Pa';
            unitForce.textContent = 'kN';
        } else {
            windSpeedUnitLabel.textContent = 'MPH';
            windSpeed.value = Math.round(Number(windSpeed.value) / 1.60934);
            windSpeed.min = 30;
            windSpeed.max = 200;
            
            labelWidth.textContent = 'Width (ft)';
            labelLength.textContent = 'Length (ft)';
            labelHeight.textContent = 'Mean Height (ft)';
            
            dimWidth.value = (Number(dimWidth.value) / 0.3048).toFixed(1);
            dimLength.value = (Number(dimLength.value) / 0.3048).toFixed(1);
            dimHeight.value = (Number(dimHeight.value) / 0.3048).toFixed(1);
            
            unitPressure1.textContent = 'psf';
            unitPressure2.textContent = 'psf';
            unitForce.textContent = 'lbs';
        }
        calculateWindLoads();
    });

    btnCalculate.addEventListener('click', calculateWindLoads);
    btnReset.addEventListener('click', () => {
        structureType.value = 'solar';
        unitSystem.value = 'imperial';
        windSpeed.value = '90';
        windSpeedUnitLabel.textContent = 'MPH';
        dimWidth.value = '20';
        dimLength.value = '30';
        dimHeight.value = '15';
        roofPitch.value = '15';
        roofPitchVal.innerHTML = '15&deg;';
        terrainCat.value = 'C';
        importanceClass.value = 'II';
        labelWidth.textContent = 'Width (ft)';
        labelLength.textContent = 'Length (ft)';
        labelHeight.textContent = 'Mean Height (ft)';
        unitPressure1.textContent = 'psf';
        unitPressure2.textContent = 'psf';
        unitForce.textContent = 'lbs';
        calculateWindloadsInternal();
    });

    function calculateWindLoads() {
        calculateWindloadsInternal();
        if (document.getElementById('tab-diagram').classList.contains('active')) {
            drawDiagram();
        }
    }

    let lastResults = {};

    function calculateWindloadsInternal() {
        const isMetric = unitSystem.value === 'metric';
        const V = Number(windSpeed.value);
        const w = Number(dimWidth.value);
        const l = Number(dimLength.value);
        const h = Number(dimHeight.value);
        const pitch = Number(roofPitch.value);
        const terrain = terrainCat.value;
        const risk = importanceClass.value;

        // Terrain exposure coefficient Kz estimation
        let Kz = 1.0;
        if (terrain === 'B') {
            let z_ref = isMetric ? h * 3.28084 : h;
            Kz = 2.01 * Math.pow(Math.max(z_ref, 15) / 900, 2/7);
        } else if (terrain === 'C') {
            let z_ref = isMetric ? h * 3.28084 : h;
            Kz = 2.01 * Math.pow(Math.max(z_ref, 15) / 500, 2/9);
        } else if (terrain === 'D') {
            let z_ref = isMetric ? h * 3.28084 : h;
            Kz = 2.01 * Math.pow(Math.max(z_ref, 15) / 300, 2/7);
        }

        // Risk factor
        let Kd_risk = risk === 'I' ? 0.87 : (risk === 'III' ? 1.15 : 1.0);

        // Velocity pressure calculation
        let qz = 0.00256 * Kz * Kd_risk * Math.pow(V, 2);
        if (isMetric) {
            // V in km/h, qz in Pa -> qz = 0.613 * Kz * Kd * (V_ms)^2
            let V_ms = V / 3.6;
            qz = 0.613 * Kz * Kd_risk * Math.pow(V_ms, 2); // Pascals
        }

        // Pressure coefficients based on pitch and structure
        let cpWindward = 0.8;
        let cpLeeward = -0.5;
        let cpRoofUpward = -0.7 - (pitch / 60) * 0.5;
        let cpRoofDownward = pitch < 10 ? 0.3 : -0.2;

        let surfaceArea = w * l;
        let designPressure = qz * Math.abs(cpRoofUpward);
        let totalUplift = surfaceArea * Math.abs(cpRoofUpward) * qz;

        if (isMetric) {
            totalUplift = totalUplift / 1000; // kN
        }

        // Format display values
        resVelocityPressure.textContent = qz.toFixed(1);
        resDesignLoad.textContent = designPressure.toFixed(1);
        resTotalUplift.textContent = isMetric ? totalUplift.toFixed(2) : Math.round(totalUplift).toLocaleString();

        // Breakdown Table
        let unitStr = isMetric ? 'Pa' : 'psf';
        let forceUnitStr = isMetric ? 'kN' : 'lbs';

        let breakdownRows = [
            { zone: 'Windward Wall', cp: '+0.80 (Pressure)', press: (qz * 0.8).toFixed(1) + ' ' + unitStr, force: Math.round(qz * 0.8 * (w * h)) + ' ' + forceUnitStr },
            { zone: 'Leeward Wall', cp: '-0.50 (Suction)', press: (qz * -0.5).toFixed(1) + ' ' + unitStr, force: Math.round(qz * 0.5 * (w * h)) + ' ' + forceUnitStr },
            { zone: 'Roof Uplift (Windward)', cp: cpRoofUpward.toFixed(2) + ' (Suction)', press: (qz * Math.abs(cpRoofUpward)).toFixed(1) + ' ' + unitStr, force: Math.round(qz * Math.abs(cpRoofUpward) * surfaceArea) + ' ' + forceUnitStr },
            { zone: 'Roof Overhang / Edge', cp: '-1.20 (High Suction)', press: (qz * 1.2).toFixed(1) + ' ' + unitStr, force: Math.round(qz * 1.2 * (surfaceArea * 0.3)) + ' ' + forceUnitStr }
        ];

        breakdownBody.innerHTML = breakdownRows.map(r => `
            <tr>
                <td><strong>${r.zone}</strong></td>
                <td>${r.cp}</td>
                <td>${r.press}</td>
                <td>${r.force}</td>
            </tr>
        `).join('');

        // Recommendations
        generateRecommendations(qz, totalUplift, pitch, structureType.value, isMetric);

        lastResults = {
            qz,
            designPressure,
            totalUplift,
            pitch,
            isMetric
        };
    }

    function generateRecommendations(qz, uplift, pitch, type, isMetric) {
        let recs = [];
        let highWind = isMetric ? qz > 800 : qz > 25;

        if (highWind) {
            recs.push({
                title: 'High Velocity Pressure Warning',
                desc: 'Calculated velocity pressure exceeds standard thresholds. Ensure foundation and anchoring details are engineered by a certified professional.',
                type: 'danger'
            });
        } else {
            recs.push({
                title: 'Moderate Wind Environment',
                desc: 'Standard anchoring and fastening schedules conforming to local building codes are generally adequate for this velocity pressure.',
                type: 'success'
            });
        }

        if (type === 'solar') {
            recs.push({
                title: 'Ballast & Roof Attachment',
                desc: 'Rooftop solar arrays experience severe corner suction forces. Verify ballast weight calculations or structural roof penetration lag screw pullout capacities against the ' + (isMetric ? uplift.toFixed(1) + ' kN' : Math.round(uplift).toLocaleString() + ' lbs') + ' total uplift estimate.',
                type: 'warning'
            });
        } else if (type === 'greenhouse') {
            recs.push({
                title: 'Polycarbonate / Film Retention',
                desc: 'Greenhouses are highly susceptible to internal pressurization if doors or vents remain open during storms. Ensure continuous clamping profiles rather than spot fasteners.',
                type: 'warning'
            });
        } else if (type === 'signage') {
            recs.push({
                title: 'Overturning Moment & Footings',
                desc: 'Flat rectangular signage acts as a solid sail. Deep concrete caisson footings with reinforced steel cages are critical to resist high overturning moments.',
                type: 'danger'
            });
        } else {
            recs.push({
                title: 'Post-to-Beam Connectors',
                desc: 'Use positive-connection post caps and heavy-duty structural hurricane ties (e.g., H1 or similar brackets) to secure rafters to wall plates against roof uplift.',
                type: 'success'
            });
        }

        recs.push({
            title: 'Topographic Effects',
                desc: 'If this structure is located on the crest of a hill, escarpment, or ridge where wind speed upwinds significantly, apply an additional topographic speed multiplier (Kzt) as per ASCE 7 guidelines.',
                type: 'warning'
        });

        recList.innerHTML = recs.map(r => `
            <div class="rec-card ${r.type}">
                <div class="rec-title">${r.title}</div>
                <div class="rec-desc">${r.desc}</div>
            </div>
        `).join('');
    }

    function drawDiagram() {
        if (!structureCanvas) return;
        const ctx = structureCanvas.getContext('2d');
        const w = structureCanvas.width;
        const h = structureCanvas.height;

        ctx.clearRect(0, 0, w, h);

        // Draw ground line
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, 260);
        ctx.setItem = 460;
        ctx.lineTo(460, 260);
        ctx.stroke();

        // Ground hatching
        for (let i = 50; i < 450; i += 15) {
            ctx.beginPath();
            ctx.moveTo(i, 260);
            ctx.lineTo(i - 8, 270);
            ctx.stroke();
        }

        // Structure coordinates
        const bx = 180, by = 160, bw = 140, bh = 100;
        const pitchVal = Number(roofPitch.value);
        const roofRise = Math.tan(pitchVal * Math.PI / 180) * (bw / 2);

        // Draw Building Body
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.rect(bx, by, bw, bh);
        ctx.fill();
        ctx.stroke();

        // Draw Roof
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + bw / 2, by - roofRise);
        ctx.lineTo(bx + bw, by);
        ctx.closePath();
        ctx.fillStyle = '#334155';
        ctx.fill();
        ctx.stroke();

        // Draw Wind Arrows (Left to Right)
        ctx.strokeStyle = '#38bdf8';
        ctx.fillStyle = '#38bdf8';
        ctx.lineWidth = 2;

        for (let yPos = 180; yPos <= 240; yPos += 30) {
            drawArrow(ctx, 60, yPos, 130, yPos);
        }

        // Wind Label
        ctx.font = '12px system-ui, sans-serif';
        ctx.fillText('Wind Flow →', 70, 165);

        // Suction Arcs over roof
        ctx.strokeStyle = '#f43f5e';
        ctx.fillStyle = '#f43f5e';
        drawCurvedArrow(ctx, 220, by - roofRise - 15, 220, by - roofRise - 35);
        drawCurvedArrow(ctx, 280, by - roofRise - 15, 280, by - roofRise - 35);

        ctx.fillStyle = '#f43f5e';
        ctx.fillText('Suction (-)', 230, by - roofRise - 45);
    }

    function drawArrow(ctx, x1, y1, x2, y2) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        const headLength = 8;
        const angle = Math.atan2(y2 - y1, x2 - x1);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headLength * Math.cos(angle - Math.PI / 6), y2 - headLength * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - headLength * Math.cos(angle + Math.PI / 6), y2 - headLength * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
    }

    function drawCurvedArrow(ctx, x1, y1, x2, y2) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        const headLength = 6;
        const angle = Math.atan2(y2 - y1, x2 - x1);
        ctx.beginPath();
        ctx.moveTo(x2, y2);
        ctx.lineTo(x2 - headLength * Math.cos(angle - Math.PI / 6), y2 - headLength * Math.sin(angle - Math.PI / 6));
        ctx.lineTo(x2 - headLength * Math.cos(angle + Math.PI / 6), y2 - headLength * Math.sin(angle + Math.PI / 6));
        ctx.closePath();
        ctx.fill();
    }

    // Initial calculation on load
    calculateWindloadsInternal();
});
