document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const systemVoltageSelect = document.getElementById('systemVoltage');
    const batteryChemistrySelect = document.getElementById('batteryChemistry');
    const dodLimitInput = document.getElementById('dodLimit');
    const inverterEfficiencyInput = document.getElementById('inverterEfficiency');
    const autonomyDaysInput = document.getElementById('autonomyDays');
    const solarPanelWattsInput = document.getElementById('solarPanelWatts');
    
    const loadListContainer = document.getElementById('loadListContainer');
    const addLoadBtn = document.getElementById('addLoadBtn');
    
    const totalWhVal = document.getElementById('totalWhVal');
    const adjustedWhVal = document.getElementById('adjustedWhVal');
    const reqAhVal = document.getElementById('reqAhVal');
    const solarHoursVal = document.getElementById('solarHoursVal');
    const voltageDisplay = document.getElementById('voltageDisplay');
    const recommendationsList = document.getElementById('recommendationsList');
    
    const exportJsonBtn = document.getElementById('exportJsonBtn');
    const resetDefaultsBtn = document.getElementById('resetDefaultsBtn');
    const energyCanvas = document.getElementById('energyCanvas');
    const ctx = energyCanvas.getContext('2d');

    // Default load items
    let loads = [
        { id: 1, name: 'LED Lighting (10 bulbs)', watts: 60, hours: 5 },
        { id: 2, name: 'Refrigerator (DC Compressor)', watts: 80, hours: 8 },
        { id: 3, name: 'Laptop & Phone Charging', watts: 65, hours: 4 },
        { id: 4, name: 'Wi-Fi Router & Modem', watts: 15, hours: 24 },
        { id: 5, name: 'Water Pump (12V)', watts: 120, hours: 0.5 }
    ];

    // Chemistry DoD defaults
    const chemistryDoD = {
        'lifepo4': 80,
        'agm': 50,
        'flooded': 50,
        'custom': 70
    };

    // Event Listeners for Configuration
    systemVoltageSelect.addEventListener('change', calculateEnergySystem);
    batteryChemistrySelect.addEventListener('change', (e) => {
        const chem = e.target.value;
        if (chem !== 'custom') {
            dodLimitInput.value = chemistryDoD[chem];
            dodLimitInput.disabled = true;
        } else {
            dodLimitInput.disabled = false;
        }
        calculateEnergySystem();
    });
    dodLimitInput.addEventListener('input', calculateEnergySystem);
    inverterEfficiencyInput.addEventListener('input', calculateEnergySystem);
    autonomyDaysInput.addEventListener('input', calculateEnergySystem);
    solarPanelWattsInput.addEventListener('input', calculateEnergySystem);
    addLoadBtn.addEventListener('click', addNewLoad);
    resetDefaultsBtn.addEventListener('click', resetDefaults);
    exportJsonBtn.addEventListener('click', exportSystemJSON);

    function init() {
        dodLimitInput.value = chemistryDoD[batteryChemistrySelect.value];
        dodLimitInput.disabled = true;
        renderLoads();
        calculateEnergySystem();
    }

    function renderLoads() {
        loadListContainer.innerHTML = '';
        if (loads.length === 0) {
            loadListContainer.innerHTML = '<p style="color: var(--text-muted); text-align: center; padding: 1rem;">No loads added. Click "+ Add Load" to configure appliances.</p>';
            return;
        }

        loads.forEach(load => {
            const item = document.createElement('div');
            item.className = 'load-item';
            item.innerHTML = `
                <input type="text" value="${load.name}" data-id="${load.id}" class="load-name-input" placeholder="Appliance Name">
                <input type="number" value="${load.watts}" min="1" max="10000" data-id="${load.id}" class="load-watts-input" placeholder="Watts">
                <input type="number" value="${load.hours}" min="0.1" max="24" step="0.1" data-id="${load.id}" class="load-hours-input" placeholder="Hours/Day">
                <button class="btn btn-danger" data-id="${load.id}" title="Remove Load">×</button>
            `;
            loadListContainer.appendChild(item);
        });

        // Attach listeners to dynamic inputs
        document.querySelectorAll('.load-name-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const id = parseInt(e.target.dataset.id);
                const found = loads.find(l => l.id === id);
                if (found) found.name = e.target.value;
            });
        });

        document.querySelectorAll('.load-watts-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const id = parseInt(e.target.dataset.id);
                const found = loads.find(l => l.id === id);
                if (found) {
                    found.watts = parseFloat(e.target.value) || 0;
                    calculateEnergySystem();
                }
            });
        });

        document.querySelectorAll('.load-hours-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const id = parseInt(e.target.dataset.id);
                const found = loads.find(l => l.id === id);
                if (found) {
                    found.hours = parseFloat(e.target.value) || 0;
                    calculateEnergySystem();
                }
            });
        });

        document.querySelectorAll('.btn-danger').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.target.dataset.id);
                loads = loads.filter(l => l.id !== id);
                renderLoads();
                calculateEnergySystem();
            });
        });
    }

    function addNewLoad() {
        const newId = loads.length > 0 ? Math.max(...loads.map(l => l.id)) + 1 : 1;
        loads.push({ id: newId, name: 'New Appliance', watts: 50, hours: 2 });
        renderLoads();
        calculateEnergySystem();
    }

    function resetDefaults() {
        loads = [
            { id: 1, name: 'LED Lighting (10 bulbs)', watts: 60, hours: 5 },
            { id: 2, name: 'Refrigerator (DC Compressor)', watts: 80, hours: 8 },
            { id: 3, name: 'Laptop & Phone Charging', watts: 65, hours: 4 },
            { id: 4, name: 'Wi-Fi Router & Modem', watts: 15, hours: 24 },
            { id: 5, name: 'Water Pump (12V)', watts: 120, hours: 0.5 }
        ];
        systemVoltageSelect.value = '48';
        batteryChemistrySelect.value = 'lifepo4';
        dodLimitInput.value = 80;
        dodLimitInput.disabled = true;
        inverterEfficiencyInput.value = 90;
        autonomyDaysInput.value = 2;
        solarPanelWattsInput.value = 800;
        renderLoads();
        calculateEnergySystem();
    }

    function calculateEnergySystem() {
        const voltage = parseFloat(systemVoltageSelect.value) || 12;
        voltageDisplay.textContent = voltage;
        
        const dod = (parseFloat(dodLimitInput.value) || 80) / 100;
        const inverterEff = (parseFloat(inverterEfficiencyInput.value) || 90) / 100;
        const autonomy = parseFloat(autonomyDaysInput.value) || 1;
        const solarWatts = parseFloat(solarPanelWattsInput.value) || 0;

        // Calculate total daily Watt-Hours
        let totalWh = 0;
        loads.forEach(l => {
            totalWh += (l.watts * l.hours);
        });

        // Adjusted for inverter efficiency and autonomy days, divided by usable DoD
        const adjustedWh = (totalWh / inverterEff) * autonomy;
        const requiredStorageWh = adjustedWh / dod;
        const requiredAh = requiredStorageWh / voltage;

        // Solar replenishment calculation (assuming 4.5 average peak sun hours if not specified, or calculate exact required peak sun hours)
        const netDailySolarWh = totalWh / inverterEff; // energy needed from solar
        const requiredPeakSunHours = solarWatts > 0 ? (netDailySolarWh / solarWatts).toFixed(1) : 'N/A';

        // Update UI metrics
        totalWhVal.textContent = Math.round(totalWh).toLocaleString();
        adjustedWhVal.textContent = Math.round(adjustedStorageWh).toLocaleString();
        reqAhVal.textContent = Math.round(requiredAh).toLocaleString();
        solarHoursVal.textContent = requiredPeakSunHours;

        generateRecommendations(totalWh, requiredAh, voltage, solarWatts, requiredPeakSunHours);
        drawEnergyChart(totalWh);
    }

    function generateRecommendations(totalWh, requiredAh, voltage, solarWatts, requiredPeakSunHours) {
        recommendationsList.innerHTML = '';

        const recs = [];

        if (voltage < 24 && totalWh > 2000) {
            recs.push(`<strong>High Energy Load on Low Voltage:</strong> Your daily consumption exceeds 2,000 Wh. Switching from 12V to 24V or 48V will significantly reduce cable thickness and thermal resistive losses.`);
        } else {
            recs.push(`<strong>System Voltage Choice:</strong> A ${voltage}V architecture is well-suited for your current daily energy profile.`);
        }

        if (solarWatts > 0) {
            recs.push(`<strong>Solar Replenishment:</strong> To fully recharge your daily energy consumption through your ${solarWatts}W solar array, you need approximately <strong>${requiredPeakSunHours} peak sun hours</strong> daily. Consider expanding panels if local winter averages are lower.`);
        } else {
            recs.push(`<strong>No Solar Array Configured:</strong> Add solar input wattage to calculate panel replenishment and off-grid self-sufficiency metrics.`);
        }

        recs.push(`<strong>Battery Longevity:</strong> Selecting Lithium Iron Phosphate (LiFePO4) with an 80% DoD limit will yield 3,000+ cycles, whereas traditional lead-acid chemistries will degrade much faster past 50% DoD.`);

        recs.forEach(r => {
            const li = document.createElement('li');
            li.innerHTML = r;
            recommendationsList.appendChild(li);
        });
    }

    function drawEnergyChart(totalDailyWh) {
        const width = energyCanvas.width;
        const height = energyCanvas.height;
        ctx.clearRect(0, 0, width, height);

        // Draw background grid
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
            let y = (height / 4) * i;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
        }

        // Simulate 24-hour load and State of Charge (SoC)
        // Hourly load profile distribution
        const hourlyLoads = [40, 30, 25, 25, 30, 60, 120, 90, 70, 60, 50, 80, 90, 70, 60, 80, 150, 200, 180, 140, 100, 80, 60, 50];
        const maxLoad = Math.max(...hourlyLoads, 100);

        // Draw load bars
        const barWidth = (width / 24) - 4;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
        hourlyLoads.forEach((load, idx) => {
            let x = idx * (width / 24) + 2;
            let barHeight = (load / maxLoad) * (height * 0.6);
            let y = height - barHeight;
            ctx.fillRect(x, y, barWidth, barHeight);
        });

        // Draw SoC Line
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3;
        ctx.beginPath();
        
        let currentSoC = 100;
        const totalLoadSum = hourlyLoads.reduce((a, b) => a + b, 0);
        const batteryCapacityWh = totalDailyWh * 1.5; // illustrative bank size

        hourlyLoads.forEach((load, idx) => {
            let x = idx * (width / 24) + (width / 48);
            let drain = (load / batteryCapacityWh) * 100;
            // solar bump during midday (hours 8 to 17)
            let solarInput = (idx >= 8 && idx <= 17) ? (parseFloat(solarPanelWattsInput.value) || 0) / 10 : 0;
            let charge = (solarInput / batteryCapacityWh) * 100;
            
            currentSoC = Math.max(10, Math.min(100, currentSoC - drain + charge));
            let y = height - (currentSoC / 100) * (height * 0.8) - 10;
            
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();
    }

    function exportSystemJSON() {
        const systemData = {
            timestamp: new Date().toISOString(),
            voltage: systemVoltageSelect.value,
            chemistry: batteryChemistrySelect.value,
            dodLimit: dodLimitInput.value,
            inverterEfficiency: inverterEfficiencyInput.value,
            autonomyDays: autonomyDaysInput.value,
            solarPanelWatts: solarPanelWattsInput.value,
            loads: loads,
            calculatedMetrics: {
                totalDailyWh: totalWhVal.textContent,
                adjustedStorageWh: adjustedWhVal.textContent,
                requiredAh: reqAhVal.textContent,
                requiredPeakSunHours: solarHoursVal.textContent
            }
        };

        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(systemData, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", "auravolt_system_sizing.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    }

    init();
});
