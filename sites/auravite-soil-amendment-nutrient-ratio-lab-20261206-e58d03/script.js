// AuraVite Soil Amendment & Nutrient Ratio Laboratory

const AMENDMENT_TYPES = {
    bloodMeal: { name: 'Blood Meal (Organic N)', n: 12, p: 0, k: 0, cn: 4, costPerLb: 2.50, unitDefault: 'cups' },
    boneMeal: { name: 'Bone Meal (Organic P)', n: 3, p: 15, k: 0, cn: 10, costPerLb: 2.20, unitDefault: 'cups' },
    kelpMeal: { name: 'Kelp Meal (Potassium/Trace)', n: 1, p: 0.2, k: 2, cn: 25, costPerLb: 3.50, unitDefault: 'cups' },
    featherMeal: { name: 'Feather Meal (Slow N)', n: 13, p: 0, k: 0, cn: 3, costPerLb: 2.00, unitDefault: 'cups' },
    greensand: { name: 'Greensand (Minerals/K)', n: 0, p: 0.1, k: 3, cn: 99, costPerLb: 1.20, unitDefault: 'cups' },
    compost: { name: 'Compost (Balanced Living)', n: 1.5, p: 1, k: 1.5, cn: 15, costPerLb: 0.35, unitDefault: 'lbs' },
    alfalfaMeal: { name: 'Alfalfa Meal (Growth Stim)', n: 3, p: 1, k: 2, cn: 18, costPerLb: 1.80, unitDefault: 'cups' },
    woodAsh: { name: 'Wood Ash (Potassium/Lime)', n: 0, p: 1, k: 5, cn: 99, costPerLb: 0.80, unitDefault: 'cups' },
    rockPhosphate: { name: 'Soft Rock Phosphate', n: 0, p: 20, k: 0, cn: 99, costPerLb: 1.50, unitDefault: 'cups' },
    potassiumSulfate: { name: 'Sulfate of Potash', n: 0, p: 0, k: 50, cn: 99, costPerLb: 2.80, unitDefault: 'cups' }
};

// Approximate weight in grams per 1 cup for conversions
const CUP_WEIGHTS_OZ = {
    bloodMeal: 5.5,
    boneMeal: 6.0,
    kelpMeal: 4.8,
    featherMeal: 4.5,
    greensand: 8.0,
    compost: 4.0,
    alfalfaMeal: 4.2,
    woodAsh: 6.0,
    rockPhosphate: 8.5,
    potassiumSulfate: 9.0
};

let state = {
    bedShape: 'rect',
    length: 8,
    width: 4,
    diameter: 4,
    containerGallons: 15,
    containerCount: 5,
    depth: 10,
    amendments: [
        { id: 1, type: 'compost', amount: 30, unit: 'lbs' },
        { id: 2, type: 'bloodMeal', amount: 3, unit: 'cups' },
        { id: 3, type: 'boneMeal', amount: 4, unit: 'cups' }
    ]
};

document.addEventListener('DOMContentLoaded', () => {
    initUI();
    setupEventListeners();
    calculateAndRender();
});

function initUI() {
    renderAmendments();
}

function setupEventListeners() {
    document.getElementById('bedShape').addEventListener('change', (e) => {
        state.bedShape = e.target.value;
        document.getElementById('dimRect').style.display = state.bedShape === 'rect' ? 'block' : 'none';
        document.getElementById('dimCircle').style.display = state.bedShape === 'circle' ? 'block' : 'none';
        document.getElementById('dimContainer').style.display = state.bedShape === 'container' ? 'block' : 'none';
        calculateAndRender();
    });

    ['length', 'width', 'diameter', 'containerGallons', 'containerCount', 'depth'].forEach(id => {
        document.getElementById(id).addEventListener('input', (e) => {
            state[id] = parseFloat(e.target.value) || 0;
            calculateAndRender();
        });
    });

    document.getElementById('addAmendmentBtn').addEventListener('click', () => {
        state.amendments.push({
            id: Date.now(),
            type: 'bloodMeal',
            amount: 2,
            unit: 'cups'
        });
        renderAmendments();
        calculateAndRender();
    });

    document.querySelectorAll('[data-preset-add]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const type = e.target.getAttribute('data-preset-add');
            state.amendments.push({
                id: Date.now(),
                type: type,
                amount: 3,
                unit: AMENDMENT_TYPES[type].unitDefault
            });
            renderAmendments();
            calculateAndRender();
        });
    });

    // Modal handlers
    const modal = document.getElementById('presetModal');
    document.getElementById('presetModalBtn').addEventListener('click', () => modal.style.display = 'flex');
    document.getElementById('closeModalBtn').addEventListener('click', () => modal.style.display = 'none');
    window.addEventListener('click', (e) => {
        if (e.target === modal) modal.style.display = 'none';
    });

    document.querySelectorAll('.preset-card').forEach(card => {
        card.addEventListener('click', (e) => {
            const presetKey = card.getAttribute('data-preset');
            loadRecipePreset(presetKey);
            modal.style.display = 'none';
        });
    });

    // Export / Import
    document.getElementById('exportBtn').addEventListener('click', exportJSON);
    document.getElementById('importBtn').addEventListener('click', () => document.getElementById('importFile').click());
    document.getElementById('importFile').addEventListener('change', importJSON);
}

function renderAmendments() {
    const container = document.getElementById('amendmentsList');
    container.innerHTML = '';

    state.amendments.forEach((amend, index) => {
        const row = document.createElement('div');
        row.className = 'amendment-row';
        row.innerHTML = `
            <div class="amendment-top">
                <select class="amend-type-select" data-index="${index}">
                    ${Object.entries(AMENDMENT_TYPES).map(([key, val]) => `
                        <option value="${key}" ${amend.type === key ? 'selected' : ''}>${val.name}</option>
                    `).join('')}
                </select>
                <button class="delete-btn" data-index="${index}" title="Remove amendment">&times;</button>
            </div>
            <div class="amendment-bottom">
                <div class="form-group" style="margin-bottom:0;">
                    <label>Amount</label>
                    <input type="number" class="amend-amount-input" data-index="${index}" value="${amend.amount}" min="0.1" step="0.1">
                </div>
                <div class="form-group" style="margin-bottom:0;">
                    <label>Unit</label>
                    <select class="amend-unit-select" data-index="${index}">
                        <option value="cups" ${amend.unit === 'cups' ? 'selected' : ''}>Cups</option>
                        <option value="lbs" ${amend.unit === 'lbs' ? 'selected' : ''}>Pounds (lbs)</option>
                        <option value="oz" ${amend.unit === 'oz' ? 'selected' : ''}>Ounces (oz)</option>
                        <option value="grams" ${amend.unit === 'grams' ? 'selected' : ''}>Grams (g)</option>
                    </select>
                </div>
            </div>
        `;
        container.appendChild(row);
    });

    // Attach listeners to dynamic elements
    container.querySelectorAll('.amend-type-select').forEach(sel => {
        sel.addEventListener('change', (e) => {
            const idx = e.target.getAttribute('data-index');
            state.amendments[idx].type = e.target.value;
            calculateAndRender();
        });
    });

    container.querySelectorAll('.amend-amount-input').forEach(inp => {
        inp.addEventListener('input', (e) => {
            const idx = e.target.getAttribute('data-index');
            state.amendments[idx].amount = parseFloat(e.target.value) || 0;
            calculateAndRender();
        });
    });

    container.querySelectorAll('.amend-unit-select').forEach(sel => {
        sel.addEventListener('change', (e) => {
            const idx = e.target.getAttribute('data-index');
            state.amendments[idx].unit = e.target.value;
            calculateAndRender();
        });
    });

    container.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const idx = e.target.getAttribute('data-index');
            state.amendments.splice(idx, 1);
            renderAmendments();
            calculateAndRender();
        });
    });
}

function calculateSoilVolume() {
    let cuFt = 0;
    const depthFt = state.depth / 12;

    if (state.bedShape === 'rect') {
        cuFt = state.length * state.width * depthFt;
    } else if (state.bedShape === 'circle') {
        const radius = state.diameter / 2;
        cuFt = Math.PI * Math.pow(radius, 2) * depthFt;
    } else if (state.bedShape === 'container') {
        // 1 US gallon = 0.133681 cubic feet
        const cuFtPerGallon = 0.133681;
        cuFt = state.containerGallons * state.containerCount * cuFtPerGallon;
    }

    const cubicYards = cuFt / 27;
    // Average soil weight is ~70 lbs per cubic foot when moderately moist
    const totalWeightLbs = cuFt * 70;

    return { cuFt, cubicYards, totalWeightLbs };
}

function convertToPounds(amount, unit, type) {
    if (unit === 'lbs') return amount;
    if (unit === 'oz') return amount / 16;
    if (unit === 'grams') return amount / 453.592;
    
    if (unit === 'cups') {
        const ozPerCup = CUP_WEIGHTS_OZ[type] || 5.0;
        return (amount * ozPerCup) / 16;
    }
    return amount;
}

function calculateAndRender() {
    const vol = calculateSoilVolume();

    document.getElementById('statCuFt').innerText = `${vol.cuFt.toFixed(2)} cu ft`;
    document.getElementById('statWeight').innerText = `${Math.round(vol.totalWeightLbs)} lbs`;

    let totalN_oz = 0;
    let totalP_oz = 0;
    let totalK_oz = 0;
    let totalAmendmentLbs = 0;
    let totalCost = 0;
    let weightedCN = 0;
    let totalCNWeight = 0;

    state.amendments.forEach(amend => {
        const def = AMENDMENT_TYPES[amend.type];
        if (!def) return;

        const lbs = convertToPounds(amend.amount, amend.unit, amend.type);
        totalAmendmentLbs += lbs;
        totalCost += lbs * def.costPerLb;

        const oz = lbs * 16;
        totalN_oz += oz * (def.n / 100);
        totalP_oz += oz * (def.p / 100);
        totalK_oz += oz * (def.k / 100);

        if (def.cn < 90) {
            weightedCN += def.cn * lbs;
            totalCNWeight += lbs;
        }
    });

    const totalSoilAmendOz = totalAmendmentLbs * 16;
    const pctN = totalSoilAmendOz > 0 ? (totalN_oz / totalSoilAmendOz) * 100 : 0;
    const pctP = totalSoilAmendOz > 0 ? (totalP_oz / totalSoilAmendOz) * 100 : 0;
    const pctK = totalSoilAmendOz > 0 ? (totalK_oz / totalSoilAmendOz) * 100 : 0;

    document.getElementById('resN').innerText = `${pctN.toFixed(2)}%`;
    document.getElementById('resNWt').innerText = `${totalN_oz.toFixed(1)} oz`;

    document.getElementById('resP').innerText = `${pctP.toFixed(2)}%`;
    document.getElementById('resPWt').innerText = `${totalP_oz.toFixed(1)} oz`;

    document.getElementById('resK').innerText = `${pctK.toFixed(2)}%`;
    document.getElementById('resKWt').innerText = `${totalK_oz.toFixed(1)} oz`;

    const avgCN = totalCNWeight > 0 ? Math.round(weightedCN / totalCNWeight) : 0;
    document.getElementById('resCN').innerText = avgCN > 0 ? `${avgCN}:1` : 'N/A';
    document.getElementById('resTotalWeight').innerText = `${totalAmendmentLbs.toFixed(1)} lbs`;
    document.getElementById('resTotalCost').innerText = `$${totalCost.toFixed(2)}`;

    renderChart(pctN, pctP, pctK);
    updateWarnings(pctN, pctP, pctK, avgCN, totalAmendmentLbs);
}

function renderChart(n, p, k) {
    const canvas = document.getElementById('npkCanvas');
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const maxVal = Math.max(n, p, k, 5);
    const barWidth = 60;
    const spacing = 35;
    const startX = 35;
    const maxHeight = 85;

    const data = [
        { label: 'N', val: n, color: '#4ade80' },
        { label: 'P', val: p, color: '#60a5fa' },
        { label: 'K', val: k, color: '#f472b6' }
    ];

    data.forEach((item, i) => {
        const x = startX + i * (barWidth + spacing);
        const h = (item.val / maxVal) * maxHeight;
        const y = 110 - h;

        // Draw Bar
        ctx.fillStyle = item.color;
        ctx.fillRect(x, y, barWidth, h);

        // Draw Label
        ctx.fillStyle = '#94a3b8';
        ctx.font = '11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(item.label, x + barWidth / 2, 125);
        ctx.fillText(`${item.val.toFixed(1)}%`, x + barWidth / 2, y - 6);
    });
}

function updateWarnings(n, p, k, cn, totalLbs) {
    const warningText = document.getElementById('warningText');
    const warningsBox = document.getElementById('aiWarnings');

    if (totalLbs === 0) {
        warningText.innerText = 'Add amendment inputs to evaluate nutrient balance and potential toxicity flags.';
        warningsBox.style.backgroundColor = 'var(--warning-bg)';
        warningsBox.style.borderColor = 'var(--warning-border)';
        return;
    }

    let messages = [];

    if (n > 4.0) {
        messages.push('⚠️ High Nitrogen level detected. Risk of lush foliage with reduced fruit setting or potential root burn.');
    }
    if (p > 5.0) {
        messages.push('⚠️ High Phosphorus concentration. May lock out essential micronutrients like Iron and Zinc.');
    }
    if (k > 8.0) {
        messages.push('⚠️ High Potassium levels can inhibit Calcium and Magnesium uptake.');
    }
    if (cn > 0 && cn < 12) {
        messages.push('⚠️ Low C:N ratio (<12:1). Rapid organic matter decomposition may release excess nitrogen quickly.');
    } else if (cn > 30) {
        messages.push('⚠️ High C:N ratio (>30:1). Soil microbes may temporarily immobilize available nitrogen.');
    }

    if (messages.length === 0) {
        warningText.innerText = '✨ Optimal balanced N-P-K ratios and healthy carbon-to-nitrogen profile for thriving plant growth.';
        warningsBox.style.backgroundColor = 'rgba(74, 222, 128, 0.1)';
        warningsBox.style.borderColor = 'rgba(74, 222, 128, 0.3)';
    } else {
        warningText.innerHTML = messages.join('<br>');
        warningsBox.style.backgroundColor = 'var(--warning-bg)';
        warningsBox.style.borderColor = 'var(--warning-border)';
    }
}

function loadRecipePreset(presetKey) {
    if (presetKey === 'veggie') {
        state.amendments = [
            { id: 1, type: 'compost', amount: 40, unit: 'lbs' },
            { id: 2, type: 'bloodMeal', amount: 4, unit: 'cups' },
            { id: 3, type: 'kelpMeal', amount: 2, unit: 'cups' }
        ];
    } else if (presetKey === 'root') {
        state.amendments = [
            { id: 1, type: 'compost', amount: 25, unit: 'lbs' },
            { id: 2, type: 'boneMeal', amount: 5, unit: 'cups' },
            { id: 3, type: 'greensand', amount: 4, unit: 'cups' }
        ];
    } else if (presetKey === 'bloom') {
        state.amendments = [
            { id: 1, type: 'compost', amount: 30, unit: 'lbs' },
            { id: 2, type: 'boneMeal', amount: 4, unit: 'cups' },
            { id: 3, type: 'potassiumSulfate', amount: 2, unit: 'cups' }
        ];
    } else if (presetKey === 'organic') {
        state.amendments = [
            { id: 1, type: 'compost', amount: 50, unit: 'lbs' },
            { id: 2, type: 'alfalfaMeal', amount: 4, unit: 'cups' },
            { id: 3, type: 'kelpMeal', amount: 3, unit: 'cups' },
            { id: 4, type: 'boneMeal', amount: 3, unit: 'cups' }
        ];
    }
    renderAmendments();
    calculateAndRender();
}

function exportJSON() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", "auravite_soil_recipe.json");
    document.body.appendChild(dlAnchor);
    dlAnchor.click();
    dlAnchor.remove();
}

function importJSON(e) {
    const fileReader = new FileReader();
    if (e.target.files[0]) {
        fileReader.readAsText(e.target.files[0], "UTF-8");
        fileReader.onload = (event) => {
            try {
                const parsed = JSON.parse(event.target.result);
                if (parsed.bedShape && parsed.amendments) {
                    state = parsed;
                    document.getElementById('bedShape').value = state.bedShape;
                    document.getElementById('length').value = state.length;
                    document.getElementById('width').value = state.width;
                    document.getElementById('diameter').value = state.diameter;
                    document.getElementById('containerGallons').value = state.containerGallons;
                    document.getElementById('containerCount').value = state.containerCount;
                    document.getElementById('depth').value = state.depth;

                    document.getElementById('dimRect').style.display = state.bedShape === 'rect' ? 'block' : 'none';
                    document.getElementById('dimCircle').style.display = state.bedShape === 'circle' ? 'block' : 'none';
                    document.getElementById('dimContainer').style.display = state.bedShape === 'container' ? 'block' : 'none';

                    renderAmendments();
                    calculateAndRender();
                } else {
                    alert('Invalid JSON file format.');
                }
            } catch (err) {
                alert('Error parsing JSON file.');
            }
        };
    }
}
