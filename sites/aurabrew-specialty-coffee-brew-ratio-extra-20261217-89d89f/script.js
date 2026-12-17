document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const brewMethodSelect = document.getElementById('brew-method');
    const inputModeSelect = document.getElementById('input-mode');
    const primaryInput = document.getElementById('primary-input');
    const primaryLabel = document.getElementById('primary-label');
    const ratioSlider = document.getElementById('ratio-slider');
    const ratioValSpan = document.getElementById('ratio-val');
    const ratioGroup = document.getElementById('ratio-group');
    const waterTempInput = document.getElementById('water-temp');
    const grindSizeSelect = document.getElementById('grind-size');
    const brewTdsInput = document.getElementById('brew-tds');
    const beverageWeightInput = document.getElementById('beverage-weight');
    const recipeNameInput = document.getElementById('recipe-name');
    const btnSaveRecipe = document.getElementById('btn-save-recipe');
    const btnClearRecipes = document.getElementById('btn-clear-recipes');
    const btnBackup = document.getElementById('btn-backup');
    const importFile = document.getElementById('import-file');

    // Results Elements
    const resCoffee = document.getElementById('res-coffee');
    const resCoffeeOz = document.getElementById('res-coffee-oz');
    const resWater = document.getElementById('res-water');
    const resWaterOz = document.getElementById('res-water-oz');
    const resEy = document.getElementById('res-ey');
    const resEyStatus = document.getElementById('res-ey-status');
    const resTds = document.getElementById('res-tds');
    const methodBadge = document.getElementById('method-badge');
    const stepsContainer = document.getElementById('steps-container');
    const recipesTbody = document.getElementById('recipes-tbody');
    const emptyRecipes = document.getElementById('empty-recipes');

    // Modal Elements
    const btnTimerModal = document.getElementById('btn-timer-modal');
    const timerModal = document.getElementById('timer-modal');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const timerClock = document.getElementById('timer-clock');
    const timerStepName = document.getElementById('timer-step-name');
    const timerProgressFill = document.getElementById('timer-progress-fill');
    const timerStart = document.getElementById('timer-start');
    const timerPause = document.getElementById('timer-pause');
    const timerReset = document.getElementById('timer-reset');
    const timerInstructionsList = document.getElementById('timer-instructions-list');

    const toast = document.getElementById('toast');

    // Method default ratios
    const methodRatios = {
        v60: 16,
        chemex: 16.5,
        frenchpress: 15,
        aeropress: 12,
        espresso: 2,
        custom: 16
    };

    const methodNames = {
        v60: 'Pour Over (V60)',
        chemex: 'Chemex',
        frenchpress: 'French Press',
        aeropress: 'AeroPress',
        espresso: 'Espresso',
        custom: 'Custom Brew'
    };

    // State
    let recipes = [];
    let currentTimerSeconds = 0;
    let timerInterval = null;
    let isTimerRunning = false;
    let activeTimerSteps = [];

    // Load from LocalStorage
    function loadLocalStorage() {
        const saved = localStorage.getItem('aurabrew_recipes');
        if (saved) {
            try {
                recipes = JSON.parse(saved);
            } catch (e) {
                recipes = [];
            }
        }
    }

    function saveLocalStorage() {
        localStorage.setItem('aurabrew_recipes', JSON.stringify(recipes));
    }

    // Show Toast
    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }

    // Calculation Engine
    function calculate() {
        const method = brewMethodSelect.value;
        const mode = inputModeSelect.value;
        const primaryVal = parseFloat(primaryInput.value) || 0;
        let ratio = parseFloat(ratioSlider.value);

        if (method !== 'custom') {
            ratio = methodRatios[method];
            ratioSlider.value = ratio;
            ratioGroup.style.display = 'none';
        } else {
            ratioGroup.style.display = 'block';
        }

        ratioValSpan.textContent = ratio.toFixed(1);

        let coffee = 0;
        let water = 0;

        if (mode === 'coffee') {
            coffee = primaryVal;
            water = coffee * ratio;
        } else if (mode === 'water') {
            water = primaryVal;
            coffee = ratio > 0 ? water / ratio : 0;
        } else if (mode === 'cups') {
            // Standard cup ~ 250ml
            water = primaryVal * 250;
            coffee = ratio > 0 ? water / ratio : 0;
        }

        // Update UI Outputs
        resCoffee.textContent = coffee.toFixed(1) + ' g';
        resCoffeeOz.textContent = (coffee * 0.035274).toFixed(2) + ' oz';
        
        resWater.textContent = water.toFixed(1) + ' g';
        resWaterOz.textContent = (water * 0.033814).toFixed(2) + ' fl oz';

        // Extraction Calculations
        const tds = parseFloat(brewTdsInput.value) || 0;
        const bevWeight = parseFloat(beverageWeightInput.value) || water;
        
        // EY formula = (Beverage Weight * TDS) / Coffee Dose
        let ey = 0;
        if (coffee > 0) {
            ey = (bevWeight * (tds / 100)) / coffee * 100;
        }

        resTds.textContent = tds.toFixed(2) + ' %';
        resEy.textContent = ey.toFixed(2) + ' %';

        if (ey < 18 && ey > 0) {
            resEyStatus.textContent = 'Underextracted (Sour)';
            resEyStatus.style.color = 'var(--warning-color)';
        } else if (ey > 22) {
            resEyStatus.textContent = 'Overextracted (Bitter)';
            resEyStatus.style.color = 'var(--danger-color)';
        } else if (ey >= 18 && ey <= 22) {
            resEyStatus.textContent = 'Optimal Extraction (Sweet & Balanced)';
            resEyStatus.style.color = 'var(--success-color)';
        } else {
            resEyStatus.textContent = 'Awaiting Refraction Data';
            resEyStatus.style.color = 'var(--text-secondary)';
        }

        methodBadge.textContent = methodNames[method];

        generateSteps(method, coffee, water);
    }

    // Generate Pour Steps / Recipe breakdown
    function generateSteps(method, coffee, water) {
        stepsContainer.innerHTML = '';
        activeTimerSteps = [];

        let steps = [];

        if (method === 'v60' || method === 'chemex') {
            const bloomWater = Math.min(coffee * 2.5, water * 0.2);
            const remaining = water - bloomWater;
            const pour2 = remaining * 0.5;
            const pour3 = remaining * 0.5;

            steps = [
                { time: '0:00', title: 'Bloom Phase', desc: 'Pour water evenly over coffee grounds. Swirl gently.', water: bloomWater.toFixed(1) + ' g', seconds: 0 },
                { time: '0:45', title: 'First Main Pour', desc: 'Spiral pour from center outward to target water weight.', water: (bloomWater + pour2).toFixed(1) + ' g', seconds: 45 },
                { time: '1:30', title: 'Second Final Pour', desc: 'Steady center pour to final target weight. Gentle swirl.', water: water.toFixed(1) + ' g', seconds: 90 },
                { time: '3:00', title: 'Drawdown Complete', desc: 'Flat bed of coffee achieved. Enjoy your brew!', water: water.toFixed(1) + ' g', seconds: 180 }
            ];
        } else if (method === 'frenchpress') {
            steps = [
                { time: '0:00', title: 'Initial Fill & Stir', desc: 'Pour all hot water over grounds ensuring full saturation. Stir vigorously.', water: water.toFixed(1) + ' g', seconds: 0 },
                { time: '4:00', title: 'Break Crust & Scoop', desc: 'Gently stir crust 3 times, skim foam, insert plunger just below surface.', water: water.toFixed(1) + ' g', seconds: 240 },
                { time: '5:00', title: 'Press & Serve', desc: 'Slowly plunge all the way down and decant immediately.', water: water.toFixed(1) + ' g', seconds: 300 }
            ];
        } else if (method === 'aeropress') {
            steps = [
                { time: '0:00', title: 'Inverted Fill & Stir', desc: 'Add coffee and all water. Stir 10 times briskly.', water: water.toFixed(1) + ' g', seconds: 0 },
                { time: '1:15', title: 'Attach Cap & Flip', desc: 'Secure filter cap tightly and flip onto server.', water: water.toFixed(1) + ' g', seconds: 75 },
                { time: '1:30', title: 'Gentle Press', desc: 'Steady downward press for 30 seconds until hiss.', water: water.toFixed(1) + ' g', seconds: 90 }
            ];
        } else if (method === 'espresso') {
            steps = [
                { time: '0:00', title: 'Pre-infusion / Extraction Start', desc: 'Pump engaged. Monitor flow for tiger striping.', water: '0 g', seconds: 0 },
                { time: '0:28', title: 'Target Yield Achieved', desc: 'Cut shot when target beverage weight is reached.', water: water.toFixed(1) + ' g', seconds: 28 }
            ];
        } else {
            steps = [
                { time: '0:00', title: 'Brew Start', desc: 'Combine coffee and water.', water: water.toFixed(1) + ' g', seconds: 0 },
                { time: '2:00', title: 'Brew Completion', desc: 'Extraction finished.', water: water.toFixed(1) + ' g', seconds: 120 }
            ];
        }

        activeTimerSteps = steps;

        steps.forEach(s => {
            const div = document.createElement('div');
            div.className = 'step-item';
            div.innerHTML = `
                <div class="step-info">
                    <span class="step-title">${s.time} - ${s.title}</span>
                    <span class="step-desc">${s.desc}</span>
                </div>
                <span class="step-water">${s.water}</span>
            `;
            stepsContainer.appendChild(div);
        });
    }

    // Input mode changes label
    inputModeSelect.addEventListener('change', () => {
        const mode = inputModeSelect.value;
        if (mode === 'coffee') {
            primaryLabel.textContent = 'Coffee Dose (g)';
            primaryInput.value = '20';
        } else if (mode === 'water') {
            primaryLabel.textContent = 'Water Weight (g)';
            primaryInput.value = '320';
        } else if (mode === 'cups') {
            primaryLabel.textContent = 'Target Cups';
            primaryInput.value = '2';
        }
        calculate();
    });

    brewMethodSelect.addEventListener('change', () => {
        const method = brewMethodSelect.value;
        if (method !== 'custom') {
            ratioSlider.value = methodRatios[method];
        }
        calculate();
    });

    ratioSlider.addEventListener('input', calculate);
    primaryInput.addEventListener('input', calculate);
    waterTempInput.addEventListener('input', calculate);
    grindSizeSelect.addEventListener('change', calculate);
    brewTdsInput.addEventListener('input', calculate);
    beverageWeightInput.addEventListener('input', calculate);

    // Save Recipe
    btnSaveRecipe.addEventListener('click', () => {
        const name = recipeNameInput.value.trim() || `${methodNames[brewMethodSelect.value]} Recipe`;
        const method = brewMethodSelect.value;
        const coffee = primaryInput.value;
        const ratio = ratioSlider.value;
        const water = resWater.textContent;

        const newRecipe = {
            id: Date.now(),
            name,
            method: methodNames[method],
            coffee: coffee + 'g',
            water,
            ratio: '1:' + ratio
        };

        recipes.push(newRecipe);
        saveLocalStorage();
        renderRecipes();
        showToast('Recipe successfully saved to library!');
        recipeNameInput.value = '';
    });

    btnClearRecipes.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all saved recipes?')) {
            recipes = [];
            saveLocalStorage();
            renderRecipes();
            showToast('All recipes cleared.');
        }
    });

    function renderRecipes() {
        recipesTbody.innerHTML = '';
        if (recipes.length === 0) {
            emptyRecipes.classList.remove('hidden');
            return;
        }
        emptyRecipes.classList.add('hidden');

        recipes.forEach(r => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${r.name}</strong></td>
                <td>${r.method}</td>
                <td>${r.coffee}</td>
                <td>${r.water}</td>
                <td>${r.ratio}</td>
                <td>
                    <button class="btn btn-outline btn-sm" data-id="${r.id}">Load</button>
                    <button class="btn btn-text btn-sm" data-delete="${r.id}">Delete</button>
                </td>
            `;
            recipesTbody.appendChild(tr);
        });

        // Bind table action buttons
        recipesTbody.querySelectorAll('[data-id]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = Number(e.target.getAttribute('data-id'));
                const rec = recipes.find(item => item.id === id);
                if (rec) {
                    showToast(`Loaded recipe: ${rec.name}`);
                }
            });
        });

        recipesTbody.querySelectorAll('[data-delete]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = Number(e.target.getAttribute('data-delete'));
                recipes = recipes.filter(item => item.id !== id);
                saveLocalStorage();
                renderRecipes();
                showToast('Recipe deleted.');
            });
        });
    }

    // Backup / Restore JSON
    btnBackup.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(recipes, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `aurabrew_backup_${Date.now()}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        showToast('Recipe backup downloaded successfully.');
    });

    importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(evt) {
            try {
                const imported = JSON.parse(evt.target.result);
                if (Array.isArray(imported)) {
                    recipes = imported;
                    saveLocalStorage();
                    renderRecipes();
                    showToast('Recipes successfully restored!');
                } else {
                    alert('Invalid backup format.');
                }
            } catch (err) {
                alert('Failed to parse JSON file.');
            }
        };
        reader.readAsText(file);
        importFile.value = '';
    });

    // Timer Modal Logic
    btnTimerModal.addEventListener('click', () => {
        timerModal.classList.add('active');
        timerModal.setAttribute('aria-hidden', 'false');
        populateTimerInstructions();
        resetTimerState();
    });

    btnCloseModal.addEventListener('click', () => {
        closeTimerModal();
    });

    window.addEventListener('click', (e) => {
        if (e.target === timerModal) {
            closeTimerModal();
        }
    });

    function closeTimerModal() {
        timerModal.classList.remove('active');
        timerModal.setAttribute('aria-hidden', 'true');
        pauseTimer();
    }

    function populateTimerInstructions() {
        timerInstructionsList.innerHTML = '';
        activeTimerSteps.forEach((s, idx) => {
            const li = document.createElement('li');
            li.id = `timer-step-${idx}`;
            li.innerHTML = `<span>${s.time} - ${s.title}</span><span>${s.water}</span>`;
            timerInstructionsList.appendChild(li);
        });
    }

    timerStart.addEventListener('click', () => {
        if (!isTimerRunning) {
            startTimer();
        }
    });

    timerPause.addEventListener('click', () => {
        pauseTimer();
    });

    timerReset.addEventListener('click', () => {
        resetTimerState();
    });

    function startTimer() {
        isTimerRunning = true;
        timerStart.disabled = true;
        timerPause.disabled = false;

        timerInterval = setInterval(() => {
            currentTimerSeconds++;
            updateTimerDisplay();
        }, 1000);
    }

    function pauseTimer() {
        isTimerRunning = false;
        clearInterval(timerInterval);
        timerStart.disabled = false;
        timerPause.disabled = true;
    }

    function resetTimerState() {
        pauseTimer();
        currentTimerSeconds = 0;
        updateTimerDisplay();
    }

    function updateTimerDisplay() {
        const mins = Math.floor(currentTimerSeconds / 60);
        const secs = currentTimerSeconds % 60;
        timerClock.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

        // Determine active step
        let currentStepObj = activeTimerSteps[0];
        let activeIdx = 0;

        for (let i = 0; i < activeTimerSteps.length; i++) {
            if (currentTimerSeconds >= activeTimerSteps[i].seconds) {
                currentStepObj = activeTimerSteps[i];
                activeIdx = i;
            }
        }

        if (currentStepObj) {
            timerStepName.textContent = currentStepObj.title + ' (' + currentStepObj.water + ')';
        }

        // Highlight list
        const listItems = timerInstructionsList.querySelectorAll('li');
        listItems.forEach((li, idx) => {
            if (idx === activeIdx) {
                li.classList.add('active-step');
            } else {
                li.classList.remove('active-step');
            }
        });

        // Progress bar calculation based on last step
        const totalDuration = activeTimerSteps.length > 0 ? activeTimerSteps[activeTimerSteps.length - 1].seconds + 30 : 180;
        const progress = Math.min((currentTimerSeconds / totalDuration) * 100, 100);
        timerProgressFill.style.width = progress + '%';
    }

    // Initial setup
    loadLocalStorage();
    calculate();
    renderRecipes();
});
