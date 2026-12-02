/* AuraVault Client-Side AES-GCM Encrypted Secret & Note Vault */

(function() {
    'use strict';

    // Application State
    let state = {
        passphraseKey: null, // CryptoKey derived from master passphrase
        salt: null,          // Uint8Array salt
        notes: [],           // Decrypted in-memory note objects [{id, title, content, tags, createdAt, updatedAt, destructMinutes, destructStart}]
        activeNoteId: null,
        selectedTag: null,
        autoSaveTimer: null,
        destructCheckTimer: null
    };

    const STORAGE_KEY_VAULT = 'auravault_data';
    const STORAGE_KEY_SALT = 'auravault_salt';

    // DOM Elements
    const lockScreen = document.getElementById('lock-screen');
    const lockForm = document.getElementById('lock-form');
    const masterPassInput = document.getElementById('master-passphrase');
    const btnTogglePass = document.getElementById('btn-toggle-pass');
    const setupWarning = document.getElementById('setup-warning');
    const lockTitle = document.getElementById('lock-title');
    const lockSubtitle = document.getElementById('lock-subtitle');
    
    const notesListEl = document.getElementById('notes-list');
    const tagFilterListEl = document.getElementById('tag-filter-list');
    const searchInput = document.getElementById('search-input');
    const vaultStatusText = document.getElementById('vault-status-text');
    
    const emptyState = document.getElementById('empty-state');
    const editorContainer = document.getElementById('editor-container');
    const noteTitleInput = document.getElementById('note-title-input');
    const noteTagsInput = document.getElementById('note-tags-input');
    const noteDestructSelect = document.getElementById('note-destruct-select');
    const noteContentInput = document.getElementById('note-content-input');
    const lastSavedText = document.getElementById('last-saved-text');
    
    const btnNewNote = document.getElementById('btn-new-note');
    const btnCopy = document.getElementById('btn-copy');
    const btnDeleteNote = document.getElementById('btn-delete-note');
    const btnBackup = document.getElementById('btn-backup');
    const fileImport = document.getElementById('file-import');
    const btnLock = document.getElementById('btn-lock');
    const btnWipe = document.getElementById('btn-wipe');
    
    const passModal = document.getElementById('pass-modal');
    const btnGenPass = document.getElementById('btn-gen-pass');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnInsertPass = document.getElementById('btn-insert-pass');
    const btnCopyGen = document.getElementById('btn-copy-gen');
    const generatedPassOutput = document.getElementById('generated-pass-output');
    const passLenSlider = document.getElementById('pass-len-slider');
    const passLenVal = document.getElementById('pass-len-val');
    const chkUpper = document.getElementById('chk-upper');
    const chkLower = document.getElementById('chk-lower');
    const chkNums = document.getElementById('chk-nums');
    const chkSymbols = document.getElementById('chk-symbols');
    
    const toastEl = document.getElementById('toast');

    // Initialization
    function init() {
        checkVaultExists();
        setupEventListeners();
        startSelfDestructMonitor();
    }

    function checkVaultExists() {
        const savedSalt = localStorage.getItem(STORAGE_KEY_SALT);
        const savedVault = localStorage.getItem(STORAGE_KEY_VAULT);
        if (!savedSalt || !savedVault) {
            setupWarning.classList.remove('hidden');
            lockTitle.textContent = 'Initialize Vault';
            lockSubtitle.textContent = 'Create a strong master passphrase to protect your local encrypted notes.';
        } else {
            setupWarning.classList.add('hidden');
            lockTitle.textContent = 'Unlock Your Vault';
            lockSubtitle.textContent = 'Enter your master passphrase to decrypt your local notes.';
        }
    }

    // Crypto helpers using PBKDF2 & AES-GCM
    async function deriveKey(passphrase, saltBytes) {
        const enc = new TextEncoder();
        const keyMaterial = await window.crypto.subtle.importKey(
            'raw',
            enc.encode(passphrase),
            { name: 'PBKDF2' },
            false,
            ['deriveKey']
        );
        return await window.crypto.subtle.deriveKey(
            {
                name: 'PBKDF2',
                salt: saltBytes,
                iterations: 100000,
                hash: 'SHA-256'
            },
            keyMaterial,
            { name: 'AES-GCM', length: 256 },
            false,
            ['encrypt', 'decrypt']
        );
    }

    async function encryptData(secretKey, dataObj) {
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const enc = new TextEncoder();
        const encoded = enc.encode(JSON.stringify(dataObj));
        const ciphertext = await window.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: iv },
            secretKey,
            encoded
        );
        return {
            iv: Array.from(iv),
            data: Array.from(new Uint8Array(ciphertext))
        };
    }

    async function decryptData(secretKey, encryptedPayload) {
        const iv = new Uint8Array(encryptedPayload.iv);
        const data = new Uint8Array(encryptedPayload.data);
        const decrypted = await window.crypto.subtle.decrypt(
            { name: 'AES-GCM', iv: iv },
            secretKey,
            data
        );
        const dec = new TextDecoder();
        return JSON.parse(dec.decode(decrypted));
    }

    // Event Listeners Setup
    function setupEventListeners() {
        // Toggle passphrase visibility
        btnTogglePass.addEventListener('click', () => {
            if (masterPassInput.type === 'password') {
                masterPassInput.type = 'text';
            } else {
                masterPassInput.type = 'password';
            }
        });

        // Unlock form submit
        lockForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const passphrase = masterPassInput.value;
            if (!passphrase) return;

            try {
                const savedSaltHex = localStorage.getItem(STORAGE_KEY_SALT);
                let saltBytes;
                if (!savedSaltHex) {
                    // Generate new salt
                    saltBytes = window.crypto.getRandomValues(new Uint8Array(16));
                    localStorage.setItem(STORAGE_KEY_SALT, JSON.stringify(Array.from(saltBytes)));
                } else {
                    saltBytes = new Uint8Array(JSON.parse(savedSaltHex));
                }

                const key = await deriveKey(passphrase, saltBytes);
                state.passphraseKey = key;
                state.salt = saltBytes;

                const savedVault = localStorage.getItem(STORAGE_KEY_VAULT);
                if (!savedVault) {
                    // New vault initialized with empty array
                    state.notes = [];
                    await saveVaultToStorage();
                    showToast('Vault created & unlocked successfully!', 'success');
                } else {
                    // Decrypt existing vault
                    const parsedEncrypted = JSON.parse(savedVault);
                    const decryptedNotes = await decryptData(key, parsedEncrypted);
                    state.notes = decryptedNotes;
                    showToast('Vault unlocked successfully!', 'success');
                }

                lockScreen.classList.add('hidden');
                masterPassInput.value = '';
                renderVault();
            } catch (err) {
                console.error(err);
                showToast('Incorrect master passphrase or corrupted vault data.', 'error');
            }
        });

        // Lock vault
        btnLock.addEventListener('click', () => {
            lockVault();
        });

        // Wipe vault
        btnWipe.addEventListener('click', () => {
            if (confirm('Are you sure you want to completely wipe all encrypted notes? This cannot be undone.')) {
                localStorage.removeItem(STORAGE_KEY_VAULT);
                localStorage.removeItem(STORAGE_KEY_SALT);
                state.notes = [];
                state.passphraseKey = null;
                state.activeNoteId = null;
                location.reload();
            }
        });

        // New note
        btnNewNote.addEventListener('click', () => {
            createNewNote();
        });

        // Search & Filter
        searchInput.addEventListener('input', () => {
            renderNotesList();
        });

        // Editor inputs auto-save trigger
        [noteTitleInput, noteTagsInput, noteContentInput, noteDestructSelect].forEach(el => {
            el.addEventListener('input', () => {
                scheduleAutoSave();
            });
            el.addEventListener('change', () => {
                scheduleAutoSave();
            });
        });

        // Delete active note
        btnDeleteNote.addEventListener('click', () => {
            if (!state.activeNoteId) return;
            if (confirm('Delete this encrypted note?')) {
                state.notes = state.notes.filter(n => n.id !== state.activeNoteId);
                state.activeNoteId = null;
                saveVaultToStorage();
                renderVault();
                hideEditor();
                showToast('Note deleted', 'success');
            }
        });

        // Copy content
        btnCopy.addEventListener('click', () => {
            const text = noteContentInput.value;
            navigator.clipboard.writeText(text).then(() => {
                showToast('Note content copied to clipboard!', 'success');
            }).catch(() => {
                showToast('Failed to copy to clipboard', 'error');
            });
        });

        // Backup JSON
        btnBackup.addEventListener('click', () => {
            const savedVault = localStorage.getItem(STORAGE_KEY_VAULT);
            const savedSalt = localStorage.getItem(STORAGE_KEY_SALT);
            if (!savedVault) {
                showToast('Vault is empty', 'error');
                return;
            }
            const backupObj = {
                salt: JSON.parse(savedSalt),
                vault: JSON.parse(savedVault),
                version: 1,
                exportedAt: new Date().toISOString()
            };
            const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `auravault-backup-${new Date().toISOString().slice(0, 10)}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('Encrypted vault exported successfully!', 'success');
        });

        // Import JSON
        fileImport.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = async (event) => {
                try {
                    const json = JSON.parse(event.target.result);
                    if (!json.salt || !json.vault) {
                        throw new Error('Invalid backup format');
                    }
                    localStorage.setItem(STORAGE_KEY_SALT, JSON.stringify(json.salt));
                    localStorage.setItem(STORAGE_KEY_VAULT, JSON.stringify(json.vault));
                    showToast('Vault backup imported! Please unlock with correct passphrase.', 'success');
                    setTimeout(() => location.reload(), 1500);
                } catch (err) {
                    console.error(err);
                    showToast('Invalid backup file format.', 'error');
                }
            };
            reader.readAsText(file);
        });

        // Password generator modal
        btnGenPass.addEventListener('click', () => {
            passModal.classList.remove('hidden');
            updateGeneratedPassword();
        });

        btnCloseModal.addEventListener('click', () => {
            passModal.classList.add('hidden');
        });

        passLenSlider.addEventListener('input', (e) => {
            passLenVal.textContent = e.target.value;
            updateGeneratedPassword();
        });

        [chkUpper, chkLower, chkNums, chkSymbols].forEach(chk => {
            chk.addEventListener('change', updateGeneratedPassword);
        });

        btnCopyGen.addEventListener('click', () => {
            generatedPassOutput.select();
            navigator.clipboard.writeText(generatedPassOutput.value);
            showToast('Generated password copied!', 'success');
        });

        btnInsertPass.addEventListener('click', () => {
            const pass = generatedPassOutput.value;
            const start = noteContentInput.selectionStart;
            const end = noteContentInput.selectionEnd;
            const val = noteContentInput.value;
            noteContentInput.value = val.substring(0, start) + pass + val.substring(end);
            noteContentInput.selectionStart = noteContentInput.selectionEnd = start + pass.length;
            passModal.classList.add('hidden');
            scheduleAutoSave();
            showToast('Password inserted into note', 'success');
        });
    }

    function lockVault() {
        state.passphraseKey = null;
        state.notes = [];
        state.activeNoteId = null;
        hideEditor();
        lockScreen.classList.remove('hidden');
        checkVaultExists();
        showToast('Vault locked successfully', 'success');
    }

    // Vault Persistence
    async function saveVaultToStorage() {
        if (!state.passphraseKey) return;
        try {
            const encrypted = await encryptData(state.passphraseKey, state.notes);
            localStorage.setItem(STORAGE_KEY_VAULT, JSON.stringify(encrypted));
            lastSavedText.textContent = `All changes encrypted & saved (${new Date().toLocaleTimeString()})`;
        } catch (err) {
            console.error('Encryption save error:', err);
            showToast('Error encrypting and saving vault', 'error');
        }
    }

    function scheduleAutoSave() {
        if (!state.activeNoteId) return;
        clearTimeout(state.autoSaveTimer);
        
        // Update active note in memory instantly
        const note = state.notes.find(n => n.id === state.activeNoteId);
        if (note) {
            note.title = noteTitleInput.value || 'Untitled Note';
            note.content = noteContentInput.value;
            note.tags = noteTagsInput.value.split(',').map(t => t.trim()).filter(Boolean);
            note.destructMinutes = parseInt(noteDestructSelect.value);
            note.updatedAt = Date.now();
            if (note.destructMinutes > 0 && !note.destructStart) {
                note.destructStart = Date.now();
            } else if (note.destructMinutes === 0) {
                note.destructStart = null;
            }
        }

        renderNotesList();
        renderTagFilters();

        state.autoSaveTimer = setTimeout(() => {
            saveVaultToStorage();
        }, 500);
    }

    // Note Management
    function createNewNote() {
        const newNote = {
            id: 'note_' + Math.random().toString(36.substring(2, 9)) + Date.now().toString(36),
            title: 'New Secure Note',
            content: '',
            tags: ['general'],
            createdAt: Date.now(),
            updatedAt: Date.now(),
            destructMinutes: 0,
            destructStart: null
        };
        state.notes.unshift(newNote);
        state.activeNoteId = newNote.id;
        saveVaultToStorage();
        renderVault();
        selectNote(newNote.id);
        noteTitleInput.focus();
        noteTitleInput.select();
    }

    function selectNote(id) {
        state.activeNoteId = id;
        const note = state.notes.find(n => n.id === id);
        if (!note) return;

        emptyState.classList.add('hidden');
        editorContainer.classList.remove('hidden');

        noteTitleInput.value = note.title;
        noteTagsInput.value = note.tags ? note.tags.join(', ') : '';
        noteContentInput.value = note.content;
        noteDestructSelect.value = note.destructMinutes || 0;

        renderNotesList();
    }

    function hideEditor() {
        emptyState.classList.remove('hidden');
        editorContainer.classList.add('hidden');
        state.activeNoteId = null;
    }

    // Rendering
    function renderVault() {
        vaultStatusText.textContent = `${state.notes.length} note${state.notes.length === 1 ? '' : 's'} in vault`;
        renderTagFilters();
        renderNotesList();
    }

    function renderTagFilters() {
        const tagsSet = new Set();
        state.notes.forEach(n => {
            if (n.tags) {
                n.tags.forEach(t => tagsSet.add(t));
            }
        });

        let html = `<span class="tag-pill ${state.selectedTag === null ? 'active' : ''}" data-tag="all">All</span>`;
        tagsSet.forEach(tag => {
            html += `<span class="tag-pill ${state.selectedTag === tag ? 'active' : ''}" data-tag="${tag}">${tag}</span>`;
        });
        tagFilterListEl.innerHTML = html;

        // Bind click events on pills
        tagFilterListEl.querySelectorAll('.tag-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                const tag = pill.getAttribute('data-tag');
                state.selectedTag = tag === 'all' ? null : tag;
                renderTagFilters();
                renderNotesList();
            });
        });
    }

    function renderNotesList() {
        const query = searchInput.value.toLowerCase();
        const filtered = state.notes.filter(n => {
            const matchesTag = state.selectedTag === null || (n.tags && n.tags.includes(state.selectedTag));
            const matchesQuery = !query || n.title.toLowerCase().includes(query) || (n.tags && n.tags.some(t => t.toLowerCase().includes(query)));
            return matchesTag && matchesQuery;
        });

        if (filtered.length === 0) {
            notesListEl.innerHTML = `<div style="padding: 1.5rem; text-align: center; color: var(--text-muted); font-size: 0.8rem;">No matching notes found</div>`;
            return;
        }

        let html = '';
        filtered.forEach(note => {
            const isActive = note.id === state.activeNoteId;
            const preview = note.content ? note.content.slice(0, 45) + (note.content.length > 45 ? '...' : '') : 'Empty note';
            const dateStr = new Date(note.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
            
            let tagsHtml = '';
            if (note.tags) {
                note.tags.forEach(t => {
                    tagsHtml += `<span class="mini-tag">${t}</span>`;
                });
            }

            html += `
                <div class="note-card ${isActive ? 'active' : ''}" data-id="${note.id}">
                    <div class="note-card-header">
                        <span class="note-card-title">${escapeHTML(note.title)}</span>
                        <span class="note-card-time">${dateStr}</span>
                    </div>
                    <div class="note-card-preview">${escapeHTML(preview)}</div>
                    <div class="note-card-tags">${tagsHtml}</div>
                </div>
            `;
        });

        notesListEl.innerHTML = html;

        // Bind note card clicks
        notesListEl.querySelectorAll('.note-card').forEach(card => {
            card.addEventListener('click', () => {
                const id = card.getAttribute('data-id');
                selectNote(id);
            });
        });
    }

    // Self-Destruct Monitor
    function startSelfDestructMonitor() {
        if (state.destructCheckTimer) clearInterval(state.destructCheckTimer);
        state.destructCheckTimer = setInterval(() => {
            if (!state.passphraseKey || state.notes.length === 0) return;
            const now = Date.now();
            let modified = false;

            state.notes = state.notes.filter(note => {
                if (note.destructMinutes && note.destructMinutes > 0 && note.destructStart) {
                    const elapsedMs = now - note.destructStart;
                    const limitMs = note.destructMinutes * 60 * 1000;
                    if (elapsedMs >= limitMs) {
                        modified = true;
                        return false; // destruct note
                    }
                }
                return true;
            });

            if (modified) {
                saveVaultToStorage();
                renderVault();
                if (state.activeNoteId && !state.notes.some(n => n.id === state.activeNoteId)) {
                    hideEditor();
                    showToast('A secure note self-destructed and was deleted.', 'error');
                }
            }
        }, 1000);
    }

    // Password Generator Logic
    function updateGeneratedPassword() {
        const length = parseInt(passLenSlider.value);
        const useUpper = chkUpper.checked;
        const useLower = chkLower.checked;
        const useNums = chkNums.checked;
        const useSymbols = chkSymbols.checked;

        let chars = '';
        if (useUpper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        if (useLower) chars += 'abcdefghijklmnopqrstuvwxyz';
        if (useNums) chars += '0123456789';
        if (useSymbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';

        if (!chars) {
            generatedPassOutput.value = 'Select at least one character set';
            return;
        }

        let pass = '';
        const randomValues = new Uint32Array(length);
        window.crypto.getRandomValues(randomValues);
        for (let i = 0; i < length; i++) {
            pass += chars[randomValues[i] % chars.length];
        }
        generatedPassOutput.value = pass;
    }

    // Toast Notification
    function showToast(message, type = 'success') {
        toastEl.textContent = message;
        toastEl.className = `toast ${type}`;
        setTimeout(() => {
            toastEl.className = 'toast hidden';
        }, 3000);
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    // Run initialization
    init();

})();
