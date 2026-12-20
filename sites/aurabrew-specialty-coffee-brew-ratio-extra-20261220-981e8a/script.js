document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const brewMethodSelect = document.getElementById('brew-method');
    const coffeeDoseInput = document.getElementById('coffee-dose');
    const ratioValInput = document.getElementById('ratio-val');
    const waterTempInput = document.getElementById('water-temp');
    const targetTdsInput = document.getElementById('target-tds');
    const extractionNoteInput = document.getElementById('extraction-note');
    
    const resWaterMass = document.getElementById('res-water-mass');
    const resWaterVol = document.getElementById('res-water-vol');
    const resEy = document.getElementById('res-ey');
    const resEyStatus = document.getElementById('res-ey-status');
    const resTds = document.getElementById('res-tds');
    const resSolubles = document.getElementById('res-solubles');

    const alkalinityRange = document.getElementById('total-alkalinity');
    const alkalinityDisplay = document.getElementById('alkalinity-display');
    const hardnessRange = document.getElementById('calcium-hardness');
    const hardnessDisplay = document.getElementById('hardness-display');
    const mgSulfateEl = document.getElementById('mg-sulfate');
    const naBicarbEl = document.getElementById('na-bicarb');

    const btnSaveLog = document.getElementById('btn-save-log');
    const btnExport = document.getElementById('btn-export');
    const btnReset = document.getElementById('btn-reset');
    const logTableBody = document.getElementById('log-table-body');
    const logCountEl = document.getElementById('log-count');

    const canvas = document.getElementById('extractionCanvas');
    const ctx = canvas.getContext('2d');

    // Brew Ratios presets
    const methodRatios = {
        v60: 16,
        chemex: 17,
        frenchpress: 15,
        aeropress: 12,
        espresso: 2,
        custom: 16
    };

    let brewLogs = JSON.parse(localStorage.getItem('aurabrew_logs') || '[]');

    // Preset change listener
    brewMethodSelect.addEventListener('change', (e) => {
        const val = e.target.value;
        if (methodRatios[val] !== undefined && val !== 'custom') {
            ratioValInput.value = methodRatios[val];
        }
        calculateAll();
    });

    // Input event listeners
    [coffeeDoseInput, ratioValInput, waterTempInput, targetTdsInput].forEach(el => {
        if (el) {
            el.addEventListener('input', () => {
                if (el === ratioValInput) {
                    brewMethodSelect.value = 'custom';
                }
                calculateAll();
            });
        }
    });

    // Sliders listeners
    alkalinityRange.addEventListener('input', () => {
        alkalinityDisplay.textContent = alkalinityRange.value + ' mg/L';
        calculateMinerals();
    });

    hardnessRange.addEventListener('input', () => {
        hardnessDisplay.textContent = hardnessRange.value + ' mg/L';
        calculateMinerals();
    });

    function calculateMinerals() {
        const alk = parseFloat(alkalinityRange.value);
        const hard = parseFloat(hardnessRange.value);
        
        // Approximate recipe for 1 Liter of water based on targeted hardness & alkalinity
        // Magnesium sulfate (MgSO4.7H2O) adds hardness (~100mg MgSO4 per 10mg Ca/Mg hardness equivalent approx)
        // Sodium Bicarbonate (NaHCO3) adds alkalinity (~1.68g per 1000L per mg/L, simplified formula here for 1L batch)
        const mgSulfateGrams = (hard * 0.0022).toFixed(2);
        const naBicarbGrams = (alk * 0.0017).toFixed(2);

        mgSulfateEl.textContent = mgSulfateGrams + ' g (per 1L)';
        naBicarbEl.textContent = naBicarbGrams + ' g (per 1L)';
    }

    function calculateAll() {
        const dose = parseFloat(coffeeDoseInput.value) || 0;
        const ratio = parseFloat(ratioValInput.value) || 1;
        const tdsTarget = parseFloat(targetTdsInput.value) || 1.35;

        const waterMass = dose * ratio;
        resWaterMass.textContent = waterMass.toFixed(1) + ' g';
        resWaterVol.textContent = Math.round(waterMass) + ' ml';

        // Extraction Yield calculation estimation
        // EY = (Water Mass * TDS) / Dose
        const extractedSolubles = waterMass * (tdsTarget / 100);
        const extractionYield = dose > 0 ? (extractedSolubles / dose) * 100 : 0;

        resTds.textContent = tdsTarget.toFixed(2) + '%';
        resSolubles.textContent = extractedSolubles.toFixed(2) + ' g';
        resEy.textContent = extractionYield.toFixed(1) + '%';

        // SCA Golden Cup range check (EY 18% - 22%, TDS 1.15% - 1.45% for filter)
        if (extractionYield >= 18 && extractionYield <= 22) {
            resEyStatus.textContent = 'Optimal Extraction (SCA)';
            resEyStatus.style.color = 'var(--success-color)';
        } else if (extractionYield < 18) {
            resEyStatus.textContent = 'Under-extracted (Sour)';
            resEyStatus.style.color = '#f59e0b';
        } else {
            resEyStatus.textContent = 'Over-extracted (Bitter)';
            resEyStatus.style.color = 'var(--danger-color)';
        }

        drawBrewChart(extractionYield, tdsTarget);
    }

    function drawBrewChart(currentEy, currentTds) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const width = canvas.width;
        const height = canvas.height;
        const padding = 40;

        // Chart boundaries
        const minEy = 14, maxEy = 26;
        const minTds = 0.8, maxTds = 2.0;

        function scaleX(ey) {
            return padding + ((ey - minEy) / (maxEy - minEy)) * (width - 2 * padding);
        }

        function scaleY(tds) {
            return height - padding - ((tds - minTds) / (maxTds - minTds)) * (height - 2 * padding);
        }

        // Draw Grid background
        ctx.strokeStyle = '#26334a';
        ctx.lineWidth = 1;

        for (let ey = 16; ey <= 24; ey += 2) {
            const x = scaleX(ey);
            ctx.beginPath();
            ctx.moveTo(x, padding);
            ctx.lineTo(x, height - padding);
            ctx.stroke();

            ctx.fillStyle = '#9baac0';
            ctx.font = '10px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText(ey + '%', x, height - padding + 15);
        }

        for (let tds = 1.0; tds <= 1.8; tds += 0.2) {
            const y = scaleY(tds);
            ctx.beginPath();
            ctx.moveTo(padding, y);
            ctx.lineTo(width - padding, y);
            ctx.stroke();

            ctx.textAlign = 'right';
            ctx.fillText(tds.toFixed(1) + '%', padding - 8, y + 4);
        }

        // Draw SCA Ideal Zone Polygon
        ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;

        const x1 = scaleX(18), x2 = scaleX(22);
        const y1 = scaleY(1.45), y2 = scaleY(1.15);

        ctx.beginPath();
        ctx.rect(x1, y1, x2 - x1, y2 - y1);
        ctx.fill();
        ctx.stroke();

        // Draw Ideal Zone Label
        ctx.fillStyle = '#10b981';
        ctx.font = '600 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SCA Ideal Brewing Zone', (x1 + x2) / 2, y1 + 20);

        // Plot Current User Extraction Point
        const px = scaleX(currentEy);
        const py = scaleY(currentTds);

        ctx.shadowColor = 'var(--accent-glow)';
        ctx.shadowBlur = 10;
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Point Label
        ctx.fillStyle = '#f0f4f8';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`Current (${currentEy.toFixed(1)}%, ${currentTds.toFixed(2)}%)`, px + 12, py + 4);
    }

    // Save Brew Log
    btnSaveLog.addEventListener('click', () => {
        const note = extractionNoteInput.value.trim() || 'House Blend / Single Origin';
        const method = brewMethodSelect.options[brewMethodSelect.selectedIndex].text.split(' - ')[0];
        const dose = coffeeDoseInput.value + 'g';
        const ratio = '1:' + ratioValInput.value;
        const water = resWaterMass.textContent;
        const ey = resEy.textContent;
        const tds = resTds.textContent;

        const newLog = {
            id: Date.now(),
            note,
            method,
            dose,
            water,
            ratio,
            ey,
            tds
        };

        brewLogs.unshift(newLog);
        localStorage.setItem('aurabrew_logs', JSON.stringify(brewLogs));
        renderLogs();
        extractionNoteInput.value = '';
    });

    function renderLogs() {
        logTableBody.innerHTML = '';
        logCountEl.textContent = brewLogs.length + (brewLogs.length === 1 ? ' entry' : ' entries');

        if (brewLogs.length === 0) {
            logTableBody.innerHTML = `<tr class="empty-row"><td colspan="8">No brew sessions logged yet. Configure parameters and click 'Save Brew'.</td></tr>`;
            return;
        }

        brewLogs.forEach(log => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${escapeHtml(log.note)}</strong></td>
                <td>${escapeHtml(log.method)}</td>
                <td>${escapeHtml(log.dose)}</td>
                <td>${escapeHtml(log.water)}</td>
                <td>${escapeHtml(log.ratio)}</td>
                <td><span style="color: var(--accent-color); font-weight: 650;">${escapeHtml(log.ey)}</span></td>
                <td>${escapeHtml(log.tds)}</td>
                <td>
                    <button class="action-delete-btn" data-id="${log.id}" title="Delete Log">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                </td>
            `;
            logTableBody.appendChild(tr);
        });

        // Attach delete listeners
        document.querySelectorAll('.action-delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(btn.getAttribute('data-id'));
                brewLogs = brewLogs.filter(l => l.id !== id);
                localStorage.setItem('aurabrew_logs', JSON.stringify(brewLogs));
                renderLogs();
            });
        });
    }

    // Export JSON
    btnExport.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(brewLogs, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `aurabrew_logs_${new Date().toISOString().slice(0, 10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    // Reset
    btnReset.addEventListener('click', () => {
        if (confirm('Reset all parameters to default values?')) {
            brewMethodSelect.value = 'v60';
            coffeeDoseInput.value = '20';
            ratioValInput.value = '16';
            waterTempInput.value = '93';
            targetTdsInput.value = '1.35';
            extractionNoteInput.value = '';
            alkalinityRange.value = '40';
            alkalinityDisplay.textContent = '40 mg/L';
            hardnessRange.value = '68';
            hardnessDisplay.textContent = '68 mg/L';
            calculateAll();
            calculateMinerals();
        }
    });

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    // Initial calculation & render
    calculateAll();
    calculateMinerals();
    renderLogs();
});
