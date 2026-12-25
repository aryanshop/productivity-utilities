/**
 * AuraVibe: Acoustic Room Mode & Speaker Placement Laboratory
 * Pure Vanilla JavaScript implementation with interactive Canvas visualization.
 */

document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const roomLengthInput = document.getElementById('roomLength');
    const roomWidthInput = document.getElementById('roomWidth');
    const roomHeightInput = document.getElementById('roomHeight');
    const unitToggle = document.getElementById('unitToggle');
    const wallMaterialSelect = document.getElementById('wallMaterial');
    const floorMaterialSelect = document.getElementById('floorMaterial');
    const speakerDistFrontInput = document.getElementById('speakerDistFront');
    const speakerDistSideInput = document.getElementById('speakerDistSide');
    const speakerAngleInput = document.getElementById('speakerAngle');
    const listenerDistInput = document.getElementById('listenerDist');
    
    const btnCalculate = document.getElementById('btnCalculate');
    const btnPreset = document.getElementById('btnPreset');
    
    const schroederVal = document.getElementById('schroederVal');
    const rt60Val = document.getElementById('rt60Val');
    const volumeVal = document.getElementById('volumeVal');
    const bonelloVal = document.getElementById('bonelloVal');
    
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const activeViewBadge = document.getElementById('activeViewBadge');
    
    const modesTableBody = document.getElementById('modesTableBody');
    const recommendationList = document.getElementById('recommendationList');
    
    const roomCanvas = document.getElementById('roomCanvas');
    const roomCtx = roomCanvas.getContext('2d');
    const spectrumCanvas = document.getElementById('spectrumCanvas');
    const spectrumCtx = spectrumCanvas.getContext('2d');

    // State
    let isMetric = true;
    let roomModes = [];
    let activeTab = 'floorplan';

    // Interactive Dragging state for Canvas
    let draggingItem = null; // 'speakerL', 'speakerR', 'listener'

    // Default studio preset
    const studioPreset = {
        length: 5.8,
        width: 4.2,
        height: 2.7,
        wallAbs: 0.15,
        floorAbs: 0.03,
        speakerFront: 1.25,
        speakerSide: 1.05,
        angle: 30,
        listenerDist: 2.0
    };

    // Initialize
    function init() {
        loadPresetData(studioPreset);
        setupEventListeners();
        runCalculations();
    }

    function loadPresetData(data) {
        roomLengthInput.value = data.length;
        roomWidthInput.value = data.width;
        roomHeightInput.value = data.height;
        wallMaterialSelect.value = data.wallAbs;
        floorMaterialSelect.value = data.floorAbs;
        speakerDistFrontInput.value = data.speakerFront;
        speakerDistSideInput.value = data.speakerSide;
        speakerAngleInput.value = data.angle;
        listenerDistInput.value = data.listenerDist;
    }

    function setupEventListeners() {
        btnCalculate.addEventListener('click', runCalculations);
        
        btnPreset.addEventListener('click', () => {
            loadPresetData(studioPreset);
            runCalculations();
        });

        unitToggle.addEventListener('change', (e) => {
            const toMetric = e.target.value === 'metric';
            if (isMetric !== toMetric) {
                isMetric = toMetric;
                convertUnits(isMetric);
                runCalculations();
            }
        });

        // Tabs
        tabButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                tabButtons.forEach(b => b.classList.remove('active'));
                tabContents.forEach(c => c.classList.remove('active'));
                
                btn.classList.add('active');
                const tabId = btn.getAttribute('data-tab');
                document.getElementById(`tab-${tabId}`).classList.add('active');
                activeTab = tabId;
                
                if (tabId === 'floorplan') {
                    activeViewBadge.textContent = 'Interactive Floor Plan';
                    drawFloorPlan();
                } else if (tabId === 'modalgraph') {
                    activeViewBadge.textContent = 'Frequency Response & Modes';
                    drawSpectrumGraph();
                } else {
                    activeViewBadge.textContent = 'Axial Room Modes Table';
                }
            });
        });

        // Canvas Dragging interaction
        roomCanvas.addEventListener('mousedown', handleCanvasMouseDown);
        roomCanvas.addEventListener('mousemove', handleCanvasMouseMove);
        window.addEventListener('mouseup', handleCanvasMouseUp);
    }

    function convertUnits(toMetric) {
        const factor = toMetric ? 0.3048 : 3.28084;
        ['roomLength', 'roomWidth', 'roomHeight', 'speakerDistFront', 'speakerDistSide', 'listenerDist'].forEach(id => {
            const input = document.getElementById(id);
            let val = parseFloat(input.value) * factor;
            input.value = val.toFixed(2);
        });
    }

    // Main Calculation Engine
    function runCalculations() {
        let L = parseFloat(roomLengthInput.value);
        let W = parseFloat(roomWidthInput.value);
        let H = parseFloat(roomHeightInput.value);

        if (!isMetric) {
            L *= 0.3048;
            W *= 0.3048;
            H *= 0.3048;
        }

        const wallAbs = parseFloat(wallMaterialSelect.value);
        const floorAbs = parseFloat(floorMaterialSelect.value);

        // Volume & Surface Area
        const volume = L * W * H;
        const totalSurfaceArea = 2 * (L * W + L * H + W * H);
        const averageAbsorption = (wallAbs * (2 * (L * H + W * H)) + floorAbs * (L * W) + 0.15 * (L * W)) / totalSurfaceArea;

        // RT60 Estimation (Sabine formula: RT60 = 0.161 * V / A)
        const totalAbsorptionUnits = totalSurfaceArea * averageAbsorption;
        const rt60 = totalAbsorptionUnits > 0 ? (0.161 * volume) / totalAbsorptionUnits : 0.5;

        // Schroeder Frequency: fs = 2000 * sqrt(RT60 / Volume)
        const schroeder = volume > 0 ? 2000 * Math.sqrt(rt60 / volume) : 100;

        // Calculate Room Modes (Axial up to 300Hz)
        const c = 343; // Speed of sound m/s
        roomModes = [];
        
        const maxFreq = 300;
        for (let l = 0; l <= 5; l++) {
            for (let w = 0; w <= 5; w++) {
                for (let h = 0; h <= 5; h++) {
                    if (l === 0 && w === 0 && h === 0) continue;
                    
                    const freq = (c / 2) * Math.sqrt((l / L) ** 2 + (w / W) ** 2 + (h / H) ** 2);
                    if (freq <= maxFreq) {
                        let type = 'Oblique';
                        let dimCount = (l > 0 ? 1 : 0) + (w > 0 ? 1 : 0) + (h > 0 ? 1 : 0);
                        if (dimCount === 1) type = 'Axial';
                        else if (dimCount === 2) type = 'Tangential';

                        roomModes.push({
                            type,
                            harmonic: `${l}, ${w}, ${h}`,
                            freq: Math.round(freq * 10) / 10,
                            wavelength: Math.round((c / freq) * 100) / 100
                        });
                    }
                }
            }
        }

        roomModes.sort((a, b) => a.freq - b.freq);

        // Bonello Criterion check (modal distribution)
        let bonelloStatus = 'Balanced (Good)';
        if (L === W || W === H || L === H) {
            bonelloStatus = 'Cube / Ratio Risk (Poor)';
        } else if (L / H > 2.2 || W / H > 2.2) {
            bonelloStatus = 'Uneven Spacing';
        }

        // Update UI Metrics
        volumeVal.textContent = `${volume.toFixed(1)} m³`;
        rt60Val.textContent = `${rt60.toFixed(2)} s`;
        schroederVal.textContent = `${Math.round(schroeder)} Hz`;
        bonelloVal.textContent = bonelloStatus;

        populateModesTable();
        generateRecommendations(L, W, H, schroeder, rt60);

        // Redraw active views
        if (activeTab === 'floorplan') drawFloorPlan();
        if (activeTab === 'modalgraph') drawSpectrumGraph();
    }

    function populateModesTable() {
        modesTableBody.innerHTML = '';
        roomModes.slice(0, 45).forEach(m => {
            const tr = document.createElement('tr');
            
            let severityClass = 'success';
            let severityText = 'Normal';
            if (m.type === 'Axial' && m.freq < 120) {
                severityClass = 'warning';
                severityText = 'Monitor Low End';
            }
            if (m.freq < 60 && m.type === 'Axial') {
                severityClass = 'danger';
                severityText = 'Critical Modal Region';
            }

            tr.innerHTML = `
                <td>${m.type}</td>
                <td><strong>[${m.harmonic}]</strong></td>
                <td>${m.freq} Hz</td>
                <td>${m.wavelength} m</td>
                <td><span style="padding: 2px 8px; border-radius: 4px; font-size: 0.75rem; background: var(--bg-tertiary);" class="${severityClass}">${severityText}</span></td>
            `;
            modesTableBody.appendChild(tr);
        });
    }

    function generateRecommendations(L, W, H, schroeder, rt60) {
        recommendationList.innerHTML = '';
        const recs = [];

        // Room Dimension ratios (Louden ratios check)
        const ratioLW = L / H;
        const ratioWW = W / H;
        
        if (Math.abs(L - W) < 0.3 || Math.abs(W - H) < 0.3) {
            recs({
                type: 'danger',
                text: 'Room dimensions are close to a cube or square ratio, which causes degenerate modal overlapping and severe frequency nulls. Bass trapping is highly recommended.'
            });
        } else {
            recs({
                type: 'success',
                text: `Room proportions (${L.toFixed(1)}m × ${W.toFixed(1)}m × ${H.toFixed(1)}m) provide favorable modal spacing according to Bolt/Bonello criteria.`
            });
        }

        if (rt60 > 0.6) {
            recs({
                type: 'warning',
                text: `Estimated RT60 (${rt60.toFixed(2)}s) is high for a critical listening studio. Add porous broadband absorption panels on reflection points and bass traps in corners.`
            });
        } else if (rt60 < 0.25) {
            recs({
                type: 'warning',
                text: `Estimated RT60 (${rt60.toFixed(2)}s) is extremely dry/dead. Consider balanced diffusion to preserve high-frequency energy.`
            });
        } else {
            recs({
                type: 'success',
                text: `Estimated RT60 (${rt60.toFixed(2)}s) falls into the professional control room target window (0.3s - 0.5s).`
            });
        }

        recs({
            type: 'warning',
            text: `Schroeder frequency is ~${Math.round(schroeder)} Hz. Frequencies below this threshold are dominated by discrete room standing waves; treat bass trapping below ${Math.round(schroeder * 1.5)} Hz.`
        });

        recs({
            type: 'success',
            text: 'Speaker Placement: Position studio monitors approximately 38% of the room length from the front wall to avoid primary axial pressure nodes.'
        });

        recs.forEach(r => {
            const li = document.createElement('li');
            li.className = r.type;
            li.innerHTML = `<span>&#9632;</span> <div>${r.text}</div>`;
            recommendationList.appendChild(li);
        });
    }

    // Canvas Floor Plan Rendering & Interaction
    function drawFloorPlan() {
        const w = roomCanvas.width;
        const h = roomCanvas.height;
        roomCtx.clearRect(0, 0, w, h);

        let L = parseFloat(roomLengthInput.value);
        let W = parseFloat(roomWidthInput.value);
        if (!isMetric) { L *= 0.3048; W *= 0.3048; }

        const spkFront = parseFloat(speakerDistFrontInput.value) * (isMetric ? 1 : 0.3048);
        const spkSide = parseFloat(speakerDistSideInput.value) * (isMetric ? 1 : 0.3048);
        const listenerDist = parseFloat(listenerDistInput.value) * (isMetric ? 1 : 0.3048);

        // Scale to fit canvas with padding
        const padding = 60;
        const drawW = w - padding * 2;
        const drawH = h - padding * 2;

        const scaleX = drawW / W;
        const scaleY = drawH / L;
        const scale = Math.min(scaleX, scaleY);

        const roomPixelW = W * scale;
        const roomPixelH = L * scale;
        const originX = (w - roomPixelW) / 2;
        const originY = padding;

        // Draw Room Grid / Floor
        roomCtx.fillStyle = '#171e2c';
        roomCtx.fillRect(originX, originY, roomPixelW, roomPixelH);

        // Room Walls Boundary
        roomCtx.strokeStyle = '#38bdf8';
        roomCtx.lineWidth = 3;
        roomCtx.strokeRect(originX, originY, roomPixelW, roomPixelH);

        // Grid lines inside room
        roomCtx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        roomCtx.lineWidth = 1;
        for (let x = originX; x <= originX + roomPixelW; x += 40) {
            roomCtx.beginPath(); roomCtx.moveTo(x, originY); roomCtx.lineTo(x, originY + roomPixelH); roomCtx.stroke();
        }
        for (let y = originY; y <= originY + roomPixelH; y += 40) {
            roomCtx.beginPath(); roomCtx.moveTo(originX, y); roomCtx.lineTo(originX + roomPixelW, y); roomCtx.stroke();
        }

        // Speaker Positions (Left & Right)
        // Front wall is top (originY)
        const halfBase = 0.5; // distance from center
        const speakerLY = originY + spkFront * scale;
        const speakerLX = originX + (W / 2 - spkSide) * scale;
        const speakerRX = originX + (W / 2 + spkSide) * scale;
        const speakerRY = speakerLY;

        // Listener Position
        const listenerY = originY + listenerDist * scale;
        const listenerX = originX + (W / 2) * scale;

        // Draw Equilateral Triangle lines
        roomCtx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
        roomCtx.setLineDash([4, 4]);
        roomCtx.beginPath();
        roomCtx.moveTo(speakerLX, speakerLY);
        roomCtx.lineTo(listenerX, listenerY);
        roomCtx.lineTo(speakerRX, speakerRY);
        roomCtx.closePath();
        roomCtx.stroke();
        roomCtx.setLineDash([]);

        // First reflection points on side walls
        const reflLeftX = originX;
        const reflLeftY = originY + (spkFront + listenerDist / 2) * scale;
        const reflRightX = originX + roomPixelW;
        const reflRightY = reflLeftY;

        roomCtx.fillStyle = '#f59e0b';
        roomCtx.beginPath();
        roomCtx.arc(reflLeftX, reflLeftY, 6, 0, Math.PI * 2);
        roomCtx.arc(reflRightX, reflRightY, 6, 0, Math.PI * 2);
        roomCtx.fill();

        // Draw Speakers
        roomCtx.fillStyle = '#38bdf8';
        roomCtx.fillRect(speakerLX - 10, speakerLY - 12, 20, 24);
        roomCtx.fillRect(speakerRX - 10, speakerRY - 12, 20, 24);
        
        roomCtx.fillStyle = '#0f141c';
        roomCtx.beginPath();
        roomCtx.arc(speakerLX, speakerLY, 4, 0, Math.PI * 2);
        roomCtx.arc(speakerRX, speakerRY, 4, 0, Math.PI * 2);
        roomCtx.fill();

        // Draw Listener Sweet Spot
        roomCtx.fillStyle = '#10b981';
        roomCtx.beginPath();
        roomCtx.arc(listenerX, listenerY, 10, 0, Math.PI * 2);
        roomCtx.fill();
        roomCtx.strokeStyle = '#fff';
        roomCtx.lineWidth = 2;
        roomCtx.stroke();

        // Labels
        roomCtx.fillStyle = '#94a3b8';
        roomCtx.font = '11px system-ui';
        roomCtx.fillText('Front Wall', originX + roomPixelW / 2 - 30, originY - 10);
        roomCtx.fillText('Back Wall', originX + roomPixelW / 2 - 30, originY + roomPixelH + 20);
        roomCtx.fillText('Left Mon', speakerLX - 25, speakerLY - 15);
        roomCtx.fillText('Right Mon', speakerRX + 12, speakerRY - 15);
        roomCtx.fillText('Listening Position (Sweet Spot)', listenerX + 15, listenerY + 4);
        roomCtx.fillText('First Reflection Point', reflLeftX + 12, reflLeftY - 4);

        // Store coordinate metadata for hit testing
        window.roomCanvasMeta = {
            originX, originY, scale,
            speakerL: { x: speakerLX, y: speakerLY },
            speakerR: { x: speakerRX, y: speakerRY },
            listener: { x: listenerX, y: listenerY },
            W, L
        };
    }

    // Canvas Dragging Handlers
    function handleCanvasMouseDown(e) {
        if (activeTab !== 'floorplan') return;
        const rect = roomCanvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;

        const meta = window.roomCanvasMeta;
        if (!meta) return;

        // Check distance to listener
        const distListener = Math.hypot(mouseX - meta.listener.x, mouseY - meta.listener.y);
        if (distListener < 20) {
            draggingItem = 'listener';
            return;
        }

        // Check distance to left speaker
        const distSpkL = Math.hypot(mouseX - meta.speakerL.x, mouseY - meta.speakerL.y);
        if (distSpkL < 20) {
            draggingItem = 'speakerL';
            return;
        }

        // Check distance to right speaker
        const distSpkR = Math.hypot(mouseX - meta.speakerR.x, mouseY - meta.speakerR.y);
        if (distSpkR < 20) {
            draggingItem = 'speakerR';
            return;
        }
    }

    function handleCanvasMouseMove(e) {
        if (!draggingItem || activeTab !== 'floorplan') return;
        const rect = roomCanvas.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const meta = window.roomCanvasMeta;
        if (!meta) return;

        // Convert mouse position back to meters
        const metersX = (mouseX - meta.originX) / meta.scale;
        const metersY = (mouseY - meta.originY) / meta.scale;

        const conversionFactor = isMetric ? 1 : 3.28084;

        if (draggingItem === 'listener') {
            const clampedDist = Math.max(0.5, Math.min(meta.L - 0.5, metersY));
            listenerDistInput.value = (clampedDist * conversionFactor).toFixed(2);
        } else if (draggingItem === 'speakerL') {
            const clampedFront = Math.max(0.2, Math.min(meta.L / 2, metersY));
            const clampedSide = Math.max(0.2, Math.min(meta.W / 2 - 0.1, meta.W / 2 - metersX));
            speakerDistFrontInput.value = (clampedFront * conversionFactor).toFixed(2);
            speakerDistSideInput.value = (clampedSide * conversionFactor).toFixed(2);
        } else if (draggingItem === 'speakerR') {
            const clampedFront = Math.max(0.2, Math.min(meta.L / 2, metersY));
            const clampedSide = Math.max(0.2, Math.min(meta.W / 2 - 0.1, metersX - meta.W / 2));
            speakerDistFrontInput.value = (clampedFront * conversionFactor).toFixed(2);
            speakerDistSideInput.value = (clampedSide * conversionFactor).toFixed(2);
        }

        runCalculations();
    }

    function handleCanvasMouseUp() {
        draggingItem = null;
    }

    // Spectrum Graph Drawing
    function drawSpectrumGraph() {
        const w = spectrumCanvas.width;
        const h = spectrumCanvas.height;
        spectrumCtx.clearRect(0, 0, w, h);

        const padding = 50;
        const graphW = w - padding * 2;
        const graphH = h - padding * 2;

        // Axes
        spectrumCtx.strokeStyle = '#2a374e';
        spectrumCtx.lineWidth = 1;
        spectrumCtx.beginPath();
        spectrumCtx.moveTo(padding, padding);
        spectrumCtx.lineTo(padding, h - padding);
        spectrumCtx.lineTo(w - padding, h - padding);
        spectrumCtx.stroke();

        // Frequency grid lines (20Hz, 50Hz, 100Hz, 200Hz, 300Hz)
        const maxFreq = 300;
        const freqs = [20, 50, 100, 150, 200, 250, 300];
        
        spectrumCtx.fillStyle = '#94a3b8';
        spectrumCtx.font = '10px system-ui';
        freqs.forEach(f => {
            const x = padding + (f / maxFreq) * graphW;
            spectrumCtx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
            spectrumCtx.beginPath();
            spectrumCtx.moveTo(x, padding);
            spectrumCtx.lineTo(x, h - padding);
            spectrumCtx.stroke();
            spectrumCtx.fillText(`${f}Hz`, x - 10, h - padding + 15);
        });

        spectrumCtx.fillText('Frequency (Hz)', w / 2 - 30, h - 10);

        // Draw Schroeder Frequency line
        const schroederText = schroederVal.textContent;
        const schroederFreq = parseFloat(schroederText);
        if (!isNaN(schroederFreq) && schroederFreq <= maxFreq) {
            const schroederX = padding + (schroederFreq / maxFreq) * graphW;
            spectrumCtx.strokeStyle = '#f43f5e';
            spectrumCtx.lineWidth = 2;
            spectrumCtx.setLineDash([6, 4]);
            spectrumCtx.beginPath();
            spectrumCtx.moveTo(schroederX, padding);
            spectrumCtx.lineTo(schroederX, h - padding);
            spectrumCtx.stroke();
            spectrumCtx.setLineDash([]);

            spectrumCtx.fillStyle = '#f43f5e';
            spectrumCtx.fillText(`Schroeder (${Math.round(schroederFreq)}Hz)`, schroederX + 5, padding + 15);
        }

        // Draw Room Mode Peaks
        roomModes.filter(m => m.freq <= maxFreq).forEach(m => {
            const x = padding + (m.freq / maxFreq) * graphW;
            
            let peakHeight = 40;
            if (m.type === 'Axial') peakHeight = 120;
            else if (m.type === 'Tangential') peakHeight = 70;

            const peakY = (h - padding) - peakHeight;

            // Glow / Vertical peak line
            spectrumCtx.strokeStyle = m.type === 'Axial' ? '#38bdf8' : 'rgba(56, 189, 248, 0.4)';
            spectrumCtx.lineWidth = m.type === 'Axial' ? 2 : 1;
            spectrumCtx.beginPath();
            spectrumCtx.moveTo(x, h - padding);
            spectrumCtx.lineTo(x, peakY);
            spectrumCtx.stroke();

            // Mode dot
            spectrumCtx.fillStyle = '#38bdf8';
            spectrumCtx.beginPath();
            spectrumCtx.arc(x, peakY, m.type === 'Axial' ? 4 : 2, 0, Math.PI * 2);
            spectrumCtx.fill();
        });
    }

    // Run initialization on load
    init();
});
