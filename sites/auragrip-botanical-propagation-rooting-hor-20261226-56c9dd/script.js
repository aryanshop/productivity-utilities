document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const plantFamilyEl = document.getElementById('plant-family');
    const cuttingMethodEl = document.getElementById('cutting-method');
    const substrateTypeEl = document.getElementById('substrate-type');
    const hormoneTypeEl = document.getElementById('hormone-type');
    const targetPpmEl = document.getElementById('target-ppm');
    const ppmDisplayEl = document.getElementById('ppm-display');
    const batchVolumeMlEl = document.getElementById('batch-volume-ml');
    const ambientTempEl = document.getElementById('ambient-temp');
    const humidityTargetEl = document.getElementById('humidity-target');
    const humidityDisplayEl = document.getElementById('humidity-display');
    const batchNameEl = document.getElementById('batch-name');
    
    const resStockVolEl = document.getElementById('res-stock-vol');
    const resWaterVolEl = document.getElementById('res-water-vol');
    const resTimeframeEl = document.getElementById('res-timeframe');
    const resVpdEl = document.getElementById('res-vpd');
    const protocolListEl = document.getElementById('protocol-list');
    
    const btnSaveBatch = document.getElementById('btn-save-batch');
    const btnExport = document.getElementById('btn-export');
    const btnReset = document.getElementById('btn-reset');
    const batchTbody = document.getElementById('batch-tbody');

    // Storage key
    const STORAGE_KEY = 'auragrip_propagation_batches_v1';

    // Default initial batches if none stored
    let batches = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [
        {
            id: 1,
            name: 'Philodendron Erubescens',
            family: 'Tropical Aroid',
            ppm: '1500 PPM',
            started: '2025-05-10',
            ready: '2025-06-04'
        },
        {
            id: 2,
            name: 'Rosemary Woody Stems',
            family: 'Woody Shrub',
            ppm: '3000 PPM',
            started: '2025-05-12',
            ready: '2025-07-02'
        }
    ];

    function updateCalculations() {
        const targetPPM = parseFloat(targetPpmEl.value) || 1500;
        ppmDisplayEl.textContent = targetPPM;
        
        const totalVolume = parseFloat(batchVolumeMlEl.value) || 250;
        const hormoneType = hormoneTypeEl.value;
        
        let stockVolText = '';
        let waterVolText = '';
        
        if (hormoneType === 'iba-powder') {
            // Assume 0.8% powder (8000 ppm)
            // C1V1 = C2V2 -> 8000 * x = targetPPM * totalVolume
            const stockNeededMg = (targetPPM * totalVolume) / 8000;
            stockVolText = `${stockNeededMg.toFixed(1)} mg powder`;
            waterVolText = `${totalVolume} ml distilled water`;
        } else if (hormoneType === 'iba-liquid') {
            // Assume 1.0% liquid concentrate (10000 ppm)
            const stockNeededMl = (targetPPM * totalVolume) / 10000;
            const waterNeededMl = totalVolume - stockNeededMl;
            stockVolText = `${stockNeededMl.toFixed(2)} ml concentrate`;
            waterVolText = `${waterNeededMl.toFixed(1)} ml distilled water`;
        } else if (hormoneType === 'willow-tea') {
            stockVolText = `${(totalVolume * 0.4).toFixed(0)} ml willow steep`;
            waterVolText = `${(totalVolume * 0.6).toFixed(0)} ml pure water`;
        } else {
            stockVolText = `15g Raw Aloe / 5g Honey`;
            waterVolText = `${totalVolume} ml filtered water`;
        }

        resStockVolEl.textContent = stockVolText;
        resWaterVolEl.textContent = waterVolText;

        // Timeframe estimation
        const family = plantFamilyEl.value;
        let weeks = '3 - 5 weeks';
        if (family === 'succulent') weeks = '2 - 4 weeks';
        if (family === 'woody') weeks = '6 - 10 weeks';
        if (family === 'herbaceous') weeks = '2 - 3 weeks';
        resTimeframeEl.textContent = weeks;

        // VPD Calculation (Simplified approximation)
        const temp = parseFloat(ambientTempEl.value) || 22;
        const rh = parseFloat(humidityTargetEl.value) || 85;
        humidityDisplayEl.textContent = rh;

        // Saturation Vapor Pressure (SVP) in kPa = 0.61078 * exp((17.27 * T) / (T + 237.3))
        const svp = 0.61078 * Math.exp((17.27 * temp) / (temp + 237.3));
        const vpd = svp * (1 - (rh / 100));
        resVpdEl.textContent = `${vpd.toFixed(2)} kPa`;

        // Generate Protocol Steps
        generateProtocolSteps(family, cuttingMethodEl.value, substrateTypeEl.value, targetPPM);
    }

    function generateProtocolSteps(family, method, substrate, ppm) {
        let steps = [];
        
        steps.push(`<strong>Sanitization:</strong> Sterilize all pruning shears and scalpels with 70% isopropyl alcohol to prevent bacterial or fungal contamination.`);
        
        if (method === 'stem') {
            steps.push(`<strong>Node Selection:</strong> Make a clean 45-degree diagonal cut 5mm below an active node. Retain 1-2 healthy leaves to maintain transpiration without overwhelming uptake.`);
        } else if (method === 'leaf') {
            steps.push(`<strong>Leaf Harvest:</strong> Excise healthy leaf petiole cleanly. Allow wound to callus over dry surface for 12-24 hours prior to placement.`);
        } else if (method === 'air-layer') {
            steps.push(`<strong>Girdling:</strong> Remove a 1-inch ring of outer bark down to the cambium layer on the mature stem.`);
        } else {
            steps.push(`<strong>Crown Division:</strong> Gently tease root mass apart, separating into distinct independent offsets with intact rootlets.`);
        }

        steps.push(`<strong>Hormone Application:</strong> Dip basal stem 15-20mm into the prepared <strong>${ppm} PPM</strong> solution for 5-10 seconds. Do not contaminate main stock container.`);
        
        steps.push(`<strong>Substrate Inoculation:</strong> Insert cutting into pre-dibbled holes in <strong>${formatSubstrateName(substrate)}</strong>. Firm substrate gently around stem base for stable contact.`);
        
        steps.push(`<strong>Humidity Chamber:</strong> Enclose propagation tray in a clear dome or bag. Maintain target humidity (~${humidityTargetEl.value}%) and indirect bright ambient light.`);

        protocolListEl.innerHTML = steps.map(s => `<li>${s}</li>`).join('');
    }

    function formatSubstrateName(sub) {
        switch(sub) {
            case 'perlite-peat': return '50/50 Perlite & Peat Moss';
            case 'perlite-pure': return '100% Horticultural Perlite';
            case 'water': return 'Clean Prop Water Vessel';
            case 'sphagnum': return 'Damp Long-Fiber Sphagnum Moss';
            default: return 'Custom Substrate';
        }
    }

    function renderBatches() {
        batchTbody.innerHTML = '';
        if (batches.length === 0) {
            batchTbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-secondary);">No active propagation batches found.</td></tr>`;
            return;
        }

        batches.forEach(b => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${escapeHtml(b.name)}</strong></td>
                <td>${escapeHtml(b.family)}</td>
                <td>${escapeHtml(b.ppm)}</td>
                <td>${escapeHtml(b.started)}</td>
                <td>${escapeHtml(b.ready)}</td>
                <td><button class="btn-sm" onclick="window.deleteBatch(${b.id})">Archive</button></td>
            `;
            batchTbody.appendChild(tr);
        });
    }

    function escapeHtml(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    window.deleteBatch = function(id) {
        batches = batches.filter(b => b.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(batches));
        renderBatches();
    };

    btnSaveBatch.addEventListener('click', () => {
        const name = batchNameEl.value.trim() || 'Unnamed Cutting Batch';
        const familyName = plantFamilyEl.options[plantFamilyEl.selectedIndex].text;
        const ppmVal = `${targetPpmEl.value} PPM`;
        
        const today = new Date();
        const startedDate = today.toISOString().split('T')[0];
        
        // Calculate ready date roughly +28 days
        const readyDateObj = new Date();
        readyDateObj.setDate(today.getDate() + 28);
        const readyDate = readyDateObj.toISOString().split('T')[0];

        const newBatch = {
            id: Date.now(),
            name: name,
            family: familyName,
            ppm: ppmVal,
            started: startedDate,
            ready: readyDate
        };

        batches.unshift(newBatch);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(batches));
        renderBatches();
        
        // Subtle success feedback
        btnSaveBatch.textContent = 'Batch Successfully Logged!';
        setTimeout(() => {
            btnSaveBatch.textContent = 'Log & Initialize Batch Protocol';
        }, 2000);
    });

    btnExport.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(batches, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", "auragrip_propagation_batches.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    btnReset.addEventListener('click', () => {
        plantFamilyEl.selectedIndex = 0;
        cuttingMethodEl.selectedIndex = 0;
        substrateTypeEl.selectedIndex = 0;
        hormoneTypeEl.selectedIndex = 0;
        targetPpmEl.value = 1500;
        batchVolumeMlEl.value = 250;
        ambientTempEl.value = 22.5;
        humidityTargetEl.value = 85;
        batchNameEl.value = 'New Specimen Batch';
        updateCalculations();
    });

    // Event Listeners for real-time recalculations
    [plantFamilyEl, cuttingMethodEl, substrateTypeEl, hormoneTypeEl, targetPpmEl, batchVolumeMlEl, ambientTempEl, humidityTargetEl].forEach(element => {
        element.addEventListener('input', updateCalculations);
        element.addEventListener('change', updateCalculations);
    });

    // Initial run
    updateCalculations();
    renderBatches();
});
