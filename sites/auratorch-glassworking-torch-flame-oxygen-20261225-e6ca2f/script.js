document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const torchTypeSelect = document.getElementById('torch-type');
  const fuelGasSelect = document.getElementById('fuel-gas');
  const flameModeSelect = document.getElementById('flame-mode');
  
  const propanePsiSlider = document.getElementById('propane-psi');
  const propanePsiVal = document.getElementById('propane-psi-val');
  
  const oxygenPsiSlider = document.getElementById('oxygen-psi');
  const oxygenPsiVal = document.getElementById('oxygen-psi-val');
  
  const rodDiameterSlider = document.getElementById('rod-diameter');
  const rodDiameterVal = document.getElementById('rod-diameter-val');
  
  const hoodActiveCheckbox = document.getElementById('hood-active');
  const roomVolumeInput = document.getElementById('room-volume');
  
  const resetBtn = document.getElementById('reset-btn');
  const savePresetBtn = document.getElementById('save-preset-btn');
  
  // Outputs
  const atmosphereBadge = document.getElementById('atmosphere-badge');
  const resRatio = document.getElementById('res-ratio');
  const resRatioDesc = document.getElementById('res-ratio-desc');
  const resTemp = document.getElementById('res-temp');
  const resTempF = document.getElementById('res-temp-f');
  const resBtu = document.getElementById('res-btu');
  const resCfm = document.getElementById('res-cfm');
  const resCfmStatus = document.getElementById('res-cfm-status');
  
  const guideSoftening = document.getElementById('guide-softening');
  const guideAnneal = document.getElementById('guide-anneal');
  
  // Visual Elements
  const outerEnvelope = document.getElementById('outer-envelope');
  const reductionFeather = document.getElementById('reduction-feather');
  const glassRodVisual = document.getElementById('glass-rod-visual');
  
  // Load saved state if available
  loadState();
  
  // Event Listeners
  [torchTypeSelect, fuelGasSelect, flameModeSelect, propanePsiSlider, oxygenPsiSlider, rodDiameterSlider, hoodActiveCheckbox, roomVolumeInput].forEach(element => {
    if (element) {
      element.addEventListener('input', updateCalculator);
      element.addEventListener('change', updateCalculator);
    }
  });
  
  if (resetBtn) {
    resetBtn.addEventListener('click', resetDefaults);
  }
  
  if (savePresetBtn) {
    savePresetBtn.addEventListener('click', saveState);
  }
  
  function updateCalculator() {
    // Get values
    const torchType = torchTypeSelect.value;
    const fuelGas = fuelGasSelect.value;
    const flameMode = flameModeSelect.value;
    
    const fuelPsi = parseFloat(propanePsiSlider.value);
    const o2Psi = parseFloat(oxygenPsiSlider.value);
    const rodDiam = parseFloat(rodDiameterSlider.value);
    const isHoodActive = hoodActiveCheckbox.checked;
    const roomVol = parseFloat(roomVolumeInput.value) || 1200;
    
    // Update slider label texts
    propanePsiVal.textContent = `${fuelPsi.toFixed(1)} PSI`;
    oxygenPsiVal.textContent = `${o2Psi.toFixed(1)} PSI`;
    rodDiameterVal.textContent = `${rodDiam.toFixed(1)} mm`;
    
    // Update visual rod thickness
    if (glassRodVisual) {
      glassRodVisual.style.setProperty('--rod-height', `${Math.max(6, rodDiam * 1.1)}px`);
    }

    // Calculate Ratio & Atmosphere
    // Ideal stoichiometric ratio for propane is approx 5:1 O2 to Propane by volume, but pressure ratios differ
    let baseStoich = fuelGas === 'propane' ? 4.5 : (fuelGas === 'natural-gas' ? 2.0 : 1.0);
    let currentRatio = (o2Psi / Math.max(0.5, fuelPsi));
    
    // Adjust badge state
    atmosphereBadge.className = 'badge';
    if (flameMode === 'reducing') {
      atmosphereBadge.textContent = 'Reducing Atmosphere (Carbon Rich)';
      atmosphereBadge.classList.add('reducing');
      if (reductionFeather) reductionFeather.style.display = 'block';
      if (outerEnvelope) outerEnvelope.style.setProperty('--flame-scale', '1.15');
    } else if (flameMode === 'oxidizing') {
      atmosphereBadge.textContent = 'Oxidizing Atmosphere (Clean Seal)';
      atmosphereBadge.classList.add('oxidizing');
      if (reductionFeather) reductionFeather.style.display = 'none';
      if (outerEnvelope) outerEnvelope.style.setProperty('--flame-scale', '0.9');
    } else {
      atmosphereBadge.textContent = 'Neutral Flame (Balanced)';
      atmosphereBadge.classList.add('neutral');
      if (reductionFeather) reductionFeather.style.display = 'none';
      if (outerEnvelope) outerEnvelope.style.setProperty('--flame-scale', '1.0');
    }
    
    // Display Ratio
    resRatio.textContent = `${currentRatio.toFixed(2)} : 1`;
    if (currentRatio < baseStoich * 0.9) {
      resRatioDesc.textContent = 'Fuel-rich reducing zone (good for silver/gold fume)';
    } else if (currentRatio > baseStoich * 1.2) {
      resRatioDesc.textContent = 'Oxygen-rich harsh flame (risk of boiling boro)';
    } else {
      resRatioDesc.textContent = 'Optimized neutral working envelope';
    }
    
    // Estimate Flame Temperature
    let baseTempC = fuelGas === 'propane' ? 2100 : (fuelGas === 'natural-gas' ? 1980 : 2250);
    let tempBonus = Math.min(200, (o2Psi * 15) - (fuelPsi * 5));
    let flameTempC = Math.round(baseTempC + tempBonus);
    let flameTempF = Math.round((flameTempC * 9/5) + 32);
    
    resTemp.textContent = `${flameTempC.toLocaleString()} °C`;
    resTempF.textContent = `${flameTempF.toLocaleString()} °F (Boro Working Window)`;
    
    // Estimate BTU Output
    let btuMultiplier = torchType === 'premix-triple' ? 3500 : (torchType === 'premix-single' ? 2200 : 1200);
    let calculatedBtu = Math.round(fuelPsi * btuMultiplier);
    resBtu.textContent = calculatedBtu.toLocaleString();
    
    // Studio Ventilation CFM Calculation
    // Standard recommendation: Complete room air exchange every 3 to 5 minutes + torch capture velocity
    let requiredCfm = Math.max(250, Math.round((roomVol / 4) + (calculatedBtu / 50)));
    resCfm.textContent = `${requiredCfm} CFM`;
    
    if (!isHoodActive) {
      resCfmStatus.textContent = 'WARNING: Exhaust hood turned off!';
      resCfmStatus.style.color = 'var(--danger)';
    } else {
      resCfmStatus.textContent = 'Adequate capture velocity for studio safety';
      resCfmStatus.style.color = 'var(--accent-green)';
    }
    
    // Softening / Annealing text adjustments
    if (rodDiam > 15) {
      guideSoftening.textContent = '830 °C (1526 °F) - Heavy wall stock requires soak pre-heating in kiln top.';
      guideAnneal.textContent = '565 °C (1050 °F) - Extend soak time to 45 mins due to heavy mass.';
    } else {
      guideSoftening.textContent = '821 °C (1510 °F) - Ideal viscosity for shaping and attaching boro rod.';
      guideAnneal.textContent = '565 °C (1050 °F) - Hold soak temp for 15-20 mins for standard rod.';
    }
  }
  
  function resetDefaults() {
    torchTypeSelect.value = 'premix-single';
    fuelGasSelect.value = 'propane';
    flameModeSelect.value = 'reducing';
    propanePsiSlider.value = 5.5;
    oxygenPsiSlider.value = 18.0;
    rodDiameterSlider.value = 9.5;
    hoodActiveCheckbox.checked = true;
    roomVolumeInput.value = 1200;
    updateCalculator();
    localStorage.removeItem('auratorch_state');
  }
  
  function saveState() {
    const state = {
      torchType: torchTypeSelect.value,
      fuelGas: fuelGasSelect.value,
      flameMode: flameModeSelect.value,
      propanePsi: propanePsiSlider.value,
      oxygenPsi: oxygenPsiSlider.value,
      rodDiameter: rodDiameterSlider.value,
      hoodActive: hoodActiveCheckbox.checked,
      roomVolume: roomVolumeInput.value
    };
    try {
      localStorage.setItem('auratorch_state', JSON.stringify(state));
      savePresetBtn.textContent = 'Saved Successfully!';
      setTimeout(() => {
        savePresetBtn.textContent = 'Save Configuration';
      }, 2000);
    } catch (e) {
      console.error('Could not save local state', e);
    }
  }
  
  function loadState() {
    try {
      const saved = localStorage.getItem('auratorch_state');
      if (saved) {
        const state = JSON.parse(saved);
        if (state.torchType) torchTypeSelect.value = state.torchType;
        if (state.fuelGas) fuelGasSelect.value = state.fuelGas;
        if (state.flameMode) flameModeSelect.value = state.flameMode;
        if (state.propanePsi) propanePsiSlider.value = state.propanePsi;
        if (state.oxygenPsi) oxygenPsiSlider.value = state.oxygenPsi;
        if (state.rodDiameter) rodDiameterSlider.value = state.rodDiameter;
        if (state.hoodActive !== undefined) hoodActiveCheckbox.checked = state.hoodActive;
        if (state.roomVolume) roomVolumeInput.value = state.roomVolume;
      }
    } catch (e) {
      console.error('Could not load local state', e);
    }
    updateCalculator();
  });
