document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const lugWidthInput = document.getElementById('lugWidth');
    const buckleWidthInput = document.getElementById('buckleWidth');
    const lugToLugInput = document.getElementById('lugToLug');
    const strapThicknessInput = document.getElementById('strapThickness');
    const wristCircumferenceInput = document.getElementById('wristCircumference');
    const claspTypeSelect = document.getElementById('claspType');
    const strapStyleSelect = document.getElementById('strapStyle');

    const longPieceVal = document.getElementById('longPieceVal');
    const shortPieceVal = document.getElementById('shortPieceVal');
    const totalLengthVal = document.getElementById('totalLengthVal');
    const blankAreaVal = document.getElementById('blankAreaVal');
    const specsList = document.getElementById('specsList');

    const canvas = document.getElementById('blueprintCanvas');
    const ctx = canvas.getContext('2d');

    const saveSessionBtn = document.getElementById('saveSessionBtn');
    const resetDefaultsBtn = document.getElementById('resetDefaultsBtn');
    const clearLogBtn = document.getElementById('clearLogBtn');
    const sessionTableBody = document.getElementById('sessionTableBody');

    const STORAGE_KEY = 'aurastrap_sessions_v1';

    // State & Calculation Logic
    function calculateStrap() {
        const lug = parseFloat(lugWidthInput.value) || 20;
        const buckle = parseFloat(buckleWidthInput.value) || 18;
        const l2l = parseFloat(lugToLugInput.value) || 48;
        const thickness = parseFloat(strapThicknessInput.value) || 3.5;
        const wristCm = parseFloat(wristCircumferenceInput.value) || 17.5;
        const clasp = claspTypeSelect.value;
        const style = strapStyleSelect.value;

        // Wrist circumference in mm
        const wristMm = wristCm * 10;
        
        // Watch case arc approximation on wrist (assume roughly circular wrist, watch takes up about 1/4 chord)
        // Standard formula: Ideal total strap length (excluding watch head) = Wrist Circ - Lug-to-Lug length
        let totalIdealLength = wristMm - l2l;

        // Adjust for clasp type compensation
        let claspOffset = 0;
        if (clasp === 'deployant') claspOffset = 15; // Deployant buckles add bulk / length
        if (clasp === 'butterfly') claspOffset = 10;

        totalIdealLength += claspOffset;

        // Safety bounds
        if (totalIdealLength < 140) totalIdealLength = 140;
        if (totalIdealLength > 260) totalIdealLength = 260;

        // Distribution: Short piece typically 75-80mm (excluding buckle), remainder is long piece
        // Adjust short piece based on buckle type
        let shortLen = clasp === 'tang' ? 75 : 85;
        if (wristCm > 20) shortLen = 85;
        if (wristCm < 15) shortLen = 70;

        let longLen = totalIdealLength - shortLen;

        // Calculate leather blank surface area estimation
        // Average width = (lug + buckle) / 2
        const avgWidth = style === 'straight' ? lug : (lug + buckle) / 2;
        const totalAreaMm2 = avgWidth * (longLen + shortLen + 20); // +20mm for folding & skiving ends
        const totalAreaCm2 = (totalAreaMm2 / 100).toFixed(1);

        // Update UI metric cards
        longPieceVal.textContent = `${longLen.toFixed(0)} mm`;
        shortPieceVal.textContent = `${shortLen.toFixed(0)} mm`;
        totalLengthVal.textContent = `${(longLen + shortLen).toFixed(0)} mm`;
        blankAreaVal.textContent = `${totalAreaCm2} cm²`;

        // Populate detail specs list
        renderSpecs({
            lug,
            buckle,
            l2l,
            thickness,
            wristCm,
            clasp,
            longLen,
            shortLen,
            taperDiff: lug - buckle
        });

        // Render Blueprint Canvas
        drawBlueprint({
            lug,
            buckle,
            l2l,
            longLen,
            shortLen,
            thickness,
            style
        });
    }

    function renderSpecs(data) {
        const items = [
            { label: 'Recommended Lug Springbar', val: `${data.lug}mm Heavy Duty Double Flange` },
            { label: 'Keeper Loop Count', val: data.wristCm > 18.5 ? '2 Floating Keepers (1 Fixed, 1 Moveable)' : '1 Floating Keeper' },
            { label: 'Strap Hole Spacing', val: '6mm centers (7 holes standard)' },
            { label: 'First Hole Distance from Tip', val: '30 mm' },
            { label: 'Leather Thickness Profile', val: `${data.thickness}mm tapering to 2.0mm at ends` },
            { label: 'Estimated Taper Ratio', val: `${data.taperDiff}mm total reduction` }
        ];

        specsList.innerHTML = items.map(item => `
            <div class="spec-item">
                <span class="spec-label">${item.label}</span>
                <span class="spec-val">${item.val}</span>
            </div>
        `).join('');
    }

    function drawBlueprint(config) {
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);

        // Background grid lines
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        const gridSize = 20;
        for (let x = 0; x < w; x += gridSize) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += gridSize) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        // Draw Watch Case Center Box
        const centerX = w / 2;
        const centerY = h / 2;
        const caseW = config.l2l * 2.5;
        const caseH = config.lug * 2.5;

        // Case shadow / glow
        ctx.fillStyle = '#222f43';
        ctx.fillRect(centerX - caseW/2, centerY - caseH/2, caseW, caseH);
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 2;
        ctx.strokeRect(centerX - caseW/2, centerY - caseH/2, caseW, caseH);

        // Watch text
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('WATCH HEAD (LUG-TO-LUG: ' + config.l2l + 'mm)', centerX, centerY + 4);

        // Scale factor for straps (pixels per mm)
        const pxPerMm = 1.2;

        // Short piece (Left side)
        const shortPxLen = config.shortLen * pxPerMm;
        const lugHalfPx = (config.lug * pxPerMm) / 2;
        const buckleHalfPx = (config.buckle * pxPerMm) / 2;

        const startX = centerX - caseW/2;
        const pieceY = centerY;

        // Draw Short Piece
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(startX, pieceY - lugHalfPx);
        ctx.lineTo(startX - shortPxLen, pieceY - buckleHalfPx);
        ctx.lineTo(startX - shortPxLen, pieceY + buckleHalfPx);
        ctx.lineTo(startX, pieceY + lugHalfPx);
        ctx.closePath();
        ctx.fillStyle = 'rgba(16, 185, 129, 0.2)';
        ctx.fill();
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.font = '10px sans-serif';
        ctx.fillText(`Short Piece (${config.shortLen}mm)`, startX - shortPxLen/2, pieceY - 8);
        ctx.restore();

        // Draw Long Piece (Right side)
        const longPxLen = config.longLen * pxPerMm;
        const startRightX = centerX + caseW/2;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(startRightX, pieceY - lugHalfPx);
        ctx.lineTo(startRightX + longPxLen, pieceY - buckleHalfPx);
        ctx.lineTo(startRightX + longPxLen, pieceY + buckleHalfPx);
        ctx.lineTo(startRightX, pieceY + lugHalfPx);
        ctx.closePath();
        ctx.fillStyle = 'rgba(245, 158, 11, 0.2)';
        ctx.fill();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw tail curve hint
        ctx.beginPath();
        ctx.arc(startRightX + longPxLen, pieceY, buckleHalfPx, -Math.PI/2, Math.PI/2);
        ctx.strokeStyle = '#f59e0b';
        ctx.stroke();

        ctx.fillStyle = '#f59e0b';
        ctx.font = '10px sans-serif';
        ctx.fillText(`Long Piece (${config.longLen}mm)`, startRightX + longPxLen/2, pieceY - 8);
        ctx.restore();
    }

    // Session Storage & History
    function loadSessions() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    function saveSessions(sessions) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
        } catch (e) {}
    }

    function renderSessionTable() {
        const sessions = loadSessions();
        if (sessions.length === 0) {
            sessionTableBody.innerHTML = `<tr class="empty-row"><td colspan="6">No saved configurations in local storage yet.</td></tr>`;
            return;
        }

        sessionTableBody.innerHTML = sessions.map((s, idx) => `
            <tr>
                <td>${s.time}</td>
                <td>${s.lug}mm / ${s.buckle}mm</td>
                <td>${s.wrist}cm</td>
                <td>${s.long}mm / ${s.short}mm</td>
                <td>${s.style}</td>
                <td><button class="btn-delete" data-index="${idx}">Delete</button></td>
            </tr>
        `).join('');

        // Attach delete handlers
        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(e.target.getAttribute('data-index'));
                const sessions = loadSessions();
                sessions.splice(index, 1);
                saveSessions(sessions);
                renderSessionTable();
            });
        });
    }

    // Event Listeners for inputs
    [lugWidthInput, buckleWidthInput, lugToLugInput, strapThicknessInput, wristCircumferenceInput, claspTypeSelect, strapStyleSelect].forEach(el => {
        if (el) {
            el.addEventListener('input', calculateStrap);
            el.addEventListener('change', calculateStrap);
        }
    });

    saveSessionBtn.addEventListener('click', () => {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        const newSession = {
            time: timeStr,
            lug: lugWidthInput.value,
            buckle: buckleWidthInput.value,
            wrist: wristCircumferenceInput.value,
            long: parseInt(longPieceVal.textContent),
            short: parseInt(shortPieceVal.textContent),
            style: strapStyleSelect.options[strapStyleSelect.selectedIndex].text
        };

        const sessions = loadSessions();
        sessions.unshift(newSession);
        if (sessions.length > 10) sessions.pop(); // Keep last 10
        saveSessions(sessions);
        renderSessionTable();
    });

    resetDefaultsBtn.addEventListener('click', () => {
        lugWidthInput.value = '20';
        buckleWidthInput.value = '18';
        lugToLugInput.value = '48';
        strapThicknessInput.value = '3.5';
        wristCircumferenceInput.value = '17.5';
        claspTypeSelect.value = 'tang';
        strapStyleSelect.value = 'tapered';
        calculateStrap();
    });

    clearLogBtn.addEventListener('click', () => {
        saveSessions([]);
        renderSessionTable();
    });

    // Initial calculation & table load
    calculateStrap();
    renderSessionTable();
});
