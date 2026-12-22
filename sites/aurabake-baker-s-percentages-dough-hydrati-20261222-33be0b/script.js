document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const recipeNameInput = document.getElementById('recipeName');
    const calcModeSelect = document.getElementById('calcMode');
    const baseAmountInput = document.getElementById('baseAmount');
    const targetHydrationInput = document.getElementById('targetHydration');
    const levainPercentInput = document.getElementById('levainPercent');
    const levainHydrationInput = document.getElementById('levainHydration');
    const saltPercentInput = document.getElementById('saltPercent');
    const sugarPercentInput = document.getElementById('sugarPercent');
    const fatPercentInput = document.getElementById('fatPercent');
    
    const targetFDTInput = document.getElementById('targetFDT');
    const roomTempInput = document.getElementById('roomTemp');
    const flourTempInput = document.getElementById('flourTemp');
    const frictionFactorInput = document.getElementById('frictionFactor');
    const waterTempResult = document.getElementById('waterTempResult');

    const loafCountInput = document.getElementById('loafCount');
    const scalingResult = document.getElementById('scalingResult');

    const formulaTableBody = document.getElementById('formulaTableBody');
    const totalPercentCell = document.getElementById('totalPercentCell');
    const totalWeightCell = document.getElementById('totalWeightCell');

    const saveRecipeBtn = document.getElementById('saveRecipeBtn');
    const exportJsonBtn = document.getElementById('exportJsonBtn');
    const resetBtn = document.getElementById('resetBtn');
    const recipeList = document.getElementById('recipeList');

    // State
    let savedRecipes = JSON.parse(localStorage.getItem('aurabake_recipes')) || [];

    function calculateFormula() {
        const calcMode = calcModeSelect.value;
        const baseVal = parseFloat(baseAmountInput.value) || 0;
        const targetHydration = parseFloat(targetHydrationInput.value) || 0;
        const levainPct = parseFloat(levainPercentInput.value) || 0;
        const levainHyd = parseFloat(levainHydrationInput.value) || 100;
        const saltPct = parseFloat(saltPercentInput.value) || 0;
        const sugarPct = parseFloat(sugarPercentInput.value) || 0;
        const fatPct = parseFloat(fatPercentInput.value) || 0;
        const loafCount = parseInt(loafCountInput.value) || 1;

        // Adjust label for base amount
        const baseAmountLabel = baseAmountInput.previousElementSibling;
        if (calcMode === 'flour') {
            baseAmountLabel.textContent = 'Total Flour Weight (g)';
        } else {
            baseAmountLabel.textContent = 'Total Dough Weight (g)';
        }

        // Calculation logic
        let totalFlour = 0;
        let flourFromLevain = 0;
        let waterFromLevain = 0;
        let totalLevain = 0;

        if (levainPct > 0) {
            totalLevain = baseVal * (levainPct / 100); // if base is flour
            // In standard baker's math, levain is a % of total flour. 
            // Let's refine: Levain consists of flour and water based on levainHydration.
            // flour_in_levain = levain_weight / (1 + hydration/100)
            // water_in_levain = levain_weight - flour_in_levain
        }

        // Let's establish precise flour and water weights:
        // If calcMode === 'flour': baseVal = total flour added as dry flour (excluding levain flour or including?)
        // Convention: Total Flour = Dry Flour + Flour in Levain. Or Total Flour = Flour bill.
        // Let's use: Total Flour (100%) = Dry Flour + Levain Flour.
        // Let F_total = total flour weight. 
        // If calcMode === 'flour', let's treat baseVal as Total Flour (100%).
        
        let F_total = calcMode === 'flour' ? baseVal : 0;
        
        // If calcMode === 'dough', we calculate backwards from total dough weight.
        // Total Dough = Flour + Water + Levain + Salt + Sugar + Fat
        // Let's do forward calculation assuming baseVal is Total Flour (100%):
        if (calcMode === 'dough') {
            // Estimate total flour from total dough target
            const sumPcts = 100 + targetHydration + levainPct + saltPct + sugarPct + fatPct;
            F_total = (baseVal / sumPcts) * 100;
        }

        const levainWeight = F_total * (levainPct / 100);
        const levainFlour = levainHyd > 0 ? levainWeight / (1 + (levainHyd / 100)) : 0;
        const levainWater = levainWeight - levainFlour;

        const dryFlour = Math.max(0, F_total - levainFlour);
        const totalWaterNeeded = F_total * (targetHydration / 100);
        const addedWater = Math.max(0, totalWaterNeeded - levainWater);

        const saltWeight = F_total * (saltPct / 100);
        const sugarWeight = F_total * (sugarPct / 100);
        const fatWeight = F_total * (fatPct / 100);

        const totalDoughWeight = dryFlour + levainWeight + addedWater + saltWeight + sugarWeight + fatWeight;

        // Render table rows
        formulaTableBody.innerHTML = '';

        const ingredients = [
            { name: 'Total Flour (Combined)', pct: 100, weight: F_total, note: 'Base 100%' },
            { name: '— Dry Flour', pct: ((dryFlour / F_total) * 100).toFixed(1), weight: dryFlour, note: 'Main flour input' },
            { name: '— Levain (Pre-ferment)', pct: levainPct.toFixed(1), weight: levainWeight, note: `${levainHyd}% hydration` },
            { name: 'Total Water (Combined)', pct: targetHydration.toFixed(1), weight: totalWaterNeeded, note: 'Target hydration' },
            { name: '— Added Water', pct: ((addedWater / F_total) * 100).toFixed(1), weight: addedWater, note: 'Water to mix in' },
            { name: 'Salt', pct: saltPct.toFixed(1), weight: saltWeight, note: 'Baking salt' }
        ];

        if (sugarPct > 0) {
            ingredients.push({ name: 'Sugar / Honey', pct: sugarPct.toFixed(1), weight: sugarWeight, note: 'Sweetener/Enrichment' });
        }
        if (fatPct > 0) {
            ingredients.push({ name: 'Fat / Butter / Oil', pct: fatPct.toFixed(1), weight: fatWeight, note: 'Enrichment' });
        }

        ingredients.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${item.name}</td>
                <td>${item.pct}%</td>
                <td>${item.weight.toFixed(1)} g</td>
                <td>${item.note}</td>
            `;
            formulaTableBody.appendChild(tr);
        });

        totalPercentCell.textContent = (100 + targetHydration + levainPct + saltPct + sugarPct + fatPct).toFixed(1) + '%';
        totalWeightCell.textContent = totalDoughWeight.toFixed(1) + ' g';

        // Scaling per piece
        const pieceWeight = totalDoughWeight / loafCount;
        scalingResult.querySelector('strong').textContent = `${pieceWeight.toFixed(1)} g (${loafCount} pieces)`;

        // Water Temperature Calculation (FDT)
        // Formula: Water Temp = (Target FDT * 3) - (Room Temp + Flour Temp + Friction Factor)
        const targetFDT = parseFloat(targetFDTInput.value) || 24;
        const roomTemp = parseFloat(roomTempInput.value) || 22;
        const flourTemp = parseFloat(flourTempInput.value) || 21;
        const friction = parseFloat(frictionFactorInput.value) || 3;

        const computedWaterTemp = (targetFDT * 3) - (roomTemp + flourTemp + friction);
        waterTempResult.querySelector('strong').textContent = `${computedWaterTemp.toFixed(1)} °C`;
    }

    // Event Listeners for live recalculation
    const allInputs = document.querySelectorAll('input, select');
    allInputs.forEach(input => {
        if (input !== recipeNameInput) {
            input.addEventListener('input', calculateFormula);
            input.addEventListener('change', calculateFormula);
        }
    });

    calcModeSelect.addEventListener('change', () => {
        calculateFormula();
    });

    // Save Recipe to LocalStorage
    saveRecipeBtn.addEventListener('click', () => {
        const name = recipeNameInput.value.trim() || 'Untitled Recipe';
        const recipeData = {
            id: Date.now(),
            name,
            calcMode: calcModeSelect.value,
            baseAmount: baseAmountInput.value,
            targetHydration: targetHydrationInput.value,
            levainPercent: levainPercentInput.value,
            levainHydration: levainHydrationInput.value,
            saltPercent: saltPercentInput.value,
            sugarPercent: sugarPercentInput.value,
            fatPercent: fatPercentInput.value,
            loafCount: loafCountInput.value,
            targetFDT: targetFDTInput.value,
            roomTemp: roomTempInput.value,
            flourTemp: flourTempInput.value,
            frictionFactor: frictionFactorInput.value,
            createdAt: new Date().toLocaleDateString()
        };

        savedRecipes.unshift(recipeData);
        if (savedRecipes.max > 20) savedRecipes.pop();
        localStorage.setItem('aurabake_recipes', JSON.stringify(savedRecipes));
        renderRecipeList();
    });

    // Export JSON
    exportJsonBtn.addEventListener('click', () => {
        const recipeData = {
            name: recipeNameInput.value,
            targetHydration: targetHydrationInput.value,
            ingredients: {
                baseAmount: baseAmountInput.value,
                levainPercent: levainPercentInput.value,
                saltPercent: saltPercentInput.value
            }
        };
        const dataStr = "data:text/json;charset=utf-8,"+ encodeURIComponent(JSON.stringify(recipeData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `${recipeNameInput.value.toLowerCase().replace(/\s+/g, '-')}-formula.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    // Reset
    resetBtn.addEventListener('click', () => {
        recipeNameInput.value = 'Basic White Loaf';
        calcModeSelect.value = 'flour';
        baseAmountInput.value = '1000';
        targetHydrationInput.value = '70';
        levainPercentInput.value = '0';
        levainHydrationInput.value = '100';
        saltPercentInput.value = '2.0';
        sugarPercentInput.value = '0';
        fatPercentInput.value = '0';
        loafCountInput.value = '2';
        calculateFormula();
    });

    function renderRecipeList() {
        recipeList.innerHTML = '';
        if (savedRecipes.length === 0) {
            recipeList.innerHTML = '<li class="empty-notice">No saved recipes yet. Configure and save your formulas!</li>';
            return;
        }

        savedRecipes.forEach((recipe) => {
            const li = document.createElement('li');
            li.className = 'recipe-item';
            li.innerHTML = `
                <div class="recipe-info">
                    <h4>${escapeHtml(recipe.name)}</h4>
                    <p>Hydration: ${recipe.targetHydration}% &bull; Saved: ${recipe.createdAt}</p>
                </div>
                <div class="recipe-actions">
                    <button class="load-recipe-btn" data-id="${recipe.id}">Load</button>
                    <button class="delete-recipe-btn" data-id="${recipe.id}">Delete</button>
                </div>
            `;
            recipeList.appendChild(li);
        });

        // Attach handlers
        recipeList.querySelectorAll('.load-recipe-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = Number(e.target.getAttribute('data-id'));
                const found = savedRecipes.find(r => r.id === id);
                if (found) {
                    recipeNameInput.value = found.name;
                    calcModeSelect.value = found.calcMode || 'flour';
                    baseAmountInput.value = found.baseAmount;
                    targetHydrationInput.value = found.targetHydration;
                    levainPercentInput.value = found.levainPercent;
                    levainHydrationInput.value = found.levainHydration;
                    saltPercentInput.value = found.saltPercent;
                    sugarPercentInput.value = found.sugarPercent || 0;
                    fatPercentInput.value = found.fatPercent || 0;
                    loafCountInput.value = found.loafCount || 1;
                    if (found.targetFDT) targetFDTInput.value = found.targetFDT;
                    if (found.roomTemp) roomTempInput.value = found.roomTemp;
                    if (found.flourTemp) flourTempInput.value = found.flourTemp;
                    if (found.frictionFactor) frictionFactorInput.value = found.frictionFactor;
                    calculateFormula();
                }
            });
        });

        recipeList.querySelectorAll('.delete-recipe-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = Number(e.target.getAttribute('data-id'));
                savedRecipes = savedRecipes.filter(r => r.id !== id);
                localStorage.setItem('aurabake_recipes', JSON.stringify(savedRecipes));
                renderRecipeList();
            });
        });
    }

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    // Initial run
    calculateFormula();
    renderRecipeList();
});
