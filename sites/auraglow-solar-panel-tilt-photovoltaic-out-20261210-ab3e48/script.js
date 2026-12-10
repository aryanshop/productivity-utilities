document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const latInput = document.getElementById('latitude');
    const latVal = document.getElementById('lat-val');
    const tiltModeSelect = document.getElementById('tilt-mode');
    const customTiltGroup = document.getElementById('custom-tilt-group');
    const customTiltInput = document.getElementById('custom-tilt');
    const customTiltVal = document.getElementById('custom-tilt-val');
    const wattInput = document.getElementById('array-wattage');
    const wattVal = document.getElementById('watt-val');
    const sunInput = document.getElementById('sun-hours');
    const sunVal = document.getElementById('sun-val');
    const effInput = document.getElementById('system-efficiency');
    const effVal = document.getElementById('eff-val');
    const rateInput = document.getElementById('electricity-rate');
    const rateVal = document.getElementById('rate-val');

    const resDailyKwh = document.getElementById('res-daily-kwh');
    const resAnnualKwh = document.getElementById('res-annual-kwh');
    const resAnnualSavings = document.getElementById('res-annual-savings');
    const resOptimalTilt = document.getElementById('res-optimal-tilt');
    const resTiltDesc = document.getElementById('res-tilt-desc');
    const seasonalRecommendations = document.getElementById('seasonal-recommendations');

    const btnReset = document.getElementById('btn-reset');
    const btnSave = document.getElementById('btn-save');
    const canvas = document.getElementById('yieldCanvas');
    const ctx = canvas.getContext('2d');

    // Load saved settings if available
    function loadSettings() {
        const saved = localStorage.getItem('auraglow_config');
        if (saved) {
            try {
                const config = JSON.parse(saved);
                latInput.value = config.lat ?? 40;
                tiltModeSelect.value = config.tiltMode ?? 'fixed';
                customTiltInput.value = config.customTilt ?? 30;
                wattInput.value = config.watt ?? 4000;
                sunInput.value = config.sun ?? 4.5;
                effInput.value = config.eff ?? 15;
                rateInput.value = config.rate ?? 0.15;
            } catch (e) {
                console.error('Failed to parse saved config', e);
            }
        }
    }

    // Save settings
    function saveSettings() {
        const config = {
            lat: latInput.value,
            tiltMode: tiltModeSelect.value,
            customTilt: customTiltInput.value,
            watt: wattInput.value,
            sun: sunInput.value,
            eff: effInput.value,
            rate: rateInput.value
        };
        localStorage.setItem('auraglow_config', JSON.stringify(config));
        
        // Visual feedback
        const originalText = btnSave.textContent;
        btnSave.textContent = 'Saved! ✓';
        btnSave.style.backgroundColor = 'var(--success)';
        btnSave.style.color = '#fff';
        setTimeout(() => {
            btnSave.textContent = originalText;
            btnSave.style.backgroundColor = '';
            btnSave.style.color = '';
        }, 1500);
    }

    // Reset defaults
    function resetSettings() {
        latInput.value = 40;
        tiltModeSelect.value = 'fixed';
        customTiltInput.value = 30;
        wattInput.value = 4000;
        sunInput.value = 4.5;
        effInput.value = 15;
        rateInput.value = 0.15;
        localStorage.removeItem('auraglow_config');
        updateCalculations();
    }

    // Calculate effective tilt angle based on mode and latitude
    function getTiltAngles(lat, mode, customTilt) {
        const absLat = Math.abs(lat);
        let optimal = absLat;
        let desc = 'Fixed annual optimal';

        if (mode === 'seasonal') {
            optimal = Math.round(absLat * 0.9);
            desc = `Winter: ${Math.round(absLat + 15)}° | Summer: ${Math.max(0, Math.round(absLat - 15))}°`;
        } else if (mode === 'flat') {
            optimal = 0;
            desc = 'Flat roof installation';
        } else if (mode === 'vertical') {
            optimal = 90;
            desc = 'Vertical façade mount';
        } else if (mode === 'custom') {
            optimal = parseFloat(customTilt);
            desc = 'Custom user-defined angle';
        } else {
            optimal = Math.round(absLat);
            desc = 'Standard latitude tilt';
        }

        return { optimal, desc };
    }

    // Generate monthly multiplier factors based on latitude & tilt
    function getMonthlyFactors(lat, tilt) {
        // Sine-based solar curve with seasonal variance
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const isNorth = lat >= 0;
        
        return months.map((m, index) => {
            // Month offset from summer solstice (June index 5, Dec index 11)
            // For Northern hemisphere, June is peak. For Southern, Dec is peak.
            const peakMonth = isNorth ? 5 : 11;
            const distanceFromPeak = Math.abs(index - peakMonth);
            // Wrap around year
            const adjustedDistance = distanceFromPeak > 6 ? 12 - distanceFromPeak : distanceFromPeak;
            
            // Base sinusoidal curve + tilt alignment bonus
            const baseFactor = Math.cos((adjustedDistance / 6) * (Math.PI / 2));
            let multiplier = 0.4 + (0.6 * Math.max(0.1, baseFactor));
            
            return {
                month: m,
                factor: multiplier
            };
        });
    }

    // Main Calculation & Render Engine
    function updateCalculations() {
        const lat = parseFloat(latInput.value);
        const mode = tiltModeSelect.value;
        const customTilt = parseFloat(customTiltInput.value);
        const wattage = parseFloat(wattInput.value);
        const baseSunHours = parseFloat(sunInput.value);
        const efficiency = (100 - parseFloat(effInput.value)) / 100;
        const rate = parseFloat(rateInput.value);

        // Update UI text labels
        latVal.textContent = lat;
        customTiltVal.textContent = customTilt;
        wattVal.textContent = wattage;
        sunVal.textContent = baseSunHours.toFixed(1);
        effVal.textContent = parseFloat(effInput.value);
        rateVal.textContent = rate.toFixed(2);

        // Toggle custom tilt visibility
        if (mode === 'custom') {
            customTiltGroup.style.display = 'block';
        } else {
            customTiltGroup.style.display = 'none';
        }

        const tiltInfo = getTiltAngles(lat, mode, customTilt);
        resOptimalTilt.textContent = tiltInfo.optimal + '°';
        resTiltDesc.textContent = tiltInfo.desc;

        // Daily generation (kWh) = Watts * Peak Sun Hours * Efficiency / 1000
        const dailyKwh = (wattage * baseSunHours * efficiency) / 1000;
        const annualKwh = dailyKwh * 365;
        const annualSavings = annualKwh * rate;

        resDailyKwh.textContent = dailyKwh.toFixed(1);
        resAnnualKwh.textContent = annualKwh.toLocaleString('en-US', {maximumFractionDigits: 0});
        resAnnualSavings.textContent = '$' + annualSavings.toLocaleString('en-US', {maximumFractionDigits: 0});

        // Update seasonal recommendations box
        const winterTilt = Math.min(90, Math.round(Math.abs(lat) + 15));
        const summerTilt = Math.max(0, Math.round(Math.abs(lat) - 15));
        const springFallTilt = Math.round(Math.abs(lat));

        seasonalRecommendations.innerHTML = `
            <div class="season-box">
                <h4>Winter Angle</h4>
                <p>Recommended tilt: <strong>${winterTilt}°</strong> to capture lower sun arc.</p>
            </div>
            <div class="season-box">
                <h4>Spring / Fall Angle</h4>
                <p>Recommended tilt: <strong>${springFallTilt}°</strong> (Equal to latitude).</p>
            </div>
            <div class="season-box">
                <h4>Summer Angle</h4>
                <p>Recommended tilt: <strong>${summerTilt}°</strong> to catch higher overhead sun.</p>
            </div>
        `;

        // Draw Canvas Chart
        drawChart(lat, wattage, efficiency);
    }

    function drawChart(lat, wattage, efficiency) {
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const monthlyData = getMonthlyFactors(lat, 0);
        const maxMonthlyKwh = Math.max(...monthlyData.map(d => (wattage * 30 * 4.5 * efficiency / 1000) * d.factor));
        const chartMax = Math.ceil(maxMonthlyKwh / 50) * 50 || 100;

        const padding = 40;
        const chartWidth = canvas.width - padding * 2;
        const chartHeight = canvas.height - padding * 2;

        // Draw axes
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1;
        ctx.beginPath();
        // Y Axis
        ctx.moveTo(padding, padding);
        ctx.lineTo(padding, canvas.height - padding);
        // X Axis
        ctx.lineTo(canvas.width - padding, canvas.height - padding);
        ctx.stroke();

        // Draw grid lines & Y labels
        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px system-ui, sans-serif';
        ctx.textAlign = 'right';
        
        for (let i = 0; i <= 4; i++) {
            const yVal = (chartMax / 4) * i;
            const yPos = canvas.height - padding - (chartHeight / 4) * i;
            
            ctx.fillText(yVal.toFixed(0) + ' kWh', padding - 8, yPos + 4);
            
            if (i > 0) {
                ctx.strokeStyle = 'rgba(51, 65, 85, 0.3)';
                ctx.beginPath();
                ctx.moveTo(padding, yPos);
                ctx.lineTo(canvas.width - padding, yPos);
                ctx.stroke();
            }
        }

        // Draw bars
        const barWidth = chartWidth / monthlyData.len - 12;
        const spacing = chartWidth / monthlyData.length;

        monthlyData.forEach((item, index) => {
            const monthlyKwh = (wattage * 30 * 4.5 * efficiency / 1000) * item.factor;
            const barHeight = (monthlyKwh / chartMax) * chartHeight;
            const x = padding + index * spacing + 6;
            const y = canvas.height - padding - barHeight;

            // Bar gradient
            const gradient = ctx.createLinearGradient(x, y, x, canvas.height - padding);
            gradient.addColorStop(0, '#f59e0b');
            gradient.addColorStop(1, '#b45309');

            ctx.fillStyle = gradient;
            ctx.fillRect(x, y, barWidth, barHeight);

            // Month label
            ctx.fillStyle = '#94a3b8';
            ctx.textAlign = 'center';
            ctx.fillText(item.month, x + barWidth / 2, canvas.height - padding + 16);
        });
    }

    // Event Listeners
    [latInput, tiltModeSelect, customTiltInput, wattInput, sunInput, effInput, rateInput].forEach(element => {
        element.addEventListener('input', updateCalculations);
    });

    btnReset.addEventListener('click', resetSettings);
    btnSave.addEventListener('click', saveSettings);

    // Initial setup
    loadSettings();
    updateCalculations();
});
