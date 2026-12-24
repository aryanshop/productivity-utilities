document.addEventListener('DOMContentLoaded', () => {
    // TAB SWITCHING
    const tabBtns = document.querySelectorAll('.tab-btn');
    const sections = document.querySelectorAll('.lab-section');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            
            tabBtns.forEach(b => {
                b.classList.remove('active');
                b.setAttribute('aria-selected', 'false');
            });
            sections.forEach(s => s.hidden = true);

            btn.classList.add('active');
            btn.setAttribute('aria-selected', 'true');
            const activeSection = document.getElementById(`${targetTab}-tab`);
            if (activeSection) {
                activeSection.hidden = false;
            }
        });
    });

    // OHM'S LAW CALCULATOR
    const voltInput = document.getElementById('volt-input');
    const currInput = document.getElementById('curr-input');
    const resInput = document.getElementById('res-input');
    const powInput = document.getElementById('pow-input');

    const resV = document.getElementById('res-v');
    const resI = document.getElementById('res-i');
    const resR = document.getElementById('res-r');
    const resP = document.getElementById('res-p');
    const formulaDesc = document.getElementById('formula-desc');
    const clearOhmsBtn = document.getElementById('clear-ohms');
    const saveOhmsBtn = document.getElementById('save-ohms');

    let lastOhmsState = null;

    function formatNum(val) {
        if (isNaN(val) || !isFinite(val)) return '—';
        if (Math.abs(val) >= 1e6) return (val / 1e6).toFixed(3) + ' M';
        if (Math.abs(val) >= 1e3) return (val / 1e3).toFixed(3) + ' k';
        if (Math.abs(val) < 0.001 && val !== 0) return val.toExponential(3);
        return Number(val.toFixed(4)).toString();
    }

    function calculateOhms(source) {
        let V = parseFloat(voltInput.value);
        let I = parseFloat(currInput.value);
        let R = parseFloat(resInput.value);
        let P = parseFloat(powInput.value);

        let filledCount = [!isNaN(V), !isNaN(I), !isNaN(R), !isNaN(P)].filter(Boolean).length;

        if (filledCount < 2) {
            resV.textContent = !isNaN(V) ? formatNum(V) + ' V' : '—';
            resI.textContent = !isNaN(I) ? formatNum(I) + ' A' : '—';
            resR.textContent = !isNaN(R) ? formatNum(R) + ' Ω' : '—';
            resP.textContent = !isNaN(P) ? formatNum(P) + ' W' : '—';
            formulaDesc.textContent = 'Please enter at least two parameters to solve.';
            lastOhmsState = null;
            return;
        }

        // Compute based on combinations
        if (!isNaN(V) && !isNaN(I)) {
            R = V / I;
            P = V * I;
            if (source !== 'res') resInput.value = Number(R.toFixed(4));
            if (source !== 'pow') powInput.value = Number(P.toFixed(4));
            formulaDesc.textContent = `Calculated from Voltage (V) & Current (I): R = V/I, P = V × I`;
        } else if (!isNaN(V) && !isNaN(R)) {
            I = V / R;
            P = (V * V) / R;
            if (source !== 'curr') currInput.value = Number(I.toFixed(4));
            if (source !== 'pow') powInput.value = Number(P.toFixed(4));
            formulaDesc.textContent = `Calculated from Voltage (V) & Resistance (R): I = V/R, P = V² / R`;
        } else if (!isNaN(V) && !isNaN(P)) {
            I = P / V;
            R = (V * V) / P;
            if (source !== 'curr') currInput.value = Number(I.toFixed(4));
            if (source !== 'res') resInput.value = Number(R.toFixed(4));
            formulaDesc.textContent = `Calculated from Voltage (V) & Power (P): I = P/V, R = V² / P`;
        } else if (!isNaN(I) && !isNaN(R)) {
            V = I * R;
            P = (I * I) * R;
            if (source !== 'volt') voltInput.value = Number(V.toFixed(4));
            if (source !== 'pow') powInput.value = Number(P.toFixed(4));
            formulaDesc.textContent = `Calculated from Current (I) & Resistance (R): V = I × R, P = I² × R`;
        } else if (!isNaN(I) && !isNaN(P)) {
            V = P / I;
            R = P / (I * I);
            if (source !== 'volt') voltInput.value = Number(V.toFixed(4));
            if (source !== 'res') resInput.value = Number(R.toFixed(4));
            formulaDesc.textContent = `Calculated from Current (I) & Power (P): V = P/I, R = P / I²`;
        } else if (!isNaN(R) && !isNaN(P)) {
            V = Math.sqrt(P * R);
            I = Math.sqrt(P / R);
            if (source !== 'volt') voltInput.value = Number(V.toFixed(4));
            if (source !== 'curr') currInput.value = Number(I.toFixed(4));
            formulaDesc.textContent = `Calculated from Resistance (R) & Power (P): V = √(P × R), I = √(P / R)`;
        }

        resV.textContent = formatNum(V) + ' V';
        resI.textContent = formatNum(I) + ' A';
        resR.textContent = formatNum(R) + ' Ω';
        resP.textContent = formatNum(P) + ' W';

        lastOhmsState = { V, I, R, P, time: new Date().toLocaleTimeString() };
    }

    voltInput.addEventListener('input', () => calculateOhms('volt'));
    currInput.addEventListener('input', () => calculateOhms('curr'));
    resInput.addEventListener('input', () => calculateOhms('res'));
    powInput.addEventListener('input', () => calculateOhms('pow'));

    clearOhmsBtn.addEventListener('click', () => {
        voltInput.value = '';
        currInput.value = '';
        resInput.value = '';
        powInput.value = '';
        calculateOhms('');
    });

    // SESSION LOGS
    const logTbody = document.getElementById('log-tbody');
    const clearLogBtn = document.getElementById('clear-log');

    let logs = [];

    saveOhmsBtn.addEventListener('click', () => {
        if (!lastOhmsState) return;
        logs.unshift(lastOhmsState);
        renderLogs();
    });

    clearLogBtn.addEventListener('click', () => {
        logs = [];
        renderLogs();
    });

    function renderLogs() {
        if (logs.length === 0) {
            logTbody.innerHTML = `<tr class="empty-row"><td colspan="5">No saved calculations yet. Use the Ohm's Law tab to log calculations.</td></tr>`;
            return;
        }
        logTbody.innerHTML = logs.map(item => `
            <tr>
                <td>${item.time}</td>
                <td>${formatNum(item.V)} V</td>
                <td>${formatNum(item.I)} A</td>
                <td>${formatNum(item.R)} Ω</td>
                <td>${formatNum(item.P)} W</td>
            </tr>
        `).join('');
    }

    // RESISTOR COLOR CODE DECODER
    const colorMap = {
        '0': { name: 'Black', hex: '#000000', mult: 1, digit: 0 },
        '1': { name: 'Brown', hex: '#8B4513', mult: 10, digit: 1 },
        '2': { name: 'Red', hex: '#FF0000', mult: 100, digit: 2 },
        '3': { name: 'Orange', hex: '#FFA500', mult: 1000, digit: 3 },
        '4': { name: 'Yellow', hex: '#FFD700', mult: 10000, digit: 4 },
        '5': { name: 'Green', hex: '#008000', mult: 100000, digit: 5 },
        '6': { name: 'Blue', hex: '#0000FF', mult: 1000000, digit: 6 },
        '7': { name: 'Violet', hex: '#EE82EE', mult: 10000000, digit: 7 },
        '8': { name: 'Grey', hex: '#808080', mult: 100000000, digit: 8 },
        '9': { name: 'White', hex: '#FFFFFF', mult: 1000000000, digit: 9 },
        '-1': { name: 'Gold', hex: '#D4AF37', mult: 0.1 },
        '-2': { name: 'Silver', hex: '#C0C0C0', mult: 0.01 }
    };

    const tolMap = {
        '1': { name: 'Brown (±1%)', val: '±1%' },
        '2': { name: 'Red (±2%)', val: '±2%' },
        '0.5': { name: 'Green (±0.5%)', val: '±0.5%' },
        '0.25': { name: 'Blue (±0.25%)', val: '±0.25%' },
        '0.1': { name: 'Violet (±0.1%)', val: '±0.1%' },
        '5': { name: 'Gold (±5%)', val: '±5%' },
        '10': { name: 'Silver (±10%)', val: '±10%' }
    };

    const band1Select = document.getElementById('band1-select');
    const band2Select = document.getElementById('band2-select');
    const band3Select = document.getElementById('band3-select');
    const bandTolSelect = document.getElementById('band-tol-select');

    const band1Preview = document.getElementById('band1-preview');
    const band2Preview = document.getElementById('band2-preview');
    const band3Preview = document.getElementById('band3-preview');
    const band4Preview = document.getElementById('band4-preview');
    const decodedOhmValue = document.getElementById('decoded-ohm-value');
    const decodedTolerance = document.getElementById('decoded-tolerance');

    function updateResistorDecoder() {
        const b1 = band1Select.value;
        const b2 = band2Select.value;
        const b3 = band3Select.value;
        const tol = bandTolSelect.value;

        band1Preview.style.backgroundColor = colorMap[b1].hex;
        band2Preview.style.backgroundColor = colorMap[b2].hex;
        band3Preview.style.backgroundColor = colorMap[b3].hex;
        band4Preview.style.backgroundColor = tolMap[tol] ? (tol === '5' ? '#D4AF37' : (tol === '10' ? '#C0C0C0' : '#8B4513')) : '#D4AF37';

        const digitStr = `${b1}${b2}`;
        const baseVal = parseInt(digitStr, 10);
        const multVal = colorMap[b3].mult;
        const finalRes = baseVal * multVal;

        decodedOhmValue.textContent = formatNum(finalRes) + ' Ω';
        decodedTolerance.textContent = tolMap[tol].val;
    }

    [band1Select, band2Select, band3Select, bandTolSelect].forEach(el => {
        el.addEventListener('change', updateResistorDecoder);
    });
    updateResistorDecoder();

    // LED RESISTOR CALCULATOR
    const ledSourceV = document.getElementById('led-source-v');
    const ledForwardV = document.getElementById('led-forward-v');
    const ledCurrentMa = document.getElementById('led-current-ma');
    const ledCount = document.getElementById('led-count');

    const ledResExact = document.getElementById('led-res-exact');
    const ledResStd = document.getElementById('led-res-std');
    const ledResPower = document.getElementById('led-res-power');
    const ledResRating = document.getElementById('led-res-rating');

    const standardE24Values = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82, 100, 120, 150, 180, 220, 270, 330, 390, 470, 510, 560, 680, 820, 1000, 1200, 1500, 1800, 2200, 2700, 3300, 3900, 4700, 5600, 6800, 8200, 10000];

    function findNearestE24(val) {
        let closest = standardE24Values[0];
        let minDiff = Math.abs(val - closest);
        for (let std of standardE24Values) {
            let diff = Math.abs(val - std);
            if (diff < minDiff) {
                minDiff = diff;
                closest = std;
            }
        }
        return closest;
    }

    function calculateLed() {
        let Vs = parseFloat(ledSourceV.value) || 0;
        let Vf = parseFloat(ledForwardV.value) || 0;
        let If_mA = parseFloat(ledCurrentMa.value) || 0;
        let count = parseInt(ledCount.value, 10) || 1;

        let If_A = If_mA / 1000;
        let totalVf = Vf * count;

        if (Vs <= totalVf || If_A <= 0) {
            ledResExact.textContent = 'Invalid (Vs ≤ Vf)';
            ledResStd.textContent = '—';
            ledResPower.textContent = '—';
            ledResRating.textContent = 'Increase source voltage or lower LED count.';
            return;
        }

        let exactR = (Vs - totalVf) / If_A;
        let stdR = findNearestE24(exactR);
        let powerW = (Math.pow(Vs - totalVf, 2)) / exactR;

        ledResExact.textContent = formatNum(exactR) + ' Ω';
        ledResStd.textContent = formatNum(stdR) + ' Ω';
        ledResPower.textContent = powerW.toFixed(3) + ' W';

        let ratingStr = '1/4 Watt (0.25W)';
        if (powerW > 0.5) ratingStr = '1 Watt (1.0W)';
        else if (powerW > 0.25) ratingStr = '1/2 Watt (0.5W)';
        ledResRating.textContent = `${ratingStr} or higher`;
    }

    [ledSourceV, ledForwardV, ledCurrentMa, ledCount].forEach(el => {
        el.addEventListener('input', calculateLed);
    });
    calculateLed();

    // SERIES / PARALLEL NETWORKS
    const modeBtns = document.querySelectorAll('.mode-btn');
    const resistorRowsWrapper = document.getElementById('resistor-rows');
    const addResRowBtn = document.getElementById('add-res-row-btn');
    const networkEqVal = document.getElementById('network-eq-val');

    let currentNetworkMode = 'series';

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentNetworkMode = btn.getAttribute('data-mode');
            calculateNetwork();
        });
    });

    function bindRowEvents() {
        const rows = resistorRowsWrapper.querySelectorAll('.res-input-row');
        rows.forEach(row => {
            const input = row.querySelector('.net-res-val');
            const removeBtn = row.querySelector('.remove-row');

            input.removeEventListener('input', calculateNetwork);
            input.addEventListener('input', calculateNetwork);

            removeBtn.removeEventListener('click', removeRow);
            removeBtn.addEventListener('click', () => {
                if (resistorRowsWrapper.querySelectorAll('.res-input-row').length > 1) {
                    row.remove();
                    calculateNetwork();
                }
            });
        });
    }

    function removeRow(e) {
        // Handled in closure
    }

    addResRowBtn.addEventListener('click', () => {
        const newRow = document.createElement('div');
        newRow.className = 'res-input-row';
        newRow.innerHTML = `
            <input type="number" class="net-res-val" value="100" step="any">
            <span class="unit">Ω</span>
            <button class="btn-icon remove-row" title="Remove Resistor">×</button>
        `;
        resistorRowsWrapper.appendChild(newRow);
        bindRowEvents();
        calculateNetwork();
    });

    function calculateNetwork() {
        const inputs = resistorRowsWrapper.querySelectorAll('.net-res-val');
        const values = Array.from(inputs).map(inp => parseFloat(inp.value)).filter(val => !isNaN(val) && val > 0);

        if (values.length === 0) {
            networkEqVal.textContent = '0 Ω';
            return;
        }

        let req = 0;
        if (currentNetworkMode === 'series') {
            req = values.reduce((acc, val) => acc + val, 0);
        } else {
            let invSum = values.reduce((acc, val) => acc + (1 / val), 0);
            req = 1 / invSum;
        }

        networkEqVal.textContent = formatNum(req) + ' Ω';
    }

    bindRowEvents();
    calculateNetwork();
});
