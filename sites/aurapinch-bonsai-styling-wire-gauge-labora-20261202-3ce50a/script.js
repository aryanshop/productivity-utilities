document.addEventListener('DOMContentLoaded', () => {
    const branchThickness = document.getElementById('branchThickness');
    const valThickness = document.getElementById('valThickness');
    const bendAngle = document.getElementById('bendAngle');
    const valAngle = document.getElementById('valAngle');
    const wireMaterial = document.getElementById('wireMaterial');
    const treeSpecies = document.getElementById('treeSpecies');
    const branchLength = document.getElementById('branchLength');
    const valLength = document.getElementById('valLength');
    const btnCalculate = document.getElementById('btnCalculate');

    const resWireSize = document.getElementById('resWireSize');
    const resWireGaugeNum = document.getElementById('resWireGaugeNum');
    const resWireLength = document.getElementById('resWireLength');
    const resStress = document.getElementById('resStress');
    const resRiskText = document.getElementById('resRiskText');
    const resDuration = document.getElementById('resDuration');

    const bonsaiCanvas = document.getElementById('bonsaiCanvas');
    const ctx = bonsaiCanvas.getContext('2d');

    const btnSaveLog = document.getElementById('btnSaveLog');
    const btnClearLog = document.getElementById('btnClearLog');
    const logContainer = document.getElementById('logContainer');

    // Update slider readouts
    function updateLabels() {
        valThickness.textContent = branchThickness.value;
        valAngle.textContent = bendAngle.value;
        valLength.textContent = branchLength.value;
    }

    branchThickness.addEventListener('input', updateLabels);
    bendAngle.addEventListener('input', updateLabels);
    branchLength.addEventListener('input', updateLabels);

    function calculateBonsai() {
        const thickness = parseFloat(branchThickness.value);
        const angle = parseFloat(bendAngle.value);
        const material = wireMaterial.value;
        const length = parseFloat(branchLength.value);

        // Standard Bonsai wire sizing rule: Wire diameter approx 1/3 of branch diameter
        let idealWireMm = thickness / 3.0;
        
        // Material adjustment (Copper is stronger than aluminum for same thickness)
        if (material === 'copper') {
            idealWireMm = idealWireMm * 0.9; // slightly thinner copper can be used
        }

        idealWireMm = Math.max(1.0, Math.min(8.0, idealWireMm));
        const roundedWire = idealWireMm.toFixed(1);

        // Approximate AWG or standard gauge classification
        let gaugeDesc = 'Standard Wire';
        if (idealWireMm <= 1.5) gaugeDesc = '16 - 18 AWG equivalent';
        else if (idealWireMm <= 2.5) gaugeDesc = '12 - 14 AWG equivalent';
        else if (idealWireMm <= 4.0) gaugeDesc = '8 - 10 AWG equivalent';
        else gaugeDesc = 'Heavy Trunk Wire / Double Guiding';

        // Estimated wire length for 45-degree helix wrapping over length
        // Formula approximation: length * sqrt(1 + (pi * D / pitch)^2) ~ length * 1.4 + safety buffer
        const estimatedWireLenCm = Math.round(length * 1.5 + 10);

        // Bending stress evaluation based on angle and thickness
        let stressLevel = 'Low / Safe';
        let riskDesc = 'No splintering risk';
        if (angle > 75 && thickness > 30) {
            stressLevel = 'High / Critical';
            riskDesc = 'Refracture risk! Apply raffia wrap first.';
        } else if (angle > 45 || thickness > 20) {
            stressLevel = 'Moderate';
            riskDesc = 'Monitor bark indentation closely.';
        }

        // Duration estimation
        let durationText = '3 - 5 Months';
        if (thickness > 25) durationText = '8 - 12 Months (or over winter)';
        else if (thickness < 8) durationText = '6 - 10 Weeks';

        // Render output to DOM
        resWireSize.textContent = `${roundedWire} mm`;
        resWireGaugeNum.textContent = gaugeDesc;
        resWireLength.textContent = `${estimatedWireLenCm} cm`;
        resStress.textContent = stressLevel;
        resRiskText.textContent = riskDesc;
        resDuration.textContent = durationText;

        drawBonsaiSimulation(thickness, angle, roundedWire, material);
    }

    function drawBonsaiSimulation(thickness, angle, wireSize, material) {
        ctx.clearRect(0, 0, bonsaiCanvas.width, bonsaiCanvas.height);

        // Background pot and soil
        ctx.fillStyle = '#334155';
        ctx.fillRect(175, 240, 150, 40);
        ctx.fillStyle = '#475569';
        ctx.fillRect(165, 230, 170, 15);

        // Soil
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(250, 235, 80, 10, 0, 0, Math.PI * 2);
        ctx.fill();

        // Trunk
        ctx.lineWidth = Math.max(6, thickness * 1.2);
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#57534e';
        
        ctx.beginPath();
        ctx.moveTo(250, 230);
        ctx.quadraticCurveTo(240, 160, 270 - (angle * 0.2), 100);
        ctx.stroke();

        // Branch being styled
        ctx.lineWidth = Math.max(3, thickness * 0.7);
        ctx.beginPath();
        ctx.moveTo(260, 130);
        const tipX = 260 + Math.cos((angle - 90) * Math.PI / 180) * 90;
        const tipY = 130 + Math.sin((angle - 90) * Math.PI / 180) * 90;
        ctx.quadraticCurveTo(tipX - 20, tipY - 20, tipX, tipY);
        ctx.stroke();

        // Wire helix simulation overlay
        ctx.lineWidth = Math.max(1.5, parseFloat(wireSize) * 0.8);
        ctx.strokeStyle = material === 'copper' ? '#d97706' : '#94a3b8';
        ctx.beginPath();
        let stepCount = 12;
        for (let i = 0; i <= stepCount; i++) {
            let t = i / stepCount;
            let wx = 260 + (tipX - 260) * t + Math.sin(t * Math.PI * 4) * 6;
            let wy = 130 + (tipY - 130) * t + Math.cos(t * Math.PI * 4) * 4;
            if (i === 0) ctx.moveTo(wx, wy);
            else ctx.lineTo(wx, wy);
        }
        ctx.stroke();

        // Foliage pads
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.arc(tipX, tipY, 35, 0, Math.PI * 2);
        ctx.arc(tipX - 30, tipY - 15, 25, 0, Math.PI * 2);
        ctx.arc(tipX + 25, tipY - 10, 28, 0, Math.PI * 2);
        ctx.fill();
    }

    // Local storage logging
    function getSavedLogs() {
        try {
            const data = localStorage.getItem('aurapinch_logs');
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    function renderLogs() {
        const logs = getSavedLogs();
        if (logs.length === 0) {
            logContainer.innerHTML = '<p class="empty-log">No saved sessions yet. Configure parameters and click Save Session.</p>';
            return;
        }

        logContainer.innerHTML = '';
        logs.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'log-item';
            div.innerHTML = `
                <div class="log-info">
                    <span class="log-title">${item.species} &bull; ${item.thickness}mm branch (${item.angle}°)</span>
                    <span class="log-meta">Wire: ${item.wireSize}mm ${item.material} &bull; ${item.date}</span>
                </div>
                <button class="btn-danger" style="width:auto; padding:6px 12px; font-size:0.8rem; margin:0;" onclick="deleteLog(${index})">Delete</button>
            `;
            logContainer.appendChild(div);
        });
    }

    window.deleteLog = function(index) {
        let logs = getSavedLogs();
        logs.splice(index, 1);
        localStorage.setItem('aurapinch_logs', JSON.stringify(logs));
        renderLogs();
    };

    btnSaveLog.addEventListener('click', () => {
        const logs = getSavedLogs();
        const newLog = {
            thickness: branchThickness.value,
            angle: bendAngle.value,
            material: wireMaterial.value,
            species: treeSpecies.options[treeSpecies.selectedIndex].text.split(' ')[0],
            wireSize: resWireSize.textContent.replace(' mm', ''),
            date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
        };
        logs.unshift(newLog);
        localStorage.setItem('aurapinch_logs', JSON.stringify(logs));
        renderLogs();
    });

    btnClearLog.addEventListener('click', () => {
        localStorage.removeItem('aurapinch_logs');
        renderLogs();
    });

    // Initial calculation and log render
    calculateBonsai();
    renderLogs();
    btnCalculate.addEventListener('click', calculateBonsai);
});
