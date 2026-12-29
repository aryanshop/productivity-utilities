document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const hammerWeightInput = document.getElementById('hammerWeight');
    const hammerWeightVal = document.getElementById('hammerWeightVal');
    const unitWeightLabel = document.getElementById('unitWeightLabel');
    const unitWeightLabel2 = document.getElementById('unitWeightLabel2');

    const swingSpeedInput = document.getElementById('swingSpeed');
    const swingSpeedVal = document.getElementById('swingSpeedVal');

    const handleLengthInput = document.getElementById('handleLength');
    const handleLengthVal = document.getElementById('handleLengthVal');

    const anvilMaterialSelect = document.getElementById('anvilMaterial');

    const anvilWeightInput = document.getElementById('anvilWeight');
    const anvilWeightVal = document.getElementById('anvilWeightVal');
    const unitAnvilLabel = document.getElementById('unitAnvilLabel');
    const unitAnvilLabel2 = document.getElementById('unitAnvilLabel2');

    const unitButtons = document.querySelectorAll('.seg-btn');

    // Result metrics
    const resKE = document.getElementById('resKE');
    const resKEFtLbs = document.getElementById('resKEFtLbs');
    const resRebound = document.getElementById('resRebound');
    const resForce = document.getElementById('resForce');
    const resRatio = document.getElementById('resRatio');
    const ratioStatus = document.getElementById('ratioStatus');

    // Canvas & Animation
    const canvas = document.getElementById('strikeCanvas');
    const ctx = canvas.getContext('2d');
    const triggerStrikeBtn = document.getElementById('triggerStrikeBtn');
    const simCaption = document.getElementById('simCaption');

    let currentUnit = 'imperial'; // 'imperial' or 'metric'

    // Animation state
    let isAnimating = false;
    let animProgress = 0;
    let reboundFactor = 0.9;

    function updateCalculations() {
        let hammerWeight = parseFloat(hammerWeightInput.value);
        let swingSpeed = parseFloat(swingSpeedInput.value);
        let anvilWeight = parseFloat(anvilWeightInput.value);
        reboundFactor = parseFloat(anvilMaterialSelect.value);

        // Convert to metric internally for physics (kg and meters)
        let massKg;
        let anvilMassKg;

        if (currentUnit === 'imperial') {
            // lbs to kg
            massKg = hammerWeight * 0.453592;
            anvilMassKg = anvilWeight * 0.453592;
        } else {
            massKg = hammerWeight;
            anvilMassKg = anvilWeight;
        }

        // Kinetic Energy: KE = 0.5 * m * v^2 (Joules)
        const keJoules = 0.5 * massKg * Math.pow(swingSpeed, 2);
        const keFtLbs = keJoules * 0.737562;

        // Effective force estimate upon impact (Impulse approximation over ~0.005s impact duration)
        const impactTime = 0.005; // seconds
        const deltaV = swingSpeed * (1 + reboundFactor);
        const forceNewtons = (massKg * deltaV) / impactTime;

        // Mass Ratio
        const massRatio = anvilMassKg / massKg;

        // Update UI Text
        resKE.textContent = keJoules.toFixed(1);
        resKEFtLbs.textContent = keFtLbs.toFixed(1);
        resRebound.textContent = Math.round(reboundFactor * 100);
        resForce.textContent = Math.round(forceNewtons).toLocaleString();
        resRatio.textContent = massRatio.toFixed(1) + ' : 1';

        if (massRatio >= 35) {
            ratioStatus.textContent = 'Optimal (> 35:1)';
            ratioStatus.style.color = '#10b981';
        } else if (massRatio >= 20) {
            ratioStatus.textContent = 'Acceptable (20-35:1)';
            ratioStatus.style.color = '#f59e0b';
        } else {
            ratioStatus.textContent = 'Suboptimal (< 20:1)';
            ratioStatus.style.color = '#ef4444';
        }
    }

    // Unit System Switcher
    unitButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            unitButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentUnit = btn.getAttribute('data-unit');

            if (currentUnit === 'metric') {
                unitWeightLabel.textContent = 'kg';
                unitWeightLabel2.textContent = 'kg';
                unitAnvilLabel.textContent = 'kg';
                unitAnvilLabel2.textContent = 'kg';

                hammerWeightInput.min = '0.5';
                hammerWeightInput.max = '6.0';
                hammerWeightInput.step = '0.25';
                hammerWeightInput.value = '1.5';
                hammerWeightVal.textContent = '1.5';

                anvilWeightInput.min = '20';
                anvilWeightInput.max = '140';
                anvilWeightInput.step = '5';
                anvilWeightInput.value = '55';
                anvilWeightVal.textContent = '55';
            } else {
                unitWeightLabel.textContent = 'lbs';
                unitWeightLabel2.textContent = 'lbs';
                unitAnvilLabel.textContent = 'lbs';
                unitAnvilLabel2.textContent = 'lbs';

                hammerWeightInput.min = '1';
                hammerWeightInput.max = '12';
                hammerWeightInput.step = '0.5';
                hammerWeightInput.value = '3';
                hammerWeightVal.textContent = '3.0';

                anvilWeightInput.min = '50';
                anvilWeightInput.max = '300';
                anvilWeightInput.step = '10';
                anvilWeightInput.value = '125';
                anvilWeightVal.textContent = '125';
            }
            updateCalculations();
            drawCanvas(0);
        });
    });

    // Input Listeners
    hammerWeightInput.addEventListener('input', () => {
        hammerWeightVal.textContent = parseFloat(hammerWeightInput.value).toFixed(1);
        updateCalculations();
    });

    swingSpeedInput.addEventListener('input', () => {
        swingSpeedVal.textContent = parseFloat(swingSpeedInput.value).toFixed(1);
        updateCalculations();
    });

    handleLengthInput.addEventListener('input', () => {
        handleLengthVal.textContent = handleLengthInput.value;
        updateCalculations();
    });

    anvilMaterialSelect.addEventListener('change', updateCalculations);

    anvilWeightInput.addEventListener('input', () => {
        anvilWeightVal.textContent = anvilWeightInput.value;
        updateCalculations();
    });

    // Canvas Drawing Function
    function drawCanvas(progress) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw Anvil Silhouette
        const ax = canvas.width / 2;
        const ay = 140;

        // Anvil base
        ctx.fillStyle = '#2f3642';
        ctx.fillRect(ax - 70, ay - 20, 140, 20);
        // Anvil body / waist
        ctx.fillRect(ax - 30, ay - 60, 60, 40);
        // Anvil face
        ctx.fillStyle = '#9ba3af';
        ctx.fillRect(ax - 90, ay - 75, 180, 15);

        // Horn
        ctx.beginPath();
        ctx.moveTo(ax - 90, ay - 75);
        ctx.lineTo(ax - 150, ay - 60);
        ctx.lineTo(ax - 90, ay - 60);
        ctx.fill();

        // Workpiece on anvil
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(ax - 20, ay - 82, 40, 7);

        // Hammer Position calculation based on progress (0 = top, 1 = impact, 2 = rebound)
        let hammerY = ay - 140;
        if (progress > 0 && progress <= 1) {
            // Falling down
            hammerY = (ay - 140) + progress * (70 - (ay - 140));
        } else if (progress > 1) {
            // Rebounding up proportional to anvil rebound efficiency
            let reboundHeight = 70 * reboundFactor;
            let rbProg = progress - 1;
            hammerY = 70 - rbProg * reboundHeight;
        }

        // Draw Hammer Head & Handle
        ctx.save();
        ctx.translate(ax, hammerY);

        // Handle
        ctx.strokeStyle = '#854d0e';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(0, 15);
        ctx.lineTo(0, 70);
        ctx.stroke();

        // Hammer head
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(-25, -5, 50, 22);

        ctx.restore();
    }

    // Animation Loop Trigger
    function startStrikeAnimation() {
        if (isAnimating) return;
        isAnimating = true;
        animProgress = 0;

        simCaption.textContent = "Simulating hammer arc, impact compression, and anvil energy return...";

        function frame() {
            animProgress += 0.04;
            if (animProgress <= 1.0) {
                drawCanvas(animProgress);
                requestAnimationFrame(frame);
            } else if (animProgress <= 2.0) {
                drawCanvas(animProgress);
                requestAnimationFrame(frame);
            } else {
                isAnimating = false;
                drawCanvas(0);
                const rebPct = Math.round(reboundFactor * 100);
                simCaption.textContent = `Strike complete! Anvil returned ${rebPct}% of kinetic energy back to the workpiece.`;
            }
        }
        requestAnimationFrame(frame);
    }

    triggerStrikeBtn.addEventListener('click', startStrikeAnimation);

    // Initial setup
    updateCalculations();
    drawCanvas(0);
});
