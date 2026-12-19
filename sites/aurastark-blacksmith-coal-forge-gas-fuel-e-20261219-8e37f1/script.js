document.addEventListener('DOMContentLoaded', () => {
    const forgeTypeSelect = document.getElementById('forgeType');
    const stockMetalSelect = document.getElementById('stockMetal');
    const heatTargetSelect = document.getElementById('heatTarget');
    const stockThicknessInput = document.getElementById('stockThickness');
    const stockWidthInput = document.getElementById('stockWidth');
    const stockLengthInput = document.getElementById('stockLength');
    const sessionHoursInput = document.getElementById('sessionHours');
    const fuelCostInput = document.getElementById('fuelCost');
    const calcBtn = document.getElementById('calcBtn');

    const primaryFuelTitle = document.getElementById('primaryFuelTitle');
    const burnRateVal = document.getElementById('burnRateVal');
    const burnRateUnit = document.getElementById('burnRateUnit');
    const totalFuelVal = document.getElementById('totalFuelVal');
    const totalFuelUnit = document.getElementById('totalFuelUnit');
    const sessionCostVal = document.getElementById('sessionCostVal');
    const btuVal = document.getElementById('btuVal');

    const specHeatTime = document.getElementById('specHeatTime');
    const specMass = document.getElementById('specMass');
    const specAir = document.getElementById('specAir');
    const specEfficiency = document.getElementById('specEfficiency');

    const costLabelPrefix = document.getElementById('costLabelPrefix');
    const costLabelSuffix = document.getElementById('costLabelSuffix');
    const burnChart = document.getElementById('burnChart');

    function updateUnitLabels() {
        const type = forgeTypeSelect.value;
        if (type === 'coal') {
            primaryFuelTitle.textContent = 'Estimated Coal Burn Rate';
            burnRateUnit.textContent = 'lbs / hour';
            totalFuelUnit.textContent = 'lbs';
            costLabelPrefix.textContent = '$';
            costLabelSuffix.textContent = '/ 50lb bag';
            if (fuelCostInput.value == 18) fuelCostInput.value = 25;
        } else {
            primaryFuelTitle.textContent = 'Estimated Propane Burn Rate';
            burnRateUnit.textContent = 'lbs / hour';
            totalFuelUnit.textContent = 'lbs (approx gal)';
            costLabelPrefix.textContent = '$';
            costLabelSuffix.textContent = '/ 20lb tank';
            if (fuelCostInput.value == 25) fuelCostInput.value = 22;
        }
    }

    function drawChart(dataPoints, maxVal) {
        if (!burnChart) return;
        const ctx = burnChart.getContext('2d');
        const w = burnChart.width;
        const h = burnChart.height;

        ctx.clearRect(0, 0, w, h);

        // Background grid lines
        ctx.strokeStyle = '#2e3642';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(40, 20);
        ctx.lineTo(40, h - 30);
        ctx.lineTo(w - 20, h - 30);
        ctx.stroke();

        if (!dataPoints || dataPoints.length === 0) return;

        const stepX = (w - 60) / (dataPoints.length - 1);
        const scaleY = (h - 50) / (maxVal > 0 ? maxVal : 1);

        // Draw trend curve
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        dataPoints.forEach((pt, idx) => {
            const x = 40 + (idx * stepX);
            const y = (h - 30) - (pt * scaleY);
            if (idx === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
        });
        ctx.stroke();

        // Draw points
        ctx.fillStyle = '#f59e0b';
        dataPoints.forEach((pt, idx) => {
            const x = 40 + (idx * stepX);
            const y = (h - 30) - (pt * scaleY);
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    function calculateForge() {
        const forgeType = forgeTypeSelect.value;
        const thickness = parseFloat(stockThicknessInput.value) || 0.5;
        const width = parseFloat(stockWidthInput.value) || 1.5;
        const length = parseFloat(stockLengthInput.value) || 6;
        const hours = parseFloat(sessionHoursInput.value) || 3;
        const unitCost = parseFloat(fuelCostInput.value) || 25;
        const heatTarget = heatTargetSelect.value;
        const metalType = stockMetalSelect.value;

        // Volume calculation in cubic inches
        const volumeCuIn = thickness * width * length;
        // Density of steel approx 0.283 lbs/cu in
        const weightLbs = volumeCuIn * 0.283;
        const weightGrams = weightLbs * 453.592;

        // Heat factor multiplier
        let heatMultiplier = 1.0;
        if (heatTarget === 'red') heatMultiplier = 0.8;
        if (heatTarget === 'yellow') heatMultiplier = 1.25;
        if (heatTarget === 'welding') heatMultiplier = 1.5;

        let baseBurnRate = 0;
        let totalBtu = 0;
        let heatTimeMin = 15;
        let airSpecs = '';
        let efficiencyDesc = '';

        if (forgeType === 'coal') {
            // Coal forge calculation (bituminous/anthracite)
            baseBurnRate = (3.5 + (volumeCuIn * 0.15)) * heatMultiplier;
            totalBtu = Math.round(baseBurnRate * 32000);
            heatTimeMin = Math.round(12 + (thickness * 8));
            airSpecs = '55 - 75 CFM / Electric Blower';
            efficiencyDesc = 'Standard Firepot (Manual Clinker & Ash Management)';
        } else {
            // Propane gas forge calculation (lbs per hour)
            baseBurnRate = (1.2 + (volumeCuIn * 0.08)) * heatMultiplier;
            totalBtu = Math.round(baseBurnRate * 21500);
            heatTimeMin = Math.round(8 + (thickness * 5));
            airSpecs = 'Venturi Natural Draft / 8 - 15 PSI';
            efficiencyDesc = 'Ceramic Wool Insulated Burner Chamber (2-Burner)';
        }

        const totalFuel = baseBurnRate * hours;

        let costTotal = 0;
        if (forgeType === 'coal') {
            // unitCost is per 50lb bag
            costTotal = (totalFuel / 50) * unitCost;
        } else {
            // unitCost is per 20lb tank
            costTotal = (totalFuel / 20) * unitCost;
        }

        // Render values safely
        burnRateVal.textContent = baseBurnRate.toFixed(1);
        totalFuelVal.textContent = totalFuel.toFixed(1);
        sessionCostVal.textContent = '$' + costTotal.toFixed(2);
        btuVal.textContent = totalBtu.toLocaleString();

        specHeatTime.textContent = heatTimeMin + ' minutes';
        specMass.textContent = weightLbs.toFixed(2) + ' lbs (' + Math.round(weightGrams) + 'g)';
        specAir.textContent = airSpecs;
        specEfficiency.textContent = efficiencyDesc;

        // Generate hourly cumulative fuel progression for chart
        const points = [];
        let runningTotal = 0;
        const stepCount = Math.max(Math.ceil(hours), 2);
        for (let i = 0; i <= stepCount; i++) {
            const currentH = (i / stepCount) * hours;
            runningTotal = baseBurnRate * currentH;
            points.push(runningTotal);
        }
        drawChart(points, totalFuel * 1.1);
    }

    forgeTypeSelect.addEventListener('change', () => {
        updateUnitLabels();
        calculateForge();
    });

    calcBtn.addEventListener('click', calculateForge);

    // Initial calculation on load
    updateUnitLabels();
    calculateForge();
});
