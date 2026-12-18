/* AuraVolt: Battery Life & Off-Grid Energy Storage Laboratory */

document.addEventListener('DOMContentLoaded', () => {
  // Default initial load inventory
  let loadItems = [
    { id: 1, name: 'Refrigeration (DC Compressor)', watts: 60, hours: 12 },
    { id: 2, name: 'LED Lighting (Cabin / Van)', watts: 25, hours: 5 },
    { id: 3, name: 'Laptop / Device Charging', watts: 65, hours: 4 },
    { id: 4, name: 'Water Pump (Demand)', watts: 80, hours: 0.5 },
    { id: 5, name: 'Starlink / Wi-Fi Router', watts: 45, hours: 8 }
  ];

  // DOM Elements
  const systemVoltageSelect = document.getElementById('systemVoltage');
  const batteryChemistrySelect = document.getElementById('batteryChemistry');
  const ambientTempInput = document.getElementById('ambientTemp');
  const inverterEffInput = document.getElementById('inverterEff');
  const solarWattsInput = document.getElementById('solarWatts');
  const peakSunHoursInput = document.getElementById('peakSunHours');
  const solarEffInput = document.getElementById('solarEff');

  const kpiDailyWh = document.getElementById('kpiDailyWh');
  const kpiBankAh = document.getElementById('kpiBankAh');
  const kpiBankUnit = document.getElementById('kpiBankUnit');
  const kpiAutonomy = document.getElementById('kpiAutonomy');
  const kpiRecharge = document.getElementById('kpiRecharge');

  const loadTableBody = document.getElementById('loadTableBody');
  const addLoadBtn = document.getElementById('addLoadBtn');
  const resetDefaultsBtn = document.getElementById('resetDefaultsBtn');
  const exportJsonBtn = document.getElementById('exportJsonBtn');
  const breakdownBars = document.getElementById('breakdownBars');

  // Chemistry specifications
  const chemistrySpecs = {
    lifepo4: { dod: 0.80, tempCoeff: 1.00 },
    agm: { dod: 0.50, tempCoeff: 0.85 },
    gel: { dod: 0.50, tempCoeff: 0.85 },
    flooded: { dod: 0.50, tempCoeff: 0.80 }
  };

  function calculateSystem() {
    const voltage = parseFloat(systemVoltageSelect.value) || 48;
    const chemKey = batteryChemistrySelect.value;
    const temp = parseFloat(ambientTempInput.value) || 20;
    const invEff = (parseFloat(inverterEffInput.value) || 90) / 100;

    const solarW = parseFloat(solarWattsInput.value) || 0;
    const sunHours = parseFloat(peakSunHoursInput.value) || 0;
    const solarEff = (parseFloat(solarEffInput.value) || 95) / 100;

    // Temperature Derating adjustment for Lead Acid (LiFePO4 handles cold better down to 0C, severe below)
    let tempMultiplier = 1.0;
    if (temp < 0) {
      if (chemKey === 'lifepo4') {
        tempMultiplier = 0.90;
      } else {
        tempMultiplier = 0.75;
      }
    }

    let totalDailyWh = 0;
    loadItems.forEach(item => {
      totalDailyWh += (item.watts * item.hours);
    });

    // Adjust energy demand through inverter efficiency (assuming AC/DC mix, or pure AC inversion)
    // For simplicity, apply inverter efficiency to total draw
    const adjustedDailyWh = totalDailyWh / invEff;

    // Battery bank sizing
    const spec = chemistrySpecs[chemKey] || chemistrySpecs.lifepo4;
    const effectiveDoD = spec.dod * (temp < 0 ? tempMultiplier : 1.0);
    
    // Required Battery Watt-Hours = Adjusted Daily Wh / Effective DoD
    const requiredWh = adjustedDailyWh / effectiveDoD;
    const requiredAh = requiredWh / voltage;

    // Autonomy days with 0 solar generation
    const autonomyDays = (requiredWh * effectiveDoD) / (adjustedDailyWh > 0 ? adjustedDailyWh : 1);

    // Solar recharge hours
    // Daily Solar Yield (Wh) = Solar Watts * Peak Sun Hours * Solar Controller Efficiency
    const dailySolarYieldWh = solarW * sunHours * solarEff;
    const rechargeHours = dailySolarYieldWh > 0 ? (adjustedDailyWh / dailySolarYieldWh) * sunHours : 0;

    // Render KPIs
    kpiDailyWh.textContent = Math.round(adjustedDailyWh).toLocaleString();
    kpiBankAh.textContent = Math.round(requiredAh).toLocaleString();
    kpiBankUnit.textContent = `Ah @ ${voltage}V (${Math.round(requiredWh).toLocaleString()} Wh)`;
    kpiAutonomy.textContent = autonomyDays.toFixed(1);
    kpiRecharge.textContent = rechargeHours.toFixed(1);

    renderBreakdown(adjustedDailyWh);
  }

  function renderLoadTable() {
    loadTableBody.innerHTML = '';
    loadItems.forEach((item, index) => {
      const tr = document.createElement('tr');
      const dailyWh = item.watts * item.hours;

      tr.innerHTML = `
        <td><input type="text" value="${escapeHtml(item.name)}" data-id="${item.id}" data-field="name"></td>
        <td><input type="number" value="${item.watts}" min="0" step="1" data-id="${item.id}" data-field="watts"></td>
        <td><input type="number" value="${item.hours}" min="0" max="24" step="0.25" data-id="${item.id}" data-field="hours"></td>
        <td><strong>${Math.round(dailyWh)}</strong> Wh</td>
        <td>
          <button class="icon-btn delete-btn" data-id="${item.id}" title="Remove Item">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </td>
      `;
      loadTableBody.appendChild(tr);
    });

    // Attach table listeners
    loadTableBody.querySelectorAll('input').forEach(input => {
      input.addEventListener('input', (e) => {
        const id = parseInt(e.target.dataset.id);
        const field = e.target.dataset.field;
        const val = field === 'name' ? e.target.value : parseFloat(e.target.value) || 0;

        const targetItem = loadItems.find(i => i.id === id);
        if (targetItem) {
          targetItem[field] = val;
          calculateSystem();
          // Update calculated Wh cell inline without full redraw to keep focus
          const row = e.target.closest('tr');
          const whCell = row.querySelector('td:nth-child(4) strong');
          if (whCell) {
            whCell.textContent = Math.round(targetItem.watts * targetItem.hours);
          }
        }
      });
    });

    loadTableBody.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = parseInt(e.currentTarget.dataset.id);
        loadItems = loadItems.filter(i => i.id !== id);
        renderLoadTable();
        calculateSystem();
      });
    });
  }

  function renderBreakdown(totalAdjustedWh) {
    breakdownBars.innerHTML = '';
    if (totalAdjustedWh <= 0 || loadItems.length === 0) {
      breakdownBars.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem;">No active load items recorded.</p>';
      return;
    }

    loadItems.forEach(item => {
      const itemWh = item.watts * item.hours;
      const pct = Math.min(100, Math.max(1, (itemWh / totalAdjustedWh) * 100));

      const row = document.createElement('div');
      row.className = 'breakdown-row';
      row.innerHTML = `
        <div class="breakdown-meta">
          <span>${escapeHtml(item.name)}</span>
          <span>${Math.round(itemWh)} Wh/day (${pct.toFixed(1)}%)</span>
        </div>
        <div class="breakdown-bar-bg">
          <div class="breakdown-bar-fill" style="width: ${pct}%"></div>
        </div>
      `;
      breakdownBars.appendChild(row);
    });
  }

  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  // Event Listeners for System Controls
  [systemVoltageSelect, batteryChemistrySelect, ambientTempInput, inverterEffInput, solarWattsInput, peakSunHoursInput, solarEffInput].forEach(el => {
    el.addEventListener('input', calculateSystem);
  });

  addLoadBtn.addEventListener('click', () => {
    const newId = loadItems.length > 0 ? Math.max(...loadItems.map(i => i.id)) + 1 : 1;
    loadItems.push({ id: newId, name: 'New Appliance', watts: 50, hours: 2 });
    renderLoadTable();
    calculateSystem();
  });

  resetDefaultsBtn.addEventListener('click', () => {
    systemVoltageSelect.value = '48';
    batteryChemistrySelect.value = 'lifepo4';
    ambientTempInput.value = '20';
    inverterEffInput.value = '90';
    solarWattsInput.value = '800';
    peakSunHoursInput.value = '4.5';
    solarEffInput.value = '95';
    loadItems = [
      { id: 1, name: 'Refrigeration (DC Compressor)', watts: 60, hours: 12 },
      { id: 2, name: 'LED Lighting (Cabin / Van)', watts: 25, hours: 5 },
      { id: 3, name: 'Laptop / Device Charging', watts: 65, hours: 4 },
      { id: 4, name: 'Water Pump (Demand)', watts: 80, hours: 0.5 },
      { id: 5, name: 'Starlink / Wi-Fi Router', watts: 45, hours: 8 }
    ];
    renderLoadTable();
    calculateSystem();
  });

  exportJsonBtn.addEventListener('click', () => {
    const exportData = {
      title: 'AuraVolt System Specification',
      timestamp: new Date().toISOString(),
      system: {
        voltage: systemVoltageSelect.value,
        chemistry: batteryChemistrySelect.value,
        ambientTemp: ambientTempInput.value,
        inverterEfficiency: inverterEffInput.value
      },
      solar: {
        watts: solarWattsInput.value,
        peakSunHours: peakSunHoursInput.value,
        efficiency: solarEffInput.value
      },
      loads: loadItems,
      results: {
        totalDailyWh: kpiDailyWh.textContent,
        recommendedBankAh: kpiBankAh.textContent,
        autonomyDays: kpiAutonomy.textContent,
        rechargeHours: kpiRecharge.textContent
      }
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "auravolt-system-spec.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  });

  // Initial render
  renderLoadTable();
  calculateSystem();
});
