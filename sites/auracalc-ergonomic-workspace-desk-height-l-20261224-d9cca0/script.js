document.addEventListener('DOMContentLoaded', () => {
    // State Management
    const state = {
        height: 175,
        seatedEye: 115,
        elbowHeight: 24,
        poplitealHeight: 42,
        currentDesk: 73,
        currentSeat: 45,
        deskType: 'seated',
        monitorSize: 27,
        viewingDist: 65,
        monitorCount: 'single'
    };

    // DOM Elements Mapping
    const inputs = {
        height: { range: document.getElementById('user-height-range'), num: document.getElementById('user-height') },
        seatedEye: { range: document.getElementById('seated-eye-range'), num: document.getElementById('seated-eye') },
        elbowHeight: { range: document.getElementById('elbow-height-range'), num: document.getElementById('elbow-height') },
        poplitealHeight: { range: document.getElementById('popliteal-height-range'), num: document.getElementById('popliteal-height') },
        currentDesk: { range: document.getElementById('current-desk-range'), num: document.getElementById('current-desk') },
        currentSeat: { range: document.getElementById('current-seat-range'), num: document.getElementById('current-seat') },
        deskType: document.getElementById('desk-type'),
        monitorSize: { range: document.getElementById('monitor-size-range'), num: document.getElementById('monitor-size') },
        viewingDist: { range: document.getElementById('viewing-dist-range'), num: document.getElementById('viewing-dist') },
        monitorCount: document.getElementById('monitor-count')
    };

    // Results Output Elements
    const resDeskHeight = document.getElementById('res-desk-height');
    const diffDesk = document.getElementById('diff-desk');
    const resSeatHeight = document.getElementById('res-seat-height');
    const diffSeat = document.getElementById('diff-seat');
    const resMonitorTop = document.getElementById('res-monitor-top');
    const diffMonitor = document.getElementById('diff-monitor');
    const resViewDist = document.getElementById('res-view-dist');
    const diffDist = document.getElementById('diff-dist');
    const auditScoreBadge = document.getElementById('audit-score-badge');
    const recommendationsList = document.getElementById('recommendations-list');

    // Canvas setup
    const canvas = document.getElementById('ergonomic-canvas');
    const ctx = canvas.getContext('2d');

    // Tab Switching
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const targetId = 'tab-' + btn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
        });
    });

    // Bind Range and Number Inputs
    Object.keys(inputs).forEach(key => {
        const item = inputs[key];
        if (item && item.range && item.num) {
            item.range.addEventListener('input', (e) => {
                item.num.value = e.target.value;
                state[key] = parseFloat(e.target.value);
                updateCalculations();
            });
            item.num.addEventListener('input', (e) => {
                if (e.target.value !== '') {
                    item.range.value = e.target.value;
                    state[key] = parseFloat(e.target.value);
                    updateCalculations();
                }
            });
        } else if (item && (key === 'deskType' || key === 'monitorCount')) {
            item.addEventListener('change', (e) => {
                state[key] = e.target.value;
                updateCalculations();
            });
        }
    });

    // Core Ergonomic Calculation Engine
    function updateCalculations() {
        // BIFMA / OSHA Standard Equations
        // Optimal Seat Height = Popliteal Height + Footwear allowance (2-3cm) + Thigh clearance adjustment
        const optimalSeat = state.poplitealHeight + 2.5;
        
        // Optimal Desk Height = Seat Height + Seated Elbow Height (should allow 90-100 deg elbow bend)
        const optimalDesk = state.deskType === 'standing' 
            ? Math.round((state.height * 0.61) * 10) / 10 // Standard ergonomic standing height approx 61% of total height
            : Math.round((optimalSeat + state.elbowHeight) * 10) / 10;

        // Monitor Top of screen should be aligned with eye level, angled slightly downward (10-20 deg)
        // Seated eye height from floor = Seat Height + Seated torso/head rise above seat
        const eyeHeightFromFloor = state.currentSeat + (state.seatedEye - 100); // normalized estimation
        const monitorHeightInches = state.monitorSize;
        const monitorHeightCm = monitorHeightInches * 2.54 * 0.55; // 16:9 aspect ratio height approx
        
        // Diff calculations
        const deskDiff = Math.round((state.currentDesk - optimalDesk) * 10) / 10;
        const seatDiff = Math.round((state.currentSeat - optimalSeat) * 10) / 10;

        // Render Metrics
        resDeskHeight.textContent = `${optimalDesk} cm`;
        diffDesk.textContent = deskDiff === 0 ? 'Perfect Match' : `${deskDiff > 0 ? '+' : ''}${deskDiff} cm vs current`;
        diffDesk.style.color = Math.abs(deskDiff) > 3 ? 'var(--warning)' : 'var(--text-secondary)';

        resSeatHeight.textContent = `${optimalSeat} cm`;
        diffSeat.textContent = seatDiff === 0 ? 'Perfect Match' : `${seatDiff > 0 ? '+' : ''}${seatDiff} cm vs current`;
        diffSeat.style.color = Math.abs(seatDiff) > 2 ? 'var(--warning)' : 'var(--text-secondary)';

        resMonitorTop.textContent = `${Math.round(eyeHeightFromFloor)} cm`;
        diffMonitor.textContent = 'Top 1/3 at eye level';

        resViewDist.textContent = `${state.viewingDist} cm`;
        const idealDist = Math.round(monitorHeightInches * 2.54 * 2.2); // rule of thumb viewing distance
        diffDist.textContent = `Ideal ~${idealDist} cm`;

        // Generate Audit Score & Recommendations
        generateAudit(deskDiff, seatDiff, state.viewingDist, idealDist);
        
        // Draw Visualization
        drawWorkspace(optimalDesk, optimalSeat);
    }

    function generateAudit(deskDiff, seatDiff, viewDist, idealDist) {
        let score = 100;
        const recommendations = [];

        if (Math.abs(deskDiff) > 4) {
            score -= 25;
            recommendations.push({
                type: 'danger',
                title: deskDiff > 0 ? 'Desk Too High' : 'Desk Too Low',
                desc: `Your desk is ${Math.abs(deskDiff)}cm ${deskDiff > 0 ? 'higher' : 'lower'} than optimal. This forces shoulder elevation or wrist extension, increasing RSI risk.`
            });
        } else if (Math.abs(deskDiff) > 1.5) {
            score -= 10;
            recommendations.push({
                type: 'warning',
                title: 'Minor Desk Offset',
                desc: `Adjust desk height by ${Math.abs(deskDiff)}cm for ideal neutral arm posture.`
            });
        }

        if (Math.abs(seatDiff) > 3) {
            score -= 25;
            recommendations.push({
                type: 'danger',
                title: seatDiff > 0 ? 'Seat Too High' : 'Seat Too Low',
                desc: `Your seat height causes ${seatDiff > 0 ? 'pressure under thighs' : 'feet dangling or lack of knee support'}. Adjust chair height or add a footrest.`
            });
        } else if (Math.abs(seatDiff) > 1) {
            score -= 10;
            recommendations.push({
                type: 'warning',
                title: 'Minor Seat Adjustment',
                desc: `Fine-tune chair height by ${Math.abs(seatDiff)}cm so feet rest flat on the floor.`
            });
        }

        const distDiff = Math.abs(viewDist - idealDist);
        if (distDiff > 15) {
            score -= 20;
            recommendations.push({
                type: 'warning',
                title: viewDist < idealDist ? 'Monitor Too Close' : 'Monitor Too Far',
                desc: `Viewing distance deviates by ${distDiff}cm from ideal visual ergonomics. Adjust monitor arm position.`
            });
        }

        if (score === 100) {
            recommendations.push({
                type: 'success',
                title: 'Ergonomic Excellence',
                desc: 'Your current workstation configuration matches BIFMA and OSHA neutral posture guidelines perfectly.'
            });
        }

        // Render badge
        auditScoreBadge.textContent = `Score: ${Math.max(0, score)}%`;
        auditScoreBadge.className = 'score-badge ' + (score >= 85 ? 'score-good' : score >= 60 ? 'score-warning' : 'score-danger');

        // Render HTML list
        recommendationsList.innerHTML = recommendations.map(r => `
            <div class="rec-item ${r.type}">
                <span class="rec-title">${r.title}</span>
                <span class="rec-desc">${r.desc}</span>
            </div>
        `).join('');
    }

    // Canvas Rendering Blueprint
    function drawWorkspace(optDesk, optSeat) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        const w = canvas.width;
        const h = canvas.height;

        // Background floor line
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(40, h - 40);
        ctx.lineTo(w - 40, h - 40);
        ctx.stroke();

        // Draw Desk representation
        const deskX = 320;
        const deskY = h - 40 - (state.currentDesk * 3.2);
        const deskWidth = 180;
        const deskThickness = 10;

        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(deskX, deskY, deskWidth, deskThickness);
        // Desk legs
        ctx.fillRect(deskX + 10, deskY + deskThickness, 8, (state.currentDesk * 3.2));
        ctx.fillRect(deskX + deskWidth - 18, deskY + deskThickness, 8, (state.currentDesk * 3.2));

        // Draw Monitor
        const monitorW = state.monitorSize * 2.2;
        const monitorH = monitorW * 0.56;
        const monitorX = deskX + 30;
        const monitorY = deskY - monitorH - 15;
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        ctx.fillRect(monitorX, monitorY, monitorW, monitorH);
        ctx.strokeRect(monitorX, monitorY, monitorW, monitorH);
        // Stand
        ctx.fillRect(monitorX + (monitorW/2) - 4, monitorY + monitorH, 8, 15);

        // Draw Chair
        const chairX = 180;
        const chairY = h - 40 - (state.currentSeat * 3.2);
        const seatWidth = 70;
        const seatThick = 12;

        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(chairX, chairY, seatWidth, seatThick);
        // Backrest
        ctx.fillRect(chairX, chairY - 80, 12, 85);
        // Chair base cylinder & wheels
        ctx.fillRect(chairX + (seatWidth/2) - 4, chairY + seatThick, 8, (state.currentSeat * 3.2) - seatThick);
        ctx.beginPath();
        ctx.arc(chairX + (seatWidth/2), h - 45, 25, 0, Math.PI);
        ctx.stroke();

        // Draw User Silhouette (Simplified geometric posture)
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        const hipX = chairX + 25;
        const hipY = chairY;
        const kneeX = hipX + 45;
        const kneeY = hipY + 30;
        const footX = kneeX;
        const footY = h - 40;
        const shoulderX = hipX - 5;
        const shoulderY = hipY - 65;
        const elbowX = shoulderX + 35;
        const elbowY = shoulderY + 25;
        const handX = deskX + 20;
        const handY = deskY;
        const headX = shoulderX;
        const headY = shoulderY - 25;

        // Torso & Legs
        ctx.beginPath();
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(kneeX, kneeY);
        ctx.lineTo(footX, footY);
        ctx.moveTo(hipX, hipY);
        ctx.lineTo(shoulderX, shoulderY);
        // Arms
        ctx.moveTo(shoulderX, shoulderY);
        ctx.lineTo(elbowX, elbowY);
        ctx.lineTo(handX, handY);
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(headX, headY, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#22c55e';
        ctx.fill();

        // Dimension lines
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        // Eye sight vector to monitor
        ctx.beginPath();
        ctx.moveTo(headX, headY);
        ctx.lineTo(monitorX, monitorY + (monitorH/2));
        ctx.stroke();
        ctx.setLineDash([]);
    }

    // Presets Modal logic
    const modal = document.getElementById('presets-modal');
    const btnPresets = document.getElementById('btn-presets');
    const modalClose = document.getElementById('modal-close');

    btnPresets.addEventListener('click', () => modal.classList.add('active'));
    modalClose.addEventListener('click', () => modal.classList.remove('active'));
    window.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });

    document.querySelectorAll('.preset-card').forEach(card => {
        card.addEventListener('click', () => {
            const preset = card.getAttribute('data-preset');
            if (preset === 'average-m') {
                setValues(175, 115, 24, 42, 73, 45, 27, 65);
            } else if (preset === 'average-f') {
                setValues(162, 107, 22, 38, 68, 41, 24, 60);
            } else if (preset === 'tall') {
                setValues(190, 126, 27, 48, 82, 52, 32, 75);
            } else if (preset === 'compact') {
                setValues(155, 102, 20, 36, 64, 38, 24, 55);
            }
            modal.classList.remove('active');
        });
    });

    function setValues(h, se, eh, ph, cd, cs, ms, vd) {
        state.height = h; inputs.height.range.value = h; inputs.height.num.value = h;
        state.seatedEye = se; inputs.seatedEye.range.value = se; inputs.seatedEye.num.value = se;
        state.elbowHeight = eh; inputs.elbowHeight.range.value = eh; inputs.elbowHeight.num.value = eh;
        state.poplitealHeight = ph; inputs.poplitealHeight.range.value = ph; inputs.poplitealHeight.num.value = ph;
        state.currentDesk = cd; inputs.currentDesk.range.value = cd; inputs.currentDesk.num.value = cd;
        state.currentSeat = cs; inputs.currentSeat.range.value = cs; inputs.currentSeat.num.value = cs;
        state.monitorSize = ms; inputs.monitorSize.range.value = ms; inputs.monitorSize.num.value = ms;
        state.viewingDist = vd; inputs.viewingDist.range.value = vd; inputs.viewingDist.num.value = vd;
        updateCalculations();
    }

    // Export Data
    document.getElementById('btn-export').addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", "auracalc_ergonomic_profile.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    // Reset
    document.getElementById('btn-reset').addEventListener('click', () => {
        setValues(175, 115, 24, 42, 73, 45, 27, 65);
    });

    // Initial calculation run
    updateCalculations();
});
