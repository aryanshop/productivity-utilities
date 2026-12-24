document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const calcMethod = document.getElementById('calcMethod');
  const methodDesc = document.getElementById('methodDesc');
  const vegWeightInput = document.getElementById('vegWeight');
  const waterWeightInput = document.getElementById('waterWeight');
  const waterWeightGroup = document.getElementById('waterWeightGroup');
  const vegUnitLabel = document.getElementById('vegUnitLabel');
  const waterUnitLabel = document.getElementById('waterUnitLabel');
  const salinityTarget = document.getElementById('salinityTarget');
  const salinityValDisplay = document.getElementById('salinityValDisplay');
  const saltType = document.getElementById('saltType');
  const fermentStyle = document.getElementById('fermentStyle');
  
  const resSaltGrams = document.getElementById('resSaltGrams');
  const resSaltVolume = document.getElementById('resSaltVolume');
  const resTotalMass = document.getElementById('resTotalMass');
  const resTotalVolume = document.getElementById('resTotalVolume');
  const resActualSalinity = document.getElementById('resActualSalinity');
  const resSafetyStatus = document.getElementById('resSafetyStatus');
  const resRatio = document.getElementById('resRatio');
  const resJarSize = document.getElementById('resJarSize');
  const resSafetyNote = document.getElementById('resSafetyNote');
  
  const ratioBarVeg = document.getElementById('ratioBarVeg');
  const ratioBarWater = document.getElementById('ratioBarWater');
  const ratioBarSalt = document.getElementById('ratioBarSalt');
  
  const btnSaveLog = document.getElementById('btnSaveLog');
  const btnReset = document.getElementById('btnReset');
  const btnClearLogs = document.getElementById('btnClearLogs');
  const logContainer = document.getElementById('logContainer');
  const logCount = document.getElementById('logCount');

  // Presets dictionary
  const presets = {
    kraut: { method: 'dry', veg: 1000, water: 0, salinity: 2.0 },
    kimchi: { method: 'total', veg: 1200, water: 300, salinity: 3.0 },
    pickle: { method: 'brine', veg: 800, water: 700, salinity: 3.5 },
    hotsauce: { method: 'total', veg: 600, water: 400, salinity: 2.5 },
    garlic: { method: 'total', veg: 500, water: 200, salinity: 2.0 }
  };

  // Load saved ferments from localStorage
  let fermentLogs = JSON.parse(localStorage.getItem('aurakombu_logs')) || [];

  function updateMethodUI() {
    const val = calcMethod.value;
    if (val === 'dry') {
      waterWeightGroup.style.display = 'none';
      vegUnitLabel.textContent = 'g';
      methodDesc.textContent = 'Calculates salt based solely on vegetable weight (ideal for sauerkraut and shredded vegetable ferments).';
    } else if (val === 'brine') {
      waterWeightGroup.style.display = 'flex';
      vegUnitLabel.textContent = 'g (approx)';
      waterUnitLabel.textContent = 'ml';
      methodDesc.textContent = 'Calculates salt based strictly on water volume added to submerge whole vegetables (pickes, peppers).';
    } else {
      waterWeightGroup.style.display = 'flex';
      vegUnitLabel.textContent = 'g';
      waterUnitLabel.textContent = 'ml';
      methodDesc.textContent = 'Calculates salt based on total combined mass of vegetables and water (mash & kimchi style).';
    }
    calculate();
  }

  function calculate() {
    const method = calcMethod.value;
    const veg = parseFloat(vegWeightInput.value) || 0;
    const water = parseFloat(waterWeightInput.value) || 0;
    const salinity = parseFloat(salinityTarget.value) || 2.5;
    const saltDensityFactor = parseFloat(saltType.value) || 1.0;

    salinityValDisplay.textContent = salinity.toFixed(1) + '%';

    let saltGrams = 0;
    let totalMass = 0;
    let vegPercent = 0;
    let waterPercent = 0;
    let saltPercent = salinity;

    if (method === 'dry') {
      saltGrams = veg * (salinity / 100);
      totalMass = veg + saltGrams;
      vegPercent = 100 - salinity;
      waterPercent = 0;
    } else if (method === 'brine') {
      saltGrams = water * (salinity / 100);
      totalMass = veg + water + saltGrams;
      const totalWaterPlusSalt = water + saltGrams;
      vegPercent = veg > 0 ? (veg / totalMass) * 100 : 0;
      waterPercent = totalMass > 0 ? (totalWaterPlusSalt / totalMass) * 100 : 0;
    } else {
      // total weight method
      const combinedWeight = veg + water;
      saltGrams = combinedWeight * (salinity / 100);
      totalMass = combinedWeight + saltGrams;
      vegPercent = totalMass > 0 ? (veg / totalMass) * 100 : 0;
      waterPercent = totalMass > 0 ? (water / totalMass) * 100 : 0;
    }

    // Salt volume approximations (approx 1 tbsp fine salt = ~18g)
    const gramsPerTbspFine = 18 / saltDensityFactor;
    const tbspSalt = saltGrams / gramsPerTbspFine;
    let volumeText = '';
    if (tbspSalt < 1) {
      volumeText = `~${(tbspSalt * 3).toFixed(1)} tsp salt`;
    } else {
      volumeText = `~${tbspSalt.toFixed(1)} tbsp salt`;
    }

    // Display metrics
    resSaltGrams.textContent = saltGrams.toFixed(1) + ' g';
    resSaltVolume.textContent = volumeText;
    resTotalMass.textContent = Math.round(totalMass) + ' g';
    
    // Estimated volume in ml/liters (density approx 1g/ml)
    const totalVolMl = totalMass;
    if (totalVolMl >= 1000) {
      resTotalVolume.textContent = `~${(totalVolMl / 1000).toFixed(2)} L volume`;
    } else {
      resTotalVolume.textContent = `~${Math.round(totalVolMl)} ml volume`;
    }

    resActualSalinity.textContent = salinity.toFixed(1) + '%';

    // Safety check status
    if (salinity < 1.5) {
      resSafetyStatus.textContent = 'Risk of Spoilage!';
      resSafetyStatus.style.color = 'var(--accent-red)';
      resSafetyNote.textContent = 'Below 1.5% is risky; harmful pathogens may proliferate before lactic acid bacteria take over.';
    } else if (salinity > 5.0) {
      resSafetyStatus.textContent = 'Very Salty / Slow';
      resSafetyStatus.style.color = 'var(--accent-amber)';
      resSafetyNote.textContent = 'High salinity will drastically slow down fermentation rate. Palatability may be compromised.';
    } else {
      resSafetyStatus.textContent = 'Safe Lacto Zone';
      resSafetyStatus.style.color = 'var(--accent-green)';
      resSafetyNote.textContent = 'Optimal range for halting putrefactive bacteria while encouraging lactic acid bacteria (L. plantarum).';
    }

    // Water to vegetable ratio string
    if (method === 'dry') {
      resRatio.textContent = '0.0 : 1 (Pure Dry Salting)';
    } else {
      const ratioVal = veg > 0 ? (water / veg).toFixed(2) : '0';
      resRatio.textContent = `${ratioVal} : 1 (Water to Veg)`;
    }

    // Mason jar size suggestion
    let jarRecommendation = '1 Pint / 0.5 Liter Jar';
    if (totalVolMl > 2000) {
      jarRecommendation = 'Gallon / 3.8 Liter Crock or Jar';
    } else if (totalVolMl > 1400) {
      jarRecommendation = 'Half Gallon / 2 Liter Jar';
    } else if (totalVolMl > 800) {
      jarRecommendation = '1.5 Quart / 1.5 Liter Jar';
    } else if (totalVolMl > 450) {
      jarRecommendation = '1 Quart / 1 Liter Jar';
    }
    resJarSize.textContent = jarRecommendation;

    // Progress bar proportions
    if (method === 'dry') {
      const vP = (veg / totalMass) * 100;
      const sP = (saltGrams / totalMass) * 100;
      ratioBarVeg.style.width = vP + '%';
      ratioBarVeg.textContent = `Veg (${vP.toFixed(1)}%)`;
      ratioBarWater.style.width = '0%';
      ratioBarWater.textContent = '';
      ratioBarSalt.style.width = sP + '%';
      ratioBarSalt.textContent = `Salt`;
    } else {
      ratioBarVeg.style.width = vegPercent + '%';
      ratioBarVeg.textContent = vegPercent > 8 ? `Veg (${vegPercent.toFixed(0)}%)` : '';
      ratioBarWater.style.width = waterPercent + '%';
      ratioBarWater.textContent = waterPercent > 8 ? `Water (${waterPercent.toFixed(0)}%)` : '';
      const saltP = 100 - vegPercent - waterPercent;
      ratioBarSalt.style.width = Math.max(saltP, 3) + '%';
      ratioBarSalt.textContent = 'Salt';
    }
  }

  function applyPreset() {
    const style = fermentStyle.value;
    if (style === 'custom') return;
    const p = presets[style];
    if (p) {
      calcMethod.value = p.method;
      updateMethodUI();
      vegWeightInput.value = p.veg;
      waterWeightInput.value = p.water;
      salinityTarget.value = p.salinity;
      calculate();
    }
  }

  function saveLog() {
    const styleName = fermentStyle.options[fermentStyle.selectedIndex].text;
    const newLog = {
      id: Date.now(),
      date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }),
      title: styleName === 'Custom Blend' ? 'Custom Ferment' : styleName,
      method: calcMethod.value,
      veg: vegWeightInput.value,
      water: waterWeightInput.value,
      salinity: salinityTarget.value,
      salt: resSaltGrams.textContent
    };

    fermentLogs.unshift(newLog);
    localStorage.setItem('aurakombu_logs', JSON.stringify(fermentLogs));
    renderLogs();
  }

  function deleteLog(id) {
    fermentLogs = fermentLogs.filter(item => item.id !== id);
    localStorage.setItem('aurakombu_logs', JSON.stringify(fermentLogs));
    renderLogs();
  }

  function renderLogs() {
    logCount.textContent = fermentLogs.length;
    if (fermentLogs.length === 0) {
      logContainer.innerHTML = '<p class="empty-state">No active ferments logged yet. Configure your recipe and click "Save to Ferment Log".</p>';
      return;
    }

    logContainer.innerHTML = '';
    fermentLogs.forEach(log => {
      const item = document.createElement('div');
      item.className = 'log-item';
      item.innerHTML = `
        <button class="log-delete" title="Delete Log" data-id="${log.id}">&times;</button>
        <div class="log-item-header">
          <span class="log-title">${log.title}</span>
          <span class="log-date">Started: ${log.date}</span>
        </div>
        <div class="log-details">
          <span>Salinity: <strong>${log.salinity}%</strong></span>
          <span>Salt: <strong>${log.salt}</strong></span>
          <span>Veg: ${log.veg}g ${log.water > 0 ? `/ Water: ${log.water}ml` : ''}</span>
        </div>
      `;
      logContainer.appendChild(item);
    });

    // Attach delete listeners
    document.querySelectorAll('.log-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = parseInt(e.target.getAttribute('data-id'), 10);
        deleteLog(id);
      });
    });
  }

  // Event Listeners
  calcMethod.addEventListener('change', updateMethodUI);
  vegWeightInput.addEventListener('input', calculate);
  waterWeightInput.addEventListener('input', calculate);
  salinityTarget.addEventListener('input', calculate);
  saltType.addEventListener('change', calculate);
  fermentStyle.addEventListener('change', () => {
    applyPreset();
  });

  btnReset.addEventListener('click', () => {
    calcMethod.value = 'total';
    vegWeightInput.value = 1000;
    waterWeightInput.value = 600;
    salinityTarget.value = 2.5;
    saltType.value = '1.0';
    fermentStyle.value = 'custom';
    updateMethodUI();
  });

  btnSaveLog.addEventListener('click', saveLog);

  btnClearLogs.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear all logged ferments?')) {
      fermentLogs = [];
      localStorage.removeItem('aurakombu_logs');
      renderLogs();
    }
  });

  // Initial render
  updateMethodUI();
  renderLogs();
});
