document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const elMaterial = document.getElementById('workpiece-material');
    const elObjective = document.getElementById('blasting-objective');
    const elMediaType = document.getElementById('media-type');
    const elMeshSize = document.getElementById('mesh-size');
    const elPsi = document.getElementById('nozzle-psi');
    const elValPsi = document.getElementById('val-psi');
    const elOrifice = document.getElementById('nozzle-orifice');
    const elArea = document.getElementById('surface-area');
    const elValArea = document.getElementById('val-area');

    // Result Elements
    const resConsumption = document.getElementById('res-consumption');
    const resCfm = document.getElementById('res-cfm');
    const resProfile = document.getElementById('res-profile');
    const resTime = document.getElementById('res-time');

    // Report Elements
    const repHardness = document.getElementById('rep-hardness');
    const repRisk = document.getElementById('rep-risk');
    const repRecycle = document.getElementById('rep-recycle');
    const repPpe = document.getElementById('rep-ppe');
    const safetyBanner = document.getElementById('safety-banner');
    const safetyText = document.getElementById('safety-text');

    // Actions & Modal Elements
    const btnSavePreset = document.getElementById('btn-save-preset');
    const btnLoadPreset = document.getElementById('btn-load-preset');
    const btnReset = document.getElementById('btn-reset');
    const presetModal = document.getElementById('preset-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const presetList = document.getElementById('preset-list');
    const presetCount = document.getElementById('preset-count');

    // Constants & Empirical Formulas Data
    const mediaData = {
        'aluminum-oxide': { name: 'Aluminum Oxide', hardness: '9.0 (Very Hard)', recycle: 'High (8-10 cycles)', ppe: 'Supplied Air Respirator, Heavy Leather Gloves' },
        'glass-beads': { name: 'Glass Beads', hardness: '5.5 - 6.0 (Medium)', recycle: 'Moderate (3-5 cycles)', ppe: 'Respirator, Face Shield, Heavy Gloves' },
        'walnut-shells': { name: 'Crushed Walnut Shells', hardness: '3.0 (Soft)', recycle: 'Low (2-3 cycles)', ppe: 'Dust Mask, Eye Protection' },
        'steel-grit': { name: 'Steel Grit', hardness: '7.0 - 8.0 (Hard)', recycle: 'Very High (50+ cycles)', ppe: 'Supplied Air Respirator, Heavy Industrial Gear' },
        'silicon-carbide': { name: 'Silicon Carbide', hardness: '9.5 (Extreme)', recycle: 'Moderate (5 cycles)', ppe: 'Supplied Air Respirator, Heavy Protection' },
        'plastic-media': { name: 'Plastic Media', hardness: '3.5 - 4.0 (Soft)', recycle: 'Moderate (4-6 cycles)', ppe: 'Standard Respirator, Eye Protection' }
    };

    const orificeCfmTable = {
        '2': { '30': 13, '50': 21, '80': 32, '100': 39, '125': 48 },
        '3': { '30': 28, '50': 45, '80': 68, '100': 83, '125': 102 },
        '4': { '30': 50, '50': 81, '80': 122, '100': 149, '125': 182 },
        '5': { '30': 78, '50': 126, '80': 190, '100': 232, '125': 284 },
        '6': { '30': 113, '50': 182, '80': 274, '100': 335, '125': 410 },
        '8': { '30': 201, '50': 324, '80': 487, '100': 595, '125': 730 }
    };

    // Main Calculation Engine
    function calculate() {
        const material = elMaterial.value;
        const objective = elObjective.value;
        const media = elMediaType.value;
        const mesh = elMeshSize.value;
        const psi = parseInt(elPsi.value, 10);
        const orifice = elOrifice.value;
        const area = parseFloat(elArea.value);

        // Update live range displays
        elValPsi.textContent = psi;
        elValArea.textContent = area;

        // 1. Air Flow (CFM) estimation based on orifice and closest PSI bracket
        const psiBrackets = [30, 50, 80, 100, 125];
        const closestPsi = psiBrackets.reduce((prev, curr) => Math.abs(curr - psi) < Math.abs(prev - psi) ? curr : prev);
        const baseCfm = orificeCfmTable[orifice][closestPsi] || 122;

        // 2. Media Consumption Rate (lbs per sq ft scaled by hardness and pressure)
        let consumptionFactor = 3.5;
        if (media === 'steel-grit') consumptionFactor = 5.0;
        if (media === 'walnut-shells' || media === 'plastic-media') consumptionFactor = 2.0;
        if (mesh === 'coarse') consumptionFactor *= 1.4;
        if (mesh === 'micro') consumptionFactor *= 0.7;

        const totalConsumption = Math.round(area * consumptionFactor * (psi / 80));

        // 3. Surface Profile Depth (mils / microns)
        let baseProfileMils = 1.5;
        if (mesh === 'coarse') baseProfileMils = 3.2;
        else if (mesh === 'medium') baseProfileMils = 2.0;
        else if (mesh === 'fine') baseProfileMils = 1.0;
        else if (mesh === 'micro') baseProfileMils = 0.4;

        // Adjust for media aggressiveness
        if (media === 'silicon-carbide' || media === 'aluminum-oxide') baseProfileMils *= 1.2;
        if (media === 'walnut-shells' || media === 'glass-beads') baseProfileMils *= 0.6;

        const profileMicrons = Math.round(baseProfileMils * 25.4);
        const profileStr = `${baseProfileMils.toFixed(1)} mils (${profileMicrons} µm)`;

        // 4. Blasting Time Estimation (sq ft per minute cleaning rate)
        let sqFtPerMin = 4.0;
        if (objective === 'heavy-rust' || objective === 'paint-strip') sqFtPerMin = 3.0;
        if (objective === 'delicate-etch') sqFtPerMin = 7.0;
        if (psi > 100) sqFtPerMin *= 1.2;

        const totalMinutes = Math.max(1, Math.round(area / sqFtPerMin));

        // 5. Substrate Risk & Recommendations
        const mediaInfo = mediaData[media];
        repHardness.textContent = mediaInfo.hardness;
        repRecycle.textContent = mediaInfo.recycle;
        repPpe.textContent = mediaInfo.ppe;

        let riskAssessment = 'Low Risk - Substrate safe under proper technique.';
        if ((material === 'aluminum' || material === 'delicate') && (media === 'steel-grit' || media === 'silicon-carbide' || mesh === 'coarse')) {
            riskAssessment = 'HIGH RISK: Substrate warping or pitting likely! Use soft media.';
            safetyBanner.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
            safetyBanner.style.borderColor = 'rgba(239, 68, 68, 0.3)';
            safetyBanner.style.color = '#f87171';
            safetyText.textContent = 'Warning: Aggressive media on delicate substrates causes severe damage. Switch to walnut or glass beads.';
        } else {
            safetyBanner.style.backgroundColor = 'rgba(245, 158, 11, 0.1)';
            safetyBanner.style.borderColor = 'rgba(245, 158, 11, 0.3)';
            safetyBanner.style.color = '#fbbf24';
            safetyText.textContent = 'Always wear a NIOSH-approved supplied-air respirator and heavy leather blast gloves.';
        }
        repRisk.textContent = riskAssessment;

        // Render to UI
        resConsumption.textContent = totalConsumption;
        resCfm.textContent = baseCfm;
        resProfile.textContent = profileStr;
        resTime.textContent = totalMinutes;
    }

    // Event Listeners for Live Computation
    [elMaterial, elObjective, elMediaType, elMeshSize, elPsi, elOrifice, elArea].forEach(el => {
        el.addEventListener('input', calculate);
        el.addEventListener('change', calculate);
    });

    // Reset Defaults
    btnReset.addEventListener('click', () => {
        elMaterial.value = 'mild-steel';
        elObjective.value = 'heavy-rust';
        elMediaType.value = 'aluminum-oxide';
        elMeshSize.value = 'medium';
        elPsi.value = 80;
        elOrifice.value = '4';
        elArea.value = 25;
        calculate();
    });

    // Local Storage Preset Management
    function getPresets() {
        try {
            return JSON.parse(localStorage.getItem('auragrit_presets') || '[]');
        } catch (e) {
            return [];
        }
    }

    function updatePresetCount() {
        const presets = getPresets();
        presetCount.textContent = presets.length;
    }

    btnSavePreset.addEventListener('click', () => {
        const presetName = prompt('Enter a name for this blasting configuration preset:', `Job - ${new Date().toLocaleDateString()}`);
        if (!presetName) return;

        const presetData = {
            id: Date.now(),
            name: presetName,
            date: new Date().toLocaleDateString(),
            config: {
                material: elMaterial.value,
                objective: elObjective.value,
                mediaType: elMediaType.value,
                meshSize: elMeshSize.value,
                psi: elPsi.value,
                orifice: elOrifice.value,
                area: elArea.value
            }
        };

        const presets = getPresets();
        presets.push(presetData);
        localStorage.setItem('auragrit_presets', JSON.stringify(presets));
        updatePresetCount();
        alert('Preset successfully saved!');
    });

    btnLoadPreset.addEventListener('click', () => {
        renderPresetList();
        presetModal.classList.remove('hidden');
    });

    btnCloseModal.addEventListener('click', () => {
        presetModal.classList.add('hidden');
    });

    presetModal.addEventListener('click', (e) => {
        if (e.target === presetModal) {
            presetModal.classList.add('hidden');
        }
    });

    function renderPresetList() {
        const presets = getPresets();
        if (presets.length === 0) {
            presetList.innerHTML = '<p class="empty-msg">No saved presets found in local storage.</p>';
            return;
        }

        presetList.innerHTML = '';
        presets.forEach(p => {
            const item = document.createElement('div');
            item.className = 'preset-item';
            item.innerHTML = `
                <div class="preset-info">
                    <span class="preset-title">${escapeHtml(p.name)}</span>
                    <span class="preset-date">Saved on ${p.date}</span>
                </div>
                <div class="preset-actions">
                    <button class="btn btn-secondary" data-load-id="${p.id}">Load</button>
                    <button class="btn btn-outline" data-del-id="${p.id}">Delete</button>
                </div>
            `;
            presetList.appendChild(item);
        });

        // Attach listeners to dynamic buttons
        presetList.querySelectorAll('[data-load-id]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = Number(e.target.getAttribute('data-load-id'));
                const found = presets.find(x => x.id === id);
                if (found) {
                    elMaterial.value = found.config.material;
                    elObjective.value = found.config.objective;
                    elMediaType.value = found.config.mediaType;
                    elMeshSize.value = found.config.meshSize;
                    elPsi.value = found.config.psi;
                    elOrifice.value = found.config.orifice;
                    elArea.value = found.config.area;
                    calculate();
                    presetModal.classList.add('hidden');
                }
            });
        });

        presetList.querySelectorAll('[data-del-id]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = Number(e.target.getAttribute('data-del-id'));
                let presets = getPresets();
                presets = presets.filter(x => x.id !== id);
                localStorage.setItem('auragrit_presets', JSON.stringify(presets));
                updatePresetCount();
                renderPresetList();
            });
        });
    }

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    // Initial setup
    updatePresetCount();
    calculate();
});
