document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const inputs = {
        height: document.getElementById('runner-height'),
        strikePattern: document.getElementById('strike-pattern'),
        unitSystem: document.getElementById('unit-system'),
        paceMin: document.getElementById('target-pace-min'),
        paceSec: document.getElementById('target-pace-sec'),
        cadence: document.getElementById('cadence-slider'),
        oscillation: document.getElementById('oscillation-slider'),
        surface: document.getElementById('surface-type')
    };

    const displays = {
        heightVal: document.getElementById('val-height'),
        heightUnit: document.getElementById('lbl-height-unit'),
        paceLabel: document.getElementById('lbl-pace-label'),
        computedSpeed: document.getElementById('val-computed-speed'),
        cadenceVal: document.getElementById('val-cadence'),
        oscVal: document.getElementById('val-oscillation'),
        oscUnit: document.getElementById('lbl-osc-unit'),
        metaBpmReadout: document.getElementById('meta-bpm-readout'),
        strideLength: document.getElementById('res-stride-length'),
        strideLengthSub: document.getElementById('res-stride-length-sub'),
        gct: document.getElementById('res-gct'),
        flightTime: document.getElementById('res-flight-time'),
        impactForce: document.getElementById('res-impact-force'),
        impactLbs: document.getElementById('res-impact-lbs'),
        score: document.getElementById('res-score'),
        scoreRating: document.getElementById('res-score-rating'),
        insights: document.getElementById('insights-container'),
        logTableBody: document.getElementById('log-table-body'),
        logCount: document.getElementById('log-count'),
        metronomeDot: document.getElementById('metronome-dot'),
        simStateText: document.getElementById('sim-status-text')
    };

    const buttons = {
        reset: document.getElementById('btn-reset'),
        save: document.getElementById('btn-save'),
        clearLogs: document.getElementById('btn-clear-logs'),
        toggleSim: document.getElementById('btn-toggle-sim'),
        audioToggle: document.getElementById('btn-audio-toggle'),
        presets: document.querySelectorAll('.btn-preset')
    };

    const canvas = document.getElementById('gait-canvas');
    const ctx = canvas.getContext('2d');

    // State
    let isSimRunning = true;
    let audioEnabled = false;
    let audioCtx = null;
    let nextBeatTime = 0;
    let animFrameId = null;
    let simAnimTimer = 0;
    let savedLogs = [];

    // Load saved logs from localStorage if present
    try {
        const stored = localStorage.getItem('auragait_logs');
        if (stored) {
            savedLogs = JSON.parse(stored);
        }
    } catch (e) {
        console.warn('Could not load local storage logs', e);
    }

    // Initialize UI and calculations
    function init() {
        setupEventListeners();
        updateCalculations();
        renderLogTable();
        startAnimationLoop();
    }

    function setupEventListeners() {
        // Input change events
        Object.values(inputs).forEach(input => {
            if (input) {
                input.addEventListener('input', () => {
                    updateCalculations();
                });
            }
        });

        inputs.unitSystem.addEventListener('change', () => {
            toggleUnitSystem();
            updateCalculations();
        });

        // Presets
        buttons.presets.forEach(btn => {
            btn.addEventListener('click', () => {
                const targetCadence = btn.getAttribute('data-cadence');
                inputs.cadence.value = targetCadence;
                updateCalculations();
            });
        });

        // Buttons
        buttons.reset.addEventListener('click', resetDefaults);
        buttons.save.addEventListener('click', saveCurrentSession);
        buttons.clearLogs.addEventListener('click', clearLogs);
        
        buttons.toggleSim.addEventListener('click', () => {
            isSimRunning = !isSimRunning;
            document.getElementById('lbl-sim-state').textContent = isSimRunning ? 'Pause' : 'Play';
            if (isSimRunning) startAnimationLoop();
        });

        buttons.audioToggle.addEventListener('click', toggleAudio);
    }

    function toggleUnitSystem() {
        const isImperial = inputs.unitSystem.value === 'imperial';
        if (isImperial) {
            displays.heightUnit.textContent = 'in';
            displays.oscUnit.textContent = 'in';
            displays.paceLabel.textContent = 'Pace (min/mi)';
            // Convert height 175cm to ~69in
            const currentCm = parseFloat(inputs.height.value);
            const inches = Math.round(currentCm / 2.54);
            inputs.height.min = 55;
            inputs.height.max = 85;
            inputs.height.value = inches;
            displays.heightVal.textContent = inches + ' in';

            // Convert oscillation 8.5cm to ~3.3in
            const currentOsc = parseFloat(inputs.oscillation.value);
            const oscInches = (currentOsc / 2.54).toFixed(1);
            inputs.oscillation.min = 1.5;
            inputs.oscillation.max = 5.5;
            inputs.oscillation.value = oscInches;
            inputs.oscillation.step = 0.1;
            displays.oscVal.textContent = oscInches + ' in';
        } else {
            displays.heightUnit.textContent = 'cm';
            displays.oscUnit.textContent = 'cm';
            displays.paceLabel.textContent = 'Pace (min/km)';
            // Convert inches back to cm
            const currentIn = parseFloat(inputs.height.value);
            const cm = Math.round(currentIn * 2.54);
            inputs.height.min = 140;
            inputs.height.max = 210;
            inputs.height.value = cm;
            displays.heightVal.textContent = cm + ' cm';

            // Convert oscillation inches back to cm
            const currentOscIn = parseFloat(inputs.oscillation.value);
            const oscCm = (currentOscIn * 2.54).toFixed(1);
            inputs.oscillation.min = 4.0;
            inputs.oscillation.max = 14.0;
            inputs.oscillation.value = oscCm;
            inputs.oscillation.step = 0.5;
            displays.oscVal.textContent = oscCm + ' cm';
        }
    }

    function resetDefaults() {
        inputs.unitSystem.value = 'metric';
        toggleUnitSystem();
        inputs.height.value = 175;
        inputs.strikePattern.value = 'midfoot';
        inputs.paceMin.value = 5;
        inputs.paceSec.value = 0;
        inputs.cadence.value = 172;
        inputs.oscillation.value = 8.5;
        inputs.surface.value = 'track';
        updateCalculations();
    }

    function updateCalculations() {
        const isImperial = inputs.unitSystem.value === 'imperial';
        const rawHeight = parseFloat(inputs.height.value);
        const heightCm = isImperial ? rawHeight * 2.54 : rawHeight;
        const heightM = heightCm / 100;

        // Update display badges
        displays.heightVal.textContent = rawHeight + (isImperial ? ' in' : ' cm');
        const rawOsc = parseFloat(inputs.oscillation.value);
        displays.oscVal.textContent = rawOsc + (isImperial ? ' in' : ' cm');
        const cadence = parseInt(inputs.cadence.value, 10);
        displays.cadenceVal.textContent = cadence + ' SPM';
        displays.metaBpmReadout.textContent = cadence;

        // Compute Speed from Pace
        const min = parseFloat(inputs.paceMin.value) || 0;
        const sec = parseFloat(inputs.paceSec.value) || 0;
        const totalMinPerUnit = min + (sec / 60);
        
        let speedKmh = 0;
        if (totalMinPerUnit > 0) {
            speedKmh = 60 / totalMinPerUnit;
            if (isImperial) {
                // pace is min per mile, convert speed to mph then kmh for internal formulas
                const speedMph = 60 / totalMinPerUnit;
                speedKmh = speedMph * 1.60934;
            }
        }

        const speedFormatStr = isImperial ? 
            `${(speedKmh / 1.60934).toFixed(1)} mph` : 
            `${speedKmh.toFixed(1)} km/h`;
        displays.computedSpeed.textContent = speedFormatStr;

        // Stride Length Calculation
        // Speed (m/s) = Stride Length (m) * Cadence (steps/min) / 60
        const speedMs = (speedKmh * 1000) / 3600;
        let strideLengthM = cadence > 0 ? (speedMs * 60) / cadence : 0;
        
        let strideLengthDisplay, strideLengthSubDisplay;
        if (isImperial) {
            const strideFeet = strideLengthM * 3.28084;
            const strideInches = strideFeet * 12;
            strideLengthDisplay = `${strideFeet.toFixed(2)} ft`;
            strideLengthSubDisplay = `${Math.round(strideInches)} inches per step`;
        } else {
            const strideCm = strideLengthM * 100;
            strideLengthDisplay = `${strideLengthM.toFixed(2)} m`;
            strideLengthSubDisplay = `${Math.round(strideCm)} cm per step`;
        }
        displays.strideLength.textContent = strideLengthDisplay;
        displays.strideLengthSub.textContent = strideLengthSubDisplay;

        // Ground Contact Time (GCT) & Flight Time
        // Higher cadence generally reduces GCT. Average runner GCT is 200-300ms.
        // Faster runners have shorter GCT.
        let baseGct = 300 - ((cadence - 150) * 1.5);
        if (baseGct < 160) baseGct = 160;
        if (baseGct > 350) baseGct = 350;
        
        // Adjust for strike pattern
        const strike = inputs.strikePattern.value;
        if (strike === 'forefoot') baseGct -= 20;
        if (strike === 'heel') baseGct += 25;

        const gctMs = Math.round(baseGct);
        const stepDurationMs = (60 / cadence) * 1000;
        const flightTimeMs = Math.max(0, Math.round(stepDurationMs - gctMs));

        displays.gct.textContent = `${gctMs} ms`;
        displays.flightTime.textContent = `Flight Time: ${flightTimeMs} ms`;

        // Impact Force Estimation
        // Vertical oscillation in cm (convert if imperial)
        const oscCm = isImperial ? rawOsc * 2.54 : rawOsc;
        let impactMultiplier = 2.0 + (oscCm * 0.08);
        if (strike === 'heel') impactMultiplier += 0.3;
        if (inputs.surface.value === 'road') impactMultiplier += 0.2;
        
        const estimatedKg = Math.round(70 * impactMultiplier);
        displays.impactForce.textContent = `${impactMultiplier.toFixed(2)} × BW`;
        displays.impactLbs.textContent = `approx. ${estimatedKg} kgf impact`;

        // Biomechanics Efficiency Score (0-100)
        let score = 100;
        // Cadence penalty if too far from 170-180
        const cadenceDiff = Math.abs(cadence - 175);
        score -= cadenceDiff * 0.8;

        // Oscillation penalty if too high (ideal is < 8cm for efficient runners)
        if (oscCm > 8.0) score -= (oscCm - 8.0) * 3;

        // Overstriding penalty (if stride length is disproportionately large for height)
        const relativeStrideRatio = strideLengthM / heightM;
        if (relativeStrideRatio > 0.75) score -= (relativeStrideRatio - 0.75) * 40;

        score = Math.max(45, Math.min(99, Math.round(score)));
        displays.score.textContent = `${score} / 100`;

        let ratingText = "Optimal Form";
        if (score < 60) ratingText = "High Energy Loss Risk";
        else if (score < 75) ratingText = "Moderate Efficiency";
        else if (score < 88) ratingText = "Good Biomechanics";
        displays.scoreRating.textContent = ratingText;

        // Generate Insights & Recommendations
        generateInsights(cadence, oscCm, relativeStrideRatio, strike, inputs.surface.value);
    }

    function generateInsights(cadence, oscCm, strideRatio, strike, surface) {
        const container = displays.insights;
        container.innerHTML = '';

        const insights = [];

        // Cadence Insight
        if (cadence < 165) {
            insights.push({
                icon: '⚠️',
                title: 'Low Cadence Warning',
                desc: `Your cadence of ${cadence} SPM is below the optimal 170-180 threshold. Increasing cadence reduces braking forces and knee joint stress.`
            });
        } else if (cadence >= 170 && cadence <= 185) {
            insights.push({
                icon: '✨',
                title: 'Optimal Cadence Zone',
                desc: `Your cadence (${cadence} SPM) is in the ideal efficiency sweet spot, reducing overstriding and lowering impact shock.`
            });
        } else {
            insights.push({
                icon: '⚡',
                title: 'High Turnover Cadence',
                desc: `Rapid turnover (${cadence} SPM) typical of elite middle-distance runners or sprinting drills.`
            });
        }

        // Vertical Oscillation Insight
        if (oscCm > 10.0) {
            insights.push({
                icon: '📈',
                title: 'Excessive Vertical Bounce',
                desc: `Your vertical oscillation (${oscCm.toFixed(1)} cm) indicates upward energy dissipation rather than forward propulsion. Try driving elbows backward.`
            });
        } else {
            insights.push({
                icon: '🎯',
                title: 'Clean Vertical Control',
                desc: `Vertical bounce is well-contained under 10 cm, ensuring smooth horizontal momentum transfer.`
            });
        }

        // Overstriding Insight
        if (strideRatio > 0.74) {
            insights.push({
                icon: '⚠️',
                title: 'Potential Overstriding Detected',
                desc: 'Your stride length relative to height suggests your foot is landing significantly ahead of your center of mass, increasing braking friction.'
            });
        }

        // Surface Impact Insight
        if (surface === 'road' && strike === 'heel') {
            insights.push({
                icon: '🛡️',
                title: 'Hard Surface & Heel Strike Combination',
                desc: 'Running on asphalt with a rearfoot strike produces sharp impact transients. Consider incorporating midfoot drills or softer running routes.'
            });
        }

        insights.forEach(item => {
            const div = document.createElement('div');
            div.className = 'insight-item';
            div.innerHTML = `
                <span class="insight-icon">${item.icon}</span>
                <div class="insight-content">
                    <h4>${item.title}</h4>
                    <p>${item.desc}</p>
                </div>
            `;
            container.appendChild(div);
        });
    }

    // Canvas Stride Animator
    function startAnimationLoop() {
        if (animFrameId) cancelAnimationFrame(animFrameId);

        function loop() {
            if (!isSimRunning) return;
            
            const cadence = parseInt(inputs.cadence.value, 10);
            // Advance animation timer proportional to cadence
            const speedFactor = cadence / 60;
            simAnimTimer += 0.03 * (speedFactor * 0.8);

            drawRunner(simAnimTimer);
            animFrameId = requestAnimationFrame(loop);
        }
        loop();
    }

    function drawRunner(time) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Background track line
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 160);
        ctx.lineTo(canvas.width, 160);
        ctx.stroke();

        // Draw distance markers on track
        ctx.fillStyle = '#64748b';
        ctx.font = '10px sans-serif';
        for (let i = 0; i < canvas.width; i += 60) {
            const markerX = (i - (Math.floor(time * 50) % 60));
            ctx.fillRect(markerX, 158, 2, 6);
        }

        // Runner center coordinates
        const cx = 200;
        const cy = 100;
        
        const oscVal = parseFloat(inputs.oscillation.value);
        const isImp = inputs.unitSystem.value === 'imperial';
        const oscCm = isImp ? oscVal * 2.54 : oscVal;
        
        // Vertical bounce offset
        const bounce = Math.sin(time * Math.PI * 2) * (oscCm * 1.5);
        const currentCy = cy - bounce;

        // Draw Head
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.arc(cx, currentCy - 35, 10, 0, Math.PI * 2);
        ctx.fill();

        // Draw Torso (leaning forward slightly)
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx, currentCy - 25);
        ctx.lineTo(cx + 6, currentCy + 10);
        ctx.stroke();

        // Arms kinematics
        const armAngle1 = Math.sin(time * Math.PI * 2) * 0.8;
        const armAngle2 = Math.sin(time * Math.PI * 2 + Math.PI) * 0.8;
        
        // Left arm
        ctx.beginPath();
        ctx.moveTo(cx + 4, currentCy - 20);
        ctx.lineTo(cx + 4 + Math.cos(armAngle1) * 22, currentCy - 20 + Math.sin(armAngle1) * 22);
        ctx.stroke();

        // Right arm
        ctx.beginPath();
        ctx.moveTo(cx + 4, currentCy - 20);
        ctx.lineTo(cx + 4 + Math.cos(armAngle2) * 22, currentCy - 20 + Math.sin(armAngle2) * 22);
        ctx.stroke();

        // Legs kinematics
        const legAngle1 = Math.sin(time * Math.PI * 2) * 0.9;
        const legAngle2 = Math.sin(time * Math.PI * 2 + Math.PI) * 0.9;

        // Left Leg
        const knee1X = cx + 6 + Math.cos(legAngle1) * 18;
        const knee1Y = currentCy + 10 + Math.abs(Math.sin(legAngle1)) * 18;
        const foot1X = knee1X + Math.cos(legAngle1 + 0.5) * 20;
        const foot1Y = 160;

        ctx.beginPath();
        ctx.moveTo(cx + 6, currentCy + 10);
        ctx.lineTo(knee1X, knee1Y);
        ctx.lineTo(foot1X, foot1Y);
        ctx.stroke();

        // Right Leg
        const knee2X = cx + 6 + Math.cos(legAngle2) * 18;
        const knee2Y = currentCy + 10 + Math.abs(Math.sin(legAngle2)) * 18;
        const foot2X = knee2X + Math.cos(legAngle2 + 0.5) * 20;
        const foot2Y = 160;

        ctx.beginPath();
        ctx.moveTo(cx + 6, currentCy + 10);
        ctx.lineTo(knee2X, knee2Y);
        ctx.lineTo(foot2X, foot2Y);
        ctx.stroke();

        // Center of mass indicator
        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(cx, currentCy - 10, 3, 0, Math.PI * 2);
        ctx.fill();
    }

    // Audio Metronome Click
    function toggleAudio() {
        audioEnabled = !audioEnabled;
        if (audioEnabled) {
            buttons.audioToggle.textContent = 'Disable Audio Click';
            buttons.audioToggle.classList.add('primary');
            initAudioContext();
        } else {
            buttons.audioToggle.textContent = 'Enable Audio Click';
            buttons.audioToggle.classList.remove('primary');
            if (audioCtx && audioCtx.state === 'running') {
                audioCtx.suspend();
            }
        }
    }

    function initAudioContext() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
        nextBeatTime = audioCtx.currentTime;
        scheduleMetronomeBeat();
    }

    function scheduleMetronomeBeat() {
        if (!audioEnabled) return;

        const cadence = parseInt(inputs.cadence.value, 10);
        const interval = 60 / cadence;

        while (nextBeatTime < audioCtx.currentTime + 0.1) {
            playClick(nextBeatTime);
            triggerVisualFlash(nextBeatTime);
            nextBeatTime += interval;
        }

        setTimeout(scheduleMetronomeBeat, 25);
    }

    function playClick(time) {
        if (!audioCtx) return;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, time);

        gain.gain.setValueAtTime(0.3, time);
        gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);

        osc.connect(gain);
        gain.connect(audioCtx.destination);

        osc.start(time);
        osc.stop(time + 0.05);
    }

    function triggerVisualFlash(time) {
        const now = audioCtx ? audioCtx.currentTime : 0;
        const delay = Math.max(0, (time - now) * 1000);
        setTimeout(() => {
            displays.metronomeDot.classList.add('pulse');
            setTimeout(() => {
                displays.metronomeDot.classList.remove('pulse');
            }, 80);
        }, delay);
    }

    // Session Logging
    function saveCurrentSession() {
        const now = new Date();
        const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
        
        const sessionData = {
            time: timeStr,
            pace: `${inputs.paceMin.value}:${inputs.paceSec.value.padStart(2, '0')}`,
            cadence: inputs.cadence.value + ' SPM',
            stride: displays.strideLength.textContent,
            gct: displays.gct.textContent,
            score: displays.score.textContent
        };

        savedLogs.unshift(sessionData);
        if (savedLogs.length > 10) savedLogs.pop();

        try {
            localStorage.setItem('auragait_logs', JSON.stringify(savedLogs));
        } catch (e) {
            console.warn('Could not save to localStorage', e);
        }

        renderLogTable();
    }

    function clearLogs() {
        savedLogs = [];
        try {
            localStorage.removeItem('auragait_logs');
        } catch (e) {}
        renderLogTable();
    }

    function renderLogTable() {
        const tbody = displays.logTableBody;
        displays.logCount.textContent = savedLogs.length;

        if (savedLogs.length === 0) {
            tbody.innerHTML = `
                <tr class="empty-row">
                    <td colspan="6">No saved sessions yet. Adjust parameters and click "Save Session".</td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = '';
        savedLogs.forEach(log => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${log.time}</td>
                <td><strong>${log.pace}</strong></td>
                <td>${log.cadence}</td>
                <td>${log.stride}</td>
                <td>${log.gct}</td>
                <td><span class="badge" style="background: rgba(52,211,153,0.15); color: #34d399;">${log.score}</span></td>
            `;
            tbody.appendChild(tr);
        });
    }

    // Run initialization
    init();
});
