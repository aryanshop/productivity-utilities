document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements - Navigation
    const navBtns = document.querySelectorAll('.nav-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    // DOM Elements - Brew Calculator
    const brewMethodSelect = document.getElementById('brew-method');
    const calcModeSelect = document.getElementById('calc-mode');
    const inputAmount = document.getElementById('input-amount');
    const labelAmount = document.getElementById('label-amount');
    const ratioSlider = document.getElementById('ratio-slider');
    const ratioVal = document.getElementById('ratio-val');
    const waterTempInput = document.getElementById('water-temp');
    const roastLevelSelect = document.getElementById('roast-level');
    
    const resCoffee = document.getElementById('res-coffee');
    const resWater = document.getElementById('res-water');
    const resTds = document.getElementById('res-tds');
    const resEy = document.getElementById('res-ey');
    const pourScheduleList = document.getElementById('pour-schedule-list');
    const extractionCanvas = document.getElementById('extraction-canvas');
    const btnSaveRecipe = document.getElementById('btn-save-recipe');
    const btnResetBrew = document.getElementById('btn-reset-brew');

    // DOM Elements - Water Profiler
    const waterPreset = document.getElementById('water-preset');
    const targetGh = document.getElementById('target-gh');
    const targetKh = document.getElementById('target-kh');
    const batchVolume = document.getElementById('batch-volume');
    const saltMgso4 = document.getElementById('salt-mgso4');
    const saltNahco3 = document.getElementById('salt-nahco3');
    const saltCacl2 = document.getElementById('salt-cacl2');
    const totalTdsWater = document.getElementById('total-tds-water');
    const mixingSteps = document.getElementById('mixing-steps');

    // DOM Elements - Saved Recipes
    const recipesContainer = document.getElementById('recipes-container');
    const btnClearRecipes = document.getElementById('btn-clear-recipes');

    // Default Presets for ratios
    const methodPresets = {
        v60: { ratio: 16.0, defaultDose: 20 },
        chemex: { ratio: 16.5, defaultDose: 30 },
        aeropress: { ratio: 12.0, defaultDose: 18 },
        frenchpress: { ratio: 15.0, defaultDose: 30 },
        espresso: { ratio: 2.0, defaultDose: 18 },
        coldbrew: { ratio: 8.0, defaultDose: 50 }
    };

    // Tab Navigation Switcher
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            navBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(t => t.classList.remove('active'));
            btn.classList.add('active');
            const targetTab = document.getElementById(`tab-${btn.dataset.tab}`);
            if (targetTab) targetTab.classList.add('active');
            if (btn.dataset.tab === 'recipes') renderRecipes();
        });
    });

    // Brew Method Change
    brewMethodSelect.addEventListener('change', () => {
        const method = methodPresets[brewMethodSelect.value];
        if (method) {
            ratioSlider.value = method.ratio;
            ratioVal.textContent = method.ratio.toFixed(1);
            if (calcModeSelect.value === 'coffee-to-water') {
                inputAmount.value = method.defaultDose;
            }
            calculateBrew();
        }
    });

    // Calculation Mode Change
    calcModeSelect.addEventListener('change', () => {
        if (calcModeSelect.value === 'coffee-to-water') {
            labelAmount.textContent = 'Coffee Dose (g)';
            inputAmount.value = 20;
        } else {
            labelAmount.textContent = 'Target Yield (g)';
            inputAmount.value = 320;
        }
        calculateBrew();
    });

    ratioSlider.addEventListener('input', () => {
        ratioVal.textContent = parseFloat(ratioSlider.value).toFixed(1);
        calculateBrew();
    });

    inputAmount.addEventListener('input', calculateBrew);
    waterTempInput.addEventListener('input', calculateBrew);
    roastLevelSelect.addEventListener('change', calculateBrew);

    // Core Calculation Logic for Brew
    function calculateBrew() {
        const mode = calcModeSelect.value;
        const amount = parseFloat(inputAmount.value) || 0;
        const ratio = parseFloat(ratioSlider.value);
        const method = brewMethodSelect.value;

        let coffee = 0;
        let water = 0;

        if (mode === 'coffee-to-water') {
            coffee = amount;
            water = coffee * ratio;
        } else {
            water = amount;
            coffee = ratio > 0 ? water / ratio : 0;
        }

        // Estimate TDS and Extraction Yield based on ratio and method
        let baseTds = 1.35;
        if (method === 'espresso') baseTds = 9.5;
        else if (method === 'coldbrew') baseTds = 5.2;
        else if (ratio > 17) baseTds = 1.25;
        else if (ratio < 14) baseTds = 1.48;

        let ey = (water * (baseTds / 100) / (coffee || 1)) * 100;
        if (isNaN(ey) || !isFinite(ey)) ey = 0;

        // Update UI metrics
        resCoffee.textContent = coffee.toFixed(1) + ' g';
        resWater.textContent = water.toFixed(1) + ' g';
        resTds.textContent = (method === 'espresso' || method === 'coldbrew') ? baseTds.toFixed(1) + '%' : baseTds.toFixed(2) + '%';
        resEy.textContent = ey.toFixed(1) + '%';

        // Render Pour Schedule
        renderPourSchedule(method, water);
        drawExtractionChart(ey, baseTds);
    }

    // Render Pour Schedules
    function renderPourSchedule(method, totalWater) {
        pourScheduleList.innerHTML = '';
        let pours = [];

        if (method === 'v60' || method === 'chemex') {
            const bloom = Math.min(totalWater * 0.2, 60);
            const p2 = (totalWater - bloom) * 0.5;
            const p3 = totalWater - bloom - p2;
            pours = [
                { time: '0:00', desc: `Bloom: Pour ${bloom.toFixed(0)}g water. Swirl gently.` },
                { time: '0:45', desc: `1st Main Pour: Up to ${(bloom + p2).toFixed(0)}g.` },
                { time: '1:30', desc: `2nd Final Pour: Up to ${totalWater.toFixed(0)}g.` },
                { time: '3:00', desc: `Drawdown complete & swirl.` }
            ];
        } else if (method === 'aeropress') {
            pours = [
                { time: '0:00', desc: `Pour all ${totalWater.toFixed(0)}g water over coffee.` },
                { time: '1:00', desc: `Stir 10 times, attach cap and flip.` },
                { time: '1:15', desc: `Gentle steady plunge for 30s.` }
            ];
        } else if (method === 'frenchpress') {
            pours = [
                { time: '0:00', desc: `Pour all ${totalWater.toFixed(0)}g water. Do not plunge.` },
                { time: '4:00', desc: `Break crust, skim foam, insert plunger down to surface.` },
                { time: '5:00', desc: `Press gently and serve immediately.` }
            ];
        } else if (method === 'espresso') {
            pours = [
                { time: '0:00', desc: `Start shot. Pre-infusion 5s.` },
                { time: '0:28', desc: `Target yield ${totalWater.toFixed(1)}g reached.` }
            ];
        } else {
            pours = [
                { time: '0:00', desc: `Stir coffee and ${totalWater.toFixed(0)}g cold water thoroughly.` },
                { time: '12:00', desc: `Strain through paper filter or fine mesh.` }
            ];
        }

        pours.forEach(p => {
            const li = document.createElement('li');
            li.className = 'schedule-item';
            li.innerHTML = `<span class="schedule-time">${p.time}</span><span>${p.desc}</span>`;
            pourScheduleList.appendChild(li);
        });
    }

    // Draw HTML5 Canvas Extraction Chart
    function drawExtractionChart(ey, tds) {
        if (!extractionCanvas) return;
        const ctx = extractionCanvas.getContext('2d');
        const w = extractionCanvas.width;
        const h = extractionCanvas.height;

        ctx.clearRect(0, 0, w, h);

        // Draw Background Zones
        // Under-extracted (< 18%)
        ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
        ctx.fillRect(0, 0, w * 0.45, h);

        // Sweet Spot (18% - 22%)
        ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.fillRect(w * 0.45, 0, w * 0.35, h);

        // Over-extracted (> 22%)
        ctx.fillStyle = 'rgba(239, 68, 68, 0.1)';
        ctx.fillRect(w * 0.8, 0, w * 0.2, h);

        // Grid lines
        ctx.strokeStyle = '#26303f';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, h * 0.5);
        ctx.lineTo(w, h * 0.5);
        ctx.stroke();

        // Plot current EY point
        // Map EY from 10% to 30% across canvas width
        let xPos = ((ey - 10) / 20) * w;
        xPos = Math.max(10, Math.min(w - 10, xPos));

        // Map TDS from 0.5% to 3.0% across canvas height
        let yPos = h - ((tds - 0.5) / 2.5) * h;
        yPos = Math.max(10, Math.min(h - 10, yPos));

        // Draw target point
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(xPos, yPos, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Text label
        ctx.fillStyle = '#f0f4f8';
        ctx.font = '11px sans-serif';
        ctx.fillText(`EY: ${ey.toFixed(1)}%`, xPos + 12, yPos - 5);
    }

    // Water Chemistry Calculation
    waterPreset.addEventListener('change', () => {
        const val = waterPreset.value;
        if (val === 'socratic') {
            targetGh.value = 50;
            targetKh.value = 40;
        } else if (val === 'sweet') {
            targetGh.value = 70;
            targetKh.value = 30;
        } else if (val === 'bright') {
            targetGh.value = 40;
            targetKh.value = 15;
        }
        calculateWater();
    });

    targetGh.addEventListener('input', () => { waterPreset.value = 'custom'; calculateWater(); });
    targetKh.addEventListener('input', () => { waterPreset.value = 'custom'; calculateWater(); });
    batchVolume.addEventListener('input', calculateWater);

    function calculateWater() {
        const gh = parseFloat(targetGh.value) || 0;
        const kh = parseFloat(targetKh.value) || 0;
        const vol = parseFloat(batchVolume.value) || 1.0;

        // Conversion formulas for minerals per liter
        // 1 ppm CaCO3 equivalent GH from MgSO4.7H2O is approx 0.00986 g/L
        // 1 ppm CaCO3 equivalent KH from NaHCO3 is approx 0.00168 g/L
        const mgso4 = gh * 0.00986 * vol;
        const nahco3 = kh * 0.00168 * vol;
        const cacl2 = 0.0;

        const totalTds = gh + kh + 15; // baseline estimate

        saltMgso4.textContent = mgso4.toFixed(2) + ' g';
        saltNahco3.textContent = nahco3.toFixed(2) + ' g';
        saltCacl2.textContent = cacl2.toFixed(2) + ' g';
        totalTdsWater.textContent = totalTds.toFixed(0) + ' ppm';

        mixingSteps.innerHTML = `
            <li>Measure ${vol.toFixed(2)} Liters of distilled or RO water.</li>
            <li>Weigh out <strong>${mgso4.toFixed(2)}g</strong> of Magnesium Sulfate (Epsom Salt).</li>
            <li>Weigh out <strong>${nahco3.toFixed(2)}g</strong> of Sodium Bicarbonate (Baking Soda).</li>
            <li>Stir until completely dissolved. Ready for extraction!</li>
        `;
    }

    // Recipe Saving (LocalStorage)
    btnSaveRecipe.addEventListener('click', () => {
        const recipe = {
            id: Date.now(),
            method: brewMethodSelect.options[brewMethodSelect.selectedIndex].text,
            coffee: resCoffee.textContent,
            water: resWater.textContent,
            ratio: ratioSlider.value,
            temp: waterTempInput.value,
            roast: roastLevelSelect.options[roastLevelSelect.selectedIndex].text,
            date: new Date().toLocaleDateString()
        };

        let recipes = JSON.parse(localStorage.getItem('aurabrew_recipes') || '[]');
        recipes.unshift(recipe);
        localStorage.setItem('aurabrew_recipes', JSON.stringify(recipes));
        alert('Recipe successfully saved to your library!');
    });

    function renderRecipes() {
        const recipes = JSON.parse(localStorage.getItem('aurabrew_recipes') || '[]');
        recipesContainer.innerHTML = '';

        if (recipes.length === 0) {
            recipesContainer.innerHTML = `<div class="empty-state">No saved recipes yet. Configure a brew and click 'Save Recipe'!</div>`;
            return;
        }

5        recipes.forEach(r => {
            const card = document.createElement('div');
            card.className = 'recipe-card';
            card.innerHTML = `
                <h4>${r.method}</h4>
                <div class="recipe-meta">
                    <span><strong>Coffee:</strong> ${r.coffee} | <strong>Water:</strong> ${r.water}</span>
                    <span><strong>Ratio:</strong> 1:${r.ratio} | <strong>Temp:</strong> ${r.temp}°C</span>
                    <span><strong>Roast:</strong> ${r.roast}</span>
                    <span style="font-size: 0.7rem; color: var(--text-muted); margin-top: 4px;">Saved on ${r.date}</span>
                </div>
                <div class="recipe-actions">
                    <button class="btn-sm danger" onclick="deleteRecipe(${r.id})">Delete</button>
                </div>
            `;
            recipesContainer.appendChild(card);
        });
    }

    window.deleteRecipe = function(id) {
        let recipes = JSON.parse(localStorage.getItem('aurabrew_recipes') || '[]');
        recipes = recipes.filter(r => r.id !== id);
        localStorage.setItem('aurabrew_recipes', JSON.stringify(recipes));
        renderRecipes();
    };

    btnClearRecipes.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all saved recipes?')) {
            localStorage.removeItem('aurabrew_recipes');
            renderRecipes();
        }
    });

    btnResetBrew.addEventListener('click', () => {
        brewMethodSelect.value = 'v60';
        calcModeSelect.value = 'coffee-to-water';
        inputAmount.value = 20;
        labelAmount.textContent = 'Coffee Dose (g)';
        ratioSlider.value = 16;
        ratioVal.textContent = '16.0';
        waterTempInput.value = 93;
        roastLevelSelect.value = 'medium';
        calculateBrew();
    });

    // Initial calculations on load
    calculateBrew();
    calculateWater();
});
