/**
 * AuraPulse: Pomodoro & Focus Rhythm Architect
 * Core Application Logic & Web Audio Synthesizer
 */

document.addEventListener('DOMContentLoaded', () => {
    // State Management
    const state = {
        activeTab: 'timer',
        timerMode: 'pomodoro',
        durations: {
            pomodoro: 25 * 60,
            ultradian: 50 * 60,
            shortBreak: 5 * 60,
            longBreak: 15 * 60
        },
        timeLeft: 25 * 60,
        isRunning: false,
        timerInterval: null,
        tasks: JSON.parse(localStorage.getItem('aurapulse_tasks')) || [],
        history: JSON.parse(localStorage.getItem('aurapulse_history')) || [],
        streak: parseInt(localStorage.getItem('aurapulse_streak')) || 0,
        lastActiveDate: localStorage.getItem('aurapulse_date') || ''
    };

    // DOM Elements
    const navBtns = document.querySelectorAll('.nav-btn');
    const tabContents = document.querySelectorAll('.tab-content');
    const modeBtns = document.querySelectorAll('.mode-btn');
    const timeDigits = document.getElementById('timer-time');
    const timerLabel = document.getElementById('timer-label');
    const startBtn = document.getElementById('start-btn');
    const pauseBtn = document.getElementById('pause-btn');
    const resetBtn = document.getElementById('reset-btn');
    const progressRing = document.querySelector('.progress-ring-fill');

    // Task Elements
    const taskForm = document.getElementById('task-form');
    const taskTitleInput = document.getElementById('task-title');
    const taskPriorityInput = document.getElementById('task-priority');
    const taskEstInput = document.getElementById('task-est');
    const taskContainer = document.getElementById('task-container');
    const taskCounter = document.getElementById('task-counter');

    // Analytics Elements
    const statTotalSessions = document.getElementById('stat-total-sessions');
    const statTotalMinutes = document.getElementById('stat-total-minutes');
    const statStreak = document.getElementById('stat-streak');
    const historyContainer = document.getElementById('history-container');
    const clearHistoryBtn = document.getElementById('clear-history-btn');

    // Settings Elements
    const setPomodoro = document.getElementById('set-pomodoro');
    const setUltradian = document.getElementById('set-ultradian');
    const setShortBreak = document.getElementById('set-short-break');
    const setLongBreak = document.getElementById('set-long-break');
    const saveSettingsBtn = document.getElementById('save-settings-btn');
    const exportDataBtn = document.getElementById('export-data-btn');
    const resetAllBtn = document.getElementById('reset-all-btn');

    // Sound Buttons & Sliders
    const soundBtns = document.querySelectorAll('.sound-btn');
    const volSliders = document.querySelectorAll('.vol-slider');

    // Web Audio API State
    let audioCtx = null;
    const activeNodes = {};

    // --- Tab Switching ---
    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            navBtns.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(`${targetTab}-tab`).classList.add('active');
            state.activeTab = targetTab;
        });
    });

    // --- Timer Engine ---
    function formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }

    function updateDisplay() {
        timeDigits.textContent = formatTime(state.timeLeft);
        const totalDuration = state.durations[state.timerMode];
        const progress = state.timeLeft / totalDuration;
        const dashOffset = 753.98 * (1 - progress);
        progressRing.style.strokeDashoffset = dashOffset;
        document.title = `(${formatTime(state.timeLeft)}) AuraPulse`;
    }

    function setMode(mode) {
        if (state.isRunning) pauseTimer();
        state.timerMode = mode;
        state.timeLeft = state.durations[mode];
        modeBtns.forEach(b => {
            if (b.getAttribute('data-mode') === mode) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });
        
        const labels = {
            pomodoro: 'Pomodoro Focus',
            ultradian: 'Ultradian Flow',
            shortBreak: 'Short Rest',
            longBreak: 'Deep Rest'
        };
        timerLabel.textContent = labels[mode] || 'Ready';
        updateDisplay();
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            setMode(btn.getAttribute('data-mode'));
        });
    });

    function startTimer() {
        if (state.isRunning) return;
        state.isRunning = true;
        startBtn.disabled = true;
        pauseBtn.disabled = false;

        state.timerInterval = setInterval(() => {
            if (state.timeLeft > 0) {
                state.timeLeft--;
                updateDisplay();
            } else {
                completeTimerSession();
            }
        }, 1000);
    }

    function pauseTimer() {
        if (!state.isRunning) return;
        state.isRunning = false;
        clearInterval(state.timerInterval);
        startBtn.disabled = false;
        pauseBtn.disabled = true;
        timerLabel.textContent = 'Paused';
    }

    function resetTimer() {
        pauseTimer();
        state.timeLeft = state.durations[state.timerMode];
        updateDisplay();
        timerLabel.textContent = 'Ready to Focus';
    }

    function completeTimerSession() {
        pauseTimer();
        playChime();

        const isWorkMode = state.timerMode === 'pomodoro' || state.timerMode === 'ultradian';
        if (isWorkMode) {
            const durationMins = Math.round(state.durations[state.timerMode] / 60);
            state.history.unshift({
                mode: state.timerMode,
                duration: durationMins,
                date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })+" "+new Date().toLocaleDateString()
            });
            localStorage.setItem('aurapulse_history', JSON.stringify(state.history));

            // Streak calculation
            const todayStr = new Date().toDateString();
            if (state.lastActiveDate !== todayStr) {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                if (state.lastActiveDate === yesterday.toDateString()) {
                    state.streak++;
                } else if (state.lastActiveDate === '') {
                    state.streak = 1;
                }
                state.lastActiveDate = todayStr;
                localStorage.setItem('aurapulse_streak', state.streak);
                localStorage.setItem('aurapulse_date', state.lastActiveDate);
            }

            renderAnalytics();
        }

        alert(`Session complete! Time for a break or next objective.`);
        resetTimer();
    }

    startBtn.addEventListener('click', startTimer);
    pauseBtn.addEventListener('click', pauseTimer);
    resetBtn.addEventListener('click', resetTimer);

    // --- Web Audio Synthesizer & Ambient Soundboard ---
    function initAudioContext() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
            audioCtx.resume();
        }
    }

    function toggleSound(type, sliderEl) {
        initAudioContext();
        const btn = document.querySelector(`.sound-btn[data-sound="${type}"]`);
        
        if (activeNodes[type]) {
            // Stop sound
            activeNodes[type].gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
            setTimeout(() => {
                if (activeNodes[type] && activeNodes[type].source) {
                    try { activeNodes[type].source.stop(); } catch(e){}
                    activeNodes[type].source.disconnect();
                }
                delete activeNodes[type];
            }, 100);
            btn.classList.remove('active');
        } else {
            // Start sound
            const volume = parseFloat(sliderEl.value);
            const gainNode = audioCtx.createGain();
            gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
            gainNode.connect(audioCtx.destination);

            let source;

            if (type === 'drone') {
                // 432Hz Binaural Sine Tone with subtle harmonic
                const osc = audioCtx.createOscillator();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(432, audioCtx.currentTime);
                osc.connect(gainNode);
                osc.start();
                source = osc;
            } else {
                // Noise generator (white, pink, brown)
                const bufferSize = 2 * audioCtx.sampleRate;
                const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
                const output = noiseBuffer.getChannelData(0);
                
                let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
                for (let i = 0; i < bufferSize; i++) {
                    const white = Math.random() * 2 - 1;
                    if (type === 'white') {
                        output[i] = white * 0.5;
                    } else if (type === 'pink') {
                        b0 = 0.99886 * b0 + white * 0.0555179;
                        b1 = 0.99332 * b1 + white * 0.0750759;
                        b2 = 0.96900 * b2 + white * 0.1538520;
                        b3 = 0.86650 * b3 + white * 0.3104856;
                        b4 = 0.55000 * b4 + white * 0.5329522;
                        b5 = -0.7616 * b5 - white * 0.0168980;
                        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.03;
                        b6 = white * 0.115926;
                    } else if (type === 'brown') {
                        b0 = (b0 + (0.02 * white)) / 1.02;
                        output[i] = b0 * 3.5;
                    }
                }

                const whiteNoise = audioCtx.createBufferSource();
                whiteNoise.buffer = noiseBuffer;
                whiteNoise.loop = true;
                whiteNoise.connect(gainNode);
                whiteNoise.start();
                source = whiteNoise;
            }

            activeNodes[type] = { source, gainNode };
            btn.classList.add('active');
        }
    }

    soundBtns.forEach(btn => {
        const type = btn.getAttribute('data-sound');
        const slider = document.querySelector(`.vol-slider[data-sound="${type}"]`);
        
        btn.addEventListener('click', () => {
            toggleSound(type, slider);
        });

        slider.addEventListener('input', () => {
            if (activeNodes[type]) {
                activeNodes[type].gainNode.gain.setTargetAtTime(parseFloat(slider.value), audioCtx.currentTime, 0.05);
            }
        });
    });

    function playChime() {
        initAudioContext();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(528, audioCtx.currentTime); // Solfeggio frequency
        gain.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 1.5);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 1.5);
    }

    // --- Task Manager ---
    function renderTasks() {
        taskContainer.innerHTML = '';
        if (state.tasks.length === 0) {
            taskContainer.innerHTML = '<div class="empty-state">No active tasks in your queue. Add one above to begin.</div>';
            taskCounter.textContent = '0 tasks remaining';
            return;
        }

        let remainingCount = 0;
        state.tasks.forEach((task, index) => {
            if (!task.completed) remainingCount++;
            
            const item = document.createElement('div');
            item.className = `task-item ${task.completed ? 'completed' : ''}`;
            item.innerHTML = `
                <div class="task-info">
                    <input type="checkbox" class="task-checkbox" data-index="${index}" ${task.completed ? 'checked' : ''}>
                    <span class="task-title-text">${escapeHtml(task.title)}</span>
                </div>
                <div class="task-meta">
                    <span class="priority-badge ${task.priority}">${task.priority.toUpperCase()}</span>
                    <button class="delete-task-btn" data-index="${index}">×</button>
                </div>
            `;
            taskContainer.appendChild(item);
        });

        taskCounter.textContent = `${remainingCount} task${remainingCount === 1 ? '' : 's'} remaining`;
        localStorage.setItem('aurapulse_tasks', JSON.stringify(state.tasks));
    }

    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = taskTitleInput.value.trim();
        if (!title) return;

        state.tasks.push({
            title,
            priority: taskPriorityInput.value,
            est: parseInt(taskEstInput.value) || 1,
            completed: false
        });

        taskTitleInput.value = '';
        renderTasks();
    });

    taskContainer.addEventListener('click', (e) => {
        if (e.target.classList.contains('task-checkbox')) {
            const index = parseInt(e.target.getAttribute('data-index'));
            state.tasks[index].completed = e.target.checked;
            renderTasks();
        } else if (e.target.classList.contains('delete-task-btn')) {
            const index = parseInt(e.target.getAttribute('data-index'));
            state.tasks.splice(index, 1);
            renderTasks();
        }
    });

    function escapeHtml(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    // --- Analytics ---
    function renderAnalytics() {
        statTotalSessions.textContent = state.history.length;
        const totalMins = state.history.reduce((acc, curr) => acc + curr.duration, 0);
        statTotalMinutes.textContent = totalMins;
        statStreak.textContent = state.streak;

        historyContainer.innerHTML = '';
        if (state.history.length === 0) {
            historyContainer.innerHTML = '<div class="empty-state">No focus sessions recorded yet today. Start the timer to log your rhythm.</div>';
            return;
        }

        state.history.forEach(session => {
            const el = document.createElement('div');
            el.className = 'history-item';
            el.innerHTML = `
                <span class="history-mode">${session.mode.toUpperCase()} (${session.duration}m)</span>
                <span class="history-time">${session.date}</span>
            `;
            historyContainer.appendChild(el);
        });
    }

    clearHistoryBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear your session history?')) {
            state.history = [];
            localStorage.removeItem('aurapulse_history');
            renderAnalytics();
        }
    });

    // --- Settings & Preferences ---
    saveSettingsBtn.addEventListener('click', () => {
        const p = parseInt(setPomodoro.value);
        const u = parseInt(setUltradian.value);
        const sb = parseInt(setShortBreak.value);
        const lb = parseInt(setLongBreak.value);

        if (p > 0) state.durations.pomodoro = p * 60;
        if (u > 0) state.durations.ultradian = u * 60;
        if (sb > 0) state.durations.shortBreak = sb * 60;
        if (lb > 0) state.durations.longBreak = lb * 60;

        setMode(state.timerMode);
        alert('Settings successfully updated!');
    });

    exportDataBtn.addEventListener('click', () => {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `aurapulse_backup_${new Date().toISOString().slice(0,10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    });

    resetAllBtn.addEventListener('click', () => {
        if (confirm('WARNING: This will clear all tasks, history, and streak counters. Proceed?')) {
            localStorage.clear();
            location.reload();
        }
    });

    // Initialize UI on load
    setSettingsInputs();
    setMode('pomodoro');
    renderTasks();
    renderAnalytics();

    function setSettingsInputs() {
        setPomodoro.value = state.durations.pomodoro / 60;
        setUltradian.value = state.durations.ultradian / 60;
        setShortBreak.value = state.durations.shortBreak / 60;
        setLongBreak.value = state.durations.longBreak / 60;
    }
});
