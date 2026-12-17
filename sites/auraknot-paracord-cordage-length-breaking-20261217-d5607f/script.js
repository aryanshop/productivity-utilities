document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const cordTypeSelect = document.getElementById('cord-type');
    const customSpecsGroup = document.getElementById('custom-specs-group');
    const customDiamInput = document.getElementById('custom-diam');
    const customStrengthInput = document.getElementById('custom-strength');
    const customWeightInput = document.getElementById('custom-weight');
    const customCostInput = document.getElementById('custom-cost');
    
    const targetLengthInput = document.getElementById('target-length');
    const strandCountInput = document.getElementById('strand-count');
    
    const weaveStyleSelect = document.getElementById('weave-style');
    const customFactorGroup = document.getElementById('custom-factor-group');
    const customFactorInput = document.getElementById('custom-factor');
    
    const terminalKnotSelect = document.getElementById('terminal-knot');
    const fudgeFactorInput = document.getElementById('fudge-factor');
    const safetyFactorSelect = document.getElementById('safety-factor');
    
    // Results Output Elements
    const resTotalLength = document.getElementById('res-total-length');
    const resTotalLengthFt = document.getElementById('res-total-length-ft');
    const resWll = document.getElementById('res-wll');
    const resWllLbs = document.getElementById('res-wll-lbs');
    const resWeight = document.getElementById('res-weight');
    const resWeightOz = document.getElementById('res-weight-oz');
    const resCost = document.getElementById('res-cost');
    
    const statWeaveLen = document.getElementById('stat-weave-len');
    const statCoreLen = document.getElementById('stat-core-len');
    const statBufferLen = document.getElementById('stat-buffer-len');
    
    const repNominal = document.getElementById('rep-nominal');
    const repEffective = document.getElementById('rep-effective');
    const repEfficiency = document.getElementById('rep-efficiency');
    const repVolume = document.getElementById('rep-volume');
    
    // Canvas
    const canvas = document.getElementById('cordCanvas');
    const ctx = canvas.getContext('2d');
    
    // Buttons & Modals
    const btnPresets = document.getElementById('btn-presets');
    const presetModal = document.getElementById('presetModal');
    const closeModal = document.getElementById('close-modal');
    const btnSaveProject = document.getElementById('btn-save-project');
    const btnExport = document.getElementById('btn-export');
    const importFile = document.getElementById('import-file');
    const projectsList = document.getElementById('projects-list');

    // Saved Projects state
    let savedProjects = JSON.parse(localStorage.getItem('auraknot_projects') || '[]');

    // Toggle custom specs display
    cordTypeSelect.addEventListener('change', () => {
        if (cordTypeSelect.value === 'custom') {
            customSpecsGroup.classList.remove('hidden');
        } else {
            customSpecsGroup.classList.add('hidden');
        }
        calculate();
    });

    // Toggle custom factor display
    weaveStyleSelect.addEventListener('change', () => {
        if (weaveStyleSelect.value === 'custom') {
            customFactorGroup.classList.remove('hidden');
        } else {
            customFactorGroup.classList.add('hidden');
            const selectedOpt = weaveStyleSelect.options[weaveStyleSelect.selectedIndex];
            customFactorInput.value = selectedOpt.getAttribute('data-factor');
        }
        calculate();
    });

    // Event Listeners for recalculation
    const inputs = [
        customDiamInput, customStrengthInput, customWeightInput, customCostInput,
        targetLengthInput, strandCountInput, customFactorInput,
        terminalKnotSelect, fudgeFactorInput, safetyFactorSelect
    ];

    inputs.forEach(input => {
        input.addEventListener('input', calculate);
    });

    function getCordSpecs() {
        if (cordTypeSelect.value === 'custom') {
            return {
                name: 'Custom Cord',
                diameter: parseFloat(customDiamInput.value) || 4,
                strength: parseFloat(customStrengthInput.value) || 200,
                weight: parseFloat(customWeightInput.value) || 5,
                cost: parseFloat(customCostInput.value) || 0.05
            };
        } else {
            const opt = cordTypeSelect.options[cordTypeSelect.selectedIndex];
            return {
                name: opt.text,
                diameter: parseFloat(opt.getAttribute('data-diameter')),
                strength: parseFloat(opt.getAttribute('data-strength')),
                weight: parseFloat(opt.getAttribute('data-weight')),
                cost: parseFloat(opt.getAttribute('data-cost'))
            };
        }
    }

    function getWeaveFactor() {
        if (weaveStyleSelect.value === 'custom') {
            return parseFloat(customFactorInput.value) || 6;
        }
        const opt = weaveStyleSelect.options[weaveStyleSelect.selectedIndex];
        return parseFloat(opt.getAttribute('data-factor'));
    }

    function calculate() {
        const cord = getCordSpecs();
        const targetLenCm = parseFloat(targetLengthInput.value) || 20;
        const strands = parseInt(strandCountInput.value) || 2;
        const factor = getWeaveFactor();
        const knotEff = parseFloat(terminalKnotSelect.value) || 0.75;
        const bufferCm = parseFloat(fudgeFactorInput.value) || 10;
        const safetyMargin = parseInt(safetyFactorSelect.value) || 5;

        // Core Calculation
        // Uncut length = (Finished Length * Factor * Strands) + Buffer
        const weaveCordLen = targetLenCm * factor * strands;
        const totalLenCm = weaveCordLen + bufferCm;
        const totalLenM = totalLenCm / 100;
        const totalLenFt = totalLenM * 3.28084;

        // Weight & Cost
        const totalWeightGrams = totalLenM * cord.weight;
        const totalWeightOz = totalWeightGrams * 0.035274;
        const totalCostUSD = totalLenM * cord.cost;

        // Strength Calculations
        const nominalKg = cord.strength;
        const effectiveKg = nominalKg * knotEff;
        const wllKg = effectiveKg / safetyMargin;
        const wllLbs = wllKg * 2.20462;
        const nominalLbs = nominalKg * 2.20462;
        const effectiveLbs = effectiveKg * 2.20462;

        // Render Metrics
        resTotalLength.textContent = `${totalLenCm.toFixed(1)} cm`;
        resTotalLengthFt.textContent = `${totalLenFt.toFixed(2)} ft (${totalLenM.toFixed(2)} m)`;
        
        resWll.textContent = `${wllKg.toFixed(1)} kg`;
        resWllLbs.textContent = `${wllLbs.toFixed(1)} lbs (WLL 1:${safetyMargin})`;
        
        resWeight.textContent = `${totalWeightGrams.toFixed(1)} g`;
        resWeightOz.textContent = `${totalWeightOz.toFixed(2)} oz`;
        
        resCost.textContent = `$${totalCostUSD.toFixed(2)}`;

        // Render Report
        repNominal.textContent = `${nominalKg} kg (${nominalLbs.toFixed(0)} lbs)`;
        repEffective.textContent = `${effectiveKg.toFixed(1)} kg (${effectiveLbs.toFixed(0)} lbs)`;
        repEfficiency.textContent = `${(knotEff * 100)}% (${terminalKnotSelect.options[terminalKnotSelect.selectedIndex].text.split('(')[0].trim()})`;
        repVolume.textContent = `${cord.diameter} mm &bull; ${cord.weight} g/m`;

        // Canvas breakdown stats
        statWeaveLen.textContent = `Weave Section: ${weaveCordLen.toFixed(1)} cm`;
        statCoreLen.textContent = `Strands: ${strands} pcs @ ${targetLenCm} cm`;
        statBufferLen.textContent = `Buffer Allowance: ${bufferCm} cm`;

        drawCanvas(weaveCordLen, bufferCm, strands, cord.diameter);
    }

    function drawCanvas(weaveLen, bufferLen, strands, diameter) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const totalLen = weaveLen + bufferLen || 1;
        const w = canvas.width;
        const h = canvas.height;

        const startX = 50;
        const endX = w - 50;
        const drawWidth = endX - startX;

        const weaveRatio = weaveLen / totalLen;
        const bufferRatio = bufferLen / totalLen;

        const weavePx = drawWidth * weaveRatio;
        const bufferPx = drawWidth * bufferRatio;

        // Draw Background Track
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(startX, h / 2 - 20, drawWidth, 40);

        // Draw Weave portion
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(startX, h / 2 - 15, weavePx, 30);

        // Draw Buffer portion
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(startX + weavePx, h / 2 - 15, bufferPx, 30);

        // Draw separator
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startX + weavePx, h / 2 - 15);
        ctx.lineTo(startX + weavePx, h / 2 + 15);
        ctx.stroke();

        // Draw Dimension Markers & Text
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';

        // Weave Label
        ctx.fillText(`Weave Segment (${weaveLen.toFixed(0)}cm)`, startX + weavePx / 2, h / 2 - 25);
        
        // Buffer Label
        ctx.fillText(`Buffer (${bufferLen.toFixed(0)}cm)`, startX + weavePx + bufferPx / 2, h / 2 - 25);

        // Scale bar ticks
        ctx.beginPath();
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.moveTo(startX, h / 2 + 35);
        ctx.lineTo(endX, h / 2 + 35);
        ctx.stroke();

        ctx.fillText('0 cm (Start)', startX, h / 2 + 50);
        ctx.fillText(`Total Uncut Cord: ${(weaveLen + bufferLen).toFixed(1)} cm`, startX + drawWidth / 2, h / 2 + 50);
    }

    // Modal Presets
    btnPresets.addEventListener('click', () => {
        presetModal.classList.remove('hidden');
    });

    closeModal.addEventListener('click', () => {
        presetModal.classList.add('hidden');
    });

    presetModal.addEventListener('click', (e) => {
        if (e.target === presetModal) {
            presetModal.classList.add('hidden');
        }
    });

    document.querySelectorAll('.preset-item').forEach(item => {
        item.addEventListener('click', () => {
            const preset = item.getAttribute('data-preset');
            loadPreset(preset);
            presetModal.classList.add('hidden');
            calculate();
        });
    });

    function loadPreset(key) {
        if (key === 'surv-bracelet') {
            cordTypeSelect.value = '550';
            targetLengthInput.value = 20;
            strandCountInput.value = 2;
            weaveStyleSelect.value = 'cobra';
            terminalKnotSelect.value = '0.75';
            fudgeFactorInput.value = 10;
            safetyFactorSelect.value = '5';
        } else if (key === 'monkey-fist') {
            cordTypeSelect.value = '275';
            targetLengthInput.value = 4;
            strandCountInput.value = 1;
            weaveStyleSelect.value = 'monkeyfist';
            terminalKnotSelect.value = '0.80';
            fudgeFactorInput.value = 30;
            safetyFactorSelect.value = '3';
        } else if (key === 'rigging-line') {
            cordTypeSelect.value = 'nylon1/4';
            targetLengthInput.value = 500;
            strandCountInput.value = 1;
            weaveStyleSelect.value = 'lanyard';
            terminalKnotSelect.value = '0.80';
            fudgeFactorInput.value = 50;
            safetyFactorSelect.value = '7';
        } else if (key === 'trilobite-strap') {
            cordTypeSelect.value = '550';
            targetLengthInput.value = 90;
            strandCountInput.value = 4;
            weaveStyleSelect.value = 'trilobite';
            terminalKnotSelect.value = '0.85';
            fudgeFactorInput.value = 15;
            safetyFactorSelect.value = '5';
        }
        customSpecsGroup.classList.add('hidden');
        customFactorGroup.classList.add('hidden');
    }

    // Save Project functionality
    btnSaveProject.addEventListener('click', () => {
        const projectName = prompt('Enter a name for this cordage project recipe:', 'My Custom Project');
        if (!projectName) return;

        const projectData = {
            id: Date.now(),
            name: projectName,
            cordType: cordTypeSelect.value,
            targetLength: targetLengthInput.value,
            strands: strandCountInput.value,
            weaveStyle: weaveStyleSelect.value,
            terminalKnot: terminalKnotSelect.value,
            fudgeFactor: fudgeFactorInput.value,
            safetyFactor: safetyFactorSelect.value,
            timestamp: new Date().toLocaleDateString()
        };

        savedProjects.push(projectData);
        localStorage.setItem('auraknot_projects', JSON.stringify(savedProjects));
        renderProjects();
    });

    function renderProjects() {
        if (savedProjects.length === 0) {
            projectsList.innerHTML = '<p class="project-meta">No saved projects yet. Click "Save Project" to store your current configuration.</p>';
            return;
        }

        projectsList.innerHTML = '';
        savedProjects.forEach(proj => {
            const card = document.createElement('div');
            card.className = 'project-card';
            card.innerHTML = `
                <span class="project-title">${escapeHTML(proj.name)}</span>
                <span class="project-meta">Length: ${proj.targetLength} cm &bull; Strands: ${proj.strands}</span>
                <span class="project-meta">Saved: ${proj.timestamp}</span>
                <div class="project-actions">
                    <button class="btn primary sm load-proj" data-id="${proj.id}">Load</button>
                    <button class="btn secondary sm del-proj" data-id="${proj.id}">Delete</button>
                </div>
            `;
            projectsList.appendChild(card);
        });

        // Attach listeners
        document.querySelectorAll('.load-proj').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.getAttribute('data-id'));
                const proj = savedProjects.find(p => p.id === id);
                if (proj) {
                    cordTypeSelect.value = proj.cordType;
                    targetLengthInput.value = proj.targetLength;
                    strandCountInput.value = proj.strands;
                    weaveStyleSelect.value = proj.weaveStyle;
                    terminalKnotSelect.value = proj.terminalKnot;
                    fudgeFactorInput.value = proj.fudgeFactor;
                    safetyFactorSelect.value = proj.safetyFactor;
                    
                    if (cordTypeSelect.value === 'custom') {
                        customSpecsGroup.classList.remove('hidden');
                    } else {
                        customSpecsGroup.classList.add('hidden');
                    }
                    
                    if (weaveStyleSelect.value === 'custom') {
                        customFactorGroup.classList.remove('hidden');
                    } else {
                        customFactorGroup.classList.add('hidden');
                        const opt = weaveStyleSelect.options[weaveStyleSelect.selectedIndex];
                        if(opt) customFactorInput.value = opt.getAttribute('data-factor');
                    }
                    calculate();
                }
            });
        });

        document.querySelectorAll('.del-proj').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.getAttribute('data-id'));
                savedProjects = savedProjects.filter(p => p.id !== id);
                localStorage.setItem('auraknot_projects', JSON.stringify(savedProjects));
                renderProjects();
            });
        });
    }

    // Export / Import JSON
    btnExport.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(savedProjects, null, 2));
        const dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", dataStr);
        dlAnchor.setAttribute("download", "auraknot_projects.json");
        document.body.appendChild(dlAnchor);
        dlAnchor.click();
        dlAnchor.remove();
    });

    importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(evt) {
            try {
                const imported = JSON.parse(evt.target.result);
                if (Array.isArray(imported)) {
                    savedProjects = imported;
                    localStorage.setItem('auraknot_projects', JSON.stringify(savedProjects));
                    renderProjects();
                    alert('Projects successfully imported!');
                }
            } catch (err) {
                alert('Invalid JSON file format.');
            }
        };
        reader.readAsText(file);
    });

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    // Initial setup
    calculate();
    renderProjects();
});
