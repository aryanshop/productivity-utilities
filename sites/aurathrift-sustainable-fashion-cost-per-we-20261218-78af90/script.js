/* AuraThrift Application Logic */

const STORAGE_KEY = 'aurathrift_wardrobe_data_v1';

const DEFAULT_GARMENTS = [
    {
        id: 'garment_1',
        name: 'Organic Cotton Trench Coat',
        category: 'Outerwear',
        price: 180.00,
        wearsPerWeek: 2,
        monthsOwned: 18,
        inCapsule: true
    },
    {
        id: 'garment_2',
        name: 'Raw Selvedge Denim Jeans',
        category: 'Bottoms',
        price: 140.00,
        wearsPerWeek: 4,
        monthsOwned: 12,
        inCapsule: true
    },
    {
        id: 'garment_3',
        name: 'Merino Wool Crewneck Sweater',
        category: 'Tops',
        price: 95.00,
        wearsPerWeek: 2,
        monthsOwned: 8,
        inCapsule: true
    },
    {
        id: 'garment_4',
        name: 'Goodyear Welted Leather Boots',
        category: 'Footwear',
        price: 280.00,
        wearsPerWeek: 3,
        monthsOwned: 24,
        inCapsule: true
    },
    {
        id: 'garment_5',
        name: 'Linen Casual Button-Down',
        category: 'Tops',
        price: 65.00,
        wearsPerWeek: 1,
        monthsOwned: 6,
        inCapsule: false
    },
    {
        id: 'garment_6',
        name: 'Recycled Canvas Tote Bag',
        category: 'Accessories',
        price: 35.00,
        wearsPerWeek: 5,
        monthsOwned: 10,
        inCapsule: true
    }
];

let wardrobeData = [];
let targetCapsuleSize = 33;

// DOM Elements
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

const statTotalValue = document.getElementById('stat-total-value');
const statItemCount = document.getElementById('stat-item-count');
const statAvgCpw = document.getElementById('stat-avg-cpw');
const statWaterSaved = document.getElementById('stat-water-saved');
const statCo2Saved = document.getElementById('stat-co2-saved');

const inventoryTbody = document.getElementById('inventory-tbody');
const searchInput = document.getElementById('search-input');
const filterCategory = document.getElementById('filter-category');

const btnOpenModal = document.getElementById('btn-open-modal');
const garmentModal = document.getElementById('garment-modal');
const btnCloseModal = document.getElementById('btn-close-modal');
const btnCancelModal = document.getElementById('btn-cancel-modal');
const garmentForm = document.getElementById('garment-form');
const modalTitle = document.getElementById('modal-title');

const simPrice = document.getElementById('sim-price');
const simFrequency = document.getElementById('sim-frequency');
const simFreqVal = document.getElementById('sim-freq-val');
const simYears = document.getElementById('sim-years');
const simYearsVal = document.getElementById('sim-years-val');
const simResWears = document.getElementById('sim-res-wears');
const simResCpw = document.getElementById('sim-res-cpw');

const capsuleTbody = document.getElementById('capsule-tbody');
const capsuleTargetLimit = document.getElementById('capsule-target-limit');
const capsuleCountDisplay = document.getElementById('capsule-count-display');
const capsuleLimitDisplay = document.getElementById('capsule-limit-display');
const capsuleStatusBanner = document.getElementById('capsule-status-banner');

const btnExportJson = document.getElementById('btn-export-json');
const importFileInput = document.getElementById('import-file-input');
const btnResetData = document.getElementById('btn-reset-data');
const insightsList = document.getElementById('insights-list');

// Initialize Application
function init() {
    loadData();
    setupEventListeners();
    renderAll();
}

function loadData() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
            wardrobeData = JSON.parse(saved);
        } else {
            wardrobeData = [...DEFAULT_GARMENTS];
            saveData();
        }
    } catch (e) {
        wardrobeData = [...DEFAULT_GARMENTS];
    }
}

function saveData() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(wardrobeData));
    } catch (e) {
        console.error('Could not save to localStorage', e);
    }
}

function setupEventListeners() {
    // Tabs
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            const targetId = 'tab-' + btn.getAttribute('data-tab');
            document.getElementById(targetId).classList.add('active');
            if (btn.getAttribute('data-tab') === 'dashboard') {
                drawCategoryCanvas();
            }
        });
    });

    // Inventory filters
    searchInput.addEventListener('input', renderInventory);
    filterCategory.addEventListener('change', renderInventory);

    // Modal handlers
    btnOpenModal.addEventListener('click', () => openGarmentModal());
    btnCloseModal.addEventListener('click', closeGarmentModal);
    btnCancelModal.addEventListener('click', closeGarmentModal);
    garmentModal.addEventListener('click', (e) => {
        if (e.target === garmentModal) closeGarmentModal();
    });

    garmentForm.addEventListener('submit', handleGarmentSubmit);

    // Simulator listeners
    simPrice.addEventListener('input', updateSimulator);
    simFrequency.addEventListener('input', updateSimulator);
    simYears.addEventListener('input', updateSimulator);

    // Capsule target limit
    capsuleTargetLimit.addEventListener('input', (e) => {
        targetCapsuleSize = parseInt(e.target.value) || 33;
        capsuleLimitDisplay.textContent = targetCapsuleSize;
        updateCapsuleStatus();
    });

    // Export / Import / Reset
    btnExportJson.addEventListener('click', exportJson);
    importFileInput.addEventListener('change', importJson);
    btnResetData.addEventListener('click', resetData);
}

// Calculations helper
function calculateItemMetrics(item) {
    const totalWeeks = (item.monthsOwned / 12) * 52;
    const totalWears = Math.round(totalWeeks * item.wearsPerWeek);
    const cpw = totalWears > 0 ? (item.price / totalWears) : item.price;
    const isNeglected = item.wearsPerWeek < 0.5 && item.monthsOwned > 3;
    return { totalWears, cpw, isNeglected };
}

function renderAll() {
    renderDashboard();
    renderInventory();
    updateSimulator();
    renderCapsule();
}

// Dashboard rendering
function renderDashboard() {
    let totalValue = 0;
    let totalWearsSum = 0;
    let totalPriceSum = 0;
    let itemCount = wardrobeData.length;

    wardrobeData.forEach(item => {
        totalValue += item.price;
        const metrics = calculateItemMetrics(item);
        totalWearsSum += metrics.totalWears;
        totalPriceSum += item.price;
    });

    const avgCpw = totalWearsSum > 0 ? (totalPriceSum / totalWearsSum) : 0;

    // Estimates: ~500 gallons water per standard fast fashion garment, ~10kg CO2
    const estimatedWater = itemCount * 450;
    const estimatedCo2 = itemCount * 12;

    statTotalValue.textContent = '$' + totalValue.toFixed(2);
    statItemCount.textContent = itemCount + ' items tracked';
    statAvgCpw.textContent = '$' + avgCpw.toFixed(2);
    statWaterSaved.textContent = estimatedWater.toLocaleString() + ' gal';
    statCo2Saved.textContent = estimatedCo2.toLocaleString() + ' kg';

    drawCategoryCanvas();
    renderInsights();
}

function drawCategoryCanvas() {
    const canvas = document.getElementById('category-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const categories = ['Outerwear', 'Tops', 'Bottoms', 'Footwear', 'Accessories'];
    const catValues = categories.map(cat => {
        return wardrobeData
            .filter(i => i.category === cat)
            .reduce((sum, i) => sum + i.price, 0);
    });

    const total = catValues.reduce((a, b) => a + b, 0);
    if (total === 0) {
        ctx.fillStyle = '#627065';
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('No wardrobe data available', canvas.width / 2, canvas.height / 2);
        return;
    }

    const colors = ['#2e6f40', '#3b8a52', '#4ea366', '#6abf82', '#91dbb0'];
    let startAngle = 0;
    const centerX = canvas.width / 2 - 60;
    const centerY = canvas.height / 2;
    const radius = 90;

    catValues.forEach((val, idx) => {
        if (val <= 0) return;
        const sliceAngle = (val / total) * 2 * Math.PI;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.arc(centerX, centerY, radius, startAngle, startAngle + sliceAngle);
        ctx.closePath();
        ctx.fillStyle = colors[idx % colors.length];
        ctx.fill();
        startAngle += sliceAngle;
    });

    // Legend
    let legendX = centerX + 110;
    let legendY = centerY - 70;
    categories.forEach((cat, idx) => {
        const val = catValues[idx];
        if (val <= 0) return;
        ctx.fillStyle = colors[idx % colors.length];
        ctx.fillRect(legendX, legendY, 12, 12);
        ctx.fillStyle = '#2b332d';
        ctx.font = '12px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(`${cat}: $${val.toFixed(0)}`, legendX + 18, legendY + 10);
        legendY += 24;
    });
}

function renderInsights() {
    insightsList.innerHTML = '';
    let insights = [];

    const neglectedItems = wardrobeData.filter(i => calculateItemMetrics(i).isNeglected);
    if (neglectedItems.length > 0) {
        insights.push(`⚠️ You have <strong>${neglectedItems.length} neglected garment(s)</strong> worn less than 0.5 times/week. Consider styling them or rehoming them.`);
    } else {
        insights.push(`✨ Excellent job! High utilization rate across your active wardrobe inventory.`);
    }

    const bestCpw = [...wardrobeData].sort((a, b) => calculateItemMetrics(a).cpw - calculateItemMetrics(b).cpw)[0];
    if (bestCpw) {
        const m = calculateItemMetrics(bestCpw);
        insights.push(`🏆 Best value asset: <strong>${bestCpw.name}</strong> at just <strong>$${m.cpw.toFixed(2)} per wear</strong> (${m.totalWears} total wears).`);
    }

    const capsuleCount = wardrobeData.filter(i => i.inCapsule).length;
    insights.push(`📦 Active Capsule Wardrobe contains <strong>${capsuleCount} items</strong> out of your target limit of ${targetCapsuleSize}.`);

    insights.forEach(text => {
        const div = document.createElement('div');
        div.className = 'insight-item';
        div.innerHTML = text;
        insightsList.appendChild(div);
    });
}

// Inventory Rendering
function renderInventory() {
    const query = searchInput.value.toLowerCase();
    const catFilter = filterCategory.value;

    const filtered = wardrobeData.filter(item => {
        const matchesQuery = item.name.toLowerCase().includes(query);
        const matchesCat = catFilter === 'all' || item.category === catFilter;
        return matchesQuery && matchesCat;
    });

    inventoryTbody.innerHTML = '';

    if (filtered.length === 0) {
        inventoryTbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-muted); padding: 20px;">No garments found.</td></tr>`;
        return;
    }

    filtered.forEach(item => {
        const metrics = calculateItemMetrics(item);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td>${escapeHtml(item.category)}</td>
            <td>$${item.price.toFixed(2)}</td>
            <td>${item.wearsPerWeek} / wk</td>
            <td>${metrics.totalWears}</td>
            <td><strong>$${metrics.cpw.toFixed(2)}</strong></td>
            <td><span class="badge-status ${metrics.isNeglected ? 'neglected' : 'active'}">${metrics.isNeglected ? 'Neglected' : 'Active'}</span></td>
            <td>
                <div class="action-btns">
                    <button class="btn-icon" onclick="editGarment('${item.id}')" title="Edit">✏️</button>
                    <button class="btn-icon" onclick="deleteGarment('${item.id}')" title="Delete">🗑️</button>
                </div>
            </td>
        `;
        inventoryTbody.appendChild(tr);
    });
}

// Modal open/close for add/edit
function openGarmentModal(id = null) {
    garmentForm.reset();
    if (id) {
        modalTitle.textContent = 'Edit Garment';
        const item = wardrobeData.find(i => i.id === id);
        if (item) {
            document.getElementById('garment-id').value = item.id;
            document.getElementById('input-name').value = item.name;
            document.getElementById('input-category').value = item.category;
            document.getElementById('input-price').value = item.price;
            document.getElementById('input-wears-week').value = item.wearsPerWeek;
            document.getElementById('input-months-owned').value = item.monthsOwned;
            document.getElementById('input-capsule').checked = item.inCapsule;
        }
    } else {
        modalTitle.textContent = 'Add New Garment';
        document.getElementById('garment-id').value = '';
    }
    garmentModal.classList.add('active');
}

function closeGarmentModal() {
    garmentModal.classList.remove('active');
}

function handleGarmentSubmit(e) {
    e.preventDefault();
    const id = document.getElementById('garment-id').value;
    const name = document.getElementById('input-name').value.trim();
    const category = document.getElementById('input-category').value;
    const price = parseFloat(document.getElementById('input-price').value) || 0;
    const wearsPerWeek = parseFloat(document.getElementById('input-wears-week').value) || 0;
    const monthsOwned = parseInt(document.getElementById('input-months-owned').value) || 1;
    const inCapsule = document.getElementById('input-capsule').checked;

    if (id) {
        const index = wardrobeData.findIndex(i => i.id === id);
        if (index !== -1) {
            wardrobeData[index] = { id, name, category, price, wearsPerWeek, monthsOwned, inCapsule };
        }
    } else {
        const newItem = {
            id: 'garment_' + Date.now(),
            name,
            category,
            price,
            wearsPerWeek,
            monthsOwned,
            inCapsule
        };
        wardrobeData.push(newItem);
    }

    saveData();
    renderAll();
    closeGarmentModal();
}

window.editGarment = function(id) {
    openGarmentModal(id);
};

window.deleteGarment = function(id) {
    if (confirm('Are you sure you want to remove this garment from your audit?')) {
        wardrobeData = wardrobeData.filter(i => i.id !== id);
        saveData();
        renderAll();
    }
};

// Simulator Tab
function updateSimulator() {
    const price = parseFloat(simPrice.value) || 0;
    const freq = parseFloat(simFrequency.value) || 0;
    const years = parseInt(simYears.value) || 1;

    simFreqVal.textContent = freq + ' times / week';
    simYearsVal.textContent = years + (years === 1 ? ' year' : ' years');

    const totalWeeks = years * 52;
    const totalWears = Math.round(totalWeeks * freq);
    const cpw = totalWears > 0 ? (price / totalWears) : price;

    simResWears.textContent = totalWears.toLocaleString();
    simResCpw.textContent = '$' + cpw.toFixed(2);
}

// Capsule Tab
function renderCapsule() {
    capsuleTbody.innerHTML = '';
    wardrobeData.forEach(item => {
        const metrics = calculateItemMetrics(item);
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>
                <input type="checkbox" ${item.inCapsule ? 'checked' : ''} onchange="toggleCapsuleStatus('${item.id}', this.checked)">
            </td>
            <td><strong>${escapeHtml(item.name)}</strong></td>
            <td>${escapeHtml(item.category)}</td>
            <td>$${item.price.toFixed(2)}</td>
            <td>$${metrics.cpw.toFixed(2)}</td>
        `;
        capsuleTbody.appendChild(tr);
    });
    updateCapsuleStatus();
}

window.toggleCapsuleStatus = function(id, status) {
    const item = wardrobeData.find(i => i.id === id);
    if (item) {
        item.inCapsule = status;
        saveData();
        updateCapsuleStatus();
        renderInsights();
    }
};

function updateCapsuleStatus() {
    const capsuleCount = wardrobeData.filter(i => i.inCapsule).length;
    capsuleCountDisplay.textContent = capsuleCount;
    if (capsuleCount > targetCapsuleSize) {
        capsuleStatusBanner.style.backgroundColor = '#fde8e8';
        capsuleStatusBanner.style.color = 'var(--danger)';
    } else {
        capsuleStatusBanner.style.backgroundColor = '#e1ede4';
        capsuleStatusBanner.style.color = 'var(--accent)';
    }
}

// Export / Import / Reset
function exportJson() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(wardrobeData, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", "aurathrift_wardrobe_backup.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
}

function importJson(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
        try {
            const parsed = JSON.parse(event.target.result);
            if (Array.isArray(parsed)) {
                wardrobeData = parsed;
                saveData();
                renderAll();
                alert('Wardrobe data successfully imported!');
            } else {
                alert('Invalid JSON structure.');
            }
        } catch (err) {
            alert('Failed to parse JSON file.');
        }
        importFileInput.value = '';
    };
    reader.readAsText(file);
}

function resetData() {
    if (confirm('Reset to demo wardrobe items? Any custom changes will be overwritten.')) {
        wardrobeData = [...DEFAULT_GARMENTS];
        saveData();
        renderAll();
    }
}

function escapeHtml(str) {
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

// Run init on load
document.addEventListener('DOMContentLoaded', init);
