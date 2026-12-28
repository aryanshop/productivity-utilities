document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements - Ratio Lab
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const brewMethodSelect = document.getElementById('brew-method');
    const coffeeDoseSlider = document.getElementById('coffee-dose-slider');
    const coffeeDoseInput = document.getElementById('coffee-dose');
    const ratioSlider = document.getElementById('ratio-slider');
    const ratioSettingInput = document.getElementById('ratio-setting');
    const waterTempC = document.getElementById('water-temp-c');
    const waterTempF = document.getElementById('water-temp-f');
    const grindSizeSelect = document.getElementById('grind-size');
    const brewMinsInput = document.getElementById('brew-mins');
    const brewSecsInput = document.getElementById('brew-secs');
    
    const resWaterWeight = document.getElementById('res-water-weight');
    const resTds = document.getElementById('res-tds');
    const resExtractionYield = document.getElementById('res-extraction-yield');
    const pourScheduleList = document.getElementById('pour-schedule-list');
    const extractionAdvice = document.getElementById('extraction-advice');
    const saveBrewBtn = document.getElementById('save-brew-btn');
    const exportLogsBtn = document.getElementById('export-logs-btn');
    const resetDefaultsBtn = document.getElementById('reset-defaults-btn');

    // DOM Elements - Water Profiler
    const targetWaterProfile = document.getElementById('target-water-profile');
    const waterVolumeLiters = document.getElementById('water-volume-liters');
    const targetGhSlider = document.getElementById('target-gh');
    const ghValSpan = document.getElementById('gh-val');
    const targetKhSlider = document.getElementById('target-kh');
    const khValSpan = document.getElementById('kh-val');
    const mgAmount = document.getElementById('mg-amount');
    const khAmount = document.getElementById('kh-amount');
    const caAmount = document.getElementById('ca-amount');
    const sumGh = document.getElementById('sum-gh');
    const sumKh = document.getElementById('sum-kh');
    const sumRatio = document.getElementById('sum-ratio');

    // DOM Elements - Timer
    const timerDisplay = document.getElementById('timer-display');
    const timerStartBtn = document.getElementById('timer-start');
    const timerPauseBtn = document.getElementById('timer-pause');
    const timerResetBtn = document.getElementById('timer-reset');

    // DOM Elements - Logs
    const logsContainer = document.getElementById('logs-container');
    const logCountSpan = document.getElementById('log-count');
    const clearLogsBtn = document.getElementById('clear-logs-btn');

    // Presets configuration
    const presets = {
        v60: { dose: 20, ratio: 16, grind: 'medium-fine', mins: 3, secs: 15 },
        chemex: { dose: 30, ratio: 16.5, grind: 'medium-coarse', mins: 4, secs: 0 },
        frenchpress: { dose: 35, ratio: 15, grind: 'coarse', mins: 4, secs: 0 },
        aeropress: { dose: 18, ratio: 12, grind: 'fine', mins: 2, secs: 0 },
        espresso: { dose: 18, ratio: 2, grind: 'fine', mins: 0, secs: 28 },
        custom: null
    };

    // State
    let brewLogs = JSON.parse(localStorage.getItem('aurabrew_logs') || '[]');
    let timerInterval = null;
    let totalTimerSeconds = 210;
    let remainingSeconds = 210;
    let timerRunning = false;

    // Tab Switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            const targetTab = document.getElementById(btn.dataset.tab);
            if (targetTab) targetTab.classList.add('active');
        });
    });

    // Brew Calculator Calculations
    function updateBrewCalculations() {
        const dose = parseFloat(coffeeDoseInput.value) || 0;
        const ratio = parseFloat(ratioSettingInput.value) || 1;
        const waterWeight = dose * ratio;

        resWaterWeight.textContent = waterWeight.toFixed(1);

        // Estimated TDS & Extraction calculations based on ratio and grind
        let baseTds = 1.35;
        if (ratio < 5) baseTds = 8.5; // Espresso range
        else if (ratio > 17) baseTds = 1.15; // lighter pour over
        else if (ratio < 13) baseTds = 1.50; // stronger immersion

        resTds.textContent = baseTds.toFixed(2);

        // Extraction yield approximation = (TDS * WaterWeight) / Dose
        const extractionYield = (baseTds * waterWeight) / (dose || 1);
        resExtractionYield.textContent = extractionYield.toFixed(1);

        // Update advice text
        if (extractionYield < 18) {
            extractionAdvice.textContent = "Under-extracted risk: Sour notes, thin body, grassy finish. Consider a finer grind, hotter water, or longer brew time.";
            extractionAdvice.style.color = "var(--danger-color)";
        } else if (extractionYield > 22) {
            extractionAdvice.textContent = "Over-extracted risk: Bitter, astringent, dry finish. Consider a coarser grind, cooler water, or faster agitation.";
            extractionAdvice.style.color = "var(--danger-color)";
        } else {
            extractionAdvice.textContent = "Optimal extraction zone (18% - 22%): Balanced sweetness, pleasant acidity, harmonious finish.";
            extractionAdvice.style.color = "var(--success-color)";
        }

        // Generate Pour Schedule
        generatePourSchedule(waterWeight, brewMethodSelect.value);
    }

    function generatePourSchedule(totalWater, method) {
        pourScheduleList.innerHTML = '';
        let schedule = [];

        if (method === 'espresso') {
            schedule = [
                { time: '00:00', desc: 'Pre-infusion / Pump Start (0g)' },
                { time: '00:08', desc: `First drops appear (~${(totalWater * 0.2).toFixed(0)}g)` },
                { time: `${String(Math.floor(totalTimerSeconds/60)).padStart(2,'0')}:${String(totalTimerSeconds%60).padStart(2,'0')}`, desc: `Target Yield Reached (${totalWater.toFixed(1)}g)` }
            ];
        } else if (method === 'frenchpress') {
            schedule = [
                { time: '00:00', desc: `Pour all ${totalWater.toFixed(0)}g water uniformly. Stir gently.` },
                { time: '04:00', desc: 'Break the crust, skim surface foam, and press plunger gently.' }
            ];
        } else {
            // Pour over style (V60 / Chemex)
            const bloomWater = Math.min(60, totalWater * 0.2);
            schedule.push({ time: '00:00', desc: `Bloom: Pour ${bloomWater.toFixed(0)}g water. Swirl gently.` });
            
            const remainingWater = totalWater - bloomWater;
            const pourSteps = 3;
            const waterPerPour = remainingWater / pourSteps;
            
            for (let i = 1; i <= pourSteps; i++) {
                const timeSec = 30 + (i * 45);
                const mins = Math.floor(timeSec / 60);
                const secs = timeSec % 60;
                const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
                const targetCumulative = bloomWater + (waterPerPour * i);
                schedule.push({ time: timeStr, desc: `Pour up to ${targetCumulative.toFixed(0)}g water.` });
            }
        }

        schedule.forEach(item => {
            const div = document.createElement('div');
            div.className = 'schedule-item';
            div.innerHTML = `<span><strong>${item.time}</strong></span> <span>${item.desc}</span>`;
            pourScheduleList.appendChild(div);
        });
    }

    // Event Listeners for Ratio Lab
    brewMethodSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (presets[val]) {
            const p = presets[val];
            coffeeDoseSlider.value = p.dose;
            coffeeDoseInput.value = p.dose;
            ratioSlider.value = p.ratio;
            ratioSettingInput.value = p.ratio;
            grindSizeSelect.value = p.grind;
            brewMinsInput.value = p.mins;
            brewSecsInput.value = p.secs;
            totalTimerSeconds = (p.mins * 60) + p.secs;
            resetTimer();
        }
        updateBrewCalculations();
    });

    coffeeDoseSlider.addEventListener('input', (e) => {
        coffeeDoseInput.value = e.target.value;
        brewMethodSelect.value = 'custom';
        updateBrewCalculations();
    });

    coffeeDoseInput.addEventListener('input', (e) => {
        coffeeDoseSlider.value = e.target.value;
        brewMethodSelect.value = 'custom';
        updateBrewCalculations();
    });

    ratioSlider.addEventListener('input', (e) => {
        ratioSettingInput.value = e.target.value;
        brewMethodSelect.value = 'custom';
        updateBrewCalculations();
    });

    ratioSettingInput.addEventListener('input', (e) => {
        ratioSlider.value = e.target.value;
        brewMethodSelect.value = 'custom';
        updateBrewCalculations();
    });

    waterTempC.addEventListener('input', (e) => {
        const c = parseFloat(e.target.value) || 0;
        waterTempF.value = ((c * 9/5) + 32).toFixed(1);
    });

    waterTempF.addEventListener('input', (e) => {
        const f = parseFloat(e.target.value) || 0;
        waterTempC.value = ((f - 32) * 5/9).toFixed(1);
    });

    [brewMinsInput, brewSecsInput].forEach(el => {
        el.addEventListener('input', () => {
            const m = parseInt(brewMinsInput.value) || 0;
            const s = parseInt(brewSecsInput.value) || 0;
            totalTimerSeconds = (m * 60) + s;
            resetTimer();
        });
    });

    // Water Profiler Calculations
    function updateWaterProfiler() {
        const profile = targetWaterProfile.value;
        let targetGH = 85;
        let targetKH = 40;

        if (profile === 'bright') { targetGH = 110; targetKH = 30; }
        else if (profile === 'sweet') { targetGH = 90; targetKH = 60; }
        else if (profile === 'espresso-soft') { targetGH = 65; targetKH = 20; }

        if (document.activeElement !== targetGhSlider) targetGhSlider.value = targetGH;
        if (document.activeElement !== targetKhSlider) targetKhSlider.value = targetKH;

        ghValSpan.textContent = targetGhSlider.value;
        khValSpan.textContent = targetKhSlider.value;

        const gh = parseFloat(targetGhSlider.value);
        const kh = parseFloat(targetKhSlider.value);
        const liters = parseFloat(waterVolumeLiters.value) || 1;

        sumGh.textContent = gh + ' mg/L';
        sumKh.textContent = kh + ' mg/L';
        sumRatio.textContent = (gh / (kh || 1)).toFixed(1) + ' : 1';

        // Salt calculations for 1L of RO water
        // Epsom Salt (MgSO4.7H2O) contributes ~9.86 mg/L Mg per 100 mg/L -> Approximate scaling
        // Baking Soda (NaHCO3) contributes ~60 mg/L KH per 100 mg/L
        // CaCl2.2H2O contributes ~72 mg/L Ca hardness per 100 mg/L
        const mgSulfateGrams = (gh * 0.65 * liters) / 1000;
        const caChlorideGrams = (gh * 0.35 * liters) / 1000;
        const bicarbGrams = (kh * liters) / 168;

        mgAmount.textContent = mgSulfateGrams.toFixed(3) + ' g';
        caAmount.textContent = caChlorideGrams.toFixed(3) + ' g';
        khAmount.textContent = bicarbGrams.toFixed(3) + ' g';
    }

    targetWaterProfile.addEventListener('change', updateWaterProfiler);
    waterVolumeLiters.addEventListener('input', updateWaterProfiler);
    targetGhSlider.addEventListener('input', updateWaterProfiler);
    targetKhSlider.addEventListener('input', updateWaterProfiler);

    // Interactive Timer Logic
    function formatTimerDisplay(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function resetTimer() {
        clearInterval(timerInterval);
        timerRunning = false;
        remainingSeconds = totalTimerSeconds;
        timerDisplay.textContent = formatTimerDisplay(remainingSeconds);
        timerStartBtn.textContent = 'Start Timer';
        timerStartBtn.disabled = false;
        timerPauseBtn.disabled = true;
    }

    timerStartBtn.addEventListener('click', () => {
        if (!timerRunning) {
            timerRunning = true;
            timerStartBtn.disabled = true;
            timerPauseBtn.disabled = false;
            
            timerInterval = setInterval(() => {
                if (remainingSeconds > 0) {
                    remainingSeconds--;
                    timerDisplay.textContent = formatTimerDisplay(remainingSeconds);
                } else {
                    clearInterval(timerInterval);
                    timerRunning = false;
                    timerStartBtn.textContent = 'Done!';
                    timerPauseBtn.disabled = true;
                }
            }, 1000);
        }
    });

    timerPauseBtn.addEventListener('click', () => {
        clearInterval(timerInterval);
        timerRunning = false;
        timerStartBtn.disabled = false;
        timerStartBtn.textContent = 'Resume';
        timerPauseBtn.disabled = true;
    });

    timerResetBtn.addEventListener('click', resetTimer);

    // Brew Logs Management
    function renderLogs() {
        logsContainer.innerHTML = '';
        logCountSpan.textContent = brewLogs.length;

        if (brewLogs.length === 0) {
            logsContainer.innerHTML = '<div class="empty-logs">No saved brews yet. Configure a brew and click "Save Brew to Log".</div>';
            return;
        }

        brewLogs.forEach((log, index) => {
            const card = document.createElement('div');
            card.className = 'log-card';
            card.innerHTML = `
                <div class="log-info">
                    <span class="log-title">${log.method.toUpperCase()} &bull; ${log.dose}g Dose</span>
                    <span class="log-details">Ratio: 1:${log.ratio} &bull; Water: ${log.water}g &bull; Temp: ${log.temp}°C &bull; ${log.date}</span>
                </div>
                <div class="log-metrics">
                    <div class="log-metric-group">
                        <span>Est. TDS</span>
                        <span>${log.tds}%</span>
                    </div>
                    <div class="log-metric-group">
                        <span>Extraction</span>
                        <span>${log.yield}%</span>
                    </div>
                    <button class="btn btn-outline" onclick="window.deleteLog(${index})">Delete</button>
                </div>
            `;
            logsContainer.appendChild(card);
        });
    }

    window.deleteLog = function(index) {
        brewLogs.splice(index, 1);
        localStorage.setItem('aurabrew_logs', JSON.stringify(brewLogs));
        renderLogs();
    };

    saveBrewBtn.addEventListener('click', () => {
        const newLog = {
            method: brewMethodSelect.value,
            dose: coffeeDoseInput.value,
            ratio: ratioSettingInput.value,
            water: resWaterWeight.textContent,
            temp: waterTempC.value,
            tds: resTds.textContent,
            yield: resExtractionYield.textContent,
            date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        brewLogs.unshift(newLog);
        localStorage.setItem('aurabrew_logs', JSON.stringify(brewLogs));
        renderLogs();
        
        // Visual feedback
        saveBrewBtn.textContent = 'Saved Successfully!';
        setTimeout(() => {
            saveBrewBtn.textContent = 'Save Brew to Log';
        }, 1500);
    });

    clearLogsBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to delete all saved brew logs?')) {
            brewLogs = [];
            localStorage.setItem('aurabrew_logs', JSON.stringify(brewLogs));
            renderLogs();
        }
    });

    exportLogsBtn.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(brewLogs, null, 2));
        const dlAnchorElem = document.createElement('a');
        dlAnchorElem.setAttribute("href", dataStr);
        dlAnchorElem.setAttribute("download", "aurabrew_logs.json");
        document.body.appendChild(dlAnchorElem);
        dlAnchorElem.click();
        dlAnchorElem.remove();
    });

    resetDefaultsBtn.addEventListener('click', () => {
        if (confirm('Reset all parameters to default V60 settings?')) {
            brewMethodSelect.value = 'v60';
            const p = presets['v60'];
            coffeeDoseSlider.value = p.dose;
            coffeeDoseInput.value = p.dose;
            ratioSlider.value = p.ratio;
            ratioSettingInput.value = p.ratio;
            waterTempC.value = 92;
            waterTempF.value = 197.6;
            grindSizeSelect.value = p.grind;
            brewMinsInput.value = p.mins;
            brewSecsInput.value = p.secs;
            totalTimerSeconds = (p.mins * 60) + p.secs;
            resetTimer();
            updateBrewCalculations();
            updateWaterProfiler();
        }
    });

    // Initial setup
    updateBrewCalculations();
    updateWaterProfiler();
    renderLogs();
    resetTimer();
});
