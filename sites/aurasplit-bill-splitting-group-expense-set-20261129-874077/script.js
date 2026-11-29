/**
 * AuraSplit - Group Expense Splitting & Debt Simplification Laboratory
 */

(function() {
    'use strict';

    // Application State
    let state = {
        currency: '$',
        participants: [],
        expenses: []
    };

    // DOM Elements
    const currencySelect = document.getElementById('currency-symbol');
    const participantForm = document.getElementById('participant-form');
    const participantNameInput = document.getElementById('participant-name');
    const participantListEl = document.getElementById('participant-list');
    
    const expenseForm = document.getElementById('expense-form');
    const expenseDescInput = document.getElementById('expense-desc');
    const expenseAmountInput = document.getElementById('expense-amount');
    const expensePayerSelect = document.getElementById('expense-payer');
    const splitModeSelect = document.getElementById('split-mode');
    const splitParticipantsList = document.getElementById('split-participants-list');
    
    const ledgerTbody = document.getElementById('ledger-tbody');
    const expenseCountBadge = document.getElementById('expense-count');
    const balanceTbody = document.getElementById('balance-tbody');
    const settlementListEl = document.getElementById('settlement-list');
    
    const btnReset = document.getElementById('btn-reset');
    const btnExport = document.getElementById('btn-export');
    const importFileInput = document.getElementById('import-file');

    // Initialization
    function init() {
        loadFromLocalStorage();
        setupEventListeners();
        renderAll();
    }

    // Event Listeners Setup
    function setupEventListeners() {
        currencySelect.addEventListener('change', (e) => {
            state.currency = e.target.value;
            saveToLocalStorage();
            renderAll();
        });

        participantForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const name = participantNameInput.value.trim();
            if (!name) return;
            if (state.participants.includes(name)) {
                alert('Participant already exists.');
                return;
            }
            state.participants.push(name);
            participantNameInput.value = '';
            saveToLocalStorage();
            renderAll();
        });

        splitModeSelect.addEventListener('change', () => {
            renderSplitConfigInputs();
        });

        expenseForm.addEventListener('submit', (e) => {
            e.preventDefault();
            addExpense();
        });

        btnReset.addEventListener('click', () => {
            if (confirm('Are you sure you want to reset all participants and expenses?')) {
                state.participants = [];
                state.expenses = [];
                saveToLocalStorage();
                renderAll();
            }
        });

        btnExport.addEventListener('click', () => {
            const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
            const downloadAnchor = document.createElement('a');
            downloadAnchor.setAttribute("href", dataStr);
            downloadAnchor.setAttribute("download", "aurasplit_session.json");
            document.body.appendChild(downloadAnchor);
            downloadAnchor.click();
            downloadAnchor.remove();
        });

        importFileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = function(event) {
                try {
                    const parsed = JSON.parse(event.target.result);
                    if (parsed && Array.isArray(parsed.participants) && Array.isArray(parsed.expenses)) {
                        state = parsed;
                        if (!state.currency) state.currency = '$';
                        currencySelect.value = state.currency;
                        saveToLocalStorage();
                        renderAll();
                        alert('Session imported successfully!');
                    } else {
                        alert('Invalid session file format.');
                    }
                } catch (err) {
                    alert('Error parsing JSON file.');
                }
                importFileInput.value = '';
            };
            reader.readAsText(file);
        });
    }

    // Add Expense Logic
    function addExpense() {
        const desc = expenseDescInput.value.trim();
        const amount = parseFloat(expenseAmountInput.value);
        const payer = expensePayerSelect.value;
        const mode = splitModeSelect.value;

        if (!desc || isNaN(amount) || amount <= 0 || !payer) {
            alert('Please fill out all required fields correctly.');
            return;
        }

        let splitDetails = {};
        const checkboxes = splitParticipantsList.querySelectorAll('input[type="checkbox"]:checked');
        
        if (checkboxes.length === 0) {
            alert('Please select at least one participant to split the expense with.');
            return;
        }

        const selectedNames = Array.from(checkboxes).map(cb => cb.value);

        if (mode === 'equal') {
            const share = amount / selectedNames.length;
            selectedNames.forEach(name => {
                splitDetails[name] = parseFloat(share.toFixed(2));
            });
            // Fix potential penny rounding issues on the first person
            const totalAssigned = Object.values(splitDetails).reduce((a, b) => a + b, 0);
            const diff = parseFloat((amount - totalAssigned).toFixed(2));
            if (diff !== 0) {
                splitDetails[selectedNames[0]] = parseFloat((splitDetails[selectedNames[0]] + diff).toFixed(2));
            }
        } else if (mode === 'exact') {
            let totalExact = 0;
            for (const name of selectedNames) {
                const inputEl = document.getElementById(`split-val-${name}`);
                const val = parseFloat(inputEl.value) || 0;
                splitDetails[name] = val;
                totalExact += val;
            }
            if (Math.abs(totalExact - amount) > 0.01) {
                alert(`Exact split total (${state.currency}${totalExact.toFixed(2)}) must match expense amount (${state.currency}${amount.toFixed(2)}).`);
                return;
            }
        } else if (mode === 'percentage') {
            let totalPct = 0;
            const tempDetails = {};
            for (const name of selectedNames) {
                const inputEl = document.getElementById(`split-val-${name}`);
                const pct = parseFloat(inputEl.value) || 0;
                tempDetails[name] = pct;
                totalPct += pct;
            }
            if (Math.abs(totalPct - 100) > 0.1) {
                alert(`Percentages must total 100% (currently ${totalPct.toFixed(1)}%).`);
                return;
            }
            selectedNames.forEach(name => {
                splitDetails[name] = parseFloat(((tempDetails[name] / 100) * amount).toFixed(2));
            });
        } else if (mode === 'shares') {
            let totalShares = 0;
            const tempDetails = {};
            for (const name of selectedNames) {
                const inputEl = document.getElementById(`split-val-${name}`);
                const shares = parseFloat(inputEl.value) || 0;
                tempDetails[name] = shares;
                totalShares += shares;
            }
            if (totalShares <= 0) {
                alert('Total shares must be greater than zero.');
                return;
            }
            selectedNames.forEach(name => {
                splitDetails[name] = parseFloat(((tempDetails[name] / totalShares) * amount).toFixed(2));
            });
        }

        const newExpense = {
            id: Date.now().toString(),
            desc,
            amount,
            payer,
            mode,
            splitDetails
        };

        state.expenses.push(newExpense);
        expenseDescInput.value = '';
        expenseAmountInput.value = '';
        saveToLocalStorage();
        renderAll();
    }

    // Delete Expense
    window.deleteExpense = function(id) {
        state.expenses = state.expenses.filter(exp => exp.id !== id);
        saveToLocalStorage();
        renderAll();
    };

    // Delete Participant
    window.deleteParticipant = function(name) {
        // Check if participant is used in expenses
        const used = state.expenses.some(exp => exp.payer === name || (exp.splitDetails && exp.splitDetails[name] !== undefined));
        if (used) {
            if (!confirm(`Participant '${name}' is referenced in logged expenses. Deleting them may cause discrepancies. Proceed?`)) {
                return;
            }
        }
        state.participants = state.participants.filter(p => p !== name);
        // Clean up expenses
        state.expenses = state.expenses.filter(exp => exp.payer !== name);
        state.expenses.forEach(exp => {
            if (exp.splitDetails) {
                delete exp.splitDetails[name];
            }
        });
        saveToLocalStorage();
        renderAll();
    };

    // Render All UI Elements
    function renderAll() {
        renderParticipants();
        renderPayerDropdown();
        renderSplitConfigInputs();
        renderLedger();
        renderBalancesAndSettlements();
    }

    // Render Participants Tags
    function renderParticipants() {
        if (state.participants.length === 0) {
            participantListEl.innerHTML = '<span class="text-muted" style="font-size:0.9rem;">No participants added yet.</span>';
            return;
        }
        participantListEl.innerHTML = state.participants.map(p => `
            <div class="tag">
                <span>${escapeHtml(p)}</span>
                <button class="remove-tag" onclick="deleteParticipant('${escapeHtml(p)}')" title="Remove">
                    &times;
                </button>
            </div>
        `).join('');
    }

    // Render Payer Dropdown
    function renderPayerDropdown() {
        const currentVal = expensePayerSelect.value;
        if (state.participants.length === 0) {
            expensePayerSelect.innerHTML = '<option value="">Add participants first...</option>';
            return;
        }
        let html = '<option value="">Select payer...</option>';
        state.participants.forEach(p => {
            const selected = p === currentVal ? 'selected' : '';
            html += `<option value="${escapeHtml(p)}" ${selected}>${escapeHtml(p)}</option>`;
        });
        expensePayerSelect.innerHTML = html;
    }

    // Render Split Configuration Inputs
    function renderSplitConfigInputs() {
        const mode = splitModeSelect.value;
        if (state.participants.length === 0) {
            splitParticipantsList.innerHTML = '<span class="text-muted" style="font-size:0.9rem;">Add participants first.</span>';
            return;
        }

        let placeholderLabel = 'Split';
        if (mode === 'exact') placeholderLabel = state.currency;
        if (mode === 'percentage') placeholderLabel = '%';
        if (mode === 'shares') placeholderLabel = 'shares';

        splitParticipantsList.innerHTML = state.participants.map(p => {
            let extraInput = '';
            if (mode === 'exact') {
                extraInput = `<input type="number" id="split-val-${escapeHtml(p)}" class="custom-split-input" placeholder="0.00" step="0.01">`;
            } else if (mode === 'percentage') {
                extraInput = `<input type="number" id="split-val-${escapeHtml(p)}" class="custom-split-input" placeholder="0" step="any">`;
            } else if (mode === 'shares') {
                extraInput = `<input type="number" id="split-val-${escapeHtml(p)}" class="custom-split-input" placeholder="1" value="1" step="any">`;
            }

            return `
                <div class="checkbox-item">
                    <input type="checkbox" id="chk-${escapeHtml(p)}" value="${escapeHtml(p)}" checked>
                    <label for="chk-${escapeHtml(p)}" style="margin-bottom:0; cursor:pointer;">${escapeHtml(p)}</label>
                    ${extraInput}
                </div>
            `;
        }).join('');
    }

    // Render Ledger Table
    function renderLedger() {
        expenseCountBadge.textContent = `${state.expenses.length} expense${state.expenses.length === 1 ? '' : 's'}`;
        if (state.expenses.length === 0) {
            ledgerTbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted">No expenses logged yet. Add participants and expenses to begin.</td></tr>`;
            return;
        }

        ledgerTbody.innerHTML = state.expenses.map(exp => {
            const splitSummary = Object.entries(exp.splitDetails)
                .map(([name, amt]) => `${name}: ${state.currency}${amt.toFixed(2)}`)
                .join(', ');
            
            return `
                <tr>
                    <td><strong>${escapeHtml(exp.desc)}</strong></td>
                    <td>${escapeHtml(exp.payer)}</td>
                    <td>${state.currency}${exp.amount.toFixed(2)}</td>
                    <td><span class="text-muted" style="font-size:0.85rem;">${escapeHtml(splitSummary)}</span></td>
                    <td>
                        <button class="btn btn-danger" style="padding:0.25rem 0.5rem; font-size:0.8rem;" onclick="deleteExpense('${exp.id}')">Delete</button>
                    </td>
                </tr>
            `;
        }).reverse().join('');
    }

    // Render Balances & Optimized Settlements (Greedy Debt Simplification Algorithm)
    function renderBalancesAndSettlements() {
        if (state.participants.length === 0) {
            balanceTbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No participants added yet.</td></tr>`;
            settlementListEl.innerHTML = `<p class="text-center text-muted">All balances settled or insufficient data.</p>`;
            return;
        }

        // Compute paid totals and owed totals for each participant
        const paidTotals = {};
        const owedTotals = {};
        const netBalances = {};

        state.participants.forEach(p => {
            paidTotals[p] = 0;
            owedTotals[p] = 0;
        });

        state.expenses.forEach(exp => {
            if (paidTotals[exp.payer] !== undefined) {
                paidTotals[exp.payer] += exp.amount;
            }
            if (exp.splitDetails) {
                Object.entries(exp.splitDetails).forEach(([name, amt]) => {
                    if (owedTotals[name] !== undefined) {
                        owedTotals[name] += amt;
                    }
                });
            }
        });

        state.participants.forEach(p => {
            netBalances[p] = parseFloat((paidTotals[p] - owedTotals[p]).toFixed(2));
        });

        // Render Balance Table
        balanceTbody.innerHTML = state.participants.map(p => {
            const net = netBalances[p];
            let netClass = 'text-muted';
            let netStr = `${state.currency}${net.toFixed(2)}`;
            if (net > 0.005) {
                netClass = 'text-green';
                netStr = `+${state.currency}${net.toFixed(2)} (gets back)`;
            } else if (net < -0.005) {
                netClass = 'text-red';
                netStr = `${state.currency}${Math.abs(net).toFixed(2)} (owes)`;
            }

            return `
                <tr>
                    <td><strong>${escapeHtml(p)}</strong></td>
                    <td>${state.currency}${paidTotals[p].toFixed(2)}</td>
                    <td>${state.currency}${owedTotals[p].toFixed(2)}</td>
                    <td class="${netClass}">${netStr}</td>
                </tr>
            `;
        }).join('');

        // Compute Optimized Settlements
        let debtors = [];
        let creditors = [];

        state.participants.forEach(p => {
            const bal = netBalances[p];
            if (bal < -0.01) {
                debtors.push({ name: p, amount: Math.abs(bal) });
            } else if (bal > 0.01) {
                creditors.push({ name: p, amount: bal });
            }
        });

        // Sort debtors and creditors descending for optimal matching
        debtors.sort((a, b) => b.amount - a.amount);
        creditors.sort((a, b) => b.amount - a.amount);

        const settlements = [];
        let dIndex = 0;
        let cIndex = 0;

        while (dIndex < debtors.length && cIndex < creditors.length) {
            const debtor = debtors[dIndex];
            const creditor = creditors[cIndex];
            const settleAmount = Math.min(debtor.amount, creditor.amount);

            if (settleAmount > 0.01) {
                settlements.push({
                    from: debtor.name,
                    to: creditor.name,
                    amount: parseFloat(settleAmount.toFixed(2))
                });
            }

            debtor.amount -= settleAmount;
            creditor.amount -= settleAmount;

            if (debtor.amount < 0.01) dIndex++;
            if (creditor.amount < 0.01) cIndex++;
        }

        if (settlements.length === 0) {
            settlementListEl.innerHTML = `<p class="text-center text-muted">All balances are settled! No transactions required.</p>`;
        } else {
            settlementListEl.innerHTML = settlements.map(s => `
                <div class="settlement-item">
                    <span><strong>${escapeHtml(s.from)}</strong> pays <strong>${escapeHtml(s.to)}</strong></span>
                    <span class="settlement-amount">${state.currency}${s.amount.toFixed(2)}</span>
                </div>
            `).join('');
        }
    }

    // Local Storage Helpers
    function saveToLocalStorage() {
        try {
            localStorage.setItem('aurasplit_state', JSON.stringify(state));
        } catch (e) {
            console.error('Could not save to localStorage', e);
        }
    }

    function loadFromLocalStorage() {
        try {
            const saved = localStorage.getItem('aurasplit_state');
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && Array.isArray(parsed.participants) && Array.isArray(parsed.expenses)) {
                    state = parsed;
                    if (!state.currency) state.currency = '$';
                    currencySelect.value = state.currency;
                }
            }
        } catch (e) {
            console.error('Could not load from localStorage', e);
        }
    }

    // HTML Escaping Utility
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // Run on DOM Ready
    document.addEventListener('DOMContentLoaded', init);

})();
