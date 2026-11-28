document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const targetAlloySelect = document.getElementById('target-alloy');
  const totalWeightInput = document.getElementById('total-weight');
  const weightUnitSelect = document.getElementById('weight-unit');
  const customAlloyContainer = document.getElementById('custom-alloy-container');
  
  const sliderAu = document.getElementById('slider-au');
  const sliderAg = document.getElementById('slider-ag');
  const sliderCu = document.getElementById('slider-cu');
  const sliderPt = document.getElementById('slider-pt');
  
  const valAu = document.getElementById('val-au');
  const valAg = document.getElementById('val-ag');
  const valCu = document.getElementById('val-cu');
  const valPt = document.getElementById('val-pt');
  
  const purityValidation = document.getElementById('purity-validation');
  const totalPurityPct = document.getElementById('total-purity-pct');
  
  const priceGoldInput = document.getElementById('price-gold');
  const priceSilverInput = document.getElementById('price-silver');
  const pricePlatinumInput = document.getElementById('price-platinum');
  const priceCopperInput = document.getElementById('price-copper');
  
  const resCarat = document.getElementById('res-carat');
  const resDensity = document.getElementById('res-density');
  const resValue = document.getElementById('res-value');
  const resVolume = document.getElementById('res-volume');
  
  const unitLabelTbl = document.getElementById('unit-label-tbl');
  const recipeTbody = document.getElementById('recipe-tbody');
  const canvas = document.getElementById('composition-canvas');
  const ctx = canvas.getContext('2d');
  
  const btnReset = document.getElementById('btn-reset');
  const btnSaveLog = document.getElementById('btn-save-log');
  const btnClearLogs = document.getElementById('btn-clear-logs');
  const logTbody = document.getElementById('log-tbody');
  
  // Densities (g/cm^3)
  const DENSITIES = {
    Au: 19.32,
    Ag: 10.49,
    Cu: 8.96,
    Pt: 21.45,
    Pd: 12.02,
    Other: 10.0
  };

  // Preset Alloy Formulas
  const PRESETS = {
    '14k-yellow': { au: 75.0, ag: 12.5, cu: 12.5, pt: 0.0 },
    '14k-white': { au: 75.0, ag: 10.0, cu: 0.0, pt: 15.0 }, // using pt/pd slider category as palladium/platinum group
    '14k-rose': { au: 75.0, ag: 5.0, cu: 20.0, pt: 0.0 },
    '18k-yellow': { au: 75.0, ag: 12.5, cu: 12.5, pt: 0.0 }, // 18K ratio base
    '18k-white': { au: 75.0, ag: 5.0, cu: 0.0, pt: 20.0 },
    'sterling': { au: 0.0, ag: 92.5, cu: 7.5, pt: 0.0 },
    'platinum-950': { au: 0.0, ag: 0.0, cu: 0.0, pt: 95.0 } // plus 5% other represented in slider
  };

  let savedLogs = [];
  try {
    const stored = localStorage.getItem('auragleam_logs');
    if (stored) savedLogs = JSON.parse(stored);
  } catch (e) {
    savedLogs = [];
  }

  function init() {
    setupEventListeners();
    handlePresetChange();
    calculateAndRender();
    renderLogsTable();
  }

  function setupEventListeners() {
    targetAlloySelect.addEventListener('change', () => {
      handlePresetChange();
      calculateAndRender();
    });
    
    totalWeightInput.addEventListener('input', calculateAndRender);
    weightUnitSelect.addEventListener('change', calculateAndRender);
    
    [sliderAu, sliderAg, sliderCu, sliderPt].forEach(slider => {
      slider.addEventListener('input', () => {
        updateSliderLabels();
        calculateAndRender();
      });
    });
    
    [priceGoldInput, priceSilverInput, pricePlatinumInput, priceCopperInput].forEach(input => {
      input.addEventListener('input', calculateAndRender);
    });
    
    btnReset.addEventListener('click', resetDefaults);
    btnSaveLog.addEventListener('click', saveCurrentBatch);
    btnClearLogs.addEventListener('click', clearAllLogs);
  }

  function handlePresetChange() {
    const val = targetAlloySelect.value;
    if (val === 'custom') {
      customAlloyContainer.classList.add('active');
    } else {
      customAlloyContainer.classList.remove('active');
      if (PRESETS[val]) {
        const p = PRESETS[val];
        sliderAu.value = p.au;
        sliderAg.value = p.ag;
        sliderCu.value = p.cu;
        sliderPt.value = p.pt;
        updateSliderLabels();
      }
    }
  }

  function updateSliderLabels() {
    valAu.textContent = parseFloat(sliderAu.value).toFixed(1);
    valAg.textContent = parseFloat(sliderAg.value).toFixed(1);
    valCu.textContent = parseFloat(sliderCu.value).toFixed(1);
    valPt.textContent = parseFloat(sliderPt.value).toFixed(1);
    
    const total = parseFloat(sliderAu.value) + parseFloat(sliderAg.value) + parseFloat(sliderCu.value) + parseFloat(sliderPt.value);
    totalPurityPct.textContent = total.toFixed(1);
    
    if (Math.abs(total - 100) < 0.01) {
      purityValidation.className = 'validation-banner';
      purityValidation.textContent = `Total Composition: ${total.toFixed(1)}% (Balanced)`;
    } else {
      purityValidation.className = 'validation-banner invalid';
      purityValidation.textContent = `Warning: Total Composition is ${total.toFixed(1)}% (Must equal 100%)`;
    }
  }

  function getComponentPercentages() {
    if (targetAlloySelect.value !== 'custom' && PRESETS[targetAlloySelect.value]) {
      return PRESETS[targetAlloySelect.value];
    }
    return {
      au: parseFloat(sliderAu.value),
      ag: parseFloat(sliderAg.value),
      cu: parseFloat(sliderCu.value),
      pt: parseFloat(sliderPt.value)
    };
  }

  function calculateAndRender() {
    const comps = getComponentPercentages();
    const totalWeight = parseFloat(totalWeightInput.value) || 0;
    const unit = weightUnitSelect.value;
    
    unitLabelTbl.textContent = unit;
    
    // Convert weight to grams for internal density and weight breakdown calculations
    let weightInGrams = totalWeight;
    if (unit === 'dwt') weightInGrams = totalWeight * 1.55517;
    if (unit === 'oz') weightInGrams = totalWeight * 31.1035;
    
    const auWt = (comps.au / 100) * weightInGrams;
    const agWt = (comps.ag / 100) * weightInGrams;
    const cuWt = (comps.cu / 100) * weightInGrams;
    const ptWt = (comps.pt / 100) * weightInGrams;
    
    // Display weight scale factor
    let scaleFactor = 1;
    if (unit === 'dwt') scaleFactor = 1 / 1.55517;
    if (unit === 'oz') scaleFactor = 1 / 31.1035;
    
    const recipeRows = [
      { name: 'Gold (Au)', pct: comps.au, wt: auWt * scaleFactor, color: '#d4af37' },
      { name: 'Silver (Ag)', pct: comps.ag, wt: agWt * scaleFactor, color: '#c0c0c0' },
      { name: 'Copper (Cu)', pct: comps.cu, wt: cuWt * scaleFactor, color: '#b87333' },
      { name: 'Platinum / Group (Pt/Pd)', pct: comps.pt, wt: ptWt * scaleFactor, color: '#e5e4e2' }
    ].filter(r => r.pct > 0);
    
    // Render table
    recipeTbody.innerHTML = '';
    recipeRows.forEach(row => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${row.name}</strong></td>
        <td>${row.pct.toFixed(1)}%</td>
        <td>${row.wt.toFixed(2)} ${unit}</td>
      `;
      recipeTbody.appendChild(tr);
    });
    
    // Carat calculation (based on Gold fraction relative to total weight)
    const goldFraction = comps.au / 100;
    const carat = goldFraction * 24;
    resCarat.textContent = carat > 0 ? `${carat.toFixed(2)} K` : 'N/A (Non-Gold)';
    
    // Density calculation (Rule of mixtures / volume weighted)
    // Density = TotalWeight / Sum(Wi / Density_i)
    let volumeGrams = 0;
    if (comps.au > 0) volumeGrams += (auWt / DENSITIES.Au);
    if (comps.ag > 0) volumeGrams += (agWt / DENSITIES.Ag);
    if (comps.cu > 0) volumeGrams += (cuWt / DENSITIES.Cu);
    if (comps.pt > 0) volumeGrams += (ptWt / DENSITIES.Pt);
    
    const density = volumeGrams > 0 ? (weightInGrams / volumeGrams) : 0;
    resDensity.textContent = `${density.toFixed(2)} g/cm³`;
    
    const volumeCm3 = volumeGrams;
    resVolume.textContent = `${volumeCm3.toFixed(2)} cm³`;
    
    // Financial Valuation (Prices per troy oz)
    const priceGold = parseFloat(priceGoldInput.value) || 0;
    const priceSilver = parseFloat(priceSilverInput.value) || 0;
    const pricePlatinum = parseFloat(pricePlatinumInput.value) || 0;
    const priceCopperLb = parseFloat(priceCopperInput.value) || 0;
    const priceCopperOz = priceCopperLb / 14.5833; // 14.5833 troy oz in a avoirdupois lb approximately, or standard conversion
    
    const troyOzs = weightInGrams / 31.1035;
    const valueGold = (comps.au / 100) * troyOzs * priceGold;
    const valueSilver = (comps.ag / 100) * troyOzs * priceSilver;
    const valuePlatinum = (comps.pt / 100) * troyOzs * pricePlatinum;
    const valueCopper = (comps.cu / 100) * troyOzs * priceCopperOz;
    
    const totalValue = valueGold + valueSilver + valuePlatinum + valueCopper;
    resValue.textContent = `$${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    
    drawCanvas(recipeRows);
  }

  function drawCanvas(rows) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    const totalW = canvas.width;
    const barHeight = 40;
    const startX = 20;
    const startY = 45;
    const barWidth = totalW - 40;
    
    // Draw background track
    ctx.fillStyle = '#222732';
    ctx.fillRect(startX, startY, barWidth, barHeight);
    
    let currentX = startX;
    rows.forEach(row => {
      const segmentWidth = (row.pct / 100) * barWidth;
      if (segmentWidth <= 0) return;
      
      ctx.fillStyle = row.color;
      ctx.fillRect(currentX, startY, segmentWidth, barHeight);
      
      currentX += segmentWidth;
    });
    
    // Draw border around bar
    ctx.strokeStyle = '#2f3644';
    ctx.lineWidth = 2;
    ctx.strokeRect(startX, startY, barWidth, barHeight);
    
    // Draw legend text below
    let legendX = startX;
    const legendY = startY + barHeight + 30;
    
    ctx.font = '12px system-ui, sans-serif';
    rows.forEach(row => {
      ctx.fillStyle = row.color;
      ctx.fillRect(legendX, legendY - 10, 12, 12);
      
      ctx.fillStyle = '#f0f2f5;
      ctx.fillText(`${row.name} (${row.pct.toFixed(1)}%)`, legendX + 18, legendY);
      
      legendX += 130;
    });
  }

  function resetDefaults() {
    targetAlloySelect.value = '14k-yellow';
    totalWeightInput.value = '25.0';
    weightUnitSelect.value = 'grams';
    priceGoldInput.value = '2050.00';
    priceSilverInput.value = '24.50';
    pricePlatinumInput.value = '950.00';
    priceCopperInput.value = '4.00';
    handlePresetChange();
    calculateAndRender();
  }

  function saveCurrentBatch() {
    const alloyName = targetAlloySelect.options[targetAlloySelect.selectedIndex].text;
    const totalWeight = `${totalWeightInput.value} ${weightUnitSelect.value}`;
    const caratText = resCarat.textContent;
    const valueText = resValue.textContent;
    const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    
    const logItem = {
      id: Date.now(),
      timestamp,
      alloyName,
      totalWeight,
      caratText,
      valueText
    };
    
    savedLogs.unshift(logItem);
    if (savedLogs.max > 50) savedLogs.pop();
    
    try {
      localStorage.setItem('auragleam_logs', JSON.stringify(savedLogs));
    } catch (e) {}
    
    renderLogsTable();
  }

  function clearAllLogs() {
    savedLogs = [];
    try {
      localStorage.removeItem('auragleam_logs');
    } catch (e) {}
    renderLogsTable();
  }

  function renderLogsTable() {
    if (savedLogs.length === 0) {
      logTbody.innerHTML = `
        <tr class="empty-row">
          <td colspan="6">No saved batches yet. Configure parameters and click "Save Calculation".</td>
        </tr>
      `;
      return;
    }
    
    logTbody.innerHTML = '';
    savedLogs.forEach((log, idx) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${log.timestamp}</td>
        <td><strong>${log.alloyName}</strong></td>
        <td>${log.totalWeight}</td>
        <td>${log.caratText}</td>
        <td>${log.valueText}</td>
        <td><button class="action-btn-del" data-index="${idx}" title="Remove entry">✕</button></td>
      `;
      logTbody.appendChild(tr);
    });
    
    // Attach delete listeners
    logTbody.querySelectorAll('.action-btn-del').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const index = parseInt(e.target.getAttribute('data-index'));
        savedLogs.splice(index, 1);
        try {
          localStorage.setItem('auragleam_logs', JSON.stringify(savedLogs));
        } catch (err) {}
        renderLogsTable();
      });
    });
  }

  init();
});
