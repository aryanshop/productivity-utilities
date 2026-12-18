/**
 * AuraForge TTRPG Probability & Damage Distribution Laboratory
 * Client-side Monte Carlo simulation and dice parsing engine.
 */

(function() {
    'use strict';

    // Built-in presets
    const BUILT_IN_PRESETS = [
        { name: "Basic 1d20 Attack", expr: "1d20 + 5", dc: 15, crit: "natural20" },
        { name: "Advantage 1d20 Attack", expr: "2d20kh1 + 5", dc: 16, crit: "natural20" },
        { name: "Greatsword Attack & Damage", expr: "2d6 + 4", dc: 10, crit: "natural20" },
        { name: "Fireball Level 3 (8d6)", expr: "8d6", dc: 15, crit: "none" },
        { name: "Rogue Sneak Attack (Lvl 5)", expr: "1d8 + 3 + 3d6", dc: 12, crit: "natural20" },
        { name: "Wizard Magic Missile (3 darts)", expr: "1d4+1 + 1d4+1 + 1d4+1", dc: 5, crit: "none" }
    ];

    // State
    let userPresets = JSON.parse(localStorage.getItem('auraforge_presets')) || [
        { name: "Custom Greatclub", expr: "1d8 + 3", dc: 12 }
    ];

    let currentSimulationResult = null;

    // DOM Elements
    const exprInput = document.getElementById('dice-expr');
    const targetDcInput = document.getElementById('target-dc');
    const iterationsSelect = document.getElementById('sim-iterations');
    const critModeSelect = document.getElementById('crit-mode');
    const critMultInput = document.getElementById('crit-multiplier');
    const runBtn = document.getElementById('btn-run-sim');
    const parseBtn = document.getElementById('btn-parse-expr');
    const presetListEl = document.getElementById('preset-list');
    const savePresetBtn = document.getElementById('btn-save-preset');
    const newPresetNameInput = document.getElementById('new-preset-name');
    const presetModal = document.getElementById('preset-modal');
    const modalPresetGrid = document.getElementById('modal-preset-grid');
    const quickPresetsBtn = document.getElementById('btn-quick-presets');
    const closeModalBtn = document.getElementById('btn-close-modal');
    const exportJsonBtn = document.getElementById('btn-export-json');

    // Stat outputs
    const statSuccessRate = document.getElementById('stat-success-rate');
    const statTargetLabel = document.getElementById('stat-target-label');
    const statMean = document.getElementById('stat-mean');
    const statRange = document.getElementById('stat-range');
    const statMedian = document.getElementById('stat-median');
    const statIqr = document.getElementById('stat-iqr');
    const statCritRate = document.getElementById('stat-crit-rate');
    const statCritMean = document.getElementById('stat-crit-mean');
    const freqTbody = document.getElementById('freq-tbody');
    const canvas = document.getElementById('dist-canvas');

    // Initialize
    function init() {
        bindEvents();
        renderUserPresets();
        renderModalPresets();
        runSimulation();
    }

    function bindEvents() {
        runBtn.addEventListener('click', runSimulation);
        parseBtn.addEventListener('click', runSimulation);

        document.querySelectorAll('.quick-die').forEach(btn => {
            btn.addEventListener('click', () => {
                exprInput.value = btn.getAttribute('data-dice');
                runSimulation();
            });
        });

        savePresetBtn.addEventListener('click', saveCurrentPreset);
        quickPresetsBtn.addEventListener('click', () => presetModal.classList.add('active'));
        closeModalBtn.addEventListener('click', () => presetModal.classList.remove('active'));
        presetModal.addEventListener('click', (e) => {
            if (e.target === presetModal) presetModal.classList.remove('active');
        });

        exportJsonBtn.addEventListener('click', exportPresetJson);
    }

    /**
     * Dice Expression Parser & Evaluator
     * Supports tokens like: 2d6, +4, -2, kh1 (keep highest), r1 (reroll 1s), adv, dis
     */
    function parseDiceExpression(exprStr) {
        // Clean string
        let cleaned = exprStr.toLowerCase().replace(/\s+/g, '');
        
        // Split terms by + and -
        // We will tokenize while preserving sign
        let tokens = [];
        let regex = /([+\-]?[^+\-]+)/g;
        let match;
        while ((match = regex.exec(cleaned)) !== null) {
            tokens.push(match[1]);
        }

        let operations = [];

        for (let token of tokens) {
            let sign = 1;
            if (token.startsWith('+')) {
                token = token.substring(1);
            } else if (token.startsWith('-')) {
                sign = -1;
                token = token.substring(1);
            }

            if (token.includes('d')) {
                // Dice roll term e.g. 2d6kh1r1
                let parts = token.split('d');
                let count = parts[0] === '' ? 1 : parseInt(parts[0], 10);
                let rest = parts[1];

                let sides = parseInt(rest, 10);
                let keepHighest = null;
                let keepLowest = null;
                let rerollOnes = rest.includes('r1');

                if (rest.includes('kh')) {
                    let khMatch = rest.match(/kh(\d+)/);
                    if (khMatch) keepHighest = parseInt(khMatch[1], 10);
                } else if (rest.includes('kl')) {
                    let klMatch = rest.match(/kl(\d+)/);
                    if (klMatch) keepLowest = parseInt(klMatch[1], 10);
                }

                operations.push({
                    type: 'dice',
                    sign,
                    count,
                    sides,
                    keepHighest,
                    keepLowest,
                    rerollOnes
                });
            } else {
                // Static modifier
                let val = parseInt(token, 10);
                if (!isNaN(val)) {
                    operations.push({
                        type: 'modifier',
                        sign,
                        value: val
                    });
                }
            }
        }

        return operations;
    }

    function rollDiceParsed(operations) {
        let total = 0;
        let isCrit = false;
        let isFumble = false;
        let primaryDieRoll = null;

        for (let op of operations) {
            if (op.type === 'modifier') {
                total += op.sign * op.value;
            } else if (op.type === 'dice') {
                let rolls = [];
                for (let i = 0; i < op.count; i++) {
                    let r = Math.floor(Math.random() * op.sides) + 1;
                    if (op.rerollOnes && r === 1) {
                        r = Math.floor(Math.random() * op.sides) + 1;
                    }
                    rolls.push(r);
                }

                // Track primary d20 for crit check if applicable
                if (op.sides === 20 && op.count === 1 && primaryDieRoll === null) {
                    primaryDieRoll = rolls[0];
                    if (primaryDieRoll === 20) isCrit = true;
                    if (primaryDieRoll === 1) isFumble = true;
                }

                // Keep highest / lowest modifier
                if (op.keepHighest !== null && op.keepHighest < rolls.length) {
                    rolls.sort((a, b) => b - a);
                    rolls = rolls.slice(0, op.keepHighest);
                } else if (op.keepLowest !== null && op.keepLowest < rolls.length) {
                    rolls.sort((a, b) => a - b);
                    rolls = rolls.slice(0, op.keepLowest);
                }

                let subSum = rolls.reduce((a, b) => a + b, 0);
                total += op.sign * subSum;
            }
        }

        return { total, isCrit, isFumble, primaryDieRoll };
    }

    function runSimulation() {
        const exprStr = exprInput.value || '1d20+5';
        const targetDC = parseInt(targetDcInput.value, 10) || 10;
        const iterations = parseInt(iterationsSelect.value, 10) || 10000;
        const critMode = critModeSelect.value;
        const critMult = parseInt(critMultInput.value, 10) || 2;

        let parsedOps;
        try {
            parsedOps = parseDiceExpression(exprStr);
        } catch (e) {
            alert('Invalid dice formula format. Please check your syntax.');
            return;
        }

        let results = [];
        let freqMap = {};
        let successCount = 0;
        let critCount = 0;
        let fumbleCount = 0;
        let totalSum = 0;
        let critTotalSum = 0;

        for (let i = 0; i < iterations; i++) {
            let rollRes = rollDiceParsed(parsedOps);
            let finalVal = rollRes.total;

            // Apply critical handling if applicable
            if (rollRes.isCrit && critMode === 'natural20') {
                critCount++;
                // Double dice values approximation in simulation
                let critRollRes = rollDiceParsed(parsedOps);
                finalVal += (critRollRes.total - getStaticBonus(parsedOps));
            } else if (rollRes.isCrit && critMode === 'maxplus') {
                critCount++;
                // Max base dice + roll
                let maxDiceVal = getMaxDiceValue(parsedOps);
                finalVal = maxDiceVal + rollRes.total;
            }

            if (rollRes.isFumble) fumbleCount++;

            if (finalVal >= targetDC) {
                successCount++;
            }

            results.push(finalVal);
            freqMap[finalVal] = (freqMap[finalVal] || 0) + 1;
            totalSum += finalVal;
            if (rollRes.isCrit) critTotalSum += finalVal;
        }

        results.sort((a, b) => a - b);

        // Compute statistics
        let mean = totalSum / iterations;
        let minVal = results[0];
        let maxVal = results[results.length - 1];
        let median = results[Math.floor(iterations / 2)];
        let q25 = results[Math.floor(iterations * 0.25)];
        let q75 = results[Math.floor(iterations * 0.75)];
        let iqr = q75 - q25;
        let successRate = (successCount / iterations) * 100;
        let critRate = (critCount / iterations) * 100;
        let avgCritVal = critCount > 0 ? (critTotalSum / critCount).toFixed(1) : 'N/A';

        currentSimulationResult = {
            exprStr,
            targetDC,
            iterations,
            mean,
            minVal,
            maxVal,
            median,
            iqr,
            successRate,
            critRate,
            freqMap,
            results
        };

        updateStatsDisplay(successRate, mean, minVal, maxVal, median, iqr, critRate, avgCritVal, targetDC);
        renderFrequencyTable(freqMap, iterations, targetDC);
        renderCanvasChart(freqMap, minVal, maxVal, targetDC);
    }

    function getStaticBonus(operations) {
        let bonus = 0;
        for (let op of operations) {
            if (op.type === 'modifier') {
                bonus += op.sign * op.value;
            }
        }
        return bonus;
    }

    function getMaxDiceValue(operations) {
        let maxVal = 0;
        for (let op of operations) {
            if (op.type === 'modifier') {
                maxVal += op.sign * op.value;
            } else if (op.type === 'dice') {
                maxVal += op.count * op.sides;
            }
        }
        return maxVal;
    }

    function updateStatsDisplay(successRate, mean, minVal, maxVal, median, iqr, critRate, avgCritVal, targetDC) {
        statSuccessRate.textContent = successRate.toFixed(1) + '%';
        statTargetLabel.textContent = `vs DC / AC ${targetDC}`;
        statMean.textContent = mean.toFixed(2);
        statRange.textContent = `Min: ${minVal} | Max: ${maxVal}`;
        statMedian.textContent = median;
        statIqr.textContent = `IQR: ${iqr} (${minVal !== maxVal ? q25to75Str(iqr) : '0'})`;
        statCritRate.textContent = critRate.toFixed(1) + '%';
        statCritMean.textContent = `Avg Crit: ${avgCritVal}`;

        // Color success badge
        if (successRate >= 75) {
            statSuccessRate.style.color = 'var(--success)';
        } else if (successRate <= 35) {
            statSuccessRate.style.color = 'var(--danger)';
        } else {
            statSuccessRate.style.color = 'var(--text-main)';
        }
    }

    function q25to75Str(iqr) {
        return `Spread: ${iqr}`;
    }

    function renderFrequencyTable(freqMap, iterations, targetDC) {
        let sortedKeys = Object.keys(freqMap).map(Number).sort((a, b) => a - b);
        let cumulative = 0;
        let html = '';
        let maxCount = Math.max(...Object.values(freqMap));

        for (let roll of sortedKeys) {
            let count = freqMap[roll];
            let prob = (count / iterations) * 100;
            cumulative += prob;
            let isSuccess = roll >= targetDC;
            let barWidth = Math.round((count / maxCount) * 100);

            html += `<tr>
                <td><strong>${roll}</strong></td>
                <td>${count.toLocaleString()}</td>
                <td>${prob.toFixed(2)}%</td>
                <td>${cumulative.toFixed(2)}%</td>
                <td>
                    <div class="mini-bar-wrap">
                        <div class="mini-bar ${isSuccess ? 'success' : ''}" style="width: ${barWidth}%"></div>
                    </div>
                </td>
            </tr>`;
        }

        freqTbody.innerHTML = html;
    }

    function renderCanvasChart(freqMap, minVal, maxVal, targetDC) {
        const ctx = canvas.getContext('2d');
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();

        canvas.width = rect.width * dpr;
        canvas.height = rect.height * dpr;
        ctx.scale(dpr, dpr);

        ctx.clearRect(0, 0, rect.width, rect.height);

        let keys = Object.keys(freqMap).map(Number).sort((a, b) => a - b);
        if (keys.length === 0) return;

        let maxCount = Math.max(...Object.values(freqMap));
        let padding = 40;
        let graphWidth = rect.width - padding * 2;
        let graphHeight = rect.height - padding * 2;
        let totalBars = keys.length;
        let barWidth = Math.max(2, graphWidth / totalBars - 2);

        // Draw axes
        ctx.strokeStyle = '#2e3850';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padding, rect.height - padding);
        ctx.lineTo(rect.width - padding, rect.height - padding);
        ctx.stroke();

        // Draw bars
        keys.forEach((roll, index) => {
            let count = freqMap[roll];
            let barHeight = (count / maxCount) * graphHeight;
            let x = padding + index * (graphWidth / totalBars);
            let y = rect.height - padding - barHeight;

            let isSuccess = roll >= targetDC;
            ctx.fillStyle = isSuccess ? '#10b981' : '#7c3aed';

            ctx.fillRect(x, y, barWidth, barHeight);

            // Draw DC threshold indicator label
            if (roll === targetDC) {
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(x + barWidth / 2, padding);
                ctx.lineTo(x + barWidth / 2, rect.height - padding);
                ctx.stroke();

                ctx.fillStyle = '#ef4444';
                ctx.font = '11px sans-serif';
                ctx.fillText(`DC ${targetDC}`, x - 10, padding - 10);
            }
        });
    }

    // Preset Management
    function renderUserPresets() {
        let html = '';
        userPresets.forEach((p, idx) => {
            html += `<div class="preset-item">
                <div class="preset-item-info">
                    <span class="preset-name">${escapeHtml(p.name)}</span>
                    <span class="preset-expr">${escapeHtml(p.expr)} (DC ${p.dc})</span>
                </div>
                <div class="preset-actions">
                    <button class="btn btn-secondary btn-sm" onclick="loadPresetByIndex(${idx})">Load</button>
                    <button class="btn btn-secondary btn-sm" onclick="deleteUserPreset(${idx})">✕</button>
                </div>
            </div>`;
        });
        presetListEl.innerHTML = html || '<div class="text-center" style="padding: 12px;">No saved presets.</div>';
    }

    window.loadPresetByIndex = function(idx) {
        let p = userPresets[idx];
        if (p) {
            exprInput.value = p.expr;
            targetDcInput.value = p.dc;
            if (p.crit) critModeSelect.value = p.crit;
            runSimulation();
        }
    }

    window.deleteUserPreset = function(idx) {
        userPresets.splice(idx, 1);
        localStorage.setItem('auraforge_presets', JSON.stringify(userPresets));
        renderUserPresets();
    }

    function saveCurrentPreset() {
        let name = newPresetNameInput.value.trim() || `Roll (${exprInput.value})`;
        let expr = exprInput.value;
        let dc = parseInt(targetDcInput.value, 10) || 10;
        let crit = critModeSelect.value;

        userPresets.push({ name, expr, dc, crit });
        localStorage.setItem('auraforge_presets', JSON.stringify(userPresets));
        newPresetNameInput.value = '';
        renderUserPresets();
    }

    function renderModalPresets() {
        let html = '';
        BUILT_IN_PRESETS.forEach((p) => {
            html += `<div class="modal-preset-card" onclick="loadBuiltInPreset('${escapeHtml(p.expr)}', ${p.dc}, '${p.crit}')">
                <h4>${escapeHtml(p.name)}</h4>
                <p>Formula: ${escapeHtml(p.expr)} &bull; DC ${p.dc}</p>
            </div>`;
        });
        modalPresetGrid.innerHTML = html;
    }

    window.loadBuiltInPreset = function(expr, dc, crit) {
        exprInput.value = expr;
        targetDcInput.value = dc;
        if (crit) critModeSelect.value = crit;
        presetModal.classList.remove('active');
        runSimulation();
    }

    function exportPresetJson() {
        if (!currentSimulationResult) return;
        let dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentSimulationResult, null, 2));
        let dlAnchor = document.createElement('a');
        dlAnchor.setAttribute("href", dataStr);
        dlAnchor.setAttribute("download", "auraforge_simulation_report.json");
        document.body.appendChild(dlAnchor);
        dlAnchor.click();
        dlAnchor.remove();
    }

    function escapeHtml(str) {
        return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    // Run on load
    window.addEventListener('DOMContentLoaded', init);

    // Handle resize
    window.addEventListener('resize', () => {
        if (currentSimulationResult) {
            renderCanvasChart(currentSimulationResult.freqMap, currentSimulationResult.minVal, currentSimulationResult.maxVal, currentSimulationResult.targetDC);
        }
    });

})();
