document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const prepTimeInput = document.getElementById('prepTime');
    const workTimeInput = document.getElementById('workTime');
    const restTimeInput = document.getElementById('restTime');
    const roundsInput = document.getElementById('rounds');
    const setsInput = document.getElementById('sets');
    const setRestTimeInput = document.getElementById('setRestTime');

    const summaryTotalTime = document.getElementById('summaryTotalTime');
    const summaryCalories = document.getElementById('summaryCalories');

    const timerContainer = document.getElementById('timerContainer');
    const phaseIndicator = document.getElementById('phaseIndicator');
    const timeDigits = document.getElementById('timeDigits');
    const currentRoundText = document.getElementById('currentRoundText');
    const currentSetText = document.getElementById('currentSetText');

    const btnStart = document.getElementById('btnStart');
    const btnPause = document.getElementById('btnPause');
    const btnReset = document.getElementById('btnReset');
    const audioToggle = document.getElementById('audioToggle');

    const presetButtons = document.querySelectorAll('.btn-preset');
    const logContainer = document.getElementById('logContainer');
    const btnClearLogs = document.getElementById('btnClearLogs');

    // State Variables
    let timerId = null;
    let isRunning = false;
    let isPaused = false;

    let currentPhase = 'IDLE'; // IDLE, PREP, WORK, REST, SET_REST, FINISHED
    let currentSet = 1;
    let currentRound = 1;
    let timeRemaining = 0;
    let totalWorkoutSeconds = 0;
    let elapsedSeconds = 0;

    let workoutQueue = [];
    let queueIndex = 0;

    // Web Audio API context for chimes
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
        if (!audioToggle.checked || !audioCtx) return;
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
            console.error('Audio playback error', e);
        }
    }

    // Presets configuration
    const presets = {
        tabata: { prep: 10, work: 20, rest: 10, rounds: 8, sets: 1, setRest: 60 },
        hiit: { prep: 10, work: 40, rest: 20, rounds: 5, sets: 2, setRest: 60 },
        emom: { prep: 10, work: 60, rest: 0, rounds: 10, sets: 1, setRest: 60 },
        amrap: { prep: 10, work: 600, rest: 0, rounds: 1, sets: 1, setRest: 0 }
    };

    presetButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            if (isRunning) return;
            const key = btn.getAttribute('data-preset');
            const p = presets[key];
            if (p) {
                prepTimeInput.value = p.prep;
                workTimeInput.value = p.work;
                restTimeInput.value = p.rest;
                roundsInput.value = p.rounds;
                setsInput.value = p.sets;
                setRestTimeInput.value = p.setRest;
                calculateSummary();
                resetTimerDisplay();
            }
        });
    });

    function calculateSummary() {
        const prep = parseInt(prepTimeInput.value) || 0;
        const work = parseInt(workTimeInput.value) || 30;
        const rest = parseInt(restTimeInput.value) || 15;
        const rounds = parseInt(roundsInput.value) || 1;
        const sets = parseInt(setsInput.value) || 1;
        const setRest = parseInt(setRestTimeInput.value) || 60;

        let totalSeconds = prep;
        let totalWorkSeconds = 0;

        for (let s = 1; s <= sets; s++) {
            for (let r = 1; r <= rounds; r++) {
                totalSeconds += work;
                totalWorkSeconds += work;
                if (r < rounds) {
                    totalSeconds += rest;
                }
            }
            if (s < sets) {
                totalSeconds += setRest;
            }
        }

        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        summaryTotalTime.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

        // Approximate caloric burn calculation (avg ~9 kcal/min for HIIT work phases)
        const estCalories = Math.round((totalWorkSeconds / 60) * 9.5);
        summaryCalories.textContent = `${estCalories} kcal`;

        return totalSeconds;
    }

    // Build sequence queue of intervals
    function buildWorkoutQueue() {
        const prep = parseInt(prepTimeInput.value) || 0;
        const work = parseInt(workTimeInput.value) || 30;
        const rest = parseInt(restTimeInput.value) || 15;
        const rounds = parseInt(roundsInput.value) || 1;
        const sets = parseInt(setsInput.value) || 1;
        const setRest = parseInt(setRestTimeInput.value) || 60;

        const queue = [];

        if (prep > 0) {
            queue.push({ phase: 'PREP', duration: prep, set: 1, round: 1 });
        }

        for (let s = 1; s <= sets; s++) {
            for (let r = 1; r <= rounds; r++) {
                queue.push({ phase: 'WORK', duration: work, set: s, round: r });
                if (r < rounds) {
                    if (rest > 0) {
                        queue.push({ phase: 'REST', duration: rest, set: s, round: r });
                    }
                }
            }
            if (s < sets && setRest > 0) {
                queue.push({ phase: 'SET_REST', duration: setRest, set: s, round: rounds });
            }
        }

        return queue;
    }

    function formatTime(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

    function updateDisplay() {
        const currentItem = workoutQueue[queueIndex];
        if (!currentItem) return;

        phaseIndicator.textContent = currentItem.phase.replace('_', ' ');
        timeDigits.textContent = formatTime(timeRemaining);
        currentRoundText.textContent = `Round ${currentItem.round} / ${roundsInput.value}`;
        currentSetText.textContent = `Set ${currentItem.set} / ${setsInput.value}`;

        timerContainer.className = 'timer-display-box state-' + currentItem.phase.toLowerCase().replace('_', '-');
    }

    function resetTimerDisplay() {
        clearInterval(timerId);
        isRunning = false;
        isPaused = false;
        currentPhase = 'IDLE';
        queueIndex = 0;
        workoutQueue = [];

        timerContainer.className = 'timer-display-box state-idle';
        phaseIndicator.textContent = 'READY';
        timeDigits.textContent = formatTime(parseInt(workTimeInput.value) || 30);
        currentRoundText.textContent = `Round 1 / ${roundsInput.value}`;
        currentSetText.textContent = `Set 1 / ${setsInput.value}`;

        btnStart.textContent = 'Start Workout';
        btnStart.disabled = false;
        btnPause.textContent = 'Pause';
        btnPause.disabled = true;

        calculateSummary();
    }

    function startWorkout() {
        initAudio();
        if (!isRunning) {
            workoutQueue = buildWorkoutQueue();
            if (workoutQueue.length === 0) return;
            queueIndex = 0;
            timeRemaining = workoutQueue[queueIndex].duration;
            isRunning = true;
            isPaused = false;

            btnStart.textContent = 'Running...';
            btnStart.disabled = true;
            btnPause.disabled = false;

            updateDisplay();
            playTone(440, 0.3);

            timerId = setInterval(tick, 1000);
        }
    }

    function pauseWorkout() {
        if (!isRunning) return;
        if (isPaused) {
            // Resume
            isPaused = false;
            btnPause.textContent = 'Pause';
            timerId = setInterval(tick, 1000);
        } else {
            // Pause
            isPaused = true;
            clearInterval(timerId);
            btnPause.textContent = 'Resume';
            phaseIndicator.textContent = 'PAUSED';
        }
    }

    function tick() {
        timeRemaining--;

        if (timeRemaining <= 3 && timeRemaining > 0) {
            playTone(587.33, 0.15); // countdown beep (D5)
        }

        if (timeRemaining < 0) {
            queueIndex++;
            if (queueIndex >= workoutQueue.length) {
                // Workout Finished
                finishWorkout();
                return;
            } else {
                timeRemaining = workoutQueue[queueIndex].duration;
                playTone(880, 0.4); // phase transition beep (A5)
            }
        }

        updateDisplay();
    }

    function finishWorkout() {
        clearInterval(timerId);
        isRunning = false;
        isPaused = false;

        timerContainer.className = 'timer-display-box state-idle';
        phaseIndicator.textContent = 'COMPLETED!';
        timeDigits.textContent = '00:00';
        playTone(523.25, 0.6, 'triangle');

        btnStart.textContent = 'Start Workout';
        btnStart.disabled = false;
        btnPause.disabled = true;

        saveLog();
    }

    // Local Storage Session Logs
    function saveLog() {
        const totalSecs = calculateSummary();
        const logEntry = {
            date: new Date().toLocaleDateString() + ' ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            duration: formatTime(totalSecs),
            rounds: roundsInput.value,
            sets: setsInput.value
        };

        let logs = JSON.parse(localStorage.getItem('aurapace_logs') || '[]');
        logs.unshift(logEntry);
        if (logs.length > 10) logs = logs.slice(0, 10);
        localStorage.setItem('aurapace_logs', JSON.stringify(logs));
        renderLogs();
    }

    function renderLogs() {
        const logs = JSON.parse(localStorage.getItem('aurapace_logs') || '[]');
        if (logs.length === 0) {
            logContainer.innerHTML = '<p class="empty-log">No completed sessions recorded yet.</p>';
            return;
        }

        logContainer.innerHTML = '';
        logs.forEach(log => {
            const div = document.createElement('div');
            div.className = 'log-item';
            div.innerHTML = `<span><strong>${log.date}</strong> (${log.duration})</span><span>${log.sets} Set(s), ${log.rounds} Rnd</span>`;
            logContainer.appendChild(div);
        });
    }

    btnClearLogs.addEventListener('click', () => {
        localStorage.removeItem('aurapace_logs');
        renderLogs();
    });

    // Event Listeners for inputs
    [prepTimeInput, workTimeInput, restTimeInput, roundsInput, setsInput, setRestTimeInput].forEach(input => {
        input.addEventListener('input', () => {
            if (!isRunning) {
                calculateSummary();
                resetTimerDisplay();
            }
        });
    });

    btnStart.addEventListener('click', startWorkout);
    btnPause.addEventListener('click', pauseWorkout);
    btnReset.addEventListener('click', resetTimerDisplay);

    // Initial setup
    calculateSummary();
    resetTimerDisplay();
    renderLogs();
});
