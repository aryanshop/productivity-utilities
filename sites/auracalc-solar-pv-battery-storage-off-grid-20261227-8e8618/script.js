document.addEventListener('DOMContentLoaded', () => {
  // Default appliance inventory state
  let appliances = [
    { id: 1, name: 'DC Refrigerator', watts: 60, hours: 24 },
    { id: 2, name: 'LED Lighting (4 bulbs)', watts: 20, hours: 5 },
    { id: 3, name: 'Laptop Workstation', watts: 65, hours: 6 }
  ];

  // DOM Elements
  const systemVoltageSelect = document.getElementById('systemVoltage');
  const peakSunHoursInput = document.getElementById('peakSunHours');
  const batteryTypeSelect = document.getElementById('batteryType');
  const backupDaysInput = document.getElementById('backupDays');
  const systemLossesInput = document.getElementById('systemLosses');

  const totalWhEl = document.getElementById('totalWh');
  const totalKwhEl = document.getElementById('totalKwh');
  const solarWattageEl = document.getElementById('solarWattage');
  const panelsNeededEl = document.getElementById('panelsNeeded');
  const batteryAhEl = document.getElementById('batteryAh');
  const batteryWhEl = document.getElementById('batteryWh');

  const applianceListEl = document.getElementById('applianceList');
  const addApplianceBtn = document.getElementById('addApplianceBtn');
  const presetContainer = document.getElementById('presetContainer');

  const applianceModal = document.getElementById('applianceModal');
  const closeModalBtn = document.getElementById('closeModal');
  const cancelModalBtn = document.getElementById('cancelModal');
  const applianceForm = document.getElementById('applianceForm');
  const appNameInput = document.getElementById('appName');
  const appWattsInput = document.getElementById('appWatts');
  const appHoursInput = document.getElementById('appHours');

  const resetDefaultsBtn = document.getElementById('resetDefaults');
  const exportReportBtn = document.getElementById('exportReport');

  // Render Appliance Table
  function renderAppliances() {
    applianceListEl.innerHTML = '';
    if (appliances.length === 0) {
      applianceListEl.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No appliances added yet. Add one above or use presets.</td></tr>`;
      calculateSystem();
      return;
    }

    appliances.forEach(app => {
      const dailyWh = app.watts * app.hours;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${escapeHtml(app.name)}</strong></td>
        <td>${app.watts} W</td>
        <td>${app.hours} hrs</td>
        <td>${dailyWh.toFixed(1)} Wh</td>
        <td><button class="btn-icon" title="Remove appliance" data-id="${app.id}">✕</button></td>
      `;
      
      tr.querySelector('button').addEventListener('click', () => {
        appliances = appliances.filter(item => item.id !== app.id);
        renderAppliances();
      });

      applianceListEl.appendChild(tr);
    });

    calculateSystem();
  }

  // Core Calculation Engine
  function calculateSystem() {
    const voltage = parseFloat(systemVoltageSelect.value) || 48;
    const peakSun = parseFloat(peakSunHoursInput.value) || 4.5;
    const dod = parseFloat(batteryTypeSelect.value) || 0.80;
    const autonomy = parseFloat(backupDaysInput.value) || 2;
    const efficiency = (parseFloat(systemLossesInput.value) || 80) / 100;

    // Total daily energy demand in Watt-hours
    const totalWh = appliances.reduce((sum, app) => sum + (app.watts * app.hours), 0);
    const totalKwh = totalWh / 1000;

    // Required Solar Array Wattage
    // Energy required divided by peak sun hours, adjusted for system efficiency losses
    const requiredSolarW = peakSun > 0 ? (totalWh / peakSun) / efficiency : 0;
    const nominalPanelWatt = 350;
    const panelsCount = Math.ceil(requiredSolarW / nominalPanelWatt);

    // Required Battery Bank Capacity
    // (Total Daily Energy * Autonomy Days) / Depth of Discharge
    const requiredBatteryWh = (totalWh * autonomy) / dod;
    const requiredBatteryAh = requiredBatteryWh / voltage;

    // Update Dashboard UI
    totalWhEl.textContent = `${totalWh.toLocaleString(undefined, {maximumFractionDigits: 0})} Wh`;
    totalKwhEl.textContent = `${totalKwh.toFixed(2)} kWh / day`;

    solarWattageEl.textContent = `${Math.round(requiredSolarW).toLocaleString()} W`;
    panelsNeededEl.textContent = `${panelsCount} panels (~${nominalPanelWatt}W each)`;

    batteryAhEl.textContent = `${Math.round(requiredBatteryAh).toLocaleString()} Ah @ ${voltage}V`;
    batteryWhEl.textContent = `${Math.round(requiredBatteryWh).toLocaleString()} Wh total storage`;
  }

  // Modal Control
  function openModal() {
    applianceModal.classList.add('active');
    appNameInput.value = '';
    appWattsInput.value = '50';
    appHoursInput.value = '4';
    appNameInput.focus();
  }

  function closeModal() {
    applianceModal.classList.remove('active');
  }

  addApplianceBtn.addEventListener('click', openModal);
  closeModalBtn.addEventListener('click', closeModal);
  cancelModalBtn.addEventListener('click', closeModal);
  applianceModal.addEventListener('click', (e) => {
    if (e.target === applianceModal) closeModal();
  });

  // Handle Form Submit
  applianceForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = appNameInput.value.trim();
    const watts = parseFloat(appWattsInput.value);
    const hours = parseFloat(appHoursInput.value);

    if (!name || isNaN(watts) || isNaN(hours)) return;

    const newApp = {
      id: Date.now(),
      name,
      watts,
      hours
    };

    appliances.push(newApp);
    renderAppliances();
    closeModal();
  });

  // Preset buttons handler
  presetContainer.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-preset');
    if (!btn) return;
    const name = btn.getAttribute('data-name');
    const watts = parseFloat(btn.getAttribute('data-watts'));
    const hours = parseFloat(btn.getAttribute('data-hours'));

    appliances.push({
      id: Date.now() + Math.random(),
      name,
      watts,
      hours
    });
    renderAppliances();
  });

  // Reset defaults
  resetDefaultsBtn.addEventListener('click', () => {
    systemVoltageSelect.value = '48';
    peakSunHoursInput.value = '4.5';
    batteryTypeSelect.value = '0.80';
    backupDaysInput.value = '2';
    systemLossesInput.value = '80';
    appliances = [
      { id: 1, name: 'DC Refrigerator', watts: 60, hours: 24 },
      { id: 2, name: 'LED Lighting (4 bulbs)', watts: 20, hours: 5 },
      { id: 3, name: 'Laptop Workstation', watts: 65, hours: 6 }
    ];
    renderAppliances();
  });

  // Export Report as JSON
  exportReportBtn.addEventListener('click', () => {
    const report = {
      title: 'AuraCalc Off-Grid Solar System Report',
      timestamp: new Date().toISOString(),
      parameters: {
        systemVoltage: systemVoltageSelect.value,
        peakSunHours: peakSunHoursInput.value,
        batteryChemistry: batteryTypeSelect.options[batteryTypeSelect.selectedIndex].text,
        autonomyDays: backupDaysInput.value,
        systemEfficiency: systemLossesInput.value + '%'
      },
      appliances,
      summary: {
        totalDailyWh: appliances.reduce((sum, app) => sum + (app.watts * app.hours), 0),
        recommendedSolarWatts: parseFloat(solarWattageEl.textContent),
        recommendedBatteryAh: batteryAhEl.textContent
      }
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(report, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `auracalc_solar_report_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  });

  // Event Listeners for parameter inputs
  [systemVoltageSelect, peakSunHoursInput, batteryTypeSelect, backupDaysInput, systemLossesInput].forEach(element => {
    element.addEventListener('input', calculateSystem);
    element.addEventListener('change', calculateSystem);
  });

  // Helper utility
  function escapeHtml(str) {
    return str.replace(/[&<>'"]/g, 
      tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
    );
  }

  // Initial render
  renderAppliances();
});
