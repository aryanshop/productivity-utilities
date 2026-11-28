document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const principalInput = document.getElementById('principal');
    const monthlyInput = document.getElementById('monthly-contrib');
    const yearsInput = document.getElementById('years');
    const yearsVal = document.getElementById('years-val');
    const returnInput = document.getElementById('return-rate');
    const returnVal = document.getElementById('return-val');
    const inflationInput = document.getElementById('inflation-rate');
    const inflationVal = document.getElementById('inflation-val');
    const taxInput = document.getElementById('tax-drag');
    const taxVal = document.getElementById('tax-val');

    const outNominal = document.getElementById('out-nominal');
    const outReal = document.getElementById('out-real');
    const outContributions = document.getElementById('out-contributions');
    const outInterest = document.getElementById('out-interest');

    const btnPresetConservative = document.getElementById('btn-preset-conservative');
    const btnPresetAggressive = document.getElementById('btn-preset-aggressive');
    const btnSavePreset = document.getElementById('btn-save-preset');
    const presetList = document.getElementById('preset-list');

    const canvas = document.getElementById('growth-canvas');
    const ctx = canvas.getContext('2d');

    // Format currency helper
    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            maximumFractionDigits: 0
        }).format(amount);
    }

    // Core calculation function
    function calculateWealth() {
        const principal = parseFloat(principalInput.value) || 0;
        const monthly = parseFloat(monthlyInput.value) || 0;
        const years = parseInt(yearsInput.value) || 1;
        const nominalRate = (parseFloat(returnInput.value) || 0) / 100;
        const inflationRate = (parseFloat(inflationInput.value) || 0) / 100;
        const taxRate = (parseFloat(taxInput.value) || 0) / 100;

        // Effective return after tax drag
        const effectiveReturn = nominalRate * (1 - taxRate);
        const monthlyRate = effectiveReturn / 12;
        const monthlyInflation = inflationRate / 12;

        let nominalBalance = principal;
        let realBalance = principal;
        let totalContributions = principal;

        const yearlyData = [{
            year: 0,
            nominal: principal,
            real: principal,
            contributions: principal
        }];

        for (let y = 1; y <= years; y++) {
            for (let m = 1; m <= 12; m++) {
                // Compound nominal
                nominalBalance = (nominalBalance + monthly) * (1 + monthlyRate);
                totalContributions += monthly;
            }
            // Adjust real purchasing power by end of year
            // Real growth factors in annual inflation deflation of purchasing power
            realBalance = nominalBalance / Math.pow(1 + inflationRate, y);

            yearlyData.push({
                year: y,
                nominal: nominalBalance,
                real: realBalance,
                contributions: totalContributions
            });
        }

        const finalNominal = nominalBalance;
        const finalReal = realBalance;
        const finalInterest = finalNominal - totalContributions;

        // Update UI metrics
        outNominal.textContent = formatCurrency(finalNominal);
        outReal.textContent = formatCurrency(finalReal);
        outContributions.textContent = formatCurrency(totalContributions);
        outInterest.textContent = formatCurrency(Math.max(0, finalInterest));

        drawChart(yearlyData);
    }

    // Canvas Chart Renderer
    function drawChart(data) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const padding = 40;
        const width = canvas.width - padding * 2;
        const height = canvas.height - padding * 2;

        const maxVal = Math.max(...data.map(d => d.nominal)) * 1.1 || 1000;
        const maxYears = data.length - 1 || 1;

        // Draw axes
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;

        // Y Axis gridlines & labels
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px sans-serif';
        ctx.textAlign = 'right';

        for (let i = 0; i <= 4; i++) {
            const yVal = (maxVal / 4) * i;
            const yPos = padding + height - (height / 4) * i;
            
            ctx.beginPath();
            ctx.moveTo(padding, yPos);
            ctx.lineTo(canvas.width - padding, yPos);
            ctx.stroke();

            let label = '$' + (yVal >= 1000000 ? (yVal / 1000000).toFixed(1) + 'M' : (yVal / 1000).toFixed(0) + 'k');
            ctx.fillText(label, padding - 8, yPos + 4);
        }

        // Helper to map coordinates
        function getCoords(year, val) {
            const x = padding + (year / maxYears) * width;
            const y = padding + height - (val / maxVal) * height;
            return { x, y };
        }

        // Draw area fill & lines
        function drawLineSeries(key, color, fillColor) {
            ctx.beginPath();
            let start = getCoords(data[0].year, data[0][key]);
            ctx.moveTo(start.x, start.y);

            for (let i = 1; i < data.length; i++) {
                let pt = getCoords(data[i].year, data[i][key]);
                ctx.lineTo(pt.x, pt.y);
            }

            if (fillColor) {
                ctx.lineTo(padding + width, padding + height);
                ctx.lineTo(padding, padding + height);
                ctx.closePath();
                ctx.fillStyle = fillColor;
                ctx.fill();
            } else {
                ctx.strokeStyle = color;
                ctx.lineWidth = 2;
                ctx.stroke();
            }
        }

        // Draw contributions area
        drawLineSeries('contributions', '#818cf8', 'rgba(129, 140, 248, 0.05)');
        // Draw real purchasing power
        drawLineSeries('real', '#34d399', 'rgba(52, 211, 153, 0.08)');
        // Draw nominal line
        drawLineSeries('nominal', '#38bdf8', null);

        // X Axis labels
        ctx.textAlign = 'center';
        ctx.fillStyle = '#94a3b8';
        const stepYears = Math.max(1, Math.floor(maxYears / 5));
        for (let i = 0; i <= maxYears; i += stepYears) {
            let pt = getCoords(i, 0);
            ctx.fillText(`Yr ${i}`, pt.x, padding + height + 20);
        }
    }

    // Event Listeners for inputs
    const inputs = [principalInput, monthlyInput, yearsInput, returnInput, inflationInput, taxInput];
    inputs.forEach(input => {
        input.addEventListener('input', () => {
            yearsVal.textContent = yearsInput.value;
            returnVal.textContent = parseFloat(returnInput.value).toFixed(1);
            inflationVal.textContent = parseFloat(inflationInput.value).toFixed(1);
            taxVal.textContent = parseFloat(taxInput.value).toFixed(1);
            calculateWealth();
        });
    });

    // Presets Handlers
    btnPresetConservative.addEventListener('click', () => {
        principalInput.value = 15000;
        monthlyInput.value = 300;
        yearsInput.value = 30;
        returnInput.value = 6.0;
        inflationInput.value = 2.5;
        taxInput.value = 0.5;
        updateRanges();
        calculateWealth();
    });

    btnPresetAggressive.addEventListener('click', () => {
        principalInput.value = 5000;
        monthlyInput.value = 800;
        yearsInput.value = 20;
        returnInput.value = 10.5;
        inflationInput.value = 3.0;
        taxInput.value = 0.2;
        updateRanges();
        calculateWealth();
    });

    function updateRanges() {
        yearsVal.textContent = yearsInput.value;
        returnVal.textContent = parseFloat(returnInput.value).toFixed(1);
        inflationVal.textContent = parseFloat(inflationInput.value).toFixed(1);
        taxVal.textContent = parseFloat(taxInput.value).toFixed(1);
    }

    // Local Storage Presets
    const STORAGE_KEY = 'auracalc_presets_v1';

    function loadSavedPresets() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) return;
            const presets = JSON.parse(saved);
            renderPresets(presets);
        } catch (e) {
            console.error('Failed to load presets', e);
        }
    }

    function savePreset() {
        const name = prompt('Enter a name for this wealth preset:', 'My Retirement Plan');
        if (!name) return;

        const preset = {
            id: Date.now(),
            name,
            principal: principalInput.value,
            monthly: monthlyInput.value,
            years: yearsInput.value,
            returnRate: returnInput.value,
            inflationRate: inflationInput.value,
            taxDrag: taxInput.value
        };

        try {
            let saved = localStorage.getItem(STORAGE_KEY);
            let presets = saved ? JSON.parse(saved) : [];
            presets.push(preset);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
            loadSavedPresets();
        } catch (e) {
            console.error('Failed to save preset', e);
        }
    }

    function renderPresets(presets) {
        presetList.innerHTML = '';
        if (presets.length === 0) {
            presetList.innerHTML = '<p class="empty-presets">No custom presets saved yet.</p>';
            return;
        }

        presets.forEach(p => {
            const chip = document.createElement('div');
            chip.className = 'preset-chip';
            chip.innerHTML = `
                <span class="load-btn" title="Load Preset">${escapeHTML(p.name)}</span>
                <button class="delete-btn" data-id="${p.id}" title="Delete">&times;</button>
            `;

            chip.querySelector('.load-btn').addEventListener('click', () => {
                principalInput.value = p.principal;
                monthlyInput.value = p.monthly;
                yearsInput.value = p.years;
                returnInput.value = p.returnRate;
                inflationInput.value = p.inflationRate;
                taxInput.value = p.taxDrag;
                updateRanges();
                calculateWealth();
            });

            chip.querySelector('.delete-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                deletePreset(p.id);
            });

            presetList.appendChild(chip);
        });
    }

    function deletePreset(id) {
        try {
            let saved = localStorage.getItem(STORAGE_KEY);
            if (!saved) return;
            let presets = JSON.parse(saved);
            presets = presets.filter(p => p.id !== id);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
            loadSavedPresets();
        } catch (e) {
            console.error('Failed to delete preset', e);
        }
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

    btnSavePreset.addEventListener('click', savePreset);

    // Initial setup
    loadSavedPresets();
    calculateWealth();
});
