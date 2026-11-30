document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const fluidSelect = document.getElementById('fluid-select');
  const customFluidBox = document.getElementById('custom-fluid-box');
  const customDensityInput = document.getElementById('custom-density');
  const customViscosityInput = document.getElementById('custom-viscosity');
  
  const flowRateInput = document.getElementById('flow-rate');
  const flowUnitSelect = document.getElementById('flow-unit');
  
  const pipeMaterialSelect = document.getElementById('pipe-material');
  const customRoughnessBox = document.getElementById('custom-roughness-box');
  const roughnessValInput = document.getElementById('roughness-val');
  
  const pipeDiameterInput = document.getElementById('pipe-diameter');
  const diameterUnitSelect = document.getElementById('diameter-unit');
  
  const pipeLengthInput = document.getElementById('pipe-length');
  const lengthUnitSelect = document.getElementById('length-unit');
  
  const elevationChangeInput = document.getElementById('elevation-change');
  const elevationUnitSelect = document.getElementById('elevation-unit');
  
  const fitting90Input = document.getElementById('fitting-count-90');
  const fittingValveInput = document.getElementById('fitting-count-valve');

  // Result outputs
  const resPressureDrop = document.getElementById('res-pressure-drop');
  const unitPressureDrop = document.getElementById('unit-pressure-drop');
  const resVelocity = document.getElementById('res-velocity');
  const unitVelocity = document.getElementById('unit-velocity');
  const resReynolds = document.getElementById('res-reynolds');
  const resFlowRegime = document.getElementById('res-flow-regime');
  const resFrictionFactor = document.getElementById('res-friction-factor');
  const resPower = document.getElementById('res-power');
  const resEqLength = document.getElementById('res-eq-length');
  const unitLengthRes = document.getElementById('unit-length-res');
  const velocityStatus = document.getElementById('velocity-status');

  const canvas = document.getElementById('flow-canvas');
  const ctx = canvas.getContext('2d');

  const btnPresets = document.getElementById('btn-presets');
  const btnExport = document.getElementById('btn-export');
  const btnImport = document.getElementById('btn-import');
  const importFile = document.getElementById('import-file');
  const btnSaveLog = document.getElementById('btn-save-log');
  const historyTbody = document.getElementById('history-tbody');

  let historyLog = [];

  // Fluid Data (Density in kg/m³, Kinematic Viscosity in cSt = mm²/s)
  const fluids = {
    water20: { name: 'Water (20°C)', density: 998.2, visc: 1.004 },
    water60: { name: 'Water (60°C)', density: 983.2, visc: 0.474 },
    glycol: { name: 'Ethylene Glycol 50%', density: 1072.0, visc: 4.15 },
    oil: { name: 'Hydraulic Oil ISO VG 46', density: 870.0, visc: 46.0 }
  };

  function getFluidProps() {
    const type = fluidSelect.value;
    if (type === 'custom') {
      customFluidBox.style.display = 'block';
      return {
        density: parseFloat(customDensityInput.value) || 1000,
        visc: parseFloat(customViscosityInput.value) || 1.0
      };
    } else {
      customFluidBox.style.display = 'none';
      return fluids[type] || fluids.water20;
    }
  }

  function getRoughness() {
    const val = pipeMaterialSelect.value;
    if (val === 'custom') {
      customRoughnessBox.style.display = 'block';
      return parseFloat(roughnessValInput.value) || 0.05;
    } else {
      customRoughnessBox.style.display = 'none';
      return parseFloat(val);
    }
  }

  function calculateHydraulics() {
    const fluid = getFluidProps();
    const roughnessMm = getRoughness();

    const rawFlow = parseFloat(flowRateInput.value) || 0;
    const flowUnit = flowUnitSelect.value;

    const rawDiam = parseFloat(pipeDiameterInput.value) || 1;
    const diamUnit = diameterUnitSelect.value;

    const rawLength = parseFloat(pipeLengthInput.value) || 0;
    const lengthUnit = lengthUnitSelect.value;

    const rawElevation = parseFloat(elevationChangeInput.value) || 0;
    const elevationUnit = elevationUnitSelect.value;

    const f90Count = parseInt(fitting90Input.value) || 0;
    const fValveCount = parseInt(fittingValveInput.value) || 0;

    // 1. Convert Diameter to meters
    let diamMeters = diamUnit === 'inch' ? rawDiam * 0.0254 : rawDiam * 0.001;
    if (diamMeters <= 0) diamMeters = 0.001;
    const diamFt = diamMeters * 3.28084;

    // 2. Convert Length to meters
    let lengthMeters = lengthUnit === 'ft' ? rawLength * 0.3048 : rawLength;
    
    // Add equivalent lengths for fittings (standard estimates in pipe diameters: 90 ell = 30 diameters, Valve = 10 diameters)
    const eqLengthAddMeters = (f90Count * 30 + fValveCount * 10) * diamMeters;
    const totalLengthMeters = lengthMeters + eqLengthAddMeters;
    const totalLengthFt = totalLengthMeters * 3.28084;

    // 3. Convert Flow Rate to m³/s
    let flowM3s = 0;
    let velocityFps = 0;

    if (flowUnit === 'GPM') {
      // 1 US GPM = 6.3090199 × 10⁻⁵ m³/s
      flowM3s = rawFlow * 6.3090199e-5;
    } else if (flowUnit === 'Lpm') {
      // 1 L/min = 1.66667 × 10⁻⁵ m³/s
      flowM3s = rawFlow * 1.66667e-5;
    } else if (flowUnit === 'm3h') {
      flowM3s = rawFlow / 3600;
    } else if (flowUnit === 'fps') {
      velocityFps = rawFlow;
      flowM3s = velocityFps * 0.3048 * (Math.PI * Math.pow(diamMeters / 2, 2));
    }

    // Cross sectional area (m²)
    const areaM2 = Math.PI * Math.pow(diamMeters / 2, 2);
    if (flowUnit !== 'fps') {
      const velocityMs = flowM3s / areaM2;
      velocityFps = velocityMs * 3.28084;
    } else {
      flowM3s = velocityFps * 0.3048 * areaM2;
    }
    const velocityMs = velocityFps / 3.28084;

    // 4. Reynolds Number (Re = V * D / kinematic viscosity)
    // Kinematic viscosity in cSt = mm²/s = 10⁻⁶ m²/s
    const kinematicViscosityM2s = fluid.visc * 1e-6;
    const reynolds = (velocityMs * diamMeters) / kinematicViscosityM2s;

    // Flow regime
    let regime = 'Laminar';
    if (reynolds > 4000) {
      regime = 'Turbulent';
    } else if (reynolds >= 2300) {
      regime = 'Transition';
    }

    // 5. Friction Factor (Darcy-Weisbach 'f') using Swamee-Jain equation for explicit calculation
    let frictionFactor = 0.02;
    const relativeRoughness = (roughnessMm / 1000) / diamMeters;
    if (reynolds < 2300 && reynolds > 0) {
      frictionFactor = 64 / reynolds;
    } else if (reynolds >= 2300) {
      // Swamee-Jain explicit approximation for Colebrook-White
      const term1 = relativeRoughness / 3.7;
      const term2 = 5.74 / Math.pow(reynolds, 0.9);
      frictionFactor = 0.25 / Math.pow(Math.log10(term1 + term2), 2);
    }

    // 6. Head loss (Darcy-Weisbach equation: h_f = f * (L/D) * (v^2 / 2g))
    const g = 9.81;
    const headLossMeters = frictionFactor * (totalLengthMeters / diamMeters) * (Math.pow(velocityMs, 2) / (2 * g));
    
    // Elevation change in meters
    const elevationMeters = elevationUnit === 'ft' ? rawElevation * 0.3048 : rawElevation;
    const totalDynamicHeadMeters = headLossMeters + elevationMeters;

    // Pressure drop in psi (Pressure = density * g * head / 6894.76)
    const pressureDropPsi = (fluid.density * g * totalDynamicHeadMeters) / 6894.76;

    // Hydraulic power (Power = rho * g * Q * H / 745.7)
    const hydraulicPowerHp = (fluid.density * g * flowM3s * totalDynamicHeadMeters) / 745.7;

    // Update UI Results
    resPressureDrop.textContent = pressureDropPsi.toFixed(2);
    unitPressureDrop.textContent = 'psi';
    resVelocity.textContent = velocityFps.toFixed(2);
    unitVelocity.textContent = 'ft/s';
    resReynolds.textContent = Math.round(reynolds).toLocaleString();
    resFlowRegime.textContent = regime;
    resFrictionFactor.textContent = frictionFactor.toFixed(4);
    resPower.textContent = hydraulicPowerHp.toFixed(3);
    
    const displayedEqLen = lengthUnit === 'ft' ? totalLengthFt : totalLengthMeters;
    resEqLength.textContent = displayedEqLen.toFixed(1);
    unitLengthRes.textContent = lengthUnit;

    // Velocity Status Badge
    if (velocityFps < 2.0) {
      velocityStatus.textContent = 'Low Velocity (< 2 ft/s - Sediment Risk)';
      velocityStatus.className = 'badge warning';
    } else if (velocityFps <= 7.0) {
      velocityStatus.textContent = 'Optimal Range (2-7 ft/s)';
      velocityStatus.className = 'badge optimal';
    } else {
      velocityStatus.textContent = 'High Velocity (> 7 ft/s - Water Hammer Risk)';
      velocityStatus.className = 'badge danger';
    }

    drawFlowCanvas(velocityFps, regime);
  }

  function drawFlowCanvas(velocity, regime) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const w = canvas.width;
    const h = canvas.height;

    // Draw Pipe cross section background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    // Pipe boundary
    const pipeTop = 40;
    const pipeBottom = h - 40;
    const pipeHeight = pipeBottom - pipeTop;

    ctx.fillStyle = '#334155';
    ctx.fillRect(50, pipeTop - 10, w - 100, 10);
    ctx.fillRect(50, pipeBottom, w - 100, 10);

    // Fluid gradient inside pipe
    const grad = ctx.createLinearGradient(0, pipeTop, 0, pipeBottom);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.1)');
    grad.addColorStop(0.5, 'rgba(56, 189, 248, 0.4)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0.1)');
    ctx.fillStyle = grad;
    ctx.fillRect(50, pipeTop, w - 100, pipeHeight);

    // Draw velocity profile curve
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();

    const maxCurveWidth = 80;
    const profileScale = Math.min(velocity / 8, 1) * maxCurveWidth;

    for (let y = pipeTop; y <= pipeBottom; y += 5) {
      // Parabolic profile for laminar, flatter for turbulent
      const normalizedY = (y - (pipeTop + pipeHeight / 2)) / (pipeHeight / 2);
      const factor = regime === 'Laminar' ? (1 - normalizedY * normalizedY) : (1 - Math.pow(Math.abs(normalizedY), 4));
      const xPos = 100 + factor * profileScale;
      if (y === pipeTop) ctx.moveTo(xPos, y);
      else ctx.lineTo(xPos, y);
    }
    ctx.stroke();

    // Draw Flow Streamline Particles
    ctx.fillStyle = '#10b981';
    const time = Date.now() * 0.002 * Math.max(velocity, 0.5);
    for (let i = 0; i < 12; i++) {
      const x = 60 + ((i * 45 + (time * 30)) % (w - 120));
      const y = pipeTop + 15 + (i % 5) * (pipeHeight - 30) / 4;
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Labels
    ctx.fillStyle = '#94a3b8';
    ctx.font = '12px system-ui';
    ctx.fillText(`Velocity Profile (Center: ${velocity.toFixed(2)} ft/s)`, 60, 25);
  }

  // Event Listeners for Live Calculation
  const inputs = document.querySelectorAll('input, select');
  inputs.forEach(input => {
    input.addEventListener('input', calculateHydraulics);
    input.addEventListener('change', calculateHydraulics);
  });

  // Presets button
  btnPresets.addEventListener('click', () => {
    fluidSelect.value = 'water20';
    flowRateInput.value = '50';
    flowUnitSelect.value = 'GPM';
    pipeMaterialSelect.value = '0.0015';
    pipeDiameterInput.value = '2.067'; // 2 inch schedule 40 ID
    diameterUnitSelect.value = 'inch';
    pipeLengthInput.value = '150';
    lengthUnitSelect.value = 'ft';
    elevationChangeInput.value = '10';
    elevationUnitSelect.value = 'ft';
    fitting90Input.value = '4';
    fittingValveInput.value = '2';
    calculateHydraulics();
  });

  // Save snapshot to history
  btnSaveLog.addEventListener('click', () => {
    const fluidName = fluidSelect.options[fluidSelect.selectedIndex].text;
    const flowText = `${flowRateInput.value} ${flowUnitSelect.value}`;
    const diamText = `${pipeDiameterInput.value} ${diameterUnitSelect.value}`;
    const velText = resVelocity.textContent + ' ft/s';
    const dropText = resPressureDrop.textContent;

    const entry = {
      time: new Date().toLocaleTimeString(),
      fluid: fluidName,
      flow: flowText,
      diameter: diamText,
      velocity: velText,
      drop: dropText
    };

    historyLog.unshift(entry);
    renderHistory();
  });

  function renderHistory() {
    historyTbody.innerHTML = '';
    if (historyLog.length === 0) {
      historyTbody.innerHTML = '<tr class="empty-row"><td colspan="7">No saved snapshots yet. Click Save Snapshot to log current state.</td></tr>';
      return;
    }

    historyLog.forEach((item, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${item.time}</td>
        <td>${item.fluid}</td>
        <td>${item.flow}</td>
        <td>${item.diameter}</td>
        <td>${item.velocity}</td>
        <td>${item.drop} psi</td>
        <td><button class="btn-del" data-index="${index}">Remove</button></td>
      `;
      historyTbody.appendChild(tr);
    });

    document.querySelectorAll('.btn-del').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.target.getAttribute('data-index'));
        historyLog.splice(idx, 1);
        renderHistory();
      });
    });
  }

  // JSON Export
  btnExport.addEventListener('click', () => {
    const state = {
      fluid: fluidSelect.value,
      customDensity: customDensityInput.value,
      customViscosity: customViscosityInput.value,
      flowRate: flowRateInput.value,
      flowUnit: flowUnitSelect.value,
      pipeMaterial: pipeMaterialSelect.value,
      roughnessVal: roughnessValInput.value,
      pipeDiameter: pipeDiameterInput.value,
      diameterUnit: diameterUnitSelect.value,
      pipeLength: pipeLengthInput.value,
      lengthUnit: lengthUnitSelect.value,
      elevationChange: elevationChangeInput.value,
      elevationUnit: elevationUnitSelect.value,
      fitting90: fitting90Input.value,
      fittingValve: fittingValveInput.value,
      history: historyLog
    };

    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'auraflow-system-config.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  // JSON Import Trigger
  btnImport.addEventListener('click', () => {
    importFile.click();
  });

  importFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (data.fluid) fluidSelect.value = data.fluid;
        if (data.customDensity) customDensityInput.value = data.customDensity;
        if (data.customViscosity) customViscosityInput.value = data.customViscosity;
        if (data.flowRate) flowRateInput.value = data.flowRate;
        if (data.flowUnit) flowUnitSelect.value = data.flowUnit;
        if (data.pipeMaterial) pipeMaterialSelect.value = data.pipeMaterial;
        if (data.roughnessVal) roughnessValInput.value = data.roughnessVal;
        if (data.pipeDiameter) pipeDiameterInput.value = data.pipeDiameter;
        if (data.diameterUnit) diameterUnitSelect.value = data.diameterUnit;
        if (data.pipeLength) pipeLengthInput.value = data.pipeLength;
        if (data.lengthUnit) lengthUnitSelect.value = data.lengthUnit;
        if (data.elevationChange) elevationChangeInput.value = data.elevationChange;
        if (data.elevationUnit) elevationUnitSelect.value = data.elevationUnit;
        if (data.fitting90) fitting90Input.value = data.fitting90;
        if (data.fittingValve) fittingValveInput.value = data.fittingValve;
        if (Array.isArray(data.history)) {
          historyLog = data.history;
          renderHistory();
        }
        calculateHydraulics();
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
    importFile.value = '';
  });

  // Initial Calculation on Load
  calculateHydraulics();

  // Periodic animation frame for flow particle stream
  setInterval(() => {
    const vel = parseFloat(resVelocity.textContent) || 2;
    const regime = resFlowRegime.textContent;
    drawFlowCanvas(vel, regime);
  }, 50);
});
