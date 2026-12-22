document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const roomUnitSelect = document.getElementById('roomUnit');
    const roomLengthInput = document.getElementById('roomLength');
    const roomWidthInput = document.getElementById('roomWidth');
    const roomHeightInput = document.getElementById('roomHeight');
    const constructionSelect = document.getElementById('constructionType');
    const listenerDistInput = document.getElementById('listenerDist');
    const listenerDistVal = document.getElementById('listenerDistVal');
    const unitLabels = document.querySelectorAll('.unit-lbl');
    
    const calcBtn = document.getElementById('calcBtn');
    const goldenRatioBtn = document.getElementById('goldenRatioBtn');
    const presetBtns = document.querySelectorAll('.btn.preset');
    
    const schroederVal = document.getElementById('schroederVal');
    const speakerSpreadVal = document.getElementById('speakerSpreadVal');
    const primaryModeVal = document.getElementById('primaryModeVal');
    
    const roomCanvas = document.getElementById('roomCanvas');
    const ctx = roomCanvas.getContext('2d');
    
    const modesTableBody = document.getElementById('modesTableBody');
    const treatmentContainer = document.getElementById('treatmentContainer');
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    // State
    let currentUnit = 'ft';
    let speedOfSound = 1125; // ft/s

    // Tab Switching Logic
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            const targetId = btn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
            
            if (targetId === 'mapTab') {
                drawRoom();
            }
        });
    });

    // Unit Conversion Handling
    roomUnitSelect.addEventListener('change', (e) => {
        const newUnit = e.target.value;
        if (newUnit === currentUnit) return;
        
        let l = parseFloat(roomLengthInput.value);
        let w = parseFloat(roomWidthInput.value);
        let h = parseFloat(roomHeightInput.value);
        let d = parseFloat(listenerDistInput.value);
        
        if (newUnit === 'm') {
            // ft to meters
            roomLengthInput.value = (l * 0.3048).toFixed(1);
            roomWidthInput.value = (w * 0.3048).toFixed(1);
            roomHeightInput.value = (h * 0.3048).toFixed(1);
            listenerDistInput.value = (d * 0.3048).toFixed(1);
            listenerDistInput.max = (50 * 0.3048).toFixed(1);
            speedOfSound = 343; // m/s
        } else {
            // meters to ft
            roomLengthInput.value = (l / 0.3048).toFixed(1);
            roomWidthInput.value = (w / 0.3048).toFixed(1);
            roomHeightInput.value = (h / 0.3048).toFixed(1);
            listenerDistInput.value = (d / 0.3048).toFixed(1);
            listenerDistInput.max = '50';
            speedOfSound = 1125; // ft/s
        }
        
        currentUnit = newUnit;
        unitLabels.forEach(lbl => lbl.textContent = currentUnit);
        updateAll();
    });

    listenerDistInput.addEventListener('input', (e) => {
        listenerDistVal.textContent = e.target.value;
        updateAll();
    });

    // Preset Buttons
    presetBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            let l = parseFloat(btn.getAttribute('data-l'));
            let w = parseFloat(btn.getAttribute('data-w'));
            let h = parseFloat(btn.getAttribute('data-h'));
            
            if (currentUnit === 'm') {
                l *= 0.3048;
                w *= 0.3048;
                h *= 0.3048;
            }
            
            roomLengthInput.value = l.toFixed(1);
            roomWidthInput.value = w.toFixed(1);
            roomHeightInput.value = h.toFixed(1);
            
            // Set listener to golden ratio (38%)
            const defaultDist = l * 0.38;
            listenerDistInput.value = defaultDist.toFixed(1);
            listenerDistVal.textContent = defaultDist.toFixed(1);
            
            updateAll();
        });
    });

    // Golden Ratio Button
    goldenRatioBtn.addEventListener('click', () => {
        let l = getLengthInFeet();
        const goldenDist = l * 0.38;
        
        let valToSet = currentUnit === 'm' ? goldenDist * 0.3048 : goldenDist;
        listenerDistInput.value = valToSet.toFixed(1);
        listenerDistVal.textContent = valToSet.toFixed(1);
        
        updateAll();
    });

    calcBtn.addEventListener('click', updateAll);
    [roomLengthInput, roomWidthInput, roomHeightInput, constructionSelect].forEach(el => {
        el.addEventListener('change', updateAll);
    });

    function getLengthInFeet() {
        let val = parseFloat(roomLengthInput.value) || 15;
        return currentUnit === 'm' ? val / 0.3048 : val;
    }

    function getWidthInFeet() {
        let val = parseFloat(roomWidthInput.value) || 12;
        return currentUnit === 'm' ? val / 0.3048 : val;
    }

    function getHeightInFeet() {
        let val = parseFloat(roomHeightInput.value) || 8;
        return currentUnit === 'm' ? val / 0.3048 : val;
    }

    function getListenerDistInFeet() {
        let val = parseFloat(listenerDistInput.value) || 5;
        return currentUnit === 'm' ? val / 0.3048 : val;
    }

    // Core Calculation & Rendering
    function updateAll() {
        const L = getLengthInFeet();
        const W = getWidthInFeet();
        const H = getHeightInFeet();
        const listenerDist = getListenerDistInFeet();
        
        // 1. Schroeder Frequency calculation: fs = 2000 * sqrt(RT60 / V)
        // Estimate RT60 based on construction
        let avgAbsorption = 0.15; // default drywall
        const constType = constructionSelect.value;
        if (constType === 'concrete') avgAbsorption = 0.05;
        else if (constType === 'wood') avgAbsorption = 0.12;
        else if (constType === 'glass') avgAbsorption = 0.03;
        
        const volumeCubicFeet = L * W * H;
        const surfaceAreaSqFt = 2 * (L * W + L * H + W * H);
        // Sabine RT60 = 0.049 * V / (S * alpha)
        let rt60 = (0.049 * volumeCubicFeet) / (surfaceAreaSqFt * avgAbsorption);
        rt60 = Math.max(0.2, Math.min(2.5, rt60)); // Clamp realistic bounds
        
        const schroeder = 2000 * Math.sqrt(rt60 / volumeCubicFeet);
        schroederVal.textContent = Math.round(schroeder) + ' Hz';

        // 2. Primary Axial Mode (Length)
        const c = speedOfSound === 343 ? 343 : 1125;
        const L_meters = L * 0.3048;
        const primaryFreqHz = (c / (2 * L_meters)) * (currentUnit === 'm' ? 1 : 0.3048); // Wait, c is ft/s when currentUnit is ft
        const primaryHz = (speedOfSound / (2 * L));
        primaryModeVal.textContent = primaryHz.toFixed(1) + ' Hz';

        // 3. Speaker Spread (Equilateral triangle base)
        // Distance from speaker to listener ~ listenerDist, spread = listenerDist
        const speakerSpread = listenerDist * 0.9; // standard slightly narrowed stereo angle
        let displaySpread = currentUnit === 'm' ? speakerSpread * 0.3048 : speakerSpread;
        speakerSpreadVal.textContent = displaySpread.toFixed(1) + ' ' + currentUnit;

        // 4. Generate Room Modes Table
        generateModesTable(L, W, H);

        // 5. Generate Acoustic Treatments
        generateTreatments(schroeder, L, W, H);

        // 6. Draw Room Map
        drawRoom();
    }

    function generateModesTable(L, W, H) {
        modesTableBody.innerHTML = '';
        const c = speedOfSound;
        
        let modes = [];
        // Calculate axial modes up n = 4 for Length, Width, Height
        for (let n = 1; n <= 4; n++) {
            modes.push({ axis: 'Length ($L$)', n, freq: (c * n) / (2 * L), type: 'Axial' });
            modes.push({ axis: 'Width ($W$)', n, freq: (c * n) / (2 * W), type: 'Axial' });
            modes.push({ axis: 'Height ($H$)', n, freq: (c * n) / (2 * H), type: 'Axial' });
        }
        
        // Sort by frequency
        modes.sort((a, b) => a.freq - b.freq);

        // Filter up to 300 Hz
        modes = modes.filter(m => m.freq <= 300);

        modes.forEach((m, idx) => {
            const tr = document.createElement('tr');
            
            let riskClass = 'low';
            let riskText = 'Mild Resonance';
            if (m.freq < 80 && m.n === 1) {
                riskClass = 'high';
                riskText = 'Critical Modal Peak';
            } else if (m.freq < 150) {
                riskClass = 'medium';
                riskText = 'Moderate Build-up';
            }

            tr.innerHTML = `
                <td>${m.axis}</td>
                <td>${m.n}</td>
                <td><strong>${m.freq.toFixed(1)} Hz</strong></td>
                <td>${m.type}</td>
                <td><span class="badge-risk ${riskClass}">${riskText}</span></td>
            `;
            modesTableBody.appendChild(tr);
        });
    }

    function generateTreatments(schroeder, L, W, H) {
        treatmentContainer.innerHTML = '';
        
        const primaryL = speedOfSound / (2 * L);
        const primaryW = speedOfSound / (2 * W);
        const primaryH = speedOfSound / (2 * H);

        const treatments = [
            {
                title: 'Superchunk Bass Traps (Trihedral Corners)',
                desc: 'Place high-density rockwool or fiberglass insulation triangles (at least 12" to 18" face width) in all vertical room corners from floor to ceiling.',
                specs: [
                    `Target Frequencies: Modal peaks below ${Math.round(schroeder)} Hz`,
                    `Priority Corners: Front wall corners behind studio monitors`,
                    `Material Density: 45 - 60 kg/m³ (3.0 - 4.0 lb/ft²)`
                ]
            },
            {
                title: 'First Reflection Point Panels (Side Walls & Ceiling)',
                desc: 'Absorb specular mid/high frequency reflections using 4-inch thick rigid fiberglass panels positioned at mirror points between monitors and listening position.',
                specs: [
                    `Placement: Side walls at 40% to 60% distance from front wall`,
                    `Cloud: Angled acoustic cloud suspended above mixing desk`,
                    `Target Bandwidth: 250 Hz - 20 kHz specular reflections`
                ],
            },
            {
                title: 'Acoustic Diffusors (Rear Wall)',
                desc: 'Scatter high-frequency sound energy while preserving natural room liveness behind the listening position using Quadratic Residue Diffusors (QRD).',
                specs: [
                    `Minimum Distance: Rear wall should be at least 4-6 ft behind listener`,
                    `Design Wells: Tuned to scatter frequencies above ${Math.round(schroeder * 0.75)} Hz`,
                    `Material: Solid wood or high-density molded EPS`
                ]
            }
        ];

        treatments.forEach(t => {
            const card = document.createElement('div');
            card.className = 'treatment-card';
            card.innerHTML = `
                <h4><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>${t.title}</h4>
                <p>${t.desc}</p>
                <div class="treatment-specs">
                    ${t.specs.map(s => `<span>&bull; ${s}</span>`).join('')}
                </div>
            `;
            treatmentContainer.appendChild(card);
        });
    }

    function drawRoom() {
        const width = roomCanvas.width;
        const height = roomCanvas.height;
        ctx.clearRect(0, 0, width, height);

        const L = getLengthInFeet();
        const W = getWidthInFeet();
        const listenerDist = getListenerDistInFeet();

        // Padding inside canvas
        const pad = 50;
        const drawW = width - (pad * 2);
        const drawH = height - (pad * 2);

        // Scale factors (fit room in canvas maintaining aspect ratio)
        const scaleX = drawW / L;
        const scaleY = drawH / W;
        const scale = Math.min(scaleX, scaleY);

        const roomPixelL = L * scale;
        const roomPixelW = W * scale;

        const startX = (width - roomPixelL) / 2;
        const startY = (height - roomPixelW) / 2;

        // 1. Draw Room Boundary
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.fillStyle = '#0b1120';
        ctx.fillRect(startX, startY, roomPixelL, roomPixelW);
        ctx.strokeRect(startX, startY, roomPixelL, roomPixelW);

        // Grid lines inside room
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.2)';
        ctx.lineWidth = 1;
        for (let x = startX + 50; x < startX + roomPixelL; x += 50) {
            ctx.beginPath();
            ctx.moveTo(x, startY);
            ctx.lineTo(x, startY + roomPixelW);
            ctx.stroke();
        }
        for (let y = startY + 50; y < startY + roomPixelW; y += 50) {
            ctx.beginPath();
            ctx.moveTo(startX, y);
            ctx.lineTo(startX + roomPixelL, y);
            ctx.stroke();
        }

        // 2. Draw Golden Ratio 38% Line Indicator
        const goldenX = startX + (L * 0.38 * scale);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(goldenX, startY);
        ctx.lineTo(goldenX, startY + roomPixelW);
        ctx.stroke();
        ctx.setLineDash([]);

        // 3. Draw First Reflection Points on Side Walls
        // Simple approximation: midpoint between speaker and listener on side walls
        const speakerX = startX + (2.0 * scale); // 2 ft from front wall
        const speakerSpread = W * 0.6; // Width spread
        const listenerX = startX + (listenerDist * scale);
        const listenerY = startY + (roomPixelW / 2);

        const leftSpeakerY = startY + (roomPixelW / 2) - (speakerSpread / 2);
        const rightSpeakerY = startY + (roomPixelW / 2) + (speakerSpread / 2);

        // Reflection markers
        ctx.fillStyle = '#fbbf24';
        const reflLeftX = startX + ((2.0 + listenerDist) / 2) * scale;
        ctx.beginPath();
        ctx.arc(reflLeftX, startY, 5, 0, Math.PI * 2);
        ctx.arc(reflLeftX, startY + roomPixelW, 5, 0, Math.PI * 2);
        ctx.fill();

        // 4. Draw Speakers (Monitors)
        ctx.fillStyle = '#38bdf8';
        // Left Monitor
        ctx.beginPath();
        ctx.rect(speakerX - 8, leftSpeakerY - 10, 16, 20);
        ctx.fill();
        // Right Monitor
        ctx.beginPath();
        ctx.rect(speakerX - 8, rightSpeakerY - 10, 16, 20);
        ctx.fill();

        // Speaker cones
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(speakerX, leftSpeakerY, 4, 0, Math.PI * 2);
        ctx.arc(speakerX, rightSpeakerY, 4, 0, Math.PI * 2);
        ctx.fill();

        // 5. Draw Equilateral Triangle Lines
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(speakerX, leftSpeakerY);
        ctx.lineTo(listenerX, listenerY);
        ctx.lineTo(speakerX, rightSpeakerY);
        ctx.stroke();

        // 6. Draw Listener (Sweet Spot)
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(listenerX, listenerY, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Labels on canvas
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.fillText('Front Wall (Monitors)', startX + 10, startY - 10);
        ctx.fillText('Rear Wall', startX + 10, startY + roomPixelW + 20);
    }

    // Initial run
    updateAll();
});
