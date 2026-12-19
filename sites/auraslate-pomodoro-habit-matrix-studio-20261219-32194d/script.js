// AuraSlate State & LocalStorage Persistence
const STORAGE_KEY = 'auraslate_workspace_data_v1';

let state = {
  timer: {
    mode: 'pomodoro',
    duration: 25 * 60,
    timeLeft: 25 * 60,
    isRunning: false,
    timerId: null
  },
  tasks: [
    { id: 't1', title: 'Complete quarterly engineering roadmap', quadrant: 'q1', completed: false },
    { id: 't2', title: 'Review system architecture & security logs', quadrant: 'q1', completed: false },
    { id: 't3', title: 'Plan long-term refactoring sprint', quadrant: 'q2', completed: false },
    { id: 't4', title: 'Update documentation and README guides', quadrant: 'q2', completed: false },
    { id: 't5', title: 'Answer routine team sync messages', quadrant: 'q3', completed: false },
    { id: 't6', title: 'Organize desktop browser tabs and bookmarks', quadrant: 'q4', completed: false }
  ],
  habits: [
    { id: 'h1', title: 'Morning Hydration (500ml)', streak: 5, lastCompleted: null },
    { id: 'h2', title: 'Deep Work Focus Block (60m)', streak: 3, lastCompleted: null },
    { id: 'h3', title: 'Evening Stretching & Mobility', streak: 12, lastCompleted: null }
  ]
};

// Load from LocalStorage if available
function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.tasks) state.tasks = parsed.tasks;
      if (parsed.habits) state.habits = parsed.habits;
    }
  } catch (e) {
    console.error('Failed to load local storage', e);
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      tasks: state.tasks,
      habits: state.habits
    }));
  } catch (e) {
    console.error('Failed to save local storage', e);
  }
}

// Web Audio API Sound Chime
let audioCtx = null;
function playChime() {
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, now); // Solfeggio frequency C5
    
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start(now);
    osc.stop(now + 1.5);
  } catch (e) {
    console.log('Audio Context not supported or blocked', e);
  }
}

// DOM Elements
const timerTimeEl = document.getElementById('timer-time');
const timerStartBtn = document.getElementById('timer-start');
const timerResetBtn = document.getElementById('timer-reset');
const timerProgress = document.getElementById('timer-progress');
const modeBtns = document.querySelectorAll('.mode-btn');

const habitListEl = document.getElementById('habit-list');
const addHabitBtn = document.getElementById('add-habit-btn');
const habitModal = document.getElementById('habit-modal');
const habitForm = document.getElementById('habit-form');
const habitTitleInput = document.getElementById('habit-title-input');
const modalHabitCancel = document.getElementById('modal-habit-cancel');

const addTaskBtn = document.getElementById('add-task-btn');
const taskModal = document.getElementById('task-modal');
const taskForm = document.getElementById('task-form');
const taskIdInput = document.getElementById('task-id');
const taskTitleInput = document.getElementById('task-title-input');
const taskQuadrantSelect = document.getElementById('task-quadrant-select');
const modalTaskCancel = document.getElementById('modal-task-cancel');
const modalTaskTitle = document.getElementById('modal-task-title');

const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFile = document.getElementById('import-file');

// Timer Logic
const DURATIONS = {
  pomodoro: 25 * 60,
  shortBreak: 5 * 60,
  longBreak: 15 * 60
};

function setTimerMode(mode) {
  state.timer.mode = mode;
  state.timer.duration = DURATIONS[mode];
  state.timer.timeLeft = DURATIONS[mode];
  pauseTimer();
  renderTimer();
  
  modeBtns.forEach(btn => {
    if (btn.dataset.mode === mode) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    } 
  });
}

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function renderTimer() {
  timerTimeEl.textContent = formatTime(state.timer.timeLeft);
  
  // Ring calculation (radius 98 -> circumference ~615.75)
  const circumference = 615.75;
  const progress = state.timer.timeLeft / state.timer.duration;
  const offset = circumference - (progress * circumference);
  timerProgress.style.strokeDashoffset = offset;
  
  if (state.timer.isRunning) {
    timerStartBtn.textContent = 'Pause Session';
    timerStartBtn.classList.add('btn-secondary');
    timerStartBtn.classList.remove('btn-primary');
  } else {
    timerStartBtn.textContent = state.timer.timeLeft === state.timer.duration ? 'Start Focus' : 'Resume Session';
    timerStartBtn.classList.remove('btn-secondary');
    timerStartBtn.classList.add('btn-primary');
  }
}

function startTimer() {
  if (state.timer.isRunning) {
    pauseTimer();
  } else {
    state.timer.isRunning = true;
    state.timer.timerId = setInterval(() => {
      if (state.timer.timeLeft > 0) {
        state.timer.timeLeft--;
        renderTimer();
      } else {
        pauseTimer();
        playChime();
        alert('Focus session complete! Time for a well-deserved break.');
        // Auto-switch mode suggestion
        if (state.timer.mode === 'pomodoro') {
          setTimerMode('shortBreak');
        } else {
          setTimerMode('pomodoro');
        }
      }
    }, 1000);
    renderTimer();
  }
}

function pauseTimer() {
  state.timer.isRunning = false;
  if (state.timer.timerId) {
    clearInterval(state.timer.timerId);
    state.timer.timerId = null;
  }
  renderTimer();
}

function resetTimer() {
  pauseTimer();
  state.timer.timeLeft = state.timer.duration;
  renderTimer();
}

// Habit Tracker Logic
function renderHabits() {
  habitListEl.innerHTML = '';
  
  if (state.habits.length === 0) {
    habitListEl.innerHTML = '<p style="color: var(--text-muted); font-size: 0.85rem; text-align: center; padding: 12px;">No daily habits yet. Add one to track your streak!</p>';
    return;
  }
  
  state.habits.forEach(habit => {
    const todayStr = new Date().toDateString();
    const isCompletedToday = habit.lastCompleted === todayStr;
    
    const div = document.createElement('div');
    div.className = 'habit-item';
    div.innerHTML = `
      <div class="habit-info">
        <span class="habit-title">${escapeHTML(habit.title)}</span>
        <span class="habit-streak">🔥 ${habit.streak} day streak</span>
      </div>
      <div class="habit-actions">
        <button class="habit-check ${isCompletedToday ? 'completed' : ''}" title="Toggle Today's Completion" data-id="${habit.id}">
          ${isCompletedToday ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>' : ''}
        </button>
        <button class="habit-delete" title="Delete Habit" data-id="${habit.id}">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        </button>
      </div>
    `;
    habitListEl.appendChild(div);
  });
}

function toggleHabit(id) {
  const habit = state.habits.find(h => h.id === id);
  if (!habit) return;
  
  const todayStr = new Date().toDateString();
  if (habit.lastCompleted === todayStr) {
    habit.lastCompleted = null;
    habit.streak = Math.max(0, habit.streak - 1);
  } else {
    habit.lastCompleted = todayStr;
    habit.streak += 1;
    playChime();
  }
  saveState();
  renderHabits();
}

function deleteHabit(id) {
  state.habits = state.habits.filter(h => h.id !== id);
  saveState();
  renderHabits();
}

// Eisenhower Matrix Task Logic
function renderTasks() {
  ['q1', 'q2', 'q3', 'q4'].forEach(q => {
    const container = document.getElementById(`tasks-${q}`);
    container.innerHTML = '';
    
    const qTasks = state.tasks.filter(t => t.quadrant === q);
    
    if (qTasks.length === 0) {
      container.innerHTML = '<span style="color: var(--text-muted); font-size: 0.75rem; text-align: center; display: block; padding: 12px;">No tasks in this quadrant</span>';
      return;
    }
    
    qTasks.forEach(task => {
      const card = document.createElement('div');
      card.className = `task-card ${task.completed ? 'completed' : ''}`;
      card.innerHTML = `
        <span class="task-text">${escapeHTML(task.title)}</span>
        <div class="task-actions">
          <button class="task-btn" title="${task.completed ? 'Mark Incomplete' : 'Complete Task'}" onclick="toggleTask('${task.id}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
          </button>
          <button class="task-btn" title="Edit Task" onclick="openEditTask('${task.id}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
          </button>
          <button class="task-btn delete" title="Delete Task" onclick="deleteTask('${task.id}')">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
          </button>
        </div>
      `;
      container.appendChild(card);
    });
  });
}

window.toggleTask = function(id) {
  const task = state.tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    if (task.completed) playChime();
    saveState();
    renderTasks();
  }
};

window.openEditTask = function(id) {
  const task = state.tasks.find(t => t.id === id);
  if (!task) return;
  
  taskIdInput.value = task.id;
  taskTitleInput.value = task.title;
  taskQuadrantSelect.value = task.quadrant;
  modalTaskTitle.textContent = 'Edit Task';
  taskModal.classList.add('active');
};

window.deleteTask = function(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  saveState();
  renderTasks();
};

// Modal Controllers
function openCreateTaskModal() {
  taskIdInput.value = '';
  taskTitleInput.value = '';
  taskQuadrantSelect.value = 'q1';
  modalTaskTitle.textContent = 'Create New Task';
  taskModal.classList.add('active');
}

function closeTaskModal() {
  taskModal.classList.remove('active');
}

function openHabitModal() {
  habitTitleInput.value = '';
  habitModal.classList.add('active');
}

function closeHabitModal() {
  habitModal.classList.remove('active');
}

// Event Listeners setup
function initListeners() {
  // Timer buttons
  timerStartBtn.addEventListener('click', startTimer);
  timerResetBtn.addEventListener('click', resetTimer);
  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => setTimerMode(btn.dataset.mode));
  });

  // Habit event delegation
  habitListEl.addEventListener('click', (e) => {
    const checkBtn = e.target.closest('.habit-check');
    const deleteBtn = e.target.closest('.habit-delete');
    
    if (checkBtn) {
      toggleHabit(checkBtn.dataset.id);
    } else if (deleteBtn) {
      deleteHabit(deleteBtn.dataset.id);
    }
  });

  addHabitBtn.addEventListener('click', openHabitModal);
  modalHabitCancel.addEventListener('click', closeHabitModal);
  habitForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = habitTitleInput.value.trim();
    if (title) {
      state.habits.push({
        id: 'h_' + Date.now(),
        title,
        streak: 0,
        lastCompleted: null
      });
      saveState();
      renderHabits();
      closeHabitModal();
    }
  });

  // Task modals
  addTaskBtn.addEventListener('click', openCreateTaskModal);
  modalTaskCancel.addEventListener('click', closeTaskModal);
  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = taskIdInput.value;
    const title = taskTitleInput.value.trim();
    const quadrant = taskQuadrantSelect.value;
    
    if (title) {
      if (id) {
        const task = state.tasks.find(t => t.id === id);
        if (task) {
          task.title = title;
          task.quadrant = quadrant;
        }
      } else {
        state.tasks.push({
          id: 't_' + Date.now(),
          title,
          quadrant,
          completed: false
        });
      }
      saveState();
      renderTasks();
      closeTaskModal();
    }
  });

  // Export Workspace
  exportBtn.addEventListener('click', () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `auraslate_backup_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  });

  // Import Workspace
  importBtn.addEventListener('click', () => {
    importFile.click();
  });

  importFile.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(event) {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.tasks && parsed.habits) {
          state.tasks = parsed.tasks;
          state.habits = parsed.habits;
          saveState();
          renderTasks();
          renderHabits();
          alert('Workspace imported successfully!');
        } else {
          alert('Invalid backup file structure.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
    importFile.value = '';
  });
}

// Utility XSS prevention helper
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag] || tag)
  );
}

// Initialize App
loadState();
renderTimer();
renderHabits();
renderTasks();
initListeners();
