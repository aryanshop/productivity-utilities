document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const reservoirSizeInput = document.getElementById('reservoirSize');
    const volumeUnitSelect = document.getElementById('volumeUnit');
    const cropPresetSelect = document.getElementById('cropPreset');
    const targetEcMinInput = document.getElementById('targetEcMin');
    const targetEcMaxInput = document.getElementById('targetEcMax');
    const baseEcInput = document.getElementById('baseEc');
    const ppmScaleSelect = document.getElementById('ppmScale');
    const formulaTypeSelect = document.getElementById('formulaType');
    const dilutionRatioInput = document.getElementById('dilutionRatio');
    const dilutionRatioValSpan = document.getElementById('dilutionRatioVal');
    
    const addCalMagCheckbox = document.getElementById('addCalMag');
    const addSilicaCheckbox = document.getElementById('addSilica');
    const addRootInoculantCheckbox = document.getElementById('addRootInoculant');
    const addBloomBoosterCheckbox = document.getElementById('addBloomBooster');
    
    const btnCalculate = document.getElementById('btnCalculate');
    const btnSaveRecipe = document.getElementById('btnSaveRecipe');
    
    const resEcEl = document.getElementById('resEc');
    const resPpmEl = document.getElementById('resPpm');
    const resPpmLabelEl = document.getElementById('resPpmLabel');
    const resMatchEl = document.getElementById('resMatch');
    const resMatchSubEl = document.getElementById('resMatchSub');
    const resVolMetricEl = document.getElementById('resVolMetric');
    const resVolMetricLEl = document.getElementById('resVolMetricL');
    const dosingTableBody = document.getElementById('dosingTableBody');
    const savedRecipesList = document.getElementById('savedRecipesList');

    // Crop Presets definition
    const cropPresets = {
        leafy: { min: 1.0, max: 1.4 },
        herbs: { min: 1.2, max: 1.6 },
        fruiting: { min: 2.0, max: 2.8 },
        berries: { min: 1.4, max: 1.8 },
        custom: { min: 1.8, max: 2.2 }
    };

    // Event Listeners for Presets & Sliders
    cropPresetSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (cropPresets[val]) {
            targetEcMinInput.value = cropPresets[val].min;
            targetEcMaxInput.value = cropPresets[val].max;
            if (val === 'leafy') {
                addBloomBoosterCheckbox.checked = false;
            } else if (val === 'fruiting') {
                addBloomBoosterCheckbox.checked = true;
            }
        }
        calculateHydroponics();
    });

    dilutionRatioInput.addEventListener('input', (e) => {
        const pct = Math.round(e.target.value * 100);
        dilutionRatioValSpan.textContent = `${pct}% (${e.target.value <= 0.8 ? 'Light' : e.target.value >= 1.2 ? 'Heavy' : 'Standard'})`;
        calculateHydroponics();
    });

    // Auto update on input change
    const inputs = [reservoirSizeInput, volumeUnitSelect, targetEcMinInput, targetEcMaxInput, baseEcInput, ppmScaleSelect, formulaTypeSelect, addCalMagCheckbox, addSilicaCheckbox, addRootInoculantCheckbox, addBloomBoosterCheckbox];
    inputs.forEach(input => {
        if (input) {
            input.addEventListener('input', calculateHydroponics);
            input.addEventListener('change', calculateHydroponics);
        }
    });

    btnCalculate.addEventListener('click', calculateHydroponics);
    btnSaveRecipe.addEventListener('click', saveCurrentRecipe);

    // Core Calculation Logic
    function calculateHydroponics() {
        let resSize = parseFloat(reservoirSizeInput.value) || 0;
        const isGallons = volumeUnitSelect.value === 'gal';
        
        // Convert everything internally to Liters for robust dosing calculation
        // 1 US Gallon = 3.78541 Liters
        let volumeLiters = isGallons ? resSize * 3.78541 : resSize;
        let volumeGallons = isGallons ? resSize : resSize / 3.78541;

        // Update volume metric badges
        resVolMetricEl.textContent = `${resSize.toFixed(1)} ${isGallons ? 'gal' : 'L'}`;
        resVolMetricLEl.textContent = `${volumeLiters.toFixed(1)} Liters`;

        const targetMin = parseFloat(targetEcMinInput.value) || 1.0;
        const targetMax = parseFloat(targetEcMaxInput.value) || 2.0;
        const targetEcAvg = (targetMin + targetMax) / 2;
        const baseEc = parseFloat(baseEcInput.value) || 0.0;
        const ppmScale = parseInt(ppmScaleSelect.value) || 500;
        const formula = formulaTypeSelect.value;
        const strengthMultiplier = parseFloat(dilutionRatioInput.value) || 1.0;

        // Calculate required EC above base water
        let neededEc = Math.max(0.1, targetEcAvg - baseEc);
        neededEc *= strengthMultiplier;

        // Component breakdown depending on formula
        let components = [];
        let calculatedAddedEc = 0;

        if (formula === 'general_hydroponics') {
            // FloraSeries: Micro, Gro, Bloom (approx 1ml/gal per 0.35 EC total split)
            // Ratio approx 1:1:1 for growth, 1:2:3 for bloom
            const mlPerGalMicro = (neededEc / 0.8) * 1.5;
            const mlPerGalGro = (neededEc / 0.8) * 1.0;
            const mlPerGalBloom = (neededEc / 0.8) * 2.0;

            components.push({
                name: 'FloraMicro', role: 'Nitrogen, Calcium, Micronutrients', rate: `${mlPerGalMicro.toFixed(1)} ml/gal`, total: `${(mlPerGalMicro * volumeGallons).toFixed(1)} ml`
            });
            components.push({
                name: 'FloraGro', role: 'Structural & Foliage Growth', rate: `${mlPerGalGro.toFixed(1)} ml/gal`, total: `${(mlPerGalGro * volumeGallons).toFixed(1)} ml`
            });
            components.push({
                name: 'FloraBloom', role: 'Phosphorus, Potassium for Blooming', rate: `${mlPerGalBloom.toFixed(1)} ml/gal`, total: `${(mlPerGalBloom * volumeGallons).toFixed(1)} ml`
            });
            calculatedAddedEc = neededEc;
        } else if (formula === 'masterblend') {
            // Masterblend dry salts (grams per gallon)
            const gPerGalMasterblend = neededEc * 1.2;
            const gPerGalEpsom = neededEc * 0.6;
            const gPerGalCalcinit = neededEc * 1.0;

            components.push({
                name: 'Masterblend 4-18-38 (Dry)', role: 'Primary Macro & Micro Blend', rate: `${gPerGalMasterblend.toFixed(1)} g/gal`, total: `${(gPerGalMasterblend * volumeGallons).toFixed(1)} g`
            });
            components.push({
                name: 'Epsom Salt (Magnesium Sulfate)', role: 'Magnesium & Sulfur Supplement', rate: `${gPerGalEpsom.toFixed(1)} g/gal`, total: `${(gPerGalEpsom * volumeGallons).toFixed(1)} g`
            });
            components.push({
                name: 'Calcium Nitrate (Calcinit)', role: 'Calcium & Secondary Nitrogen', rate: `${gPerGalCalcinit.toFixed(1)} g/gal`, total: `${(gPerGalCalcinit * volumeGallons).toFixed(1)} g`
            });
            calculatedAddedEc = neededEc;
        } else if (formula === 'canna') {
            const mlPerGalVega = neededEc * 3.5;
            const mlPerGalFlores = neededEc * 4.0;
            components.push({
                name: 'Canna Aqua Vega / Flores A', role: 'Base Part A (Nitrogen/Calcium)', rate: `${mlPerGalVega.toFixed(1)} ml/gal`, total: `${(mlPerGalVega * volumeGallons).toFixed(1)} ml`
            });
            components.push({
                name: 'Canna Aqua Vega / Flores B', role: 'Base Part B (PK/Magnesium)', rate: `${mlPerGalFlores.toFixed(1)} ml/gal`, total: `${(mlPerGalFlores * volumeGallons).toFixed(1)} ml`
            });
            calculatedAddedEc = neededEc;
        } else if (formula === 'advanced') {
            const mlPerGalMicro = neededEc * 2.0;
            const mlPerGalGrow = neededEc * 2.0;
            const mlPerGalBloom = neededEc * 2.0;
            components.push({
                name: 'Sensi Grow/Bloom Part A', role: 'pH Perfect Base A', rate: `${mlPerGalMicro.toFixed(1)} ml/gal`, total: `${(mlPerGalMicro * volumeGallons).toFixed(1)} ml`
            });
            components.push({
                name: 'Sensi Grow/Bloom Part B', role: 'pH Perfect Base B', rate: `${mlPerGalGrow.toFixed(1)} ml/gal`, total: `${(mlPerGalGrow * volumeGallons).toFixed(1)} ml`
            });
            calculatedAddedEc = neededEc;
        }

        // Additives
        let additiveEc = 0;
        if (addCalMagCheckbox.checked) {
            const mlCalMag = 2.5 * volumeGallons;
            components.push({
                name: 'Cal-Mag Supplement', role: 'Prevent Calcium/Magnesium Deficiency', rate: '2.5 ml/gal', total: `${mlCalMag.toFixed(1)} ml`
            });
            additiveEc += 0.3;
        }
        if (addSilicaCheckbox.checked) {
            const mlSilica = 1.0 * volumeGallons;
            components.push({
                name: 'Liquid Potassium Silicate', role: 'Cell Wall Strength & pH Up', rate: '1.0 ml/gal', total: `${mlSilica.toFixed(1)} ml`
            });
            additiveEc += 0.1;
        }
        if (addRootInoculantCheckbox.checked) {
            const gRoot = 0.5 * volumeGallons;
            components.push({
                name: 'Beneficial Bacterial Inoculant', role: 'Root Zone Protection & Bio-films', rate: '0.5 g/gal', total: `${gRoot.toFixed(1)} g`
            });
        }
        if (addBloomBoosterCheckbox.checked) {
            const mlBooster = 1.5 * volumeGallons;
            components.push({
                name: 'PK 13/14 Bloom Booster', role: 'Enhanced Flower Density', rate: '1.5 ml/gal', total: `${mlBooster.toFixed(1)} ml`
            });
            additiveEc += 0.2;
        }

        // Total resulting EC
        const finalEc = Math.min(5.0, baseEc + calculatedAddedEc + additiveEc);
        const finalPpm = Math.round(finalEc * ppmScale);

        // Render metrics
        resEcEl.textContent = finalEc.toFixed(2);
        resPpmEl.textContent = finalPpm;
        resPpmLabelEl.textContent = `PPM (${ppmScale} Scale)`;

        // Range check
        if (finalEc >= targetMin && finalEc <= targetMax) {
            resMatchEl.textContent = 'Optimal';
            resMatchEl.className = 'metric-value badge-optimal';
            resMatchSubEl.textContent = `Within target range (${targetMin} - ${targetMax} EC)`;
        } else if (finalEc < targetMin) {
            resMatchEl.textContent = 'Below Target';
            resMatchEl.className = 'metric-value badge-warning';
            resMatchSubEl.textContent = `Slightly below target min (${targetMin} EC)`;
        } else {
            resMatchEl.textContent = 'Above Target';
            resMatchEl.className = 'metric-value badge-danger';
            resMatchSubEl.textContent = `Above target max (${targetMax} EC) - Dilute!`;
        }

        // Render table
        dosingTableBody.innerHTML = '';
        components.forEach(comp => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${comp.name}</strong></td>
                <td>${comp.role}</td>
                <td>${comp.rate}</td>
                <td><strong>${comp.total}</strong></td>
            `;
            dosingTableBody.appendChild(tr);
        });
    }

    // Local Storage Recipe Management
    function saveCurrentRecipe() {
        const recipeName = prompt('Enter a name for this nutrient recipe profile (e.g., "Week 4 Tomato Flower"):', 'My Hydro Mix');
        if (!recipeName) return;

        const recipeData = {
            id: Date.now(),
            name: recipeName,
            size: reservoirSizeInput.value,
            unit: volumeUnitSelect.value,
            ec: resEcEl.textContent,
            ppm: resPpmEl.textContent,
            formula: formulaTypeSelect.options[formulaTypeSelect.selectedIndex].text,
            date: new Date().toLocaleDateString()
        };

        let saved = JSON.parse(localStorage.getItem('aurayield_recipes') || '[]');
        saved.push(recipeData);
        localStorage.setItem('aurayield_recipes', JSON.stringify(saved));
        renderSavedRecipes();
    }

    function renderSavedRecipes() {
        let saved = JSON.parse(localStorage.getItem('aurayield_recipes') || '[]');
        if (saved.length === 0) {
            savedRecipesList.innerHTML = '<p class="empty-msg">No saved custom profiles yet. Click \'Save to Local Profiles\' to store your mix.</p>';
            return;
        }

        savedRecipesList.innerHTML = '';
        saved.forEach(rec => {
            const div = document.createElement('div');
            div.className = 'saved-item';
            div.innerHTML = `
                <div class="saved-item-info">
                    <span class="saved-item-title">${rec.name}</span>
                    <span class="saved-item-sub">${rec.size} ${rec.unit} | EC ${rec.ec} (${rec.ppm} PPM) &bull; ${rec.date}</span>
                </div>
                <button class="btn-xs" data-id="${rec.id}">Delete</button>
            `;
            div.querySelector('button').addEventListener('click', () => {
                deleteRecipe(rec.id);
            });
            savedRecipesList.appendChild(div);
        });
    }

    function deleteRecipe(id) {
        let saved = JSON.parse(localStorage.getItem('aurayield_recipes') || '[]');
        saved = saved.filter(r => r.id !== id);
        localStorage.setItem('aurayield_recipes', JSON.stringify(saved));
        renderSavedRecipes();
    }

    // Initial run
    calculateHydroponics();
    renderSavedRecipes();
});
