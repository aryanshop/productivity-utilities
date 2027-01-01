document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const recipeNameInput = document.getElementById('recipeName');
  const unitSystemSelect = document.getElementById('unitSystem');
  const targetFlourInput = document.getElementById('targetFlour');
  const hydrationInput = document.getElementById('hydration');
  const levainPctInput = document.getElementById('levainPct');
  const saltPctInput = document.getElementById('saltPct');
  const oilPctInput = document.getElementById('oilPct');
  const sugarPctInput = document.getElementById('sugarPct');

  const toggleAdvancedBtn = document.getElementById('toggleAdvanced');
  const advancedSection = document.getElementById('advancedSection');
  const levainHydrationInput = document.getElementById('levainHydration');
  const targetDoughTempInput = document.getElementById('targetDoughTemp');
  const roomTempInput = document.getElementById('roomTemp');
  const flourTempInput = document.getElementById('flourTemp');

  const saveFormulaBtn = document.getElementById('saveFormulaBtn');
  const resetBtn = document.getElementById('resetBtn');
  const savedFormulasList = document.getElementById('savedFormulasList');

  const displayRecipeTitle = document.getElementById('displayRecipeTitle');
  const summaryTag = document.getElementById('summaryTag');
  const effectiveHydration = document.getElementById('effectiveHydration');
  const targetWaterTemp = document.getElementById('targetWaterTemp');
  const tempAdvice = document.getElementById('tempAdvice');
  const ingredientTableBody = document.getElementById('ingredientTableBody');
  const visualBar = document.getElementById('visualBar');
  const compositionLegend = document.getElementById('compositionLegend');
  const unitLabels = document.querySelectorAll('.unit-label');

  // Toggle Advanced Section
  toggleAdvancedBtn.addEventListener('click', () => {
    advancedSection.classList.toggle('hidden');
    toggleAdvancedBtn.textContent = advancedSection.classList.contains('hidden') 
      ? '⚙️ Advanced Levain & Temperature Tuning'
      : '⚙️ Hide Advanced Settings';
  });

  // Main Calculation Engine
  function calculateBakingFormula() {
    const recipeName = recipeNameInput.value || 'Custom Loaf';
    const unit = unitSystemSelect.value;
    const totalFlour = parseFloat(targetFlourInput.value) || 0;
    const targetHydration = parseFloat(hydrationInput.value) || 0;
    const levainPct = parseFloat(levainPctInput.value) || 0;
    const saltPct = parseFloat(saltPctInput.value) || 0;
    const oilPct = parseFloat(oilPctInput.value) || 0;
    const sugarPct = parseFloat(sugarPctInput.value) || 0;

    const levainHydration = parseFloat(levainHydrationInput.value) || 100;
    const targetDoughTemp = parseFloat(targetDoughTempInput.value) || 78;
    const roomTemp = parseFloat(roomTempInput.value) || 72;
    const flourTemp = parseFloat(flourTempInput.value) || 70;

    // Update unit labels
    unitLabels.forEach(el => el.textContent = unit === 'metric' ? 'g' : 'oz');

    // Convert oz to multiplier if imperial for base calculations (internal calc in grams/units)
    const multiplier = unit === 'imperial' ? 28.3495 : 1;

    // Baker's math calculation breakdown
    // Total Flour = 100%
    // Levain consists of flour and water based on levainHydration
    const levainTotal = totalFlour * (levainPct / 100);
    const levainFlour = levainTotal / (1 + levainHydration / 100);
    const levainWater = levainTotal - levainFlour;

    const addedFlour = totalFlour - levainFlour;
    const totalWaterNeeded = totalFlour * (targetHydration / 100);
    const addedWater = totalWaterNeeded - levainWater;

    const saltWeight = totalFlour * (saltPct / 100);
    const oilWeight = totalFlour * (oilPct / 100);
    const sugarWeight = totalFlour * (sugarPct / 100);

    const totalDoughWeight = totalFlour + totalWaterNeeded + saltWeight + oilWeight + sugarWeight;

    // Update Header Summaries
    displayRecipeTitle.textContent = recipeName;
    const displayTotalWeight = unit === 'imperial' ? (totalDoughWeight / 28.3495).toFixed(1) : totalDoughWeight.toFixed(0);
    summaryTag.textContent = `Total Dough Weight: ${displayTotalWeight}${unit === 'metric' ? 'g' : 'oz'}`;
    effectiveHydration.textContent = targetHydration.toFixed(1) + '%';

    // Friction factor water temperature calculation (Standard Baker's Formula)
    // Water Temp = (Target Temp * 3) - (Room Temp + Flour Temp + Friction Factor(~24°F for hand knead / 28°F for machine))
    const frictionFactor = 24;
    const calculatedWaterTemp = (targetDoughTemp * 3) - (roomTemp + flourTemp + frictionFactor);
    targetWaterTemp.textContent = calculatedWaterTemp.toFixed(1) + '°F';
    tempAdvice.textContent = `Calculated with 24°F friction factor. Room: ${roomTemp}°F, Flour: ${flourTemp}°F.`;

    // Ingredients array for rendering table & chart
    const ingredients = [
      { name: 'Total Flour Base', pct: 100, weight: totalFlour, color: '#d99b26' },
      { name: '↳ Added Flour', pct: (addedFlour / totalFlour) * 100, weight: addedFlour, color: '#e6b95c' },
      { name: 'Levain (Preferment)', pct: levainPct, weight: levainTotal, color: '#c2692c' },
      { name: 'Total Water', pct: targetHydration, weight: totalWaterNeeded, color: '#3498db' },
      { name: '↳ Added Water', pct: (addedWater / totalFlour) * 100, weight: addedWater, color: '#5dade2' },
      { name: 'Salt', pct: saltPct, weight: saltWeight, color: '#7f8c8d' }
    ];

    if (oilPct > 0) {
      ingredients.push({ name: 'Oil / Fat', pct: oilPct, weight: oilWeight, color: '#e74c3c' });
    }
    if (sugarPct > 0) {
      ingredients.push({ name: 'Sugar / Honey', pct: sugarPct, weight: sugarWeight, color: '#9b59b6' });
    }

    // Render Table
    ingredientTableBody.innerHTML = '';
    ingredients.forEach(ing => {
      const displayWeight = unit === 'imperial' ? (ing.weight / 28.3495).toFixed(2) : ing.weight.toFixed(1);
      const proportion = ((ing.weight / totalDoughWeight) * 100).toFixed(1);

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${ing.name}</strong></td>
        <td>${ing.pct.toFixed(1)}%</td>
        <td>${displayWeight} ${unit === 'metric' ? 'g' : 'oz'}</td>
        <td>${proportion}%</td>
      `;
      ingredientTableBody.appendChild(tr);
    });

    // Render Visual Composition Bar & Legend
    visualBar.innerHTML = '';
    compositionLegend.innerHTML = '';

    // Filter main categories for visual bar (Flour, Water, Levain, Salt, Extras)
    const chartItems = [
      { name: 'Flour', weight: totalFlour, color: '#d99b26' },
      { name: 'Water', weight: totalWaterNeeded, color: '#3498db' },
      { name: 'Levain', weight: levainTotal, color: '#c2692c' },
      { name: 'Salt', weight: saltWeight, color: '#7f8c8d' }
    ];
    if (oilWeight > 0) chartItems.push({ name: 'Fat', weight: oilWeight, color: '#e74c3c' });
    if (sugarWeight > 0) chartItems.push({ name: 'Sugar', weight: sugarWeight, color: '#9b59b6' });

    chartItems.forEach(item => {
      const share = (item.weight / totalDoughWeight) * 100;
      if (share <= 0) return;

      const seg = document.createElement('div');
      seg.className = 'visual-segment';
      seg.style.width = share + '%';
      seg.style.backgroundColor = item.color;
      seg.title = `${item.name}: ${share.toFixed(1)}%`;
      visualBar.appendChild(seg);

      const legendItem = document.createElement('div');
      legendItem.className = 'legend-item';
      legendItem.innerHTML = `
        <span class="legend-dot" style="background: ${item.color}"></span>
        <span>${item.name} (${share.toFixed(1)}%)</span>
      `;
      compositionLegend.appendChild(legendItem);
    });
  }

  // Local Storage Saved Formulas Management
  function getSavedFormulas() {
    try {
      return JSON.parse(localStorage.getItem('aurabake_formulas')) || [];
    } catch (e) {
      return [];
    }
  }

  function saveCurrentFormula() {
    const formulas = getSavedFormulas();
    const newFormula = {
      id: Date.now(),
      name: recipeNameInput.value || 'Untitled Loaf',
      unit: unitSystemSelect.value,
      flour: targetFlourInput.value,
      hydration: hydrationInput.value,
      levain: levainPctInput.value,
      salt: saltPctInput.value,
      oil: oilPctInput.value,
      sugar: sugarPctInput.value
    };
    formulas.unshift(newFormula);
    try {
      localStorage.setItem('aurabake_formulas', JSON.stringify(formulas));
      renderSavedFormulas();
    } catch (e) {
      alert('Unable to save formula to local storage.');
    }
  }

  function deleteFormula(id) {
    let formulas = getSavedFormulas();
    formulas = formulas.filter(f => f.id !== id);
    localStorage.setItem('aurabake_formulas', JSON.stringify(formulas));
    renderSavedFormulas();
  }

  function loadFormula(formula) {
    recipeNameInput.value = formula.name;
    unitSystemSelect.value = formula.unit;
    targetFlourInput.value = formula.flour;
    hydrationInput.value = formula.hydration;
    levainPctInput.value = formula.levain;
    saltPctInput.value = formula.salt;
    oilPctInput.value = formula.oil;
    sugarPctInput.value = formula.sugar;
    calculateBakingFormula();
  }

  function renderSavedFormulas() {
    const formulas = getSavedFormulas();
    savedFormulasList.innerHTML = '';
    if (formulas.length === 0) {
      savedFormulasList.innerHTML = '<p class="empty-notice">No saved formulas yet.</p>';
      return;
    }

    formulas.forEach(f => {
      const item = document.createElement('div');
      item.className = 'saved-item';
      item.innerHTML = `
        <div class="saved-info">
          <strong>${f.name}</strong>
          <span>${f.hydration}% Hydration &bull; ${f.flour}${f.unit === 'metric' ? 'g' : 'oz'} Flour</span>
        </div>
        <div class="saved-actions">
          <button class="btn-xs load-btn">Load</button>
          <button class="btn-xs btn-danger delete-btn">Delete</button>
        </div>
      `;

      item.querySelector('.load-btn').addEventListener('click', () => loadFormula(f));
      item.querySelector('.delete-btn').addEventListener('click', () => deleteFormula(f.id));
      savedFormulasList.appendChild(item);
    });
  }

  // Event Listeners for Live Calculation
  const inputs = document.querySelectorAll('input, select');
  inputs.forEach(input => {
    input.addEventListener('input', calculateBakingFormula);
    input.addEventListener('change', calculateBakingFormula);
  });

  saveFormulaBtn.addEventListener('click', saveCurrentFormula);
  
  resetBtn.addEventListener('click', () => {
    recipeNameInput.value = 'Artisan Country Sourdough';
    unitSystemSelect.value = 'metric';
    targetFlourInput.value = '1000';
    hydrationInput.value = '75';
    levainPctInput.value = '20';
    saltPctInput.value = '2.0';
    oilPctInput.value = '0';
    sugarPctInput.value = '0';
    levainHydrationInput.value = '100';
    targetDoughTempInput.value = '78';
    roomTempInput.value = '72';
    flourTempInput.value = '70';
    calculateBakingFormula();
  });

  // Initial Render
  renderSavedFormulas();
  calculateBakingFormula();
});
