document.addEventListener('DOMContentLoaded', () => {
    // Elements
    const rpmInput = document.getElementById('rpm-input');
    const rpmValDisplay = document.getElementById('rpm-val-display');
    const hzReadout = document.getElementById('hz-readout');
    const periodReadout = document.getElementById('period-readout');
    const sectorsSelect = document.getElementById('sectors-select');
    const dutySlider = document.getElementById('duty-slider');
    const dutyVal = document.getElementById('duty-val');
    const colorPicker = document.getElementById('color-picker');
    const bgColorPicker = document.getElementById('bg-color-picker');
    const btnStartStrobe = document.getElementById('btn-start-strobe');
    const btnTapTempo = document.getElementById('btn-tap-tempo');
    const btnAudioToggle = document.getElementById('btn-audio-toggle');
    const btnFullscreen = document.getElementById('btn-strobe-fullscreen');
    const fullscreenStrobe = document.getElementById('fullscreen-strobe');
    const fsRpmDisplay = document.getElementById('fs-rpm-display');
    
    // Calculators
    const subHalf = document.getElementById('sub-half');
    const multTwo = document.getElementById('mult-two');
    const multThree = document.getElementById('mult-three');
    const slipCalc = document.getElementById('slip-calc');

    // Simulation elements
    const simRpmInput = document.getElementById('sim-rpm-input');
    const btnSyncSim = document.getElementById('btn-sync-sim');
    const strobeCanvas = document.getElementById('strobe-canvas');
    const ctx = strobeCanvas.getContext('2d');
    const flashOverlay = document.getElementById('strobe-flash-overlay');
    const btnSavePreset = document.getElementById('btn-save-preset');
    const presetList = document.getElementById('preset-list');

    // State
    let currentRPM = 1200;
    let isStrobeActive = false;
    let isAudioActive = false;
    let audioCtx = null;
    let nextClickTime = 0;
    let audioTimer = null;
    let lastFlashTime = 0;
    let strobeState = false;
    
    // Tap tempo state
    let tapTimes = [];

    // Strobe Disk Animation State
    let diskAngle = 0;
    let lastFrameTime = performance.now();

    // Presets storage
    let presets = JSON.parse(localStorage.getItem('aurastrobe_presets')) || [
        { id: 1, rpm: 33.33, label: 'Turntable LP (33⅓ RPM)' },
        { id: 2, rpm: 45, label: 'Turntable Single (45 RPM)' },
        { id: 3, rpm: 1800, label: '4-Pole AC Motor (60Hz)' },
        { id: 4, rpm: 3000, label: '2-Pole AC Motor (50Hz)' }
    ];

    // Initialize UI
    function init() {
        updateCalculations();
        renderPresets();
        setupEventListeners();
        requestAnimationFrame(animationLoop);
    }

    function updateCalculations() {
        currentRPM = parseFloat(rpmInput.value) || 1200;
        const freqHz = currentRPM / 60;
        const periodMs = 1000 / freqHz;

        rpmValDisplay.textContent = currentRPM.toFixed(currentRPM % 1 === 0 ? 0 : 2) + ' RPM';
        hzReadout.textContent = `Frequency: ${freqHz.toFixed(2)} Hz`;
        periodReadout.textContent = `Period: ${periodMs.toFixed(1)} ms`;

        // Harmonic calculations
        subHalf.textContent = (currentRPM / 2).toFixed(1) + ' RPM';
        multTwo.textContent = (currentRPM * 2).toFixed(1) + ' RPM';
        multThree.textContent = (currentRPM * 3).toFixed(1) + ' RPM';

        // Slip calculation relative to simulated RPM
        const simRPM = parseFloat(simRpmInput.value) || currentRPM;
        const slip = ((simRPM - currentRPM) / currentRPM) * 100;
        slipCalc.textContent = `${slip >= 0 ? '+' : ''}${slip.toFixed(2)} %`;
        if (Math.abs(slip) < 0.1) {
            slipCalc.style.color = 'var(--success)';
        } else {
            slipCalc.style.color = 'var(--accent)';
        }

        fsRpmDisplay.textContent = rpmValDisplay.textContent;
    }

    function setupEventListeners() {
        rpmInput.addEventListener('input', () => {
            updateCalculations();
        });

        // Step buttons
        document.querySelectorAll('.btn-step').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.getAttribute('data-target');
                const step = parseFloat(btn.getAttribute('data-step'));
                const input = document.getElementById(targetId);
                if (input) {
                    input.value = Math.max(parseFloat(input.min), Math.min(parseFloat(input.max), parseFloat(input.value) + step));
                    updateCalculations();
                }
            });
        });

        dutySlider.addEventListener('input', () => {
            dutyVal.textContent = dutySlider.value + '%';
        });

        btnStartStrobe.addEventListener('click', () => {
            isStrobeActive = !isStrobeActive;
            if (isStrobeActive) {
                btnStartStrobe.textContent = '⏹ Stop Strobe';
                btnStartStrobe.classList.add('active');
            } else {
                btnStartStrobe.textContent = '▶ Start Strobe';
                btnStartStrobe.classList.remove('active');
                flashOverlay.style.opacity = '0';
            }
        });

        btnFullscreen.addEventListener('click', () => {
            fullscreenStrobe.classList.remove('hidden');
            isStrobeActive = true;
            btnStartStrobe.textContent = '⏹ Stop Strobe';
            btnStartStrobe.classList.add('active');
        });

        fullscreenStrobe.addEventListener('click', () => {
            fullscreenStrobe.classList.add('hidden');
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                fullscreenStrobe.classList.add('hidden');
            }
        });

        btnAudioToggle.addEventListener('click', () => {
            isAudioActive = !isAudioActive;
            if (isAudioActive) {
                btnAudioToggle.textContent = '🔊 Audio: On';
                initAudio();
            } else {
                btnAudioToggle.textContent = '🔊 Audio: Off';
                stopAudio();
            }
        });

        btnTapTempo.addEventListener('click', () => {
            const now = performance.now();
            tapTimes.push(now);
            if (tapTimes.length > 5) tapTimes.shift();
            
            if (tapTimes.length > 1) {
                let intervals = [];
                for (let i = 1; i < tapTimes.length; i++) {
                    intervals.push(tapTimes[i] - tapTimes[i-1]);
                }
                const avgInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
                const calculatedRPM = Math.round(60000 / avgInterval);
                if (calculatedRPM >= 60 && calculatedRPM <= 6000) {
                    rpmInput.value = calculatedRPM;
                    updateCalculations();
                }
            }
            
            // Visual tap feedback
            btnTapTempo.style.borderColor = 'var(--accent)';
            setTimeout(() => btnTapTempo.style.borderColor = 'var(--border-color)', 150);
        });

        simRpmInput.addEventListener('input', () => {
            updateCalculations();
        });

        btnSyncSim.addEventListener('click', () => {
            simRpmInput.value = rpmInput.value;
            updateCalculations();
        });

        btnSavePreset.addEventListener('click', () => {
            const label = prompt('Enter preset name (e.g. Motor Model X):', `Custom ${currentRPM} RPM`);
            if (label) {
                presets.push({
                    id: Date.now(),
                    rpm: currentRPM,
                    label: label
                });
                localStorage.setItem('aurastrobe_presets', JSON.stringify(presets));
                renderPresets();
            }
        });
    }

    // Audio Click Synthesizer using Web Audio API
    function initAudio() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        nextClickTime = audioCtx.currentTime;
        scheduler();
    }

    function stopAudio() {
        if (audioTimer) {
            clearTimeout(audioTimer);
            audioTimer = null;
        }
    }

    function scheduler() {
        if (!isAudioActive) return;

        const freqHz = currentRPM / 60;
        const interval = 1 / freqHz;

        while (nextClickTime < audioCtx.currentTime + 0.1) {
            playClick(nextClickTime);
            nextClickTime += interval;
        }
        audioTimer = setTimeout(scheduler, 25);
    }

    function playClick(time) {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, time);
        
        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.015);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start(time);
        osc.stop(time + 0.015);
    }

    // Render Presets list
    function renderPresets() {
        if (presets.length === 0) {
            presetList.innerHTML = `<div class="empty-presets">No presets saved yet. Save frequent motor RPMs here.</div>`;
            return;
        }

        presetList.innerHTML = '';
        presets.forEach(p => {
            const div = document.createElement('div');
            div.className = 'preset-item';
            div.innerHTML = `
                <div class="preset-info">
                    <span class="preset-rpm">${p.rpm} RPM</span>
                    <span>${p.label}</span>
                </div>
                <div class="preset-actions">
                    <button class="btn btn-small btn-secondary" onclick="loadPreset(${p.rpm})">Load</button>
                    <button class="btn-icon" onclick="deletePreset(${p.id})">✕</button>
                </div>
            `;
            presetList.appendChild(div);
        });
    }

    window.loadPreset = function(rpm) {
        rpmInput.value = rpm;
        updateCalculations();
    };

    window.deletePreset = function(id) {
        presets = presets.filter(p => p.id !== id);
        localStorage.setItem('aurastrobe_presets', JSON.stringify(presets));
        renderPresets();
    };

    // Stroboscope & Canvas Loop
    function animationLoop(timestamp) {
        const dt = (timestamp - lastFrameTime) / 1000;
        lastFrameTime = timestamp;

        const freqHz = currentRPM / 60;
        const period = 1.0 / freqHz;
        const timeInPeriod = (timestamp / 1000) % period;
        const dutyFraction = (parseInt(dutySlider.value) / 100);

        // Strobe Flash Effect
        if (isStrobeActive) {
            if (timeInPeriod < (period * dutyFraction)) {
                if (!strobeState) {
                    strobeState = true;
                    flashOverlay.style.backgroundColor = colorPicker.value;
                    flashOverlay.style.opacity = '0.35';
                    if (!fullscreenStrobe.classList.contains('hidden')) {
                        fullscreenStrobe.style.backgroundColor = colorPicker.value;
                    }
                }
            } else {
                if (strobeState) {
                    strobeState = false;
                    flashOverlay.style.opacity = '0';
                    if (!fullscreenStrobe.classList.contains('hidden')) {
                        fullscreenStrobe.style.backgroundColor = '#000';
                    }
                }
            }
        }

        // Draw Optical Strobe Disk Simulation
        drawStrobeDisk(dt);

        requestAnimationFrame(animationLoop);
    }

    function drawStrobeDisk(dt) {
        const width = strobeCanvas.width;
        const height = strobeCanvas.height;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(centerX, centerY) - 20;

        // Update simulated rotation angle
        const simRPM = parseFloat(simRpmInput.value) || 1200;
        const rps = simRPM / 60;
        diskAngle += rps * 2 * Math.PI * dt;

        // Clear canvas
        ctx.fillStyle = bgColorPicker.value;
        ctx.fillRect(0, 0, width, height);

        // Draw Outer Ring / Strobe Pattern (Sectors)
        const sectors = parseInt(sectorsSelect.value);
        const angleStep = (2 * Math.PI) / sectors;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(diskAngle);

        // Draw sectors
        for (let i = 0; i < sectors; i++) {
            if (i % 2 === 0) {
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, radius, i * angleStep, (i + 1) * angleStep);
                ctx.lineTo(0, 0);
                ctx.fillStyle = colorPicker.value;
                ctx.fill();
            }
        }

        // Draw inner alignment rings
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.65, 0, 2 * Math.PI);
        ctx.fillStyle = bgColorPicker.value;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = colorPicker.value;
        ctx.stroke();

        // Draw center spindle
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, 2 * Math.PI);
        ctx.fillStyle = colorPicker.value;
        ctx.fill();

        ctx.restore();

        // Draw crosshair reference markers
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(centerX - 10, centerY);
        ctx.lineTo(centerX + 10, centerY);
        ctx.moveTo(centerX, centerY - 10);
        ctx.lineTo(centerX, centerY + 10);
        ctx.stroke();
    }

    init();
});
