document.addEventListener('DOMContentLoaded', () => {
  // State definition
  let state = {
    billAmount: 124.50,
    taxPct: 8.5,
    tipPct: 18,
    splitMode: 'equal',
    participants: [
      { id: 'p1', name: 'Alex' },
      { id: 'p2', name: 'Jordan' },
      { id: 'p3', name: 'Taylor' }
    ],
    items: [
      { id: 'i1', name: 'Appetizer Platter', price: 24.00, assignedTo: ['p1', 'p2'] },
      { id: 'i2', name: 'Main Entrée', price: 65.50, assignedTo: ['p1'] },
      { id: 'i3', name: 'Beverages', price: 35.00, assignedTo: ['p1', 'p2', 'p3'] }
    ]
  };

  // DOM Elements
  const billAmountInput = document.getElementById('bill-amount');
  const taxPctInput = document.getElementById('tax-pct');
  const tipPctInput = document.getElementById('tip-pct');
  const splitModeSelect = document.getElementById('split-mode');
  const participantsListEl = document.getElementById('participants-list');
  const itemizedSectionEl = document.getElementById('itemized-section');
  const itemsListEl = document.getElementById('items-list');
  const btnAddParticipant = document.getElementById('btn-add-participant');
  const btnAddItem = document.getElementById('btn-add-item');
  const btnReset = document.getElementById('btn-reset');
  const btnExport = document.getElementById('btn-export');
  const tipPresets = document.querySelectorAll('.btn-preset');

  const summarySubtotal = document.getElementById('summary-subtotal');
  const summaryTax = document.getElementById('summary-tax');
  const summaryTip = document.getElementById('summary-tip');
  const summaryGrand = document.getElementById('summary-grand');
  const breakdownListEl = document.getElementById('breakdown-list');
  const settlementLedgerEl = document.getElementById('settlement-ledger');

  // Initialization
  function init() {
    billAmountInput.value = state.billAmount;
    taxPctInput.value = state.taxPct;
    tipPctInput.value = state.tipPct;
    splitModeSelect.value = state.splitMode;

    updateSplitModeUI();
    renderAll();
    attachEventListeners();
  }

  function attachEventListeners() {
    billAmountInput.addEventListener('input', (e) => {
      state.billAmount = Math.max(0, parseFloat(e.target.value) || 0);
      calculateAndRender();
    });

    taxPctInput.addEventListener('input', (e) => {
      state.taxPct = Math.max(0, parseFloat(e.target.value) || 0);
      calculateAndRender();
    });

    tipPctInput.addEventListener('input', (e) => {
      state.tipPct = Math.max(0, parseFloat(e.target.value) || 0);
      updatePresetActiveStates();
      calculateAndRender();
    });

    splitModeSelect.addEventListener('change', (e) => {
      state.splitMode = e.target.value;
      updateSplitModeUI();
      calculateAndRender();
    });

    tipPresets.forEach(btn => {
      btn.addEventListener('click', () => {
        const tip = parseFloat(btn.getAttribute('data-tip'));
        state.tipPct = tip;
        tipPctInput.value = tip;
        updatePresetActiveStates();
        calculateAndRender();
      });
    });

    btnAddParticipant.addEventListener('click', () => {
      const newId = 'p' + Date.now();
      state.participants.push({ id: newId, name: `Person ${state.participants.length + 1}` });
      renderParticipants();
      if (state.splitMode === 'itemized') renderItems();
      calculateAndRender();
    });

    btnAddItem.addEventListener('click', () => {
      const newId = 'i' + Date.now();
      state.items.push({ id: newId, name: 'New Item', price: 15.00, assignedTo: state.participants.map(p => p.id) });
      renderItems();
      calculateAndRender();
    });

    btnReset.addEventListener('click', () => {
      state = {
        billAmount: 100.00,
        taxPct: 8.0,
        tipPct: 15,
        splitMode: 'equal',
        participants: [
          { id: 'p1', name: 'Alex' },
          { id: 'p2', name: 'Sam' }
        ],
        items: [
          { id: 'i1', name: 'Meal', price: 100.00, assignedTo: ['p1', 'p2'] }
        ]
      };
      billAmountInput.value = state.billAmount;
      taxPctInput.value = state.taxPct;
      tipPctInput.value = state.tipPct;
      splitModeSelect.value = state.splitMode;
      updateSplitModeUI();
      renderAll();
    });

    btnExport.addEventListener('click', () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", "aurasplit_summary.json");
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    });
  }

  function updatePresetActiveStates() {
    tipPresets.forEach(btn => {
      const tip = parseFloat(btn.getAttribute('data-tip'));
      if (tip === state.tipPct) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  function updateSplitModeUI() {
    if (state.splitMode === 'itemized') {
      itemizedSectionEl.classList.remove('hidden');
    } else {
      itemizedSectionEl.classList.add('hidden');
    }
  }

  function renderAll() {
    renderParticipants();
    renderItems();
    calculateAndRender();
  }

  function renderParticipants() {
    participantsListEl.innerHTML = '';
    state.participants.forEach((p, index) => {
      const row = document.createElement('div');
      row.className = 'participant-row';

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.value = p.name;
      nameInput.addEventListener('input', (e) => {
        p.name = e.target.value || `Person ${index + 1}`;
        calculateAndRender();
        if (state.splitMode === 'itemized') renderItems();
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn-icon-danger';
      deleteBtn.innerHTML = '&times;';
      deleteBtn.title = 'Remove participant';
      deleteBtn.disabled = state.participants.length <= 1;
      if (deleteBtn.disabled) deleteBtn.style.opacity = '0.3';

      deleteBtn.addEventListener('click', () => {
        if (state.participants.length > 1) {
          state.participants = state.participants.filter(item => item.id !== p.id);
          // Remove from item assignments
          state.items.forEach(item => {
            item.assignedTo = item.assignedTo.filter(id => id !== p.id);
          });
          renderParticipants();
          if (state.splitMode === 'itemized') renderItems();
          calculateAndRender();
        }
      });

      row.appendChild(nameInput);
      row.appendChild(deleteBtn);
      participantsListEl.appendChild(row);
    });
  }

  function renderItems() {
    itemsListEl.innerHTML = '';
    state.items.forEach((item, index) => {
      const itemCard = document.createElement('div');
      itemCard.className = 'item-row';
      itemCard.style.flexDirection = 'column';
      itemCard.style.alignItems = 'stretch';

      const topRow = document.createElement('div');
      topRow.style.display = 'flex';
      topRow.style.gap = '10px';
      topRow.style.alignItems = 'center';

      const nameInput = document.createElement('input');
      nameInput.type = 'text';
      nameInput.value = item.name;
      nameInput.addEventListener('input', (e) => {
        item.name = e.target.value || `Item ${index + 1}`;
      });

      const priceInput = document.createElement('input');
      priceInput.type = 'number';
      priceInput.min = '0';
      priceInput.step = '0.01';
      priceInput.value = item.price;
      priceInput.addEventListener('input', (e) => {
        item.price = Math.max(0, parseFloat(e.target.value) || 0);
        calculateAndRender();
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn-icon-danger';
      deleteBtn.innerHTML = '&times;';
      deleteBtn.title = 'Remove item';
      deleteBtn.addEventListener('click', () => {
        state.items = state.items.filter(i => i.id !== item.id);
        renderItems();
        calculateAndRender();
      });

      topRow.appendChild(nameInput);
      topRow.appendChild(priceInput);
      topRow.appendChild(deleteBtn);
      itemCard.appendChild(topRow);

      // Assignment checkboxes
      const assignContainer = document.createElement('div');
      assignContainer.className = 'item-assignments';
      
      const labelSpan = document.createElement('span');
      labelSpan.style.fontSize = '0.75rem';
      labelSpan.style.color = 'var(--text-muted)';
      labelSpan.style.marginRight = '4px';
      labelSpan.textContent = 'Shared by:';
      assignContainer.appendChild(labelSpan);

      state.participants.forEach(p => {
        const badge = document.createElement('span');
        badge.className = 'badge-checkbox';
        const isAssigned = item.assignedTo.includes(p.id);
        if (isAssigned) badge.classList.add('checked');
        badge.textContent = p.name;

        badge.addEventListener('click', () => {
          if (item.assignedTo.includes(p.id)) {
            item.assignedTo = item.assignedTo.filter(id => id !== p.id);
            badge.classList.remove('checked');
          } else {
            item.assignedTo.push(p.id);
            badge.classList.add('checked');
          }
          calculateAndRender();
        });

        assignContainer.appendChild(badge);
      });

      itemCard.appendChild(assignContainer);
      itemsListEl.appendChild(itemCard);
    });
  }

  function calculateAndRender() {
    let subtotal = 0;

    if (state.splitMode === 'itemized') {
      subtotal = state.items.reduce((sum, item) => sum + item.price, 0);
      billAmountInput.value = subtotal.toFixed(2);
      state.billAmount = subtotal;
    } else {
      subtotal = state.billAmount;
    }

    const taxTotal = subtotal * (state.taxPct / 100);
    const tipTotal = subtotal * (state.tipPct / 100);
    const grandTotal = subtotal + taxTotal + tipTotal;

    // Update Summary Header
    summarySubtotal.textContent = `$${subtotal.toFixed(2)}`;
    summaryTax.textContent = `$${taxTotal.toFixed(2)}`;
    summaryTip.textContent = `$${tipTotal.toFixed(2)}`;
    summaryGrand.textContent = `$${grandTotal.toFixed(2)}`;

    // Calculate Individual Totals
    const participantShares = {};
    state.participants.forEach(p => {
      participantShares[p.id] = {
        name: p.name,
        subtotal: 0,
        tax: 0,
        tip: 0,
        total: 0
      };
    });

    if (state.splitMode === 'equal' || state.participants.length === 0) {
      const count = state.participants.length || 1;
      const subPerPerson = subtotal / count;
      const taxPerPerson = taxTotal / count;
      const tipPerPerson = tipTotal / count;
      const totalPerPerson = grandTotal / count;

      state.participants.forEach(p => {
        participantShares[p.id].subtotal = subPerPerson;
        participantShares[p.id].tax = taxPerPerson;
        participantShares[p.id].tip = tipPerPerson;
        participantShares[p.id].total = totalPerPerson;
      });
    } else {
      // Itemized split calculation
      state.items.forEach(item => {
        const assignedCount = item.assignedTo.length;
        if (assignedCount > 0) {
          const pricePerPerson = item.price / assignedCount;
          item.assignedTo.forEach(pid => {
            if (participantShares[pid]) {
              participantShares[pid].subtotal += pricePerPerson;
            }
          });
        }
      });

      // Pro-rate tax and tip based on subtotal share
      const calculatedSubtotalSum = Object.values(participantShares).reduce((s, p) => s + p.subtotal, 0) || 1;
      
      Object.keys(participantShares).forEach(pid => {
        const pData = participantShares[pid];
        const ratio = pData.subtotal / calculatedSubtotalSum;
        pData.tax = taxTotal * ratio;
        pData.tip = tipTotal * ratio;
        pData.total = pData.subtotal + pData.tax + pData.tip;
      });
    }

    // Render Breakdown list
    breakdownListEl.innerHTML = '';
    Object.values(participantShares).forEach(p => {
      const itemEl = document.createElement('div');
      itemEl.className = 'breakdown-item';

      const infoDiv = document.createElement('div');
      const nameEl = document.createElement('div');
      nameEl.className = 'breakdown-name';
      nameEl.textContent = p.name;

      const detailsEl = document.createElement('div');
      detailsEl.className = 'breakdown-details';
      detailsEl.textContent = `Sub: $${p.subtotal.toFixed(2)} + Tax: $${p.tax.toFixed(2)} + Tip: $${p.tip.toFixed(2)}`;

      infoDiv.appendChild(nameEl);
      infoDiv.appendChild(detailsEl);

      const amountEl = document.createElement('div');
      amountEl.className = 'breakdown-amount';
      amountEl.textContent = `$${p.total.toFixed(2)}`;

      itemEl.appendChild(infoDiv);
      itemEl.appendChild(amountEl);
      breakdownListEl.appendChild(itemEl);
    });

    // Calculate Debt Settlement Ledger (Assuming one person paid the master bill)
    renderSettlementLedger(participantShares, grandTotal);
  }

  function renderSettlementLedger(shares, grandTotal) {
    settlementLedgerEl.innerHTML = '';
    const participantsArr = Object.values(shares);
    if (participantsArr.length <= 1) {
      settlementLedgerEl.innerHTML = '<p class="empty-notice">Add at least 2 participants to generate settlement ledger.</p>';
      return;
    }

    // Assume Person 1 paid the bill, others owe their share to Person 1
    const payer = participantsArr[0];
    let transactionsCount = 0;

    participantsArr.slice(1).forEach(p => {
      if (p.total > 0.01) {
        transactionsCount++;
        const card = document.createElement('div');
        card.className = 'settlement-card';
        card.innerHTML = `<span><strong>${p.name}</strong> pays <strong>${payer.name}</strong></span> <span>$${p.total.toFixed(2)}</span>`;
        settlementLedgerEl.appendChild(card);
      }
    });

    if (transactionsCount === 0) {
      settlementLedgerEl.innerHTML = '<p class="empty-notice">All balances are settled.</p>';
    }
  }

  // Run App
  init();
});
