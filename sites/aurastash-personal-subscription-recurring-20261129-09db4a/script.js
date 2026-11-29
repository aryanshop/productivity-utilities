document.addEventListener('DOMContentLoaded', () => {
    // Currency Symbols
    const CURRENCY_SYMBOLS = {
        USD: '$',
        EUR: '€',
        GBP: '£',
        CAD: '$',
        AUD: '$',
        JPY: '¥'
    };

    // Default initial mock subscriptions
    const DEFAULT_SUBSCRIPTIONS = [
        {
            id: 'sub-1',
            name: 'Cloud Hosting (VPS)',
            cost: 20.00,
            cycle: 'monthly',
            category: 'Utilities',
            status: 'active',
            notes: 'Primary server host'
        },
        {
            id: 'sub-2',
            name: 'GitHub Copilot',
            cost: 10.00,
            cycle: 'monthly',
            category: 'Software/SaaS',
            status: 'active',
            notes: 'Coding assistant'
        },
        {
            id: 'sub-3',
            name: 'Music Streaming',
            cost: 109.00,
            cycle: 'annual',
            category: 'Entertainment',
            status: 'active',
            notes: 'Annual family plan'
        },
        {
            id: 'sub-4',
            name: 'Domain Privacy & DNS',
            cost: 15.00,
            cycle: 'annual',
            category: 'Utilities',
            status: 'active',
            notes: 'Annual domain renewals'
        },
        {
            id: 'sub-5',
            name: 'Unused Gym Membership',
            cost: 45.00,
            cycle: 'monthly',
            category: 'Memberships',
            status: 'paused',
            notes: 'Need to cancel or resume'
        }
    ];

    // State Management
    let subscriptions = [];
    let currentCurrency = 'USD';

    // DOM Elements
    const metricMonthly = document.getElementById('metric-monthly');
    const metricMonthlyCount = document.getElementById('metric-monthly-count');
    const metricAnnual = document.getElementById('metric-annual');
    const metricAvg = document.getElementById('metric-avg');
    const metricPotential = document.getElementById('metric-potential');
    const currencySelect = document.getElementById('currency-select');
    const spendingCanvas = document.getElementById('spending-canvas');
    
    const subscriptionForm = document.getElementById('subscription-form');
    const formTitle = document.getElementById('form-title');
    const itemIdInput = document.getElementById('item-id');
    const itemNameInput = document.getElementById('item-name');
    const itemCostInput = document.getElementById('item-cost');
    const itemCycleSelect = document.getElementById('item-cycle');
    const itemCategorySelect = document.getElementById('item-category');
    const itemStatusSelect = document.getElementById('item-status');
    const itemNotesInput = document.getElementById('item-notes');
    const btnSave = document.getElementById('btn-save');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');

    const subscriptionsTbody = document.getElementById('subscriptions-tbody');
    const searchInput = document.getElementById('search-input');
    const filterCategory = document.getElementById('filter-category');
    const emptyState = document.getElementById('empty-state');

    const btnExport = document.getElementById('btn-export');
    const importFile = document.getElementById('import-file');
    const btnReset = document.getElementById('btn-reset');

    // Initialize application
    function init() {
        loadFromStorage();
        setupEventListeners();
        render();
    }

    function loadFromStorage() {
        try {
            const saved = localStorage.getItem('aurastash_subscriptions');
            const savedCurrency = localStorage.getItem('aurastash_currency');
            if (saved) {
                subscriptions = JSON.parse(saved);
            } else {
                subscriptions = [...DEFAULT_SUBSCRIPTIONS];
                saveToStorage();
            }
            if (savedCurrency) {
                currentCurrency = savedCurrency;
                currencySelect.value = currentCurrency;
            }
        } catch (e) {
            console.error('Error loading from localStorage', e);
            subscriptions = [...DEFAULT_SUBSCRIPTIONS];
        }
    }

    function saveToStorage() {
        try {
            localStorage.setItem('aurastash_subscriptions', JSON.stringify(subscriptions));
            localStorage.setItem('aurastash_currency', currentCurrency);
        } catch (e) {
            console.error('Error saving to localStorage', e);
        }
    }

    function setupEventListeners() {
        subscriptionForm.addEventListener('submit', handleFormSubmit);
        btnCancelEdit.addEventListener('click', resetForm);
        searchInput.addEventListener('input', renderTable);
        filterCategory.addEventListener('change', renderTable);
        currencySelect.addEventListener('change', (e) => {
            currentCurrency = e.target.value;
            saveToStorage();
            render();
        });

        btnExport.addEventListener('click', exportJSON);
        importFile.addEventListener('change', importJSON);
        btnReset.addEventListener('click', () => {
            if (confirm('Reset all subscriptions to default sample items?')) {
                subscriptions = [...DEFAULT_SUBSCRIPTIONS];
                saveToStorage();
                resetForm();
                render();
            }
        });
    }

    function formatCurrency(amount) {
        const symbol = CURRENCY_SYMBOLS[currentCurrency] || '$';
        return `${symbol}${Number(amount).toFixed(2)}`;
    }

    // Convert any billing cycle to monthly equivalent amount
    function getMonthlyCost(item) {
        const cost = Number(item.cost) || 0;
        switch (item.cycle) {
            case 'monthly': return cost;
            case 'annual': return cost / 12;
            case 'quarterly': return cost / 3;
            case 'weekly': return (cost * 52) / 12;
            default: return cost;
        }
    }

    function render() {
        renderMetrics();
        renderTable();
        drawSpendingChart();
    }

    function renderMetrics() {
        const activeItems = subscriptions.filter(s => s.status === 'active');
        const pausedItems = subscriptions.filter(s => s.status === 'paused');

        const monthlyTotal = activeItems.reduce((sum, item) => sum + getMonthlyCost(item), 0);
        const annualTotal = monthlyTotal * 12;
        const avgCost = activeItems.length > 0 ? monthlyTotal / activeItems.length : 0;
        const potentialSavings = pausedItems.reduce((sum, item) => sum + (getMonthlyCost(item) * 12), 0);

        if (metricMonthly) metricMonthly.textContent = formatCurrency(monthlyTotal);
        if (metricMonthlyCount) metricMonthlyCount.textContent = `${activeItems.length} active subscription${activeItems.length === 1 ? '' : 's'}`;
        if (metricAnnual) metricAnnual.textContent = formatCurrency(annualTotal);
        if (metricAvg) metricAvg.textContent = formatCurrency(avgCost);
        if (metricPotential) metricPotential.textContent = formatCurrency(potentialSavings);
    }

    function renderTable() {
        if (!subscriptionsTbody) return;

        const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const categoryFilter = filterCategory ? filterCategory.value : 'all';

        const filtered = subscriptions.filter(item => {
            const matchesSearch = item.name.toLowerCase().includes(searchTerm) || (item.notes && item.notes.toLowerCase().includes(searchTerm));
            const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
            return matchesSearch && matchesCategory;
        });

        subscriptionsTbody.innerHTML = '';

        if (filtered.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
            return;
        } else {
            if (emptyState) emptyState.style.display = 'none';
        }

        filtered.forEach(item => {
            const tr = document.createElement('tr');
            const monthlyEq = getMonthlyCost(item);

            tr.innerHTML = `
                <td>
                    <strong>${escapeHTML(item.name)}</strong>
                    ${item.notes ? `<br><small style="color: var(--text-secondary);">${escapeHTML(item.notes)}</small>` : ''}
                </td>
                <td>${escapeHTML(item.category)}</td>
                <td>${formatCurrency(item.cost)} <small style="color: var(--text-secondary);">/${item.cycle.slice(0, 3)}</small></td>
                <td style="text-transform: capitalize;">${item.cycle}</td>
                <td>${formatCurrency(monthlyEq)}/mo</td>
                <td><span class="badge ${item.status}">${item.status}</span></td>
                <td>
                    <div class="action-btns">
                        <button class="btn-icon" onclick="window.editSubscription('${item.id}')" title="Edit">Edit</button>
                        <button class="btn-icon" onclick="window.toggleStatusSubscription('${item.id}')" title="Toggle Status">${item.status === 'active' ? 'Pause' : 'Activate'}</button>
                        <button class="btn-icon danger" onclick="window.deleteSubscription('${item.id}')" title="Delete">Delete</button>
                    </div>
                </td>
            `;
            subscriptionsTbody.appendChild(tr);
        });
    }

    function escapeHTML(str) {
        if (!str) return '';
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

    function handleFormSubmit(e) {
        e.preventDefault();
        const id = itemIdInput.value;
        const name = itemNameInput.value.trim();
        const cost = parseFloat(itemCostInput.value);
        const cycle = itemCycleSelect.value;
        const category = itemCategorySelect.value;
        const status = itemStatusSelect.value;
        const notes = itemNotesInput.value.trim();

        if (!name || isNaN(cost)) return;

        if (id) {
            // Edit existing
            const index = subscriptions.findIndex(s => s.id === id);
            if (index !== -1) {
                subscriptions[index] = { id, name, cost, cycle, category, status, notes };
            }
        } else {
            // Create new
            const newSub = {
                id: 'sub-' + Date.now(),
                name,
                cost,
                cycle,
                category,
                status,
                notes
            };
            subscriptions.push(newSub);
        }

        saveToStorage();
        resetForm();
        render();
    }

    window.editSubscription = function(id) {
        const sub = subscriptions.find(s => s.id === id);
        if (!sub) return;

        itemIdInput.value = sub.id;
        itemNameInput.value = sub.name;
        itemCostInput.value = sub.cost;
        itemCycleSelect.value = sub.cycle;
        itemCategorySelect.value = sub.category;
        itemStatusSelect.value = sub.status;
        itemNotesInput.value = sub.notes || '';

        formTitle.textContent = 'Edit Subscription';
        btnSave.textContent = 'Update Subscription';
        btnCancelEdit.style.display = 'inline-block';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.toggleStatusSubscription = function(id) {
        const sub = subscriptions.find(s => s.id === id);
        if (sub) {
            sub.status = sub.status === 'active' ? 'paused' : 'active';
            saveToStorage();
            render();
        }
    };

    window.deleteSubscription = function(id) {
        if (confirm('Are you sure you want to delete this subscription?')) {
            subscriptions = subscriptions.filter(s => s.id !== id);
            saveToStorage();
            render();
        }
    };

    function resetForm() {
        subscriptionForm.reset();
        itemIdInput.value = '';
        formTitle.textContent = 'Add New Subscription';
        btnSave.textContent = 'Add Subscription';
        btnCancelEdit.style.display = 'none';
    }

    function exportJSON() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(subscriptions, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `aurastash_backup_${new Date().toISOString().slice(0,10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    }

    function importJSON(e) {
        const fileReader = new FileReader();
        if (e.target.files[0]) {
            fileReader.readAsText(e.target.files[0], "UTF-8");
            fileReader.onload = (event) => {
                try {
                    const parsed = JSON.parse(event.target.result);
                    if (Array.isArray(parsed)) {
                        subscriptions = parsed;
                        saveToStorage();
                        render();
                        alert('Subscriptions successfully imported!');
                    } else {
                        alert('Invalid backup file format.');
                    }
                } catch (err) {
                    alert('Error parsing JSON file.');
                    console.error(err);
                }
                importFile.value = '';
            };
        }
    }

    // HTML5 Canvas Spending Distribution Bar Chart
    function drawSpendingChart() {
        if (!spendingCanvas) return;
        const ctx = spendingCanvas.getContext('2d');
        const width = spendingCanvas.width;
        const height = spendingCanvas.height;

        ctx.clearRect(0, 0, width, height);

        // Aggregate active spending by category
        const activeItems = subscriptions.filter(s => s.status === 'active');
        const categoryTotals = {};

        activeItems.forEach(item => {
            const monthly = getMonthlyCost(item);
            categoryTotals[item.category] = (categoryTotals[item.category] || 0) + monthly;
        });

        const categories = Object.keys(categoryTotals);
        const values = Object.values(categoryTotals);
        const totalSum = values.reduce((a, b) => a + b, 0);

        if (categories.length === 0 || totalSum === 0) {
            ctx.fillStyle = '#94a3b8';
            ctx.font = '14px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('No active subscriptions to display chart.', width / 2, height / 2);
            return;
        }

        // Colors
        const colors = ['#6366f1', '#10b981', '#f59e0b', '#3b82f6', '#ec4899', '#8b5cf6'];

        // Draw horizontal proportion stack bar
        const barHeight = 36;
        const barY = 40;
        const startX = 40;
        const maxBarWidth = width - 80;

        let currentX = startX;

        // Background bar track
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.roundRect(startX, barY, maxBarWidth, barHeight, 8);
        ctx.fill();

        // Draw segments
        categories.forEach((cat, index) => {
            const val = categoryTotals[cat];
            const proportion = val / totalSum;
            const segmentWidth = maxBarWidth * proportion;
            const color = colors[index % colors.length];

            if (segmentWidth > 0) {
                ctx.fillStyle = color;
                ctx.beginPath();
                ctx.rect(currentX, barY, segmentWidth, barHeight);
                ctx.fill();
                currentX += segmentWidth;
            }
        });

        // Draw legend items below
        let legendX = startX;
        let legendY = barY + barHeight + 35;
        const symbol = CURRENCY_SYMBOLS[currentCurrency] || '$';

        categories.forEach((cat, index) => {
            const val = categoryTotals[cat];
            const pct = ((val / totalSum) * 100).toFixed(1);
            const color = colors[index % colors.length];

            if (legendX > width - 200) {
                legendX = startX;
                legendY += 24;
            }

            // Color box
            ctx.fillStyle = color;
            ctx.fillRect(legendX, legendY - 10, 12, 12);

            // Legend text
            ctx.fillStyle = '#f8fafc';
            ctx.font = '12px system-ui, sans-serif';
            ctx.textAlign = 'left';
            const labelText = `${cat}: ${symbol}${val.toFixed(2)}/mo (${pct}%)`;
            ctx.fillText(labelText, legendX + 18, legendY);

            legendX += ctx.measureText(labelText).width + 30;
        });
    }

    // Run Init
    init();
});
