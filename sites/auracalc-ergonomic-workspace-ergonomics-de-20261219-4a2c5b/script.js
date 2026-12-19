document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('ergonomicsForm');
    const userHeightInput = document.getElementById('userHeight');
    const deskHeightInput = document.getElementById('deskHeight');
    const seatHeightInput = document.getElementById('seatHeight');
    const monitorDistInput = document.getElementById('monitorDist');
    const armrestHeightInput = document.getElementById('armrestHeight');
    const viewingAngleSelect = document.getElementById('viewingAngle');

    const scoreValue = document.getElementById('scoreValue');
    const scoreBadge = document.getElementById('scoreBadge');
    const scoreSummary = document.getElementById('scoreSummary');
    const metricsTableBody = document.getElementById('metricsTableBody');
    const auditList = document.getElementById('auditList');
    const canvas = document.getElementById('ergonomicsCanvas');
    const ctx = canvas.getContext('2d');

    // Presets configuration
    const presets = {
        sitting: { user: 175, desk: 73, seat: 46, dist: 65, arm: 24, angle: "-30" },
        standing: { user: 175, desk: 105, seat: 65, dist: 70, arm: 35, angle: "0" },
        tall: { user: 190, desk: 80, seat: 52, dist: 75, arm: 28, angle: "0" }
    };

    document.querySelectorAll('.btn-preset').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const presetKey = e.target.getAttribute('data-preset');
            const p = presets[presetKey];
            if (p) {
                userHeightInput.value = p.user;
                deskHeightInput.value = p.desk;
                seatHeightInput.value = p.seat;
                monitorDistInput.value = p.dist;
                armrestHeightInput.value = p.arm;
                viewingAngleSelect.value = p.angle;
                calculateErgonomics();
            }
        });
    });

    form.addEventListener('input', calculateErgonomics);
    viewingAngleSelect.addEventListener('change', calculateErgonomics);

    function calculateErgonomics() {
        const userH = parseFloat(userHeightInput.value) || 175;
        const deskH = parseFloat(deskHeightInput.value) || 73;
        const seatH = parseFloat(seatHeightInput.value) || 46;
        const monitorD = parseFloat(monitorDistInput.value) || 65;
        const armH = parseFloat(armrestHeightInput.value) || 24;
        const viewAngle = parseInt(viewingAngleSelect.value) || -30;

        // BIFMA / Anthropometric Ideal calculations based on user height
        // Ideal seat height ~ 22% of user height
        const idealSeatH = Math.round((userH * 0.22) * 10) / 10;
        // Ideal desk height sitting ~ 41% of user height
        const idealDeskH = Math.round((userH * 0.41) * 10) / 10;
        // Ideal armrest height relative to seat ~ 22-26cm depending on user
        const idealArmH = Math.round((seatH + 23) * 10) / 10;
        // Ideal monitor distance ~ arm's length (approx 50-70cm)
        const idealMonitorD = 60;

        // Variances
        const seatDiff = seatH - idealSeatH;
        const deskDiff = deskH - idealDeskH;
        const armDiff = armH - (idealArmH - seatH);
        const distDiff = monitorD - idealMonitorD;

        // Scoring logic (0 to 100)
        let score = 100;
        score -= Math.min(25, Math.abs(seatDiff) * 5);
        score -= Math.min(25, Math.abs(deskDiff) * 4);
        score -= Math.min(20, Math.abs(monitorD - 60) * 1);
        if (viewAngle !== 0) score -= Math.abs(viewAngle);
        score = Math.max(10, Math.min(100, Math.round(score)));

        updateScoreDisplay(score);
        updateTable([{
            name: "Chair Seat Height",
            current: `${seatH} cm`,
            target: `${idealSeatH} cm (±1.5)`,
            diff: seatDiff,
            unit: "cm"
        }, {
            name: "Desk Surface Height",
            current: `${deskH} cm`,
            target: `${idealDeskH} cm (±2.0)`,
            diff: deskDiff,
            unit: "cm"
        }, {
            name: "Armrest Height",
            current: `${armH} cm`,
            target: `${Math.round((idealDeskH - 3))} cm`,
            diff: armDiff,
            unit: "cm"
        }, {
            name: "Monitor Viewing Distance",
            current: `${monitorD} cm`,
            target: `50 - 70 cm`,
            diff: distDiff,
            unit: "cm"
        }]);

        updateAudit({
            seatDiff,
            deskDiff,
            monitorD,
            viewAngle
        });

        drawSchematic({
            userH,
            deskH,
            seatH,
            monitorD
        });
    }

    function updateScoreDisplay(score) {
        scoreValue.textContent = score;
        if (score >= 85) {
            scoreBadge.textContent = "Excellent";
            scoreBadge.className = "badge good";
            scoreSummary.textContent = "Your workstation geometry strongly aligns with ergonomic standards. Musculoskeletal strain risk is minimal.";
        } else if (score >= 60) {
            scoreBadge.textContent = "Moderate Risk";
            scoreBadge.className = "badge warning";
            scoreSummary.textContent = "Some workstation components deviate from ideal anthropometric ranges, which may cause cumulative fatigue over time.";
        } else {
            scoreBadge.textContent = "High Risk";
            scoreBadge.className = "badge danger";
            scoreSummary.textContent = "Significant ergonomic misalignment detected. High potential for neck, shoulder, or lower back strain.";
        }
    }

    function updateTable(metrics) {
        metricsTableBody.innerHTML = '';
        metrics.forEach(m => {
            const tr = document.createElement('tr');
            const absDiff = Math.abs(m.diff);
            let statusClass = "optimal";
            let statusText = "Optimal Range";

            if (absDiff > 4) {
                statusClass = "critical";
                statusText = m.diff > 0 ? `Too High (+${m.diff.toFixed(1)}${m.unit})` : `Too Low (${m.diff.toFixed(1)}${m.unit})`;
            } else if (absDiff > 1.5) {
                statusClass = "suboptimal";
                statusText = m.diff > 0 ? `Slightly High (+${m.diff.toFixed(1)}${m.unit})` : `Slightly Low (${m.diff.toFixed(1)}${m.unit})`;
            }

            tr.innerHTML = `
                <td><strong>${m.name}</strong></td>
                <td>${m.current}</td>
                <td>${m.target}</td>
                <td><span class="status-tag ${statusClass}">${statusText}</span></td>
            `;
            metricsTableBody.appendChild(tr);
        });
    }

    function updateAudit(data) {
        auditList.innerHTML = '';
        const items = [];

        if (Math.abs(data.seatDiff) <= 1.5) {
            items.push({ type: 'good', title: 'Seat Height Correct', desc: 'Feet rest flat on the floor with thighs parallel to the ground, preventing lower extremity pressure points.' });
        } else if (data.seatDiff > 1.5) {
            items.push({ type: 'warning', title: 'Seat Height Too High', desc: 'Can cause dangling feet or under-thigh compression. Consider a footrest or lowering the seat.' });
        } else {
            items.push({ type: 'warning', title: 'Seat Height Too Low', desc: 'Forces knees upward, placing undue stress on the lumbar spine and hip flexors.' });
        }

        if (Math.abs(data.deskDiff) <= 2) {
            items.push({ type: 'good', title: 'Neutral Typing Posture', desc: 'Elbows form a comfortable 90-100 degree angle with shoulders relaxed.' });
        } else if (data.deskDiff > 2) {
            items.push({ type: 'danger', title: 'Desk Surface Too High', desc: 'Forces shoulder elevation and shrugging, leading to trapezius myalgia and neck tension.' });
        } else {
            items.push({ type: 'warning', title: 'Desk Surface Too Low', desc: 'Encourages forward trunk lean and thoracic kyphosis (slumping).' });
        }

        if (data.viewAngle < -15) {
            items.push({ type: 'danger', title: 'Severe Cervical Flexion', desc: 'Top of screen is positioned too low. Looking down persistently causes "text neck" and cervical spine fatigue.' });
        } else {
            items.push({ type: 'good', title: 'Optimal Gaze Height', desc: 'Top third of the monitor aligns near eye level, allowing a natural downward gaze angle of 15-20 degrees.' });
        }

        items.forEach(item => {
            const li = document.createElement('li');
            li.className = `audit-item ${item.type}`;
            li.innerHTML = `
                <span class="audit-title">${item.title}</span>
                <span class="audit-desc">${item.desc}</span>
            `;
            auditList.appendChild(li);
        });
    }

    function drawSchematic(params) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Background floor line
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, 280);
        ctx.finish = ctx.lineTo(560, 280);
        ctx.stroke();

        // Desk representation
        const deskY = 280 - (params.deskH * 2.2);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(320, deskY, 180, 10);
        // Desk leg
        ctx.fillRect(480, deskY + 10, 12, 280 - (deskY + 10));

        // Monitor
        const monitorY = deskY - 70;
        ctx.fillStyle = '#64748b';
        ctx.fillRect(360, monitorY, 80, 50);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(365, monitorY + 5, 70, 40);
        // Monitor stand
        ctx.fillRect(395, monitorY + 50, 10, 20);

        // Chair Seat
        const seatY = 280 - (params.seatH * 2.2);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(160, seatY, 70, 12);
        // Chair backrest
        ctx.fillRect(150, seatY - 70, 12, 70);
        // Chair base cylinder
        ctx.fillRect(185, seatY + 12, 10, 280 - (seatY + 12));

        // User Silhouette (Simplified Stick & Joint Representation)
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // Head
        ctx.beginPath();
        ctx.arc(195, seatY - 95, 12, 0, Math.PI * 2);
        ctx.stroke();

        // Spine / Torso
        ctx.beginPath();
        ctx.moveTo(195, seatY - 83);
        ctx.lineTo(185, seatY);
        ctx.stroke();

        // Upper leg (Thigh)
        ctx.beginPath();
        ctx.moveTo(185, seatY);
        ctx.lineTo(230, seatY);
        ctx.stroke();

        // Lower leg (Shin)
        ctx.beginPath();
        ctx.lineTo(230, 280);
        ctx.stroke();

        // Arm
        ctx.beginPath();
        ctx.moveTo(190, seatY - 60);
        ctx.lineTo(240, deskY + 5);
        ctx.stroke();
    }

    // Initial calculation
    calculateErgonomics();
});
