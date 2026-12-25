document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const raceDistanceSelect = document.getElementById('race-distance');
    const customDistanceGroup = document.getElementById('custom-distance-group');
    const customDistanceInput = document.getElementById('custom-distance');
    const customUnitLabel = document.getElementById('custom-unit-label');
    
    const unitButtons = document.querySelectorAll('[data-unit]');
    const modeButtons = document.querySelectorAll('[data-mode]');
    
    const goalTimeInputs = document.getElementById('goal-time-inputs');
    const targetPaceInputs = document.getElementById('target-pace-inputs');
    const paceUnitLabel = document.querySelector('.pace-unit-label');
    
    const goalHoursInput = document.getElementById('goal-hours');
    const goalMinutesInput = document.getElementById('goal-minutes');
    const goalSecondsInput = document.getElementById('goal-seconds');
    
    const paceMinutesInput = document.getElementById('pace-minutes');
    const paceSecondsInput = document.getElementById('pace-seconds');
    
    const strategySelect = document.getElementById('strategy');
    const runnerWeightInput = document.getElementById('runner-weight');
    const weightUnitSpan = document.querySelector('.weight-unit');
    const fuelingIntervalSelect = document.getElementById('fueling-interval');
    
    // Results Output Elements
    const resAvgPace = document.getElementById('res-avg-pace');
    const resSpeedKmh = document.getElementById('res-speed-kmh');
    const resFinishTime = document.getElementById('res-finish-time');
    const resStrategyBadge = document.getElementById('res-strategy-badge');
    const resCalories = document.getElementById('res-calories');
    const resSweat = document.getElementById('res-sweat');
    
    const splitCountLabel = document.getElementById('split-count-label');
    const splitsTbody = document.getElementById('splits-tbody');
    
    const btnSavePlan = document.getElementById('btn-save-plan');
    const btnExport = document.getElementById('btn-export');
    const btnClearSaved = document.getElementById('btn-clear-saved');
    const savedPlansContainer = document.getElementById('saved-plans-container');
    const savedCountSpan = document.getElementById('saved-count');

    // State
    let unitSystem = 'km'; // 'km' or 'mi'
    let calcMode = 'time'; // 'time' or 'pace'
    let savedPlans = JSON.parse(localStorage.getItem('aurapace_saved_plans') || '[]');

    // Conversion constants
    const KM_TO_MILES = 0.621371;
    const MILES_TO_KM = 1.60934;

    // Initialize UI
    updateUnitLabels();
    renderSavedPlans();
    calculateAndRender();

    // Event Listeners
    raceDistanceSelect.addEventListener('change', () => {
        if (raceDistanceSelect.value === 'custom') {
            customDistanceGroup.style.display = 'block';
        } else {
            customDistanceGroup.style.display = 'none';
        }
        calculateAndRender();
    });

    customDistanceInput.addEventListener('input', calculateAndRender);
    goalHoursInput.addEventListener('input', calculateAndRender);
    goalMinutesInput.addEventListener('input', calculateAndRender);
    goalSecondsInput.addEventListener('input', calculateAndRender);
    paceMinutesInput.addEventListener('input', calculateAndRender);
    paceSecondsInput.addEventListener('input', calculateAndRender);
    strategySelect.addEventListener('change', calculateAndRender);
    runnerWeightInput.addEventListener('input', calculateAndRender);
    fuelingIntervalSelect.addEventListener('change', calculateAndRender);

    // Unit System Buttons
    unitButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            unitButtons.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            const newUnit = e.target.getAttribute('data-unit');
            if (newUnit !== unitSystem) {
                convertUnitSystem(unitSystem, newUnit);
                unitSystem = newUnit;
                updateUnitLabels();
                calculateAndRender();
            }
        });
    });

    // Mode Buttons
    modeButtons.forEach(btn => {
        btn.addEventListener('click', (e) => {
            modeButtons.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            calcMode = e.target.getAttribute('data-mode');
            if (calcMode === 'time') {
                goalTimeInputs.style.display = 'block';
                targetPaceInputs.style.display = 'none';
            } else {
                goalTimeInputs.style.display = 'none';
                targetPaceInputs.style.display = 'block';
            }
            calculateAndRender();
        });
    });

    btnSavePlan.addEventListener('click', saveCurrentPlan);
    btnExport.addEventListener('click', exportToCSV);
    btnClearSaved.addEventListener('click', clearAllSavedPlans);

    function updateUnitLabels() {
        customUnitLabel.textContent = unitSystem;
        paceUnitLabel.textContent = unitSystem;
        weightUnitSpan.textContent = unitSystem === 'mi' ? 'lbs' : 'kg';
        if (unitSystem === 'mi' && runnerWeightInput.value === '70') {
            runnerWeightInput.value = '155';
        } else if (unitSystem === 'km' && runnerWeightInput.value === '155') {
            runnerWeightInput.value = '70';
        }
    }

    function convertUnitSystem(oldU, newU) {
        // Convert custom distance if custom selected
        if (raceDistanceSelect.value === 'custom') {
            let val = parseFloat(customDistanceInput.value) || 0;
            if (oldU === 'km' && newU === 'mi') {
                customDistanceInput.value = (val * KM_TO_MILES).toFixed(2);
            } else if (oldU === 'mi' && newU === 'km') {
                customDistanceInput.value = (val * MILES_TO_KM).toFixed(2);
            }
        }
    }

    function getSelectedDistanceKm() {
        const val = raceDistanceSelect.value;
        if (val === 'custom') {
            const raw = parseFloat(customDistanceInput.value) || 1;
            return unitSystem === 'mi' ? raw * MILES_TO_KM : raw;
        }
        const parsed = parseFloat(val);
        return unitSystem === 'mi' ? parsed * MILES_TO_KM : parsed;
    }

    function getSelectedDistanceInCurrentUnit() {
        const km = getSelectedDistanceKm();
        return unitSystem === 'mi' ? km * KM_TO_MILES : km;
    }

    function calculateAndRender() {
        const distanceKm = getSelectedDistanceKm();
        const distanceUnits = getSelectedDistanceInCurrentUnit();
        const weightVal = parseFloat(runnerWeightInput.value) || (unitSystem === 'mi' ? 150 : 70);
        const weightKg = unitSystem === 'mi' ? weightVal * 0.453592 : weightVal;

        let totalSeconds = 0;
        let paceSecondsPerKm = 0;

        if (calcMode === 'time') {
            const hrs = parseInt(goalHoursInput.value) || 0;
            const mins = parseInt(goalMinutesInput.value) || 0;
            const secs = parseInt(goalSecondsInput.value) || 0;
            totalSeconds = (hrs * 3600) + (mins * 60) + secs;
            if (totalSeconds <= 0) totalSeconds = 1;
            paceSecondsPerKm = totalSeconds / distanceKm;
        } else {
            const pMins = parseInt(paceMinutesInput.value) || 0;
            const pSecs = parseInt(paceSecondsInput.value) || 0;
            const paceSecsPerUnit = (pMins * 60) + pSecs;
            const paceSecsPerKmCalc = unitSystem === 'mi' ? paceSecsPerUnit * KM_TO_MILES : paceSecsPerUnit;
            paceSecondsPerKm = paceSecsPerKmCalc;
            totalSeconds = paceSecondsPerKm * distanceKm;
        }

        // Average pace in current unit
        const avgPaceSecsPerKm = paceSecondsPerKm;
        const avgPaceSecsPerUnit = unitSystem === 'mi' ? avgPaceSecsPerKm * MILES_TO_KM : avgPaceSecsPerKm;
        resAvgPace.textContent = formatPace(avgPaceSecsPerUnit);

        // Speed km/h or mph
        const speedKmh = distanceKm / (totalSeconds / 3600);
        const speedDisplay = unitSystem === 'mi' ? speedKmh * KM_TO_MILES : speedKmh;
        const speedUnitStr = unitSystem === 'mi' ? 'mph' : 'km/h';
        resSpeedKmh.textContent = `${speedDisplay.toFixed(2)} ${speedUnitStr}`;

        // Finish time
        resFinishTime.textContent = formatDuration(totalSeconds);
        resStrategyBadge.textContent = strategySelect.options[strategySelect.selectedIndex].text.split(' ')[0] + ' Split';

        // Calories estimation (approx 1 kcal per kg per km)
        const calories = Math.round(weightKg * distanceKm * 1.036);
        resCalories.textContent = calories.toLocaleString();

        // Sweat loss estimation (approx 0.8L to 1.4L per hour depending on speed)
        const hoursDuration = totalSeconds / 3600;
        const sweatLiters = hoursDuration * 0.95;
        const sweatOz = sweatLiters * 33.814;
        resSweat.textContent = `${sweatLiters.toFixed(1)} L (${Math.round(sweatOz)} oz)`;

        // Build splits
        buildSplitsTable(distanceUnits, paceSecondsPerKm, totalSeconds);
    }

    function formatDuration(totalSecs) {
        const h = Math.floor(totalSecs / 3600);
        const m = Math.floor((totalSecs % 3600) / 60);
        const s = Math.round(totalSecs % 60);
        return `${pad(h)}:${pad(m)}:${pad(s)}`;
    }

    function formatDurationShort(totalSecs) {
        const h = Math.floor(totalSecs / 3600);
        const m = Math.floor((totalSecs % 3600) / 60);
        const s = Math.round(totalSecs % 60);
        if (h > 0) {
            return `${h}:${pad(m)}:${pad(s)}`;
        }
        return `${m}:${pad(s)}`;
    }

    function formatPace(totalSecs) {
        const m = Math.floor(totalSecs / 60);
        const s = Math.round(totalSecs % 60);
        return `${m}:${pad(s)} /${unitSystem}`;
    }

    function pad(num) {
        return num < 10 ? '0' + num : num;
    }

    function buildSplitsTable(totalDistanceUnits, basePaceSecsPerKm, totalGoalSeconds) {
        splitsTbody.innerHTML = '';
        const strategy = strategySelect.value;
        const fuelingVal = fuelingIntervalSelect.value;

        let step = 1;
        if (totalDistanceUnits > 25) step = 5;
        else if (totalDistanceUnits > 10) step = 2;
        else step = 1;

        let currentDist = 0;
        let cumulativeTime = 0;
        let splitIndex = 1;

        const splitsData = [];

        while (currentDist < totalDistanceUnits - 0.001) {
            let nextDist = Math.min(currentDist + step, totalDistanceUnits);
            let distSpan = nextDist - currentDist;

            // Calculate pacing adjustment
            let progressRatio = nextDist / totalDistanceUnits;
            let splitPaceMultiplier = 1.0;

            if (strategy === 'negative') {
                // Starts 5% slower (1.05) and finishes 5% faster (0.95)
                splitPaceMultiplier = 1.05 - (0.10 * progressRatio);
            } else if (strategy === 'positive') {
                // Starts 5% faster (0.95) and finishes 5% slower (1.05)
                splitPaceMultiplier = 0.95 + (0.10 * progressRatio);
            } else if (strategy === 'hills') {
                // Simulated slight variation for hills
                splitPaceMultiplier = 1.0 + (Math.sin(splitIndex * 1.5) * 0.04);
            }

            const pacePerKmForSplit = basePaceSecsPerKm * splitPaceMultiplier;
            const pacePerUnitForSplit = unitSystem === 'mi' ? pacePerKmForSplit * MILES_TO_KM : pacePerKmForSplit;
            const splitTimeSecs = pacePerUnitForSplit * distSpan;

            cumulativeTime += splitTimeSecs;

            // Fueling check
            let note = '-';
            if (fuelingVal !== 'none') {
                if (fuelingVal === 'half') {
                    if (Math.abs(nextDist - (totalDistanceUnits / 2)) < 0.2) {
                        note = '⚡ Fuel / Gel & Hydration';
                    }
                } else {
                    let intervalNum = parseFloat(fuelingVal);
                    if (Math.abs((nextDist % intervalNum)) < 0.15 || Math.abs(nextDist - totalDistanceUnits) < 0.05) {
                        if (nextDist < totalDistanceUnits) {
                            note = '💧 Water & Energy Gel';
                        } else {
                            note = '🏁 Finish Line Sprint!';
                        }
                    }
                }
            }

            splitsData.push({
                index: splitIndex,
                distanceStr: `${nextDist.toFixed(1)} ${unitSystem}`,
                paceStr: formatPace(pacePerUnitForSplit).replace(` /${unitSystem}`, ''),
                splitTimeStr: formatDurationShort(splitTimeSecs),
                elapsedStr: formatDuration(cumulativeTime),
                note: note
            });

            currentDist = nextDist;
            splitIndex++;
        }

        splitCountLabel.textContent = `${splitsData.length} splits`;

        splitsData.forEach(row => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>#${row.index}</strong></td>
                <td>${row.distanceStr}</td>
                <td>${row.paceStr} /${unitSystem}</td>
                <td>${row.splitTimeStr}</td>
                <td>${row.elapsedStr}</td>
                <td>${row.note}</td>
            `;
            splitsTbody.appendChild(tr);
        });
    }

    function saveCurrentPlan() {
        const distName = raceDistanceSelect.options[raceDistanceSelect.selectedIndex].text;
        const finishTime = resFinishTime.textContent;
        const avgPace = resAvgPace.textContent;
        const strategy = strategySelect.options[strategySelect.selectedIndex].text;
        
        const plan = {
            id: Date.now(),
            title: `${distName} (${strategy.split(' ')[0]})`,
            distance: distName,
            finishTime: finishTime,
            avgPace: avgPace,
            strategy: strategy,
            unit: unitSystem,
            date: new Date().toLocaleDateString()
        };

        savedPlans.unshift(plan);
        if (savedPlans.length > 10) savedPlans.pop();
        localStorage.setItem('aurapace_saved_plans', JSON.stringify(savedPlans));
        renderSavedPlans();
    }

    function renderSavedPlans() {
        savedCountSpan.textContent = savedPlans.length;
        if (savedPlans.length === 0) {
            savedPlansContainer.innerHTML = '<p class="empty-notice">No saved race plans yet. Configure your race and click \'Save Plan\'.</p>';
            return;
        }

        savedPlansContainer.innerHTML = '';
        savedPlans.forEach(plan => {
            const card = document.createElement('div');
            card.className = 'saved-card';
            card.innerHTML = `
                <div class="saved-card-title">
                    <span>${plan.title}</span>
                    <span class="badge">${plan.date}</span>
                </div>
                <div class="saved-card-details">
                    Goal Time: <strong>${plan.finishTime}</strong> | Pace: <strong>${plan.avgPace}</strong>
                </div>
                <div class="saved-card-actions">
                    <button class="btn btn-secondary btn-sm" onclick="loadPlan(${plan.id})">Load</button>
                    <button class="btn btn-secondary btn-sm" onclick="deletePlan(${plan.id})">Delete</button>
                </div>
            `;
            savedPlansContainer.appendChild(card);
        });
    }

    window.deletePlan = function(id) {
        savedPlans = savedPlans.filter(p => p.id !== id);
        localStorage.setItem('aurapace_saved_plans', JSON.stringify(savedPlans));
        renderSavedPlans();
    };

    window.loadPlan = function(id) {
        const plan = savedPlans.find(p => p.id === id);
        if (!plan) return;
        alert(`Loaded plan: ${plan.title}\nFinish Time: ${plan.finishTime}\nPace: ${plan.avgPace}`);
    };

    function clearAllSavedPlans() {
        if (confirm('Are you sure you want to clear all saved race plans?')) {
            savedPlans = [];
            localStorage.removeItem('aurapace_saved_plans');
            renderSavedPlans();
        }
    }

    function exportToCSV() {
        let csvContent = "data:text/csv;charset=utf-8,";
        csvContent += "Split,Distance,Split Pace,Split Time,Elapsed Time,Notes\n";

        const rows = splitsTbody.querySelectorAll('tr');
        rows.forEach(row => {
            const cols = row.querySelectorAll('td');
            const data = Array.from(cols).map(c => `"${c.textContent.replace(/\n/g, '').trim()}"` );
            csvContent += data.join(",") + "\n";
        });

        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `aurapace_splits_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
});
