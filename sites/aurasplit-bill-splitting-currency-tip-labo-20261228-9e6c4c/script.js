/* AuraSplit Application Logic */

document.addEventListener('DOMContentLoaded', () => {
  // State Management
  let state = {
    billAmount: 124.50,
    taxPercent: 8.25,
    tipPercent: 18,
    tipBasis: 'subtotal',
    splitMode: 'equal',
    currency: 'USD',
    participants: [
      { id: 1, name: 'Alice', paid: 124.50 },
      { id: 2, name: 'Bob', paid: 0 },
      { id: 3, name: 'Charlie', paid: 0 }
    ],
    items: [
      { id: 101, name: 'Margherita Pizza', price: 22.00, assignedTo: [1, 2] },
      { id: 102, name: 'Craft IPA Pitcher', price: 28.50, assignedTo: [1, 2, 3] },
      { id: 103, name: 'Truffle Fries', price: 14.00, assignedTo: [2, 3] },
      { id: 104, name: 'Ribeye Steak', price: 60.00, assignedTo: [1] }
    ]
  };

  // DOM Elements
  const billAmountInput = document.getElementById('billAmount');
  const taxPercentInput = document.getElementById('taxPercent');
  const tipPercentInput = document.getElementById('tipPercent');
  const splitModeSelect = document.getElementById('splitMode');
  const currencySelect = document.getElementById('currencySelect');
  const participantsListEl = document.getElementById('participantsList');
  const itemsListEl = document.getElementById('itemsList');
  const itemizedSection = document.getElementById('itemizedSection');
  
  const addParticipantBtn = document.getElementById('addParticipantBtn');
  const addItemBtn = document.getElementById('addItemBtn');
  const resetBtn = document.getElementById('resetBtn');
  const saveLocalBtn = document.getElementById('saveLocalBtn');

  const summarySubtotalEl = document.getElementById('summarySubtotal');
  const summaryTaxTipEl = document.getElementById('summaryTaxTip');
  const summaryGrandTotalEl = document.getElementById('summaryGrandTotal');
  
  const sharesContainer = document.getElementById('sharesContainer');
  const ledgerContainer = document.getElementById('ledgerContainer');
  const receiptBreakdown = document.getElementById('receiptBreakdown');
  const receiptDate = document.getElementById('receiptDate');

  // Tabs
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  // Initialize from LocalStorage if available
  function loadState() {
    const saved = localStorage.getItem('aurasplit_state');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        state = { ...state, ...parsed };
      } catch (e) {
        console.error('Could not load saved state', e);
      }
    }
  }

  function saveState() {
    localStorage.setItem('aurasplit_state', JSON.stringify(state));
  }

  // Event Listeners for Inputs
  billAmountInput.addEventListener('input', (e) => {
    state.billAmount = parseFloat(e.target.value) || 0;
    render();
  });

  taxPercentInput.addEventListener('input', (e) => {
    state.taxPercent = parseFloat(e.target.value) || 0;
    render();
  });

  tipPercentInput.addEventListener('input', (e) => {
    state.tipPercent = parseFloat(e.target.value) || 0;
    render();
  });

  document.querySelectorAll('input[name="tipBasis"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      state.tipBasis = e.target.value;
      render();
    });
  });

  splitModeSelect.addEventListener('change', (e) => {
    state.splitMode = e.target.value;
    if (state.splitMode === 'itemized') {
      itemizedSection.classList.remove('hidden');
    } else {
      itemizedSection.classList.add('hidden');
    }
    render();
  });

  currencySelect.addEventListener('change', (e) => {
    state.currency = e.target.value;
    render();
  });

  addParticipantBtn.addEventListener('click', () => {
    const newId = state.participants.length > 0 ? Math.max(...state.participants.map(p => p.id)) + 1 : 1;
    const names = ['Dana', 'Sam', 'Jordan', 'Taylor', 'Morgan', 'Casey', 'Alex'];
    const randomName = names[state.participants.length % names.length] + ' ' + (state.participants.length + 1);
    state.participants.push({ id: newId, name: randomName, paid: 0 });
    render();
  });

  addItemBtn.addEventListener('click', () => {
    const newId = state.items.length > 0 ? Math.max(...state.items.map(i => i.id)) + 1 : 101;
    const defaultAssign = state.participants.length > 0 ? [state.participants[0].id] : [];
    state.items.push({ id: newId, name: 'New Item', price: 10.00, assignedTo: defaultAssign });
    render();
  });

  resetBtn.addEventListener('click', () => {
    localStorage.removeItem('aurasplit_state');
    location.reload();
  });

  saveLocalBtn.addEventListener('click', () => {
    saveState();
    saveLocalBtn.textContent = 'Saved! ✓';
    setTimeout(() => {
      saveLocalBtn.textContent = 'Save Snapshot';
    }, 2000);
  });

  // Tab Switching
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.getAttribute('data-tab');
      tabButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab' + targetTab.charAt(0).toUpperCase() + targetTab.slice(1)).classList.add('active');
    });
  });

  // Core Calculation & Render Engine
  function render() {
    // Sync input values with state
    billAmountInput.value = state.billAmount;
    taxPercentInput.value = state.taxPercent;
    tipPercentInput.value = state.tipPercent;
    splitModeSelect.value = state.splitMode;
    currencySelect.value = state.currency;

    if (state.splitMode === 'itemized') {
      itemizedSection.classList.remove('hidden');
    } else {
      itemizedSection.classList.add('hidden');
    }

    // Currency symbol and rate
    const selectedOption = currencySelect.options[currencySelect.selectedIndex];
    const sym = selectedOption ? selectedOption.getAttribute('data-sym') : '$';
    const rate = selectedOption ? parseFloat(selectedOption.getAttribute('data-rate')) : 1;

    // Calculations
    let subtotal = state.billAmount;
    if (state.splitMode === 'itemized') {
      subtotal = state.items.reduce((sum, item) => sum + item.price, 0);
    }

    const taxAmount = subtotal * (state.taxPercent / 100);
    let tipAmount = 0;
    if (state.tipBasis === 'subtotal') {
      tipAmount = subtotal * (state.tipPercent / 100);
    } else {
      tipAmount = (subtotal + taxAmount) * (state.tipPercent / 100);
    }
    const grandTotal = subtotal + taxAmount + tipAmount;

    // Update summary cards
    summarySubtotalEl.textContent = sym + (subtotal * rate).toFixed(2);
    summaryTaxTipEl.textContent = sym + ((taxAmount + tipAmount) * rate).toFixed(2);
    summaryGrandTotalEl.textContent = sym + (grandTotal * rate).toFixed(2);

    // Compute Participant Shares
    const participantShares = {};
    state.participants.forEach(p => {
      participantShares[p.id] = {
        id: p.id,
        name: p.name,
        paid: p.paid,
        base: 0,
        tax: 0,
        tip: 0,
        total: 0
      };
    });

    if (state.splitMode === 'equal') {
      const count = state.participants.length;
      if (count > 0) {
        const baseShare = subtotal / count;
        const taxShare = taxAmount / count;
        const tipShare = tipAmount / count;
        state.participants.forEach(p => {
          participantShares[p.id].base = baseShare;
          participantShares[p.id].tax = taxShare;
          participantShares[p.id].tip = tipShare;
          participantShares[p.id].total = baseShare + taxShare + tipShare;
        });
      }
    } else {
      // Itemized split
      state.items.forEach(item => {
        const assignedCount = item.assignedTo.length;
        if (assignedCount > 0) {
          const splitPrice = item.price / assignedCount;
          item.assignedTo.forEach(pid => {
            if (participantShares[pid]) {
              participantShares[pid].base += splitPrice;
            }
          });
        }
      });

      // Proportional Tax & Tip based on base share
      const totalItemBases = Object.values(participantShares).reduce((s, p) => s + p.base, 0);
      Object.values(participantShares).forEach(p => {
        const ratio = totalItemBases > 0 ? (p.base / totalItemBases) : (1 / state.participants.length);
        p.tax = taxAmount * ratio;
        p.tip = tipAmount * ratio;
        p.total = p.base + p.tax + p.tip;
      });
    }

    // Render Participants UI
    renderParticipantsList();

    // Render Items UI
    if (state.splitMode === 'itemized') {
      renderItemsList();
    }

    // Render Shares Tab
    renderSharesTab(participantShares, sym, rate);

    // Render Ledger Tab
    renderLedgerTab(participantShares, sym, rate);

    // Render Receipt Tab
    renderReceiptTab(subtotal, taxAmount, tipAmount, grandTotal, participantShares, sym, rate);
  }

  function renderParticipantsList() {
    participantsListEl.innerHTML = '';
    state.participants.forEach((p, idx) => {
      const row = document.createElement('div');
      row.className = 'participant-row';
      row.innerHTML = `
        <input type="text" value="${p.name}" data-id="${p.id}" class="p-name-input">
        <input type="number" value="${p.paid}" min="0" step="0.01" data-id="${p.id}" class="p-paid-input" title="Amount Paid">
        <button class="icon-btn" data-id="${p.id}" title="Remove Participant">×</button>
      `;

      row.querySelector('.p-name-input').addEventListener('input', (e) => {
        p.name = e.target.value;
        render();
      });

      row.querySelector('.p-paid-input').addEventListener('input', (e) => {
        p.paid = parseFloat(e.target.value) || 0;
        render();
      });

      row.querySelector('.icon-btn').addEventListener('click', () => {
        if (state.participants.length <= 1) {
          alert('At least one participant is required.');
          return;
        }
        state.participants = state.participants.filter(item => item.id !== p.id);
        // Remove from item assignments as well
        state.items.forEach(item => {
          item.assignedTo = item.assignedTo.filter(id => id !== p.id);
        });
        render();
      });

      participantsListEl.appendChild(row);
    });
  }

  function renderItemsList() {
    itemsListEl.innerHTML = '';
    state.items.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'item-row';
      
      let chipsHtml = '';
      state.participants.forEach(p => {
        const isAssigned = item.assignedTo.includes(p.id);
        chipsHtml += `<span class="assign-chip ${isAssigned ? 'active' : ''}" data-item="${item.id}" data-person="${p.id}">${p.name}</span>`;
      });

      row.innerHTML = `
        <div class="item-row-top">
          <input type="text" value="${item.name}" class="item-name-input" data-id="${item.id}">
          <input type="number" value="${item.price}" min="0" step="0.01" class="item-price-input" data-id="${item.id}">
          <button class="icon-btn item-del-btn" data-id="${item.id}" title="Remove Item">×</button>
        </div>
        <div class="item-assignments">
          ${chipsHtml}
        </div>
      `;

      row.querySelector('.item-name-input').addEventListener('input', (e) => {
        item.name = e.target.value;
      });

      row.querySelector('.item-price-input').addEventListener('input', (e) => {
        item.price = parseFloat(e.target.value) || 0;
        render();
      });

      row.querySelector('.item-del-btn').addEventListener('click', () => {
        state.items = state.items.filter(i => i.id !== item.id);
        render();
      });

      row.querySelectorAll('.assign-chip').forEach(chip => {
        chip.addEventListener('click', () => {
          const itemId = parseInt(chip.getAttribute('data-item'));
          const personId = parseInt(chip.getAttribute('data-person'));
          const targetItem = state.items.find(i => i.id === itemId);
          if (targetItem) {
            if (targetItem.assignedTo.includes(personId)) {
              targetItem.assignedTo = targetItem.assignedTo.filter(id => id !== personId);
            } else {
              targetItem.assignedTo.push(personId);
            }
            render();
          }
        });
      });

      itemsListEl.appendChild(row);
    });
  }

  function renderSharesTab(shares, sym, rate) {
    sharesContainer.innerHTML = '';
    Object.values(shares).forEach(s => {
      const card = document.createElement('div');
      card.className = 'share-card';
      card.innerHTML = `
        <div class="share-info">
          <h4>${s.name}</h4>
          <div class="share-details">
            Base: ${sym}${(s.base * rate).toFixed(2)} | Tax+Tip: ${sym}${( (s.tax + s.tip) * rate ).toFixed(2)} | Paid: ${sym}${(s.paid * rate).toFixed(2)}
          </div>
        </div>
        <div class="share-total">
          ${sym}${(s.total * rate).toFixed(2)}
        </div>
      `;
      sharesContainer.appendChild(card);
    });
  }

  function renderLedgerTab(shares, sym, rate) {
    ledgerContainer.innerHTML = '';
    
    // Calculate net balance for each person: paid - total
    let debtors = [];
    let creditors = [];

    Object.values(shares).forEach(s => {
      const balance = s.paid - s.total;
      if (balance < -0.01) {
        debtors.push({ name: s.name, amount: Math.abs(balance) });
      } else if (balance > 0.01) {
        creditors.push({ name: s.name, amount: balance });
      }
    });

    if (debtors.length === 0 && creditors.length === 0) {
      ledgerContainer.innerHTML = '<p class="hint">All balances are settled evenly!</p>';
      return;
    }

    // Greedy settlement matching
    let transfers = [];
    let dIdx = 0, cIdx = 0;
    
    while (dIdx < debtors.length && cIdx < creditors.length) {
      let debtor = debtors[dIdx];
      let creditor = creditors[cIdx];
      
      let settleAmount = Math.min(debtor.amount, creditor.amount);
      transfers.push({
        from: debtor.name,
        to: creditor.name,
        amount: settleAmount
      });

      debtor.amount -= settleAmount;
      creditor.amount -= settleAmount;

      if (debtor.amount < 0.01) dIdx++;
      if (creditor.amount < 0.01) cIdx++;
    }

    if (transfers.length === 0) {
      ledgerContainer.innerHTML = '<p class="hint">No transfers required.</p>';
      return;
    }

    transfers.forEach(t => {
      const item = document.createElement('div');
      item.className = 'ledger-item';
      item.innerHTML = `
        <span class="ledger-transfer"><strong>${t.from}</strong> pays <strong>${t.to}</strong></span>
        <span class="ledger-amount">${sym}${(t.amount * rate).toFixed(2)}</span>
      `;
      ledgerContainer.appendChild(item);
    });
  }

  function renderReceiptTab(subtotal, tax, tip, grandTotal, shares, sym, rate) {
    const d = new Date();
    receiptDate.textContent = 'Date: ' + d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    let html = `
      <div class="receipt-row"><span>Subtotal</span><span>${sym}${(subtotal * rate).toFixed(2)}</span></div>
      <div class="receipt-row"><span>Tax (${state.taxPercent}%)</span><span>${sym}${(tax * rate).toFixed(2)}</span></div>
      <div class="receipt-row"><span>Tip (${state.tipPercent}%)</span><span>${sym}${(tip * rate).toFixed(2)}</span></div>
      <div class="receipt-row" style="font-weight:700; border-top: 1px dashed #cbd5e1; padding-top: 4px; margin-top: 4px;">
        <span>Grand Total</span><span>${sym}${(grandTotal * rate).toFixed(2)}</span>
      </div>
      <div style="margin: 8px 0 4px 0; font-weight:700; font-size:0.8rem; color:#64748b;">PARTICIPANT BREAKDOWN:</div>
    `;

    Object.values(shares).forEach(s => {
      html += `<div class="receipt-row"><span>${s.name}</span><span>${sym}${(s.total * rate).toFixed(2)}</span></div>`;
    });

    receiptBreakdown.innerHTML = html;
  }

  // Initial Render
  loadState();
  render();
});
