document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const form = document.getElementById('print-form');
  const jobNameInput = document.getElementById('job-name');
  const spoolWeightInput = document.getElementById('spool-weight');
  const spoolPriceInput = document.getElementById('spool-price');
  const filamentTypeSelect = document.getElementById('filament-type');
  const gramUsageInput = document.getElementById('gram-usage');
  const printHoursInput = document.getElementById('print-hours');
  const printerWattsInput = document.getElementById('printer-watts');
  const electricityCostInput = document.getElementById('electricity-cost');
  const failureRiskInput = document.getElementById('failure-risk');
  const laborRateInput = document.getElementById('labor-rate');
  const laborTimeInput = document.getElementById('labor-time');
  const profitMarginInput = document.getElementById('profit-margin');
  const depreciationInput = document.getElementById('depreciation');

  // Results Elements
  const resRetailPrice = document.getElementById('res-retail-price');
  const resMarginNote = document.getElementById('res-margin-note');
  const resTotalCost = document.getElementById('res-total-cost');
  const resCostPerG = document.getElementById('res-cost-per-g');
  const resFilamentCost = document.getElementById('res-filament-cost');
  const resElectricCost = document.getElementById('res-electric-cost');
  const resFailureCost = document.getElementById('res-failure-cost');
  const resLaborCost = document.getElementById('res-labor-cost');
  const resDeprCost = document.getElementById('res-depr-cost');
  const resProfitAmount = document.getElementById('res-profit-amount');

  // Progress bars
  const barFilament = document.getElementById('bar-filament');
  const barElectric = document.getElementById('bar-electric');
  const barFailure = document.getElementById('bar-failure');
  const barLabor = document.getElementById('bar-labor');
  const barDepr = document.getElementById('bar-depr');

  // Ledger
  const ledgerTbody = document.getElementById('ledger-tbody');
  const btnClearLedger = document.getElementById('btn-clear-ledger');
  const btnReset = document.getElementById('btn-reset');
  const btnExport = document.getElementById('btn-export');
  const fileImport = document.getElementById('file-import');

  let savedJobs = JSON.parse(localStorage.getItem('auraslice_jobs')) || [
    {
      id: 1,
      name: 'Modular Gear Box Assembly',
      material: 'PLA',
      weight: 145.5,
      hours: 6,
      totalCost: 9.52,
      retailPrice: 14.28,
      timestamp: new Date().toLocaleDateString()
    },
    {
      id: 2,
      name: 'Articulated Dragon Toy',
      material: 'PETG',
      weight: 320.0,
      hours: 14,
      totalCost: 18.40,
      retailPrice: 27.60,
      timestamp: new Date().toLocaleDateString()
    }
  ];

  // Helper formatting
  const formatCurrency = (val) => '$' + val.toFixed(2);

  // Calculation Engine
  function calculatePrintEconomics() {
    const spoolWeight = parseFloat(spoolWeightInput.value) || 1000;
    const spoolPrice = parseFloat(spoolPriceInput.value) || 24.99;
    const gramUsage = parseFloat(gramUsageInput.value) || 0;
    const printHours = parseFloat(printHoursInput.value) || 0;
    const printerWatts = parseFloat(printerWattsInput.value) || 150;
    const electricityRate = parseFloat(electricityCostInput.value) || 0.15;
    const failureRiskPct = parseFloat(failureRiskInput.value) || 0;
    const laborRate = parseFloat(laborRateInput.value) || 0;
    const laborMins = parseFloat(laborTimeInput.value) || 0;
    const profitMarginPct = parseFloat(profitMarginInput.value) || 0;
    const depreciation = parseFloat(depreciationInput.value) || 0;

    // 1. Filament Cost
    const costPerGram = spoolPrice / spoolWeight;
    const baseFilamentCost = gramUsage * costPerGram;

    // 2. Electricity Cost
    // (Watts / 1000) * Hours * Rate
    const kwhUsed = (printerWatts / 1000) * printHours;
    const electricCost = kwhUsed * electricityRate;

    // 3. Labor Cost
    const laborCost = (laborRate / 60) * laborMins;

    // 4. Subtotal before failure risk & depr
    const subtotal = baseFilamentCost + electricCost + laborCost + depreciation;

    // 5. Failure Risk Buffer
    const failureCost = subtotal * (failureRiskPct / 100);

    // 6. Total Cost
    const totalCost = subtotal + failureCost;

    // 7. Profit & Retail Price
    const profitAmount = totalCost * (profitMarginPct / 100);
    const retailPrice = totalCost + profitAmount;

    // Render metrics
    resTotalCost.textContent = formatCurrency(totalCost);
    resCostPerG.textContent = formatCurrency(costPerGram) + ' / gram';
    resRetailPrice.textContent = formatCurrency(retailPrice);
    resMarginNote.textContent = `${profitMarginPct}% markup over total cost`;

    resFilamentCost.textContent = formatCurrency(baseFilamentCost);
    resElectricCost.textContent = formatCurrency(electricCost);
    resFailureCost.textContent = formatCurrency(failureCost);
    resLaborCost.textContent = formatCurrency(laborCost);
    resDeprCost.textContent = formatCurrency(depreciation);
    resProfitAmount.textContent = formatCurrency(profitAmount);

    // Render progress bar widths
    if (totalCost > 0) {
      barFilament.style.width = Math.max(2, (baseFilamentCost / totalCost) * 100) + '%';
      barElectric.style.width = Math.max(2, (electricCost / totalCost) * 100) + '%';
      barFailure.style.width = Math.max(2, (failureCost / totalCost) * 100) + '%';
      barLabor.style.width = Math.max(2, (laborCost / totalCost) * 100) + '%';
      barDepr.style.width = Math.max(2, (depreciation / totalCost) * 100) + '%';
    }

    return {
      totalCost,
      retailPrice,
      costPerGram
    };
  }

  // Render Ledger Table
  function renderLedger() {
    ledgerTbody.innerHTML = '';
    if (savedJobs.length === 0) {
      ledgerTbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-secondary);">No saved print jobs in ledger.</td></tr>`;
      return;
    }

    savedJobs.forEach((job, index) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${job.name}</strong><br><small style="color: var(--text-secondary);">${job.timestamp}</small></td>
        <td>${job.material}</td>
        <td>${job.weight}g</td>
        <td>${job.hours} hrs</td>
        <td>${formatCurrency(job.totalCost)}</td>
        <td><strong style="color: var(--success-color);">${formatCurrency(job.retailPrice)}</strong></td>
        <td>
          <button class="btn secondary small" onclick="window.loadJob(${index})">Load</button>
          <button class="btn danger small" onclick="window.deleteJob(${index})">Del</button>
        </td>
      `;
      ledgerTbody.appendChild(tr);
    });
  }

  // Save Form to Ledger
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const calc = calculatePrintEconomics();

    const newJob = {
      id: Date.now(),
      name: jobNameInput.value.trim() || 'Untitled Print',
      material: filamentTypeSelect.value.toUpperCase(),
      weight: parseFloat(gramUsageInput.value),
      hours: parseFloat(printHoursInput.value),
      totalCost: calc.totalCost,
      retailPrice: calc.retailPrice,
      timestamp: new Date().toLocaleDateString()
    };

    savedJobs.unshift(newJob);
    localStorage.setItem('auraslice_jobs', JSON.stringify(savedJobs));
    renderLedger();

    // Quick visual feedback
    const btnSave = document.getElementById('btn-save-job');
    const originalText = btnSave.textContent;
    btnSave.textContent = '✨ Saved Successfully!';
    btnSave.style.backgroundColor = 'var(--success-color)';
    setTimeout(() => {
      btnSave.textContent = originalText;
      btnSave.style.backgroundColor = '';
    }, 1500);
  });

  // Global handlers for table actions
  window.deleteJob = (index) => {
    savedJobs.splice(index, 1);
    localStorage.setItem('auraslice_jobs', JSON.stringify(savedJobs));
    renderLedger();
  };

  window.loadJob = (index) => {
    const job = savedJobs[index];
    if (!job) return;
    jobNameInput.value = job.name;
    gramUsageInput.value = job.weight;
    printHoursInput.value = job.hours;
    calculatePrintEconomics();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  btnClearLedger.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear all saved print jobs?')) {
      savedJobs = [];
      localStorage.removeItem('auraslice_jobs');
      renderLedger();
    }
  });

  btnReset.addEventListener('click', () => {
    form.reset();
    jobNameInput.value = 'Modular Gear Box Assembly';
    spoolWeightInput.value = 1000;
    spoolPriceInput.value = 24.99;
    gramUsageInput.value = 145.5;
    printHoursInput.value = 6;
    printerWattsInput.value = 150;
    electricityCostInput.value = 0.15;
    failureRiskInput.value = 10;
    laborRateInput.value = 15.00;
    laborTimeInput.value = 15;
    profitMarginInput.value = 50;
    depreciationInput.value = 0.50;
    calculatePrintEconomics();
  });

  // JSON Export
  btnExport.addEventListener('click', () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(savedJobs, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "auraslice_print_ledger.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  });

  // JSON Import
  fileImport.addEventListener('change', (e) => {
    const fileReader = new FileReader();
    if (e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const imported = JSON.parse(event.target.result);
          if (Array.isArray(imported)) {
            savedJobs = imported;
            localStorage.setItem('auraslice_jobs', JSON.stringify(savedJobs));
            renderLedger();
            alert('Successfully imported print job ledger!');
          } else {
            alert('Invalid JSON structure.');
          }
        } catch (err) {
          alert('Error parsing JSON file.');
        }
      };
    }
  });

  // Listen to all inputs for real-time recalculation
  const allInputs = form.querySelectorAll('input, select');
  allInputs.forEach(input => {
    input.addEventListener('input', calculatePrintEconomics);
    input.addEventListener('change', calculatePrintEconomics);
  });

  // Initial render
  calculatePrintEconomics();
  renderLedger();
});
