document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const workoutNameInput = document.getElementById('workoutName');
    const warmupTimeInput = document.getElementById('warmupTime');
    const workTimeInput = document.getElementById('workTime');
    const restTimeInput = document.getElementById('restTime');
    const roundsCountInput = document.getElementById('roundsCount');
    const setsCountInput = document.getElementById('setsCount');
    const setRestTimeInput = document.getElementById('setRestTime');
    const audioEnabledInput = document.getElementById('audioEnabled');

    const sumDuration = document.getElementById('sumDuration');
    const sumCalories = document.getElementById('sumCalories');
    const sumIntervals = document.getElementById('sumIntervals');

    const timerBox = document.getElementById('timerBox');
    const currentPhaseBadge = document.getElementById('currentPhaseBadge');
    const timerClock = document.getElementById('timerClock');
    const currentRoundInfo = document.getElementById('currentRoundInfo');
    const nextUpInfo = document.getElementById('nextUpInfo');
    const phaseProgressBar = document.getElementById('phaseProgressBar');

    const btnStartTimer = document.getElementById('btnStartTimer');
    const btnPauseTimer = document.getElementById('btnPauseTimer');
    const btnStopTimer = document.getElementById('btnStopTimer');

    const btnSaveRoutine = document.getElementById('btnSaveRoutine');
    const btnResetForm = document.getElementById('btnResetForm');
    const btnExportJSON = document.getElementById('btnExportJSON');
    const btnClearLogs = document.getElementById('btnClearLogs');

    const statTotalRoutines = document.getElementById('statTotalRoutines');
    const statCompletedWorkouts = document.getElementById('statCompletedWorkouts');

    const savedRoutinesCount = document.getElementById('savedRoutinesCount');
    const savedRoutinesList = document.getElementById('savedRoutinesList');
    const sessionLogList = document.getElementById('sessionLogList');

    const timelineCanvas = document.getElementById('timelineCanvas');
    const ctx = timelineCanvas.getContext('2d');

    const btnPresetTabata = document.getElementById('btnPresetTabata');
    const btnPresetHIIT = document.getElementById('btnPresetHIIT');
    const btnPresetEMOM = document.getElementById('btnPresetEMOM');

    // State
    let savedRoutines = JSON.parse(localStorage.getItem('aurapace_routines')) || [];
    let sessionLogs = JSON.parse(localStorage.getItem('aurapace_logs')) || [];
    let completedCount = parseInt(localStorage.getItem('aurapace_completed_count')) || 0;

    let timerState = {
        running: false,
        paused: false,
        phases: [],
        currentPhaseIndex: 0,
        timeLeft: 0,
        phaseTotalTime: 0,
        timerInterval: null,
        workoutTitle: ''
    };

    // Web Audio Context
    let audioCtx = null;

    function initAudio() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                audioCtx = new AudioContext();
            }
        }
    }

    function playTone(freq, duration, type = 'sine') {
        if (!audioEnabledInput.checked || !audioCtx) return;
        try {
            if (audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            
            gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

            osc.connect(gain);
            gain.connect(audioCtx.destination);

            osc.start();
            osc.stop(audioCtx.currentTime + duration);
        } catch (e) {
            console.error('Audio playback error:', e);
        }
    }

    // Preset Handlers
    btnPresetTabata.addEventListener('click', () => {
        workoutNameInput.value = 'Tabata Classic';
        warmupTimeInput.value = 10;
        workTimeInput.value = 20;
        restTimeInput.value = 10;
        roundsCountInput.value = 8;
        setsCountInput.value = 1;
        setRestTimeInput.value = 0;
        updateCalculations();
    });

    btnPresetHIIT.addEventListener('click', () => {
        workoutNameInput.value = 'Power HIIT 40/20';
        warmupTimeInput.value = 15;
        workTimeInput.value = 40;
        restTimeInput.value = 20;
        roundsCountInput.value = 4;
        setsCountInput.value = 3;
        setRestTimeInput.value = 60;
        updateCalculations();
    });

    btnPresetEMOM.addEventListener('click', () => {
        workoutNameInput.value = 'EMOM Strength';
        warmupTimeInput.value = 10;
        workTimeInput.value = 50;
        restTimeInput.value = 10;
        roundsCountInput.value = 5;
        setsCountInput.value = 2;
        setRestTimeInput.value = 45;
        updateCalculations();
    });

    // Form Calculation & Validation
    function getFormValues() {
        return {
            name: workoutNameInput.value.trim() || 'Custom Workout',
            warmup: parseInt(warmupTimeInput.value) || 0,
            work: parseInt(workTimeInput.value) || 30,
            rest: parseInt(restTimeInput.value) || 15,
            rounds: parseInt(roundsCountInput.value) || 4,
            sets: parseInt(setsCountInput.value) || 3,
            setRest: parseInt(setRestTimeInput.value) || 45
        };
    }

    function generatePhases(config) {
        const phases = [];

        if (config.warmup > 0) {
            phases.push({
                type: 'warmup',
                name: 'Warm-Up',
                duration: config.warmup,
                info: 'Prepare your body'
            });
        }

        for (let s = 1; s <= config.sets; s++) {
            for (let r = 1; r <= config.rounds; r++) {
                phases.push({
                    type: 'work',
                    name: 'WORK!',
                    duration: config.work,
                    info: `Set ${s} of ${config.sets} • Round ${r} of ${config.rounds}`,
                    set: s,
                    round: r
                });

                if (r < config.rounds || s < config.sets) {
                    if (config.rest > 0) {
                        phases.push({
                            type: 'rest',
                            name: 'REST',
                            duration: config.rest,
                            info: `Set ${s} of ${config.sets} • Recovery`,
                            set: s,
                            round: r
                        });
                    }
                }
            }

            if (s < config.sets && config.setRest > 0) {
                phases.push({
                    type: 'setrest',
                    name: 'SET REST',
                    duration: config.setRest,
                    info: `End of Set ${s} • Catch your breath`,
                    set: s
                });
            }
        }

        return phases;
    }

    function updateCalculations() {
        const config = getFormValues();
        const phases = generatePhases(config);
        
        let totalSeconds = phases.reduce((acc, p) => acc + p.duration, 0);
        let workPhasesCount = phases.filter(p => p.type === 'work').length;
        let restPhasesCount = phases.filter(p => p.type === 'rest').length;

        let mins = Math.floor(totalSeconds / 60);
        let secs = totalSeconds % 60;
        sumDuration.textContent = `${mins}m ${secs}s`;

        // Approximate calorie burn based on intensity (e.g. ~9 kcal/min for HIIT)
        let estCals = Math.round((totalSeconds / 60) * 11);
        sumCalories.textContent = `~${estCals} kcal`;
        sumIntervals.textContent = `${workPhasesCount} Work / ${restPhasesCount} Rest`;

        drawTimeline(phases);
    }

    // Canvas Timeline Visualizer
    function drawTimeline(phases, activeIndex = -1, progressRatio = 0) {
        if (!ctx) return;
        ctx.clearRect(0, 0, timelineCanvas.width, timelineCanvas.height);

        let totalDuration = phases.reduce((acc, p) => acc + p.duration, 0);
        if (totalDuration === 0) return;

        let canvasW = timelineCanvas.width;
        let canvasH = timelineCanvas.height;

        let currentX = 0;
        phases.forEach((phase, idx) => {
            let phaseW = (phase.duration / totalDuration) * canvasW;
            
            let color = '#2a3247';
            if (phase.type === 'warmup') color = '#f59e0b';
            else if (phase.type === 'work') color = '#ef4444';
            else if (phase.type === 'rest') color = '#10b981';
            else if (phase.type === 'setrest') color = '#8b5cf6';

            if (idx === activeIndex) {
                ctx.fillStyle = color;
                ctx.fillRect(currentX, 0, phaseW, canvasH);
                // Draw internal progress
                ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
                ctx.fillRect(currentX, 0, phaseW * progressRatio, canvasH);
            } else {
                ctx.fillStyle = color;
                ctx.globalAlpha = idx < activeIndex ? 0.35 : 0.8;
                ctx.fillRect(currentX, 2, Math.max(phaseW - 1, 1), canvasH - 4);
                ctx.globalAlpha = 1.0;
            }

            currentX += phaseW;
        });
    }

    // Timer Engine
    function formatTime(seconds) {
        let m = Math.floor(seconds / 60);
        let s = seconds % 60;
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    }

    function updateTimerUI() {
        if (!timerState.running && !timerState.paused) {
            currentPhaseBadge.textContent = 'READY';
            currentPhaseBadge.style.backgroundColor = 'var(--border-color)';
            currentPhaseBadge.style.color = 'var(--text-secondary)';
            timerClock.textContent = '00:00';
            currentRoundInfo.textContent = 'Configure & start workout';
            nextUpInfo.textContent = '';
            timerBox.style.borderColor = 'var(--border-color)';
            phaseProgressBar.style.width = '0%';
            return;
        }

        const currentPhase = timerState.phases[timerState.currentPhaseIndex];
        const nextPhase = timerState.phases[timerState.currentPhaseIndex + 1];

        currentPhaseBadge.textContent = currentPhase.name;
        timerClock.textContent = formatTime(timerState.timeLeft);
        currentRoundInfo.textContent = currentPhase.info;
        nextUpInfo.textContent = nextPhase ? `Next: ${nextPhase.name} (${nextPhase.duration}s)` : 'Final Phase!';

        // Color themes per phase
        let color = '#2a3247';
        let badgeBg = '#2a3247';
        if (currentPhase.type === 'warmup') {
            color = '#f59e0b'; badgeBg = 'rgba(245, 158, 11, 0.2)';
        } else if (currentPhase.type === 'work') {
            color = '#ef4444'; badgeBg = 'rgba(239, 68, 68, 0.2)';
        } else if (currentPhase.type === 'rest') {
            color = '#10b981'; badgeBg = 'rgba(16, 185, 129, 0.2)';
        } else if (currentPhase.type === 'setrest') {
            color = '#8b5cf6'; badgeBg = 'rgba(139, 92, 246, 0.2)';
        }

        timerBox.style.borderColor = color;
        currentPhaseBadge.style.backgroundColor = badgeBg;
        currentPhaseBadge.style.color = color;
        phaseProgressBar.style.backgroundColor = color;

        let elapsedInPhase = timerState.phaseTotalTime - timerState.timeLeft;
        let progressPct = (elapsedInPhase / timerState.phaseTotalTime) * 100;
        phaseProgressBar.style.width = `${progressPct}%`;

        drawTimeline(timerState.phases, timerState.currentPhaseIndex, elapsedInPhase / timerState.phaseTotalTime);
    }

    function startTimer() {
        initAudio();
        const config = getFormValues();
        
        if (!timerState.running && !timerState.paused) {
            timerState.phases = generatePhases(config);
            timerState.currentPhaseIndex = 0;
            timerState.phaseTotalTime = timerState.phases[0].duration;
            timerState.timeLeft = timerState.phaseTotalTime;
            timerState.workoutTitle = config.name;
        }

        timerState.running = true;
        timerState.paused = false;

        btnStartTimer.disabled = true;
        btnPauseTimer.disabled = false;
        btnStopTimer.disabled = false;

        clearInterval(timerState.timerInterval);
        timerState.timerInterval = setInterval(tickTimer, 1000);

        updateTimerUI();
        playTone(520, 0.15);
    }

    function pauseTimer() {
        timerState.running = false;
        timerState.paused = true;
        clearInterval(timerState.timerInterval);

        btnStartTimer.disabled = false;
        btnStartTimer.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg> Resume';
        btnPauseTimer.disabled = true;

        currentPhaseBadge.textContent = 'PAUSED';
    }

    function stopTimer() {
        timerState.running = false;
        timerState.paused = false;
        clearInterval(timerState.timerInterval);

        btnStartTimer.disabled = false;
        btnStartTimer.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg> Start Workout';
        btnPauseTimer.disabled = true;
        btnStopTimer.disabled = true;

        updateTimerUI();
        updateCalculations();
    }

    function tickTimer() {
        if (timerState.timeLeft > 1) {
            timerState.timeLeft--;
            // Audio warning on 3, 2, 1
            if (timerState.timeLeft <= 3) {
                playTone(440, 0.1);
            }
            updateTimerUI();
        } else {
            // Phase transition
            playTone(880, 0.3);
            timerState.currentPhaseIndex++;

            if (timerState.currentPhaseIndex >= timerState.phases.length) {
                // Workout Complete!
                completeWorkout();
            } else {
                const nextPhase = timerState.phases[timerState.currentPhaseIndex];
                timerState.phaseTotalTime = nextPhase.duration;
                timerState.timeLeft = nextPhase.duration;
                updateTimerUI();
            }
        }
    }

    function completeWorkout() {
        stopTimer();
        playTone(1046.5, 0.5);

        // Log session
        const newLog = {
            id: Date.now(),
            title: timerState.workoutTitle || 'Workout',
            date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
            duration: timerState.phases.reduce((acc, p) => acc + p.duration, 0)
        };

        sessionLogs.unshift(newLog);
        if (sessionLogs.length > 20) sessionLogs.pop();
        completedCount++;

        localStorage.setItem('aurapace_logs', JSON.stringify(sessionLogs));
        localStorage.setItem('aurapace_completed_count', completedCount);

        renderSessionLogs();
        updateStats();

        alert('🎉 Workout Completed Successfully! Great job!');
    }

    // Storage & Saved Routines
    function saveRoutine() {
        const config = getFormValues();
        const newRoutine = {
            id: Date.now(),
            ...config,
            totalSeconds: generatePhases(config).reduce((acc, p) => acc + p.duration, 0)
        };

        savedRoutines.push(newRoutine);
        localStorage.setItem('aurapace_routines', JSON.stringify(savedRoutines));
        renderSavedRoutines();
        updateStats();
    }

    function deleteRoutine(id) {
        savedRoutines = savedRoutines.filter(r => r.id !== id);
        localStorage.setItem('aurapace_routines', JSON.stringify(savedRoutines));
        renderSavedRoutines();
        updateStats();
    }

    function loadRoutineToForm(routine) {
        workoutNameInput.value = routine.name;
        warmupTimeInput.value = routine.warmup;
        workTimeInput.value = routine.work;
        restTimeInput.value = routine.rest;
        roundsCountInput.value = routine.rounds;
        setsCountInput.value = routine.sets;
        setRestTimeInput.value = routine.setRest;
        updateCalculations();
    }

    function renderSavedRoutines() {
        savedRoutinesCount.textContent = savedRoutines.length;
        if (savedRoutines.length === 0) {
            savedRoutinesList.innerHTML = '<div class="empty-state">No saved routines yet. Configure and save your workouts above.</div>';
            return;
        }

        savedRoutinesList.innerHTML = '';
        savedRoutines.forEach(routine => {
            let mins = Math.floor(routine.totalSeconds / 60);
            let secs = routine.totalSeconds % 60;

            const item = document.createElement('div');
            item.className = 'routine-item';
            item.innerHTML = `
                <div class="routine-info">
                    <h4>${escapeHtml(routine.name)}</h4>
                    <div class="routine-meta">Work: ${routine.work}s | Rest: ${routine.rest}s | Rounds: ${routine.rounds} | Sets: ${routine.sets} (${mins}m ${secs}s)</div>
                </div>
                <div class="routine-actions">
                    <button class="btn-icon" title="Load Routine" data-id="${routine.id}" data-action="load">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                    </button>
                    <button class="btn-icon danger" title="Delete Routine" data-id="${routine.id}" data-action="delete">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                    </button>
                </div>
            `;
            savedRoutinesList.appendChild(item);
        });

        // Bind action listeners
        savedRoutinesList.querySelectorAll('.btn-icon').forEach(btn => {
            const id = parseInt(btn.getAttribute('data-id'));
            const action = btn.getAttribute('data-action');
            if (action === 'load') {
                btn.addEventListener('click', () => {
                    const found = savedRoutines.find(r => r.id === id);
                    if (found) loadRoutineToForm(found);
                });
            } else if (action === 'delete') {
                btn.addEventListener('click', () => deleteRoutine(id));
            }
        });
    }

    function renderSessionLogs() {
        if (sessionLogs.length === 0) {
            sessionLogList.innerHTML = '<div class="empty-state">Completed workouts will be logged here automatically.</div>';
            return;
        }

        sessionLogList.innerHTML = '';
        sessionLogs.forEach(log => {
            let mins = Math.floor(log.duration / 60);
            let secs = log.duration % 60;

            const item = document.createElement('div');
            item.className = 'log-item';
            item.innerHTML = `
                <div class="log-info">
                    <h4>${escapeHtml(log.title)}</h4>
                    <div class="log-meta">Completed on ${log.date} • Duration: ${mins}m ${secs}s</div>
                </div>
            `;
            sessionLogList.appendChild(item);
        });
    }

    function updateStats() {
        statTotalRoutines.textContent = savedRoutines.length;
        statCompletedWorkouts.textContent = completedCount;
    }

    function escapeHtml(str) {
        return str.replace(/[&<>'"/\]/g, tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;',
            '/': '&#47;'
        }[tag] || tag));
    }

    // Event Listeners for inputs
    [workoutNameInput, warmupTimeInput, workTimeInput, restTimeInput, roundsCountInput, setsCountInput, setRestTimeInput].forEach(input => {
        input.addEventListener('input', updateCalculations);
    });

    btnSaveRoutine.addEventListener('click', saveRoutine);
    btnResetForm.addEventListener('click', () => {
        workoutNameInput.value = 'Morning Power Shred';
        warmupTimeInput.value = 10;
        workTimeInput.value = 45;
        restTimeInput.value = 15;
        roundsCountInput.value = 4;
        setsCountInput.value = 3;
        setRestTimeInput.value = 60;
        updateCalculations();
    });

    btnStartTimer.addEventListener('click', startTimer);
    btnPauseTimer.addEventListener('click', pauseTimer);
    btnStopTimer.addEventListener('click', stopTimer);

    btnClearLogs.addEventListener('click', () => {
        sessionLogs = [];
        localStorage.removeItem('aurapace_logs');
        renderSessionLogs();
    });

    btnExportJSON.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(savedRoutines, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", "aurapace_routines.json");
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    // Initial setup
    updateCalculations();
    renderSavedRoutines();
    renderSessionLogs();
    updateStats();
});
