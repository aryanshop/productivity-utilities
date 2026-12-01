document.addEventListener('DOMContentLoaded', () => {
  // State management
  const STORAGE_KEY = 'auravolt_energy_state_v1';

  let state = {
    voltage: 48,
    chem: 'lifepo4',
    autonomyDays: 2,
    inverterEff: 90,
    sunHours: 4.5,
    loads: [
      { id: '1', name: '12V Compressor Fridge', watts: 60, hours: 24, category: 'refrigeration' },
      { id: '2', name: 'LED Ceiling Lighting', watts: 20, hours: 5, category: 'lighting' },
      { id: '3', name: 'Laptop Charging & Work', watts: 65, hours: 6, category: 'electronics' },
      { id: '4', name: 'Water Pressure Pump', watts: 80, hours: 0.5, category: 'pumps' }
    ]
  };

  // Category Colors for Canvas & Legend
  const categoryColors = {
    refrigeration: '#38bdf8',
    lighting: '#f59e0b',
    comfort: '#10b981',
    electronics: '#8b5cf6',
    pumps: '#ec4899',
    other: '#64748b'
  };

  // DOM Elements
  const systemVoltageSelect = document.getElementById('system-voltage');
  const batteryChemSelect = document.getElementById('battery-chem');
  const autonomyDaysInput = document.getElementById('autonomy-days');
  const inverterEffInput = document.getElementById('inverter-eff');
  const sunHoursInput = document.getElementById('sun-hours');

  const kpiDailyWh = document.getElementById('kpi-daily-wh');
  const kpiDailyAh = document.getElementById('kpi-daily-ah');
  const kpiRecAh = document.getElementById('kpi-rec-ah');
  const kpiAutonomy = document.getElementById('kpi-autonomy');
  const kpiSolarRec = document.getElementById('kpi-solar-rec');

  const specWh = document.getElementById('spec-wh');
  const specAdjWh = document.getElementById('spec-adj-wh');
  const specAh = document.getElementById('spec-ah');
  const specInv = document.getElementById('spec-inv');
  const specSolar = document.getElementById('spec-solar');
  const recommendationText = document.getElementById('recommendation-text');

  const loadsTbody = document.getElementById('loads-tbody');
  const btnAddLoad = document.getElementById('btn-add-load');
  const btnPresets = document.getElementById('btn-presets');
  const btnExport = document.getElementById('btn-export');
  const btnReset = document.getElementById('btn-reset');

  // Modal Elements
  const loadModal = document.getElementById('load-modal');
  const modalCloseBtn = document.getElementById('modal-close-btn');
  const modalCancel = document.getElementById('modal-cancel');
  const modalSave = document.getElementById('modal-save');
  const modalTitle = document.getElementById('modal-title');
  const modalName = document.getElementById('modal-name');
  const modalWatts = document.getElementById('modal-watts');
  const modalHours = document.getElementById('modal-hours');
  const modalCategory = document.getElementById('modal-category');

  let editingLoadId = null;

  // Canvas Elements
  const canvas = document.getElementById('energy-canvas');
  const ctx = canvas.getContext('2d');
  const legendContainer = document.getElementById('legend-container');

  // Load State from LocalStorage
  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        state = { ...state, ...parsed };
      }
    } catch (e) {
      console.error('Could not load saved state', e);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Could not save state', e);
    }
  }

  // Sync UI with state
  function syncUI() {
    systemVoltageSelect.value = state.voltage;
    batteryChemSelect.value = state.chem;
    autonomyDaysInput.value = state.autonomyDays;
    inverterEffInput.value = state.inverterEff;
    sunHoursInput.value = state.sunHours;
  }

  // Calculation & Rendering Engine
  function calculateAndRender() {
    // 1. Calculate loads
    let totalDailyWh = 0;
    let maxPeakWatts = 0;
    const categoryTotals = {};

    state.loads.forEach(load => {
      const dailyWh = load.watts * load.hours;
      totalDailyWh += dailyWh;
      maxPeakWatts = Math.max(maxPeakWatts, load.watts);

      if (!categoryTotals[load.category]) {
        categoryTotals[load.category] = 0;
      }
      categoryTotals[load.category] += dailyWh;
    });

    const inverterEff = Number(state.inverterEff) / 100;
    const adjustedWh = totalDailyWh / (inverterEff > 0 ? inverterEff : 0.9);

    // Battery DoD rules
    let dodLimit = 0.90;
    if (state.chem === 'agm' || state.chem === 'flooded') {
      dodLimits = 0.50;
      dodLimit = 0.50;
    }

    const autonomyDays = Number(state.autonomyDays) || 1;
    const systemVoltage = Number(state.voltage) || 12;

    // Required Battery Bank Wh and Ah
    const requiredBankWh = (adjustedWh * autonomyDays) / dodLimit;
    const requiredBankAh = requiredBankWh / systemVoltage;

    // Solar Array Sizing (aiming to replenish daily adjustedWh within sun hours with 75% system efficiency)
    const sunHours = Number(state.sunHours) || 4.5;
    const solarPanelWatts = adjustedWh / (sunHours * 0.75);

    // Update KPIs
    kpiDailyWh.textContent = `${Math.round(totalDailyWh).toLocaleString()} Wh`;
    kpiDailyAh.textContent = `${Math.round(totalDailyWh / systemVoltage)} Ah @ ${systemVoltage}V`;
    kpiRecAh.textContent = `${Math.round(requiredBankAh)} Ah`;
    kpiAutonomy.textContent = `${autonomyDays} Day${autonomyDays > 1 ? 's' : ''}`;
    kpiSolarRec.textContent = `${Math.round(solarPanelWatts)} W`;

    // Update Spec Report
    specWh.textContent = `${Math.round(totalDailyWh).toLocaleString()} Wh`;
    specAdjWh.textContent = `${Math.round(adjustedWh).toLocaleString()} Wh`;
    specAh.textContent = `${Math.round(requiredBankAh)} Ah (${Math.round(requiredBankWh).toLocaleString()} Wh)`;
    specInv.textContent = `${Math.max(Math.round(maxPeakWatts * 1.5), 300)} W Pure Sine Inverter`;
    specSolar.textContent = `${Math.round(solarPanelWatts)} W PV Array`;

    // Recommendation Text
    recommendationText.innerHTML = `Based on your setup running at <strong>${systemVoltage}V</strong> with <strong>${state.chem.toUpperCase()}</strong> batteries, you need a minimum storage capacity of <strong>${Math.round(requiredBankAh)} Ah</strong> to sustain <strong>${autonomyDays} day(s)</strong> of autonomy without damaging your cells. A solar array of at least <strong>${Math.round(solarPanelWatts)} Watts</strong> combined with a <strong>${sunHours} hour</strong> peak sun average will fully replenish your daily energy consumption.`;

    // Render Table
    renderLoadsTable();

    // Render Canvas Doughnut Chart & Legend
    renderDoughnutChart(categoryTotals, totalDailyWh);
  }

  function renderLoadsTable() {
    loadsTbody.innerHTML = '';
    if (state.loads.length === 0) {
      loadsTbody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted); padding: 1.5rem;">No loads added yet. Click "+ Add Device" above.</td></tr>`;
      return;
    }

    state.loads.forEach(load => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${escapeHtml(load.name)}</strong><br><small style="color: var(--text-muted); text-transform: capitalize;">${load.category}</small></td>
        <td>${load.watts} W</td>
        <td>${load.hours} hrs</td>
        <td>${Math.round(load.watts * load.hours)} Wh/day</td>
        <td>
          <div class="action-btns">
            <button class="icon-btn edit" data-id="${load.id}" title="Edit Device">✏️</button>
            <button class="icon-btn delete" data-id="${load.id}" title="Delete Device">🗑️</button>
          </div>
        </td>
      `;
      loadsTbody.appendChild(tr);
    });
  }

  function renderDoughnutChart(categoryTotals, totalWh) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const keys = Object.keys(categoryTotals);
    legendContainer.innerHTML = '';

    if (keys.length === 0 || totalWh === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '14px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText('No energy consumption data to display', canvas.width / 2, canvas.height / 2);
      return;
    }

    let startAngle = 0;
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2;
    const radius = Math.min(centerX, centerY) - 30;
    const innerRadius = radius * 0.55;

    keys.forEach(key => {
      const val = categoryTotals[key];
      const sliceAngle = (val / totalWh) * 2 * Math.PI;
      const color = categoryColors[key] || '#64748b';

      // Draw slice
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
      ctx.arc(centerX, centerY, innerRadius, startAngle + sliceAngle, startAngle, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      startAngle += sliceAngle;

      // Build Legend Item
      const percentage = Math.round((val / totalWh) * 100);
      const legendItem = document.createElement('div');
      legendItem.className = 'legend-item';
      legendItem.innerHTML = `
        <div class="legend-color" style="background-color: ${color};"></div>
        <span>${capitalizeFirst(key)} (${Math.round(val)} Wh &bull; ${percentage}%)</span>
      `;
      legendContainer.appendChild(legendItem);
    });

    // Draw inner circle text
    ctx.beginPath();
    ctx.arc(centerX, centerY, innerRadius, 0, 2 * Math.PI);
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(totalWh)} Wh`, centerX, centerY - 8);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui';
    ctx.fillText('Daily Total', centerX, centerY + 12);
  }

  // Modal Handling
  function openModal(loadId = null) {
    editingLoadId = loadId;
    if (loadId) {
      const load = state.loads.find(l => l.id === loadId);
      if (load) {
        modalTitle.textContent = 'Edit Electrical Load';
        modalName.value = load.name;
        modalWatts.value = load.watts;
        modalHours.value = load.hours;
        modalCategory.value = load.category;
      }
    } else {
      modalTitle.textContent = 'Add Electrical Load';
      modalName.value = '';
      modalWatts.value = '';
      modalHours.value = '24';
      modalCategory.value = 'refrigeration';
    }
    loadModal.classList.add('active');
    modalName.focus();
  }

  function closeModal() {
    loadModal.classList.remove('active');
    editingLoadId = null;
  }

  // Event Listeners for System Settings
  systemVoltageSelect.addEventListener('change', (e) => {
    state.voltage = Number(e.target.value);
    saveState();
    calculateAndRender();
  });

  batteryChemSelect.addEventListener('change', (e) => {
    state.chem = e.target.value;
    saveState();
    calculateAndRender();
  });

  autonomyDaysInput.addEventListener('input', (e) => {
    state.autonomyDays = Number(e.target.value);
    saveState();
    calculateAndRender();
  });

  inverterEffInput.addEventListener('input', (e) => {
    state.inverterEff = Number(e.target.value);
    saveState();
    calculateAndRender();
  });

  sunHoursInput.addEventListener('input', (e) => {
    state.sunHours = Number(e.target.value);
    saveState();
    calculateAndRender();
  });

  // Table Actions
  loadsTbody.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.id;

    if (btn.classList.contains('edit')) {
      openModal(id);
    } else if (btn.classList.contains('delete')) {
      state.loads = state.loads.filter(l => l.id !== id);
      saveState();
      calculateAndRender();
    }
  });

  btnAddLoad.addEventListener('click', () => openModal());
  modalCloseBtn.addEventListener('click', closeModal);
  modalCancel.addEventListener('click', closeModal);

  modalSave.addEventListener('click', () => {
    const name = modalName.value.trim();
    const watts = Number(modalWatts.value);
    const hours = Number(modalHours.value);
    const category = modalCategory.value;

    if (!name || isNaN(watts) || watts <= 0 || isNaN(hours) || hours <= 0) {
      alert('Please fill out all device fields with valid positive numbers.');
      return;
    }

    if (editingLoadId) {
      const load = state.loads.find(l => l.id === editingLoadId);
      if (load) {
        load.name = name;
        load.watts = watts;
        load.hours = hours;
        load.category = category;
      }
    } else {
      const newLoad = {
        id: Date.now().toString(),
        name,
        watts,
        hours,
        category
      };
      state.loads.push(newLoad);
    }

    saveState();
    closeModal();
    calculateAndRender();
  });

  // Header Actions
  btnPresets.addEventListener('click', () => {
    state.loads = [
      { id: 'p1', name: '12V Compressor Fridge', watts: 55, hours: 24, category: 'refrigeration' },
      { id: 'p2', name: 'LED Strip Lighting', watts: 15, hours: 4, category: 'lighting' },
      { id: 'p3', name: 'MacBook Pro Charger', watts: 60, hours: 5, category: 'electronics' },
      { id: 'p4', name: 'Diesel Heater Fan', watts: 40, hours: 8, category: 'comfort' },
      { id: 'p5', name: 'Water Pump', watts: 70, hours: 0.5, category: 'pumps' }
    ];
    state.voltage = 24;
    state.chem = 'lifepo4';
    state.autonomyDays = 3;
    saveState();
    syncUI();
    calculateAndRender();
  });

  btnExport.addEventListener('click', () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "auravolt_energy_storage_spec.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  });

  btnReset.addEventListener('click', () => {
    if (confirm('Reset all loads and settings to default?')) {
      localStorage.removeItem(STORAGE_KEY);
      location.reload();
    }
  });

  // Utility functions
  function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  // Initial boot
  loadState();
  syncUI();
  calculateAndRender();
});
