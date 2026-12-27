document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const elements = {
        lugWidth: document.getElementById('lug-width'),
        valLug: document.getElementById('val-lug'),
        buckleWidth: document.getElementById('buckle-width'),
        valBuckle: document.getElementById('val-buckle'),
        wristSize: document.getElementById('wrist-size'),
        valWrist: document.getElementById('val-wrist'),
        strapStyle: document.getElementById('strap-style'),
        leatherThickness: document.getElementById('leather-thickness'),
        valThickness: document.getElementById('val-thickness'),
        linerUse: document.getElementById('liner-use'),
        paddingUse: document.getElementById('padding-use'),
        leatherType: document.getElementById('leather-type'),
        stitchSpacing: document.getElementById('stitch-spacing'),
        valStitch: document.getElementById('val-stitch'),
        threadThickness: document.getElementById('thread-thickness'),
        valThread: document.getElementById('val-thread'),
        keeperCount: document.getElementById('keeper-count'),
        valKeeper: document.getElementById('val-keeper'),
        canvas: document.getElementById('strap-canvas'),
        mLongLen: document.getElementById('m-long-len'),
        mShortLen: document.getElementById('m-short-len'),
        mArea: document.getElementById('m-area'),
        mStitches: document.getElementById('m-stitches'),
        cutScheduleList: document.getElementById('cut-schedule-list'),
        btnSavePattern: document.getElementById('btn-save-pattern'),
        btnReset: document.getElementById('btn-reset'),
        savedContainer: document.getElementById('saved-patterns-container'),
        tabBtns: document.querySelectorAll('.tab-btn'),
        tabContents: document.querySelectorAll('.tab-content'),
        btnZoomIn: document.getElementById('btn-zoom-in'),
        btnZoomOut: document.getElementById('btn-zoom-out')
    };

    let zoomFactor = 1.0;

    // Tab switching
    elements.tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            elements.tabBtns.forEach(b => b.classList.remove('active'));
            elements.tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const targetId = 'tab-' + btn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
        });
    });

    // Zoom controls
    elements.btnZoomIn.addEventListener('click', () => {
        zoomFactor = Math.min(zoomFactor + 0.15, 1.6);
        updateLaboratory();
    });
    elements.btnZoomOut.addEventListener('click', () => {
        zoomFactor = Math.max(zoomFactor - 0.15, 0.7);
        updateLaboratory();
    });

    // Input synchronization
    const inputs = [ 
        elements.lugWidth, elements.buckleWidth, elements.wristSize, 
        elements.strapStyle, elements.leatherThickness, elements.linerUse, 
        elements.paddingUse, elements.leatherType, elements.stitchSpacing, 
        elements.threadThickness, elements.keeperCount 
    ];

    inputs.forEach(input => {
        input.addEventListener('input', updateLaboratory);
        input.addEventListener('change', updateLaboratory);
    });

    elements.btnReset.addEventListener('click', () => {
        elements.lugWidth.value = 20;
        elements.buckleWidth.value = 18;
        elements.wristSize.value = 175;
        elements.strapStyle.value = 'classic';
        elements.leatherThickness.value = 2.2;
        elements.linerUse.checked = true;
        elements.paddingUse.checked = false;
        elements.leatherType.value = 'veg-tan';
        elements.stitchSpacing.value = '3.38';
        elements.threadThickness.value = '0.5';
        elements.keeperCount.value = 2;
        zoomFactor = 1.0;
        updateLaboratory();
    });

    // Core Calculation & Drawing Logic
    function updateLaboratory() {
        const lug = parseFloat(elements.lugWidth.value);
        let buckle = parseFloat(elements.buckleWidth.value);
        const wrist = parseFloat(elements.wristSize.value);
        const style = elements.strapStyle.value;
        const thickness = parseFloat(elements.leatherThickness.value);
        const hasLiner = elements.linerUse.checked;
        const hasPadding = elements.paddingUse.checked;
        const stitchSpace = parseFloat(elements.stitchSpacing.value);
        const keepers = parseInt(elements.keeperCount.value);

        if (style === 'straight') {
            elements.buckleWidth.value = lug;
            buckle = lug;
        }

        // Update UI text indicators
        elements.valLug.textContent = lug;
        elements.valBuckle.textContent = buckle;
        elements.valWrist.textContent = wrist;
        elements.valThickness.textContent = thickness.toFixed(1);
        elements.valStitch.textContent = stitchSpace;
        elements.valThread.textContent = elements.threadThickness.value;
        elements.valKeeper.textContent = `${keepers} Keeper${keepers > 1 ? 's' : ''}`;

        // Formula metrics calculations
        // Wrist calculation: standard watch case is ~40mm. Remaining length = wrist - 40mm.
        // Standard split: Long piece ~ 115mm to 125mm, Short piece ~ 75mm to 80mm for 175mm wrist.
        const wristDelta = (wrist - 175);
        const longLen = Math.round(115 + (wristDelta * 0.4));
        const shortLen = Math.round(75 + (wristDelta * 0.1));

        // Area approximation (cm2)
        const avgWidthLong = (lug + buckle) / 2;
        const areaLong = (longLen * avgWidthLong) / 100;
        const areaShort = (shortLen * lug) / 100;
        const areaKeepers = keepers * (10 * (lug + 4)) / 100;
        const totalArea = Math.round(areaLong + areaShort + areaKeepers);

        // Stitch count estimation (approx 5mm from edges down the length)
        const stitchCountLong = Math.floor((longLen - 30) / stitchSpace) * 2;
        const stitchCountShort = Math.floor((shortLen - 25) / stitchSpace) * 2;
        const totalStitches = stitchCountLong + stitchCountShort + (keepers * 6);

        elements.mLongLen.textContent = `${longLen} mm`;
        elements.mShortLen.textContent = `${shortLen} mm`;
        elements.mArea.textContent = `${totalArea} cm²`;
        elements.mStitches.textContent = `${totalStitches} holes`;

        // Update Cutting Schedule list
        elements.cutScheduleList.innerHTML = `
            <li><span>Long Piece (1x):</span> Cut leather rectangle at <strong>${longLen} x ${Math.max(lug, buckle) + 2} mm</strong> to allow trimming margin. Taper from ${lug}mm to ${buckle}mm.</li>
            <li><span>Short Piece (1x):</span> Cut leather rectangle at <strong>${shortLen} x ${lug + 2} mm</strong> with 18mm watch case fold slot.</li>
            ${hasLiner ? `<li><span>Leather Lining (2x):</span> Cut Zermatt liner matching main piece dimensions minus 0.5mm edge tolerance.</li>` : ''}
            ${hasPadding ? `<li><span>Spine Core (2x):</span> Cut tapered veg-tan skived core strips (width: <strong>${(lug*0.6).toFixed(1)}mm</strong> tapering to <strong>${(buckle*0.6).toFixed(1)}mm</strong>).</li>` : ''}
            <li><span>Keepers (${keepers}x):</span> Cut keeper strips at <strong>10 x ${lug + 12} mm</strong>. Skive ends to 0.6mm for seamless overlap gluing.</li>
            <li><span>Punch Schedule:</span> Use <strong>${stitchSpace}mm</strong> pricking iron. Punch long piece starting 25mm from tip with ${Math.floor(stitchCountLong/2)} holes per side.</li>
        `;

        drawBlueprint(lug, buckle, longLen, shortLen, style, stitchSpace, keepers, hasPadding);
    }

    // Canvas Blueprint Rendering
    function drawBlueprint(lug, buckle, longLen, shortLen, style, stitchSpace, keepers, hasPadding) {
        const canvas = elements.canvas;
        const ctx = canvas.getContext('2d');
        const w = canvas.width;
        const h = canvas.height;

        ctx.clearRect(0, 0, w, h);

        // Background grid pattern
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        const gridSize = 20 * zoomFactor;
        for (let x = 0; x < w; x += gridSize) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += gridSize) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }

        // Scale factor for drawing pixels to mm
        const scale = 2.1 * zoomFactor;

        // --- Draw Long Piece --- 
        ctx.save();
        ctx.translate(50, 45);
        
        const lDrawLen = longLen * scale;
        const lLugW = lug * scale;
        const lBuckleW = buckle * scale;

        // Leather body fill
        ctx.fillStyle = '#854d0e';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.moveTo(0, (lDrawLen - lLugW)/2);
        if (style === 'rally') {
            // Rally perforated notches
            ctx.lineTo(lDrawLen * 0.2, (lDrawLen - lLugW)/2);
            ctx.lineTo(lDrawLen * 0.2, (lDrawLen - lLugW)/2 - 3);
            ctx.lineTo(lDrawLen * 0.35, (lDrawLen - lLugW)/2 - 3);
            ctx.lineTo(lDrawLen * 0.35, (lDrawLen - lLugW)/2);
        }
        ctx.lineTo(lDrawLen, (lDrawLen - lBuckleW)/2);
        ctx.lineTo(lDrawLen, (lDrawLen + lBuckleW)/2);
        ctx.lineTo(0, (lDrawLen + lLugW)/2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Optional padding spine indicator
        if (hasPadding) {
            ctx.strokeStyle = '#a16207';
            ctx.setLineDash([4, 2]);
            ctx.strokeRect(lDrawLen * 0.15, lDrawLen / 2 - lLugW * 0.25, lDrawLen * 0.6, lLugW * 0.5);
            ctx.setLineDash([]);
        }

        // Stitch line & punch holes
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(15, lDrawLen/2 - lLugW/2 + 4);
        ctx.lineTo(lDrawLen - 15, lDrawLen/2 - lBuckleW/2 + 4);
        ctx.moveTo(15, lDrawLen/2 + lLugW/2 - 4);
        ctx.lineTo(lDrawLen - 15, lDrawLen/2 + lBuckleW/2 - 4);
        ctx.stroke();

        // Draw adjustment holes (5 holes for watch pin)
        ctx.fillStyle = '#60a5fa';
        const holeStart = lDrawLen - 45 * scale;
        const holeSpacing = 6 * scale;
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.arc(holeStart + (i * holeSpacing), lDrawLen / 2, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Label
        ctx.fillStyle = '#f0f4f8';
        ctx.font = '11px sans-serif';
        ctx.fillText(`Long Piece (${longLen}mm)`, 10, -8);
        ctx.restore();


        // --- Draw Short Piece --- 
        ctx.save();
        ctx.translate(50, 240);
        
        const sDrawLen = shortLen * scale;
        
        ctx.fillStyle = '#854d0e';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 2;

        ctx.fillRect(0, 0, sDrawLen, lLugW);
        ctx.strokeRect(0, 0, sDrawLen, lLugW);

        // Buckle fold area indicator
        ctx.strokeStyle = '#38bdf8';
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(18 * scale, 0);
        ctx.lineTo(18 * scale, lLugW);
        ctx.stroke();
        ctx.setLineDash([]);

        // Label
        ctx.fillStyle = '#f0f4f8';
        ctx.fillText(`Short Piece & Buckle Fold (${shortLen}mm)`, 0, -8);
        ctx.restore();


        // --- Draw Keepers --- 
        ctx.save();
        ctx.translate(sDrawLen * scale + 90, 240);
        for(let k = 0; k < keepers; k++) {
            ctx.fillStyle = '#b45309';
            ctx.strokeStyle = '#f59e0b';
            ctx.fillRect(0, k * 30, 45 * scale, 14);
            ctx.strokeRect(0, k * 30, 45 * scale, 14);
            ctx.fillStyle = '#f0f4f8';
            ctx.font = '10px sans-serif';
            ctx.fillText(`Keeper ${k+1}`, 4, k * 30 - 4);
        }
        ctx.restore();
    }

    // LocalStorage Pattern Management
    elements.btnSavePattern.addEventListener('click', () => {
        const patternData = {
            id: Date.now(),
            title: `${elements.lugWidth.value}mm ${elements.strapStyle.value.toUpperCase()} Strap`,
            lug: elements.lugWidth.value,
            buckle: elements.buckleWidth.value,
            wrist: elements.wristSize.value,
            leather: elements.leatherType.value,
            date: new Date().toLocaleDateString()
        };

        let saved = JSON.parse(localStorage.getItem('aurastrap_patterns') || '[]');
        saved.unshift(patternData);
        if (saved.max > 10) saved = saved.slice(0, 10);
        localStorage.setItem('aurastrap_patterns', JSON.stringify(saved));
        renderSavedPatterns();
    });

    function renderSavedPatterns() {
        const saved = JSON.parse(localStorage.getItem('aurastrap_patterns') || '[]');
        if (saved.length === 0) {
            elements.savedContainer.innerHTML = `<p class="empty-msg">No saved patterns in local storage yet. Configure your strap and click 'Save Pattern'.</p>`;
            return;
        }

        elements.savedContainer.innerHTML = '';
        saved.forEach(item => {
            const card = document.createElement('div');
            card.className = 'saved-card';
            card.innerHTML = `
                <span class="saved-card-title">${item.title}</span>
                <span class="saved-card-meta">Wrist: ${item.wrist}mm &bull; ${item.date}</span>
                <div class="saved-card-actions">
                    <button class="btn-load" data-id="${item.id}">Load</button>
                    <button class="btn-del" data-id="${item.id}">Delete</button>
                </div>
            `;
            elements.savedContainer.appendChild(card);
        });

        // Bind actions
        elements.savedContainer.querySelectorAll('.btn-load').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.getAttribute('data-id'));
                const found = saved.find(s => s.id === id);
                if (found) {
                    elements.lugWidth.value = found.lug;
                    elements.buckleWidth.value = found.buckle;
                    elements.wristSize.value = found.wrist;
                    elements.leatherType.value = found.leather;
                    updateLaboratory();
                }
            });
        });

        elements.savedContainer.querySelectorAll('.btn-del').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.getAttribute('data-id'));
                let filtered = saved.filter(s => s.id !== id);
                localStorage.setItem('aurastrap_patterns', JSON.stringify(filtered));
                renderSavedPatterns();
            });
        });
    }

    // Initial setup
    renderSavedPatterns();
    updateLaboratory();
});
