document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const unitSystemSelect = document.getElementById('unit-system');
    const areaLengthInput = document.getElementById('area-length');
    const areaWidthInput = document.getElementById('area-width');
    const paverStyleSelect = document.getElementById('paver-style');
    const jointWidthInput = document.getElementById('joint-width');
    const wasteFactorInput = document.getElementById('waste-factor');
    const baseDepthInput = document.getElementById('base-depth');
    const sandDepthInput = document.getElementById('sand-depth');

    const lblLength = document.getElementById('lbl-length');
    const lblWidth = document.getElementById('lbl-width');
    const lblJoint = document.getElementById('lbl-joint');
    const lblBase = document.getElementById('lbl-base');
    const lblSand = document.getElementById('lbl-sand');

    const resArea = document.getElementById('res-area');
    const resUnits = document.getElementById('res-units');
    const resBase = document.getElementById('res-base');
    const resSand = document.getElementById('res-sand');
    const resGrout = document.getElementById('res-grout');
    const resWeight = document.getElementById('res-weight');
    const guideExcavate = document.getElementById('guide-excavate');

    const canvas = document.getElementById('layout-canvas');
    const ctx = canvas.getContext('2d');

    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    const btnReset = document.getElementById('btn-reset');
    const btnExport = document.getElementById('btn-export');
    const exportModal = document.getElementById('export-modal');
    const closeBtn = document.querySelector('.close-btn');
    const exportText = document.getElementById('export-text');
    const btnCopy = document.getElementById('btn-copy');

    // Paver Dimensions (in inches for imperial, converted for metric)
    const paverSpecs = {
        brick: { l: 8, w: 4, name: 'Standard Brick (8"x4")' },
        square: { l: 24, w: 24, name: 'Large Square (24"x24")' },
        ashlar: { l: 12, w: 12, name: 'Ashlar Modular (12" avg)' },
        cobble: { l: 6, w: 6, name: 'Cobblestone (6"x6")' }
    };

    function updateUnits() {
        const isMetric = unitSystemSelect.value === 'metric';
        if (isMetric) {
            lblLength.textContent = 'Area Length (m)';
            lblWidth.textContent = 'Area Width (m)';
            lblJoint.textContent = 'Joint Width (mm)';
            lblBase.textContent = 'Crushed Stone Base Depth (cm)';
            lblSand.textContent = 'Sand Setting Bed Depth (cm)';
            
            if (parseFloat(areaLengthInput.value) > 60) {
                areaLengthInput.value = '5.0';
                areaWidthInput.value = '4.0';
                jointWidthInput.value = '10';
                baseDepthInput.value = '10';
                sandDepthInput.value = '3';
            }
        } else {
            lblLength.textContent = 'Area Length (ft)';
            lblWidth.textContent = 'Area Width (ft)';
            lblJoint.textContent = 'Joint Width (in)';
            lblBase.textContent = 'Crushed Stone Base Depth (in)';
            lblSand.textContent = 'Sand Setting Bed Depth (in)';
            
            if (parseFloat(areaLengthInput.value) < 3) {
                areaLengthInput.value = '16';
                areaWidthInput.value = '12';
                jointWidthInput.value = '0.375';
                baseDepthInput.value = '4';
                sandDepthInput.value = '1';
            }
        }
        calculate();
    }

    function calculate() {
        const isMetric = unitSystemSelect.value === 'metric';
        let length = parseFloat(areaLengthInput.value) || 0;
        let width = parseFloat(areaWidthInput.value) || 0;
        const styleKey = paverStyleSelect.value;
        const spec = paverSpecs[styleKey];
        const wastePct = (parseFloat(wasteFactorInput.value) || 0) / 100;

        let baseDepth = parseFloat(baseDepthInput.value) || 0;
        let sandDepth = parseFloat(sandDepthInput.value) || 0;
        let jointWidth = parseFloat(jointWidthInput.value) || 0;

        let areaSqFt = 0;
        let baseCuYd = 0;
        let sandCuYd = 0;
        let totalUnits = 0;

        if (isMetric) {
            // Convert metric inputs for internal sqft & cubic yard calculations
            const lengthFt = length * 3.28084;
            const widthFt = width * 3.28084;
            areaSqFt = lengthFt * widthFt;

            const baseDepthFt = (baseDepth / 100) * 3.28084;
            const sandDepthFt = (sandDepth / 100) * 3.28084;

            baseCuYd = (areaSqFt * baseDepthFt) / 27;
            sandCuYd = (areaSqFt * sandDepthFt) / 27;

            // Paver count based on metric conversion
            const paverAreaSqM = (spec.l * 0.0254) * (spec.w * 0.0254);
            const totalAreaSqM = length * width;
            const rawUnits = totalAreaSqM / paverAreaSqM;
            totalUnits = Math.ceil(rawUnits * (1 + wastePct));

            resArea.textContent = `${(length * width).toFixed(1)} sq m (${areaSqFt.toFixed(1)} sq ft)`;
            guideExcavate.textContent = (baseDepth + sandDepth).toFixed(1) + ' cm';
        } else {
            areaSqFt = length * width;
            const baseDepthFt = baseDepth / 12;
            const sandDepthFt = sandDepth / 12;

            baseCuYd = (areaSqFt * baseDepthFt) / 27;
            sandCuYd = (areaSqFt * sandDepthFt) / 27;

            // Paver dimensions in feet
            const paverLft = spec.l / 12;
            const paverWft = spec.w / 12;
            const rawUnits = areaSqFt / (paverLft * paverWft);
            totalUnits = Math.ceil(rawUnits * (1 + wastePct));

            resArea.textContent = `${areaSqFt.toFixed(1)} sq ft`;
            guideExcavate.textContent = (baseDepth + sandDepth).toFixed(1) + ' inches';
        }

        resUnits.textContent = `${totalUnits.toLocaleString()} pcs`;
        resBase.textContent = `${baseCuYd.toFixed(1)} cu yd`;
        resSand.textContent = `${sandCuYd.toFixed(2)} cu yd`;

        // Grout bags (approximate formula: area * joint factor)
        const groutBags = Math.ceil(areaSqFt * 0.018);
        resGrout.textContent = `${groutBags} bags (50lb)`;

        // Total Weight: Base (~2700 lb/cu yd) + Sand (~2600 lb/cu yd) + Pavers (~12 lb/sqft)
        const totalWeightLbs = (baseCuYd * 2700) + (sandCuYd * 2600) + (areaSqFt * 12);
        resWeight.textContent = `${Math.round(totalWeightLbs).toLocaleString()} lbs`;

        drawLayout(length, width, styleKey);
    }

    function drawLayout(length, width, styleKey) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        const padding = 40;
        const drawWidth = canvas.width - (padding * 2);
        const drawHeight = canvas.height - (padding * 2);

        // Aspect ratio fitting
        const scaleX = drawWidth / length;
        const scaleY = drawHeight / width;
        const scale = Math.min(scaleX, scaleY);

        const rectW = length * scale;
        const rectH = width * scale;

        const startX = (canvas.width - rectW) / 2;
        const startY = (canvas.height - rectH) / 2;

        // Draw patio boundary background
        ctx.fillStyle = '#1e222b';
        ctx.fillRect(startX, startY, rectW, rectH);

        ctx.strokeStyle = '#4c566a';
        ctx.lineWidth = 2;
        ctx.strokeRect(startX, startY, rectW, rectH);

        // Draw simulated paver grid
        const spec = paverSpecs[styleKey];
        // Normalize grid stepping for visual representation
        const step = Math.max(10, Math.min(40, spec.l * (scale / (unitSystemSelect.value === 'metric' ? 1 : 1))));

        ctx.strokeStyle = '#2e3440';
        ctx.lineWidth = 1;

        for (let x = startX; x <= startX + rectW; x += step) {
            ctx.beginPath();
            ctx.moveTo(x, startY);
            ctx.lineTo(x, startY + rectH);
            ctx.stroke();
        }

        for (let y = startY; y <= startY + rectH; y += step) {
            ctx.beginPath();
            ctx.moveTo(startX, y);
            ctx.lineTo(startX + rectW, y);
            ctx.stroke();
        }

        // Draw outer cut indicator boundary
        ctx.strokeStyle = '#d08770';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(startX - 4, startY - 4, rectW + 8, rectH + 8);
        ctx.setLineDash([]);

        // Dimensions label on canvas
<div>
        ctx.fillStyle = '#9099a8';
        ctx.font = '12px sans-serif';
        ctx.fillText(`${length} x ${width} ${unitSystemSelect.value === 'metric' ? 'meters' : 'feet'}`, startX, startY - 10);
    }

    // Tab Switching
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            tabBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));

            btn.classList.add('active');
            const targetId = `tab-${btn.getAttribute('data-tab')}`;
            document.getElementById(targetId).classList.add('active');
        });
    });

    // Event Listeners
    unitSystemSelect.addEventListener('change', updateUnits);
    areaLengthInput.addEventListener('input', calculate);
    areaWidthInput.addEventListener('input', calculate);
    paverStyleSelect.addEventListener('change', calculate);
    jointWidthInput.addEventListener('input', calculate);
    wasteFactorInput.addEventListener('input', calculate);
    baseDepthInput.addEventListener('input', calculate);
    sandDepthInput.addEventListener('input', calculate);

    btnReset.addEventListener('click', () => {
        unitSystemSelect.value = 'imperial';
        areaLengthInput.value = '16';
        areaWidthInput.value = '12';
        paverStyleSelect.value = 'brick';
        jointWidthInput.value = '0.375';
        wasteFactorInput.value = '10';
        baseDepthInput.value = '4';
        sandDepthInput.value = '1';
        updateUnits();
    });

    btnExport.addEventListener('click', () => {
        const summary = `=== AURAGRID PROJECT ESTIMATE ===
System: ${unitSystemSelect.value.toUpperCase()}
Dimensions: ${areaLengthInput.value} x ${areaWidthInput.value}
Pattern: ${paverSpecs[paverStyleSelect.value].name}

[Bill of Quantities]
- Net Area: ${resArea.textContent}
- Total Pavers (w/ waste): ${resUnits.textContent}
- Crushed Stone Base: ${resBase.textContent}
- Sand Setting Bed: ${resSand.textContent}
- Polymeric Sand / Grout: ${resGrout.textContent}
- Estimated Weight: ${resWeight.textContent}

Generated with AuraGrid Masonry Laboratory`;

        exportText.textContent = summary;
        exportModal.classList.add('open');
    });

    closeBtn.addEventListener('click', () => {
        exportModal.classList.remove('open');
    });

    window.addEventListener('click', (e) => {
        if (e.target === exportModal) {
            exportModal.classList.remove('open');
        }
    });

    btnCopy.addEventListener('click', () => {
        navigator.clipboard.writeText(exportText.textContent).then(() => {
            btnCopy.textContent = 'Copied to Clipboard!';
            setTimeout(() => {
                btnCopy.textContent = 'Copy to Clipboard';
            }, 2000);
        });
    });

    // Initial calculation
    updateUnits();
});
