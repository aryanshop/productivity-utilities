document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const resVolumeInput = document.getElementById('res-volume');
    const volumeUnitSelect = document.getElementById('volume-unit');
    const waterTypeSelect = document.getElementById('water-type');
    const customEcGroup = document.getElementById('custom-ec-group');
    const customBaseEcInput = document.getElementById('custom-base-ec');
    const cropSelect = document.getElementById('crop-select');
    const growthStageSelect = document.getElementById('growth-stage');
    const targetPpmScaleSelect = document.getElementById('target-ppm-scale');
    const nutrientSystemSelect = document.getElementById('nutrient-system');
    const formulaDescription = document.getElementById('formula-description');
    
    const valEc = document.getElementById('val-ec');
    const valPpm = document.getElementById('val-ppm');
    const subEc = document.getElementById('sub-ec');
    const subPpm = document.getElementById('sub-ppm');
    const valPh = document.getElementById('val-ph');
    
    const dosingTbody = document.getElementById('dosing-tbody');
    const btnSaveLog = document.getElementById('btn-save-log');
    const btnReset = document.getElementById('btn-reset');
    const btnClearLogs = document.getElementById('btn-clear-logs');
    const logsList = document.getElementById('logs-list');

    // Formula descriptions & profiles
    const formulaData = {
        'general-hydroponics': {
            desc: 'Standard 3-part mineral fertilizer (Micro, Grow, Bloom) providing balanced nitrogen, calcium, potassium, and trace minerals for vigorous plant growth.',
            components: [
                { name: 'GH FloraMicro', ratePerGallon: 2.5, unit: 'ml', npk: '5-0-1 + Ca, Mg, Fe' },
                { name: 'GH FloraGro', ratePerGallon: 1.5, unit: 'ml', npk: '2-1-6' },
                { name: 'GH FloraBloom', ratePerGallon: 3.5, unit: 'ml', npk: '0-5-4' }
            ]
        },
        'masterblend': {
            desc: 'Commercial 3-part dry hydroponic formula (Masterblend 4-18-38, Calcium Nitrate 15.5-0-0, and Magnesium Sulfate) widely used for premium greenhouse tomatoes and peppers.',
            components: [
                { name: 'Masterblend 4-18-38 (Dry)', ratePerGallon: 2.4, unit: 'grams', npk: '4-18-38 + Trace' },
                { name: 'Calcium Nitrate (15.5-0-0)', ratePerGallon: 2.4, unit: 'grams', npk: '15.5-0-0 + Ca' },
                { name: 'Magnesium Sulfate (Epsom)', ratePerGallon: 1.2, unit: 'grams', npk: 'MgSO4 (Mg 9.6%, S 12.9%)' }
            ]
        },
        'maxigro': {
            desc: 'Dry water-soluble one-part concentrate formulated for rapid vegetative development and easy mixing.',
            components: [
                { name: 'MaxiGro / MaxiBloom Dry', ratePerGallon: 3.2, unit: 'grams', npk: '10-5-14 (Complete)' }
            ]
        },
        'canna-aqua': {
            desc: 'Professional two-part ionic nutrient formulated specifically for recirculating hydroponic systems (NFT, DWC, Flood & Drain).',
            components: [
                { name: 'Canna Aqua Vega A', ratePerGallon: 5.0, unit: 'ml', npk: 'Nitrogen & Calcium Base' },
                { name: 'Canna Aqua Vega B', ratePerGallon: 5.0, unit: 'ml', npk: 'Phosphorus, Potassium & Trace' }
            ]
        }
    };

    // Target EC presets based on Crop & Growth Stage (mS/cm)
    // Format: [Seedling, Vegetative, Bloom]
    const ecMatrix = {
        leafy: { ec: [0.8, 1.4, 1.6], ph: '5.5 - 6.0' },
        herbs: { ec: [0.8, 1.2, 1.4], ph: '5.8 - 6.2' },
        fruiting: { ec: [1.0, 2.0, 2.6], ph: '5.8 - 6.3' },
        strawberries: { ec: [0.8, 1.4, 1.8], ph: '5.8 - 6.2' },
        root: { ec: [0.8, 1.6, 1.8], ph: '6.0 - 6.5' }
    };

    // Main Calculation Function
    function calculateNutrients() {
        const volumeInputVal = parseFloat(resVolumeInput.value) || 0;
        const volumeUnit = volumeUnitSelect.value;
        
        // Convert volume to Liters for internal calculations, then display in appropriate unit
        // 1 US Gallon = 3.78541 Liters
        const volumeInLiters = volumeUnit === 'gal' ? volumeInputVal * 3.78541 : volumeInputVal;
        const volumeInGallons = volumeUnit === 'gal' ? volumeInputVal : volumeInputVal / 3.78541;

        // Water Base EC
        let baseEc = 0.1;
        const waterChoice = waterTypeSelect.value;
        if (waterChoice === 'ro') baseEc = 0.1;
        else if (waterChoice === 'tap-soft') baseEc = 0.3;
        else if (waterChoice === 'tap-hard') baseEc = 0.7;
        else if (waterChoice === 'custom') baseEc = parseFloat(customBaseEcInput.value) || 0.4;

        if (waterChoice === 'custom') {
            customEcGroup.style.display = 'flex';
        } else {
            customEcGroup.style.display = 'none';
        }

        // Target Crop & Stage Profile
        const cropKey = cropSelect.value;
        const stageKey = growthStageSelect.value;
        let stageIndex = 1; // default vegetative
        if (stageKey === 'seedling') stageIndex = 0;
        else if (stageKey === 'vegetative') stageIndex = 1;
        else if (stageKey === 'bloom') stageIndex = 2;

        const cropProfile = ecMatrix[cropKey] || ecMatrix.leafy;
        const targetEcValue = cropProfile.ec[stageIndex];
        const targetPhValue = cropProfile.ph;

        // PPM Conversion factor (500 scale = EC * 500, 700 scale = EC * 700)
        const ppmScale = parseInt(targetPpmScaleSelect.value);
        const targetPpmValue = Math.round(targetEcValue * ppmScale);

        // Update Metrics Display
        valecText = targetEcValue.toFixed(1);
        valEc.innerHTML = `${valecText} <small>mS/cm</small>`;
        subEc.textContent = `Base water contributes ~${baseEc.toFixed(1)} mS`;

        valPpm.innerHTML = `${targetPpmValue} <small>PPM</small>`;
        subPpm.textContent = `Based on ${ppmScale} scale factor`;

        valPh.textContent = targetPhValue;

        // Update Formula Description
        const selectedSystemKey = nutrientSystemSelect.value;
        const currentFormula = formulaData[selectedSystemKey] || formulaData['general-hydroponics'];
        formulaDescription.textContent = currentFormula.desc;

        // Calculate Dosing Quantities
        dosingTbody.innerHTML = '';
        
        // Scale factor modifier based on target EC vs standard profile
        // Assume standard profile targets roughly 1.8 EC with 0.1 base water
        const intensityMultiplier = Math.max(0.2, (targetEcValue - baseEc) / 1.7);

        currentFormula.components.forEach(comp => {
            const adjustedRate = comp.ratePerGallon * intensityMultiplier;
            const totalAmount = adjustedRate * volumeInGallons;
            
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${comp.name}</strong></td>
                <td>${adjustedRate.toFixed(1)} ${comp.unit} / gal <span style="color: var(--text-muted); font-size: 0.75rem;">(${(adjustedRate / 3.78541).toFixed(1)} ${comp.unit}/L)</span></td>
                <td><strong style="color: var(--accent-primary); font-size: 1rem;">${totalAmount.toFixed(1)} ${comp.unit}</strong></td>
                <td><span style="font-size: 0.75rem; color: var(--text-muted);">${comp.npk}</span></td>
            `;
            dosingTbody.appendChild(tr);
        });
    }

    // LocalStorage Reservoir Logs Management
    const STORAGE_KEY = 'aurayield_reservoir_logs_v1';

    function getSavedLogs() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            return [];
        }
    }

    function saveLogToStorage(log) {
        const logs = getSavedLogs();
        logs.unshift(log);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(logs.slice(0, 20))); // Keep last 20
        } catch (e) {}
    }

    function renderLogs() {
        const logs = getSavedLogs();
        logsList.innerHTML = '';
        
        if (logs.length === 0) {
            logsList.innerHTML = `<p class="empty-logs">No saved reservoir batches yet. Click 'Save Reservoir Log' to store your current calculation.</p>`;
            return;
        }

        logs.forEach((log, index) => {
            const div = document.createElement('div');
            div.className = 'log-item';
            div.innerHTML = `
                <div class="log-info">
                    <span class="log-title">${log.cropName} (${log.stageName})</span>
                    <span class="log-details">Vol: ${log.volume} | Target EC: ${log.ec} mS | PPM: ${log.ppm} | ${log.date}</span>
                </div>
                <button class="log-delete" data-index="${index}" title="Delete Log">&times;</button>
            `;
            logsList.appendChild(div);
        });

        // Bind delete buttons
        document.querySelectorAll('.log-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const idx = parseInt(e.target.getAttribute('data-index'));
                deleteLog(idx);
            });
        });
    }

    function deleteLog(index) {
        const logs = getSavedLogs();
        logs.splice(index, 1);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
        } catch (e) {}
        renderLogs();
    }

    // Event Listeners
    const inputs = [resVolumeInput, volumeUnitSelect, waterTypeSelect, customBaseEcInput, cropSelect, growthStageSelect, targetPpmScaleSelect, nutrientSystemSelect];
    inputs.forEach(input => {
        if (input) {
            input.addEventListener('input', calculateNutrients);
            input.addEventListener('change', calculateNutrients);
        }
    });

    btnSaveLog.addEventListener('click', () => {
        const volumeText = `${resVolumeInput.value} ${volumeUnitSelect.value.toUpperCase()}`;
        const cropNameText = cropSelect.options[cropSelect.selectedIndex].text.split('(')[0].trim();
        const stageNameText = growthStageSelect.options[growthStageSelect.selectedIndex].text.split('(')[0].trim();
        const ecText = valEc.textContent.split(' ')[0];
        const ppmText = valPpm.textContent.split(' ')[0];
        
        const now = new Date();
        const dateStr = now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const newLog = {
            volume: volumeText,
            cropName: cropNameText,
            stageName: stageNameText,
            ec: ecText,
            ppm: ppmText,
            date: dateStr
        };

        saveLogToStorage(newLog);
        renderLogs();
        
        // Visual feedback
        btnSaveLog.textContent = 'Saved!';
        setTimeout(() => {
            btnSaveLog.textContent = 'Save Reservoir Log';
        }, 1500);
    });

    btnClearLogs.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all saved reservoir logs?')) {
            try {
                localStorage.removeItem(STORAGE_KEY);
            } catch (e) {}
            renderLogs();
        }
    });

    btnReset.addEventListener('click', () => {
        resVolumeInput.value = 50;
        volumeUnitSelect.value = 'l';
        waterTypeSelect.value = 'ro';
        customBaseEcInput.value = 0.4;
        cropSelect.value = 'leafy';
        growthStageSelect.value = 'vegetative';
        targetPpmScaleSelect.value = '500';
        nutrientSystemSelect.value = 'general-hydroponics';
        calculateNutrients();
    });

    // Initial run
    calculateNutrients();
    renderLogs();
});
