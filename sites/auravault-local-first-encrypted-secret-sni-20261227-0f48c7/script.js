(function() {
  'use strict';

  // Cryptographic constants & State
  const PBKDF2_ITERATIONS = 100000;
  const SALT_LENGTH = 16;
  const IV_LENGTH = 12;
  const STORAGE_KEY = 'auravault_encrypted_payload';

  let vaultKey = null; // CryptoKey instance in memory
  let vaultData = []; // Array of decrypted items in memory
  let currentCategory = 'all';
  let currentSearch = '';
  let currentSort = 'updated';
  let activeItemId = null;
  let isAuthModeLogin = true;
  let clipboardTimer = null;

  // DOM Elements
  const authOverlay = document.getElementById('authOverlay');
  const authForm = document.getElementById('authForm');
  const authTitle = document.getElementById('authTitle');
  const authSubtitle = document.getElementById('authSubtitle');
  const authSubmitBtn = document.getElementById('authSubmitBtn');
  const toggleAuthModeBtn = document.getElementById('toggleAuthMode');
  const confirmGroup = document.getElementById('confirmGroup');
  const masterPassInput = document.getElementById('masterPass');
  const masterPassConfirmInput = document.getElementById('masterPassConfirm');
  const authError = document.getElementById('authError');
  const importBackupFileInput = document.getElementById('importBackupFile');

  const appContainer = document.getElementById('appContainer');
  const lockStatusBadge = document.getElementById('lockStatusBadge');
  const lockVaultBtn = document.getElementById('lockVaultBtn');
  const newSecretBtn = document.getElementById('newSecretBtn');
  const itemsGrid = document.getElementById('itemsGrid');
  const emptyState = document.getElementById('emptyState');
  const searchInput = document.getElementById('searchInput');
  const sortSelect = document.getElementById('sortSelect');
  const categoryList = document.getElementById('categoryList');

  const genOutput = document.getElementById('genOutput');
  const genBtn = document.getElementById('genBtn');
  const genLen = document.getElementById('genLen');
  const genLenVal = document.getElementById('genLenVal');
  const exportBackupBtn = document.getElementById('exportBackupBtn');
  const wipeVaultBtn = document.getElementById('wipeVaultBtn');

  const itemModal = document.getElementById('itemModal');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const cancelModalBtn = document.getElementById('cancelModalBtn');
  const itemForm = document.getElementById('itemForm');
  const modalTitle = document.getElementById('modalTitle');
  const itemIdInput = document.getElementById('itemId');
  const itemTitleInput = document.getElementById('itemTitle');
  const itemCategoryInput = document.getElementById('itemCategory');
  const itemUsernameInput = document.getElementById('itemUsername');
  const itemSecretInput = document.getElementById('itemSecret');
  const itemTagsInput = document.getElementById('itemTags');
  const itemNotesInput = document.getElementById('itemNotes');
  const modalGenPassBtn = document.getElementById('modalGenPassBtn');

  const detailModal = document.getElementById('detailModal');
  const closeDetailBtn = document.getElementById('closeDetailBtn');
  const detailModalTitle = document.getElementById('detailModalTitle');
  const detailCategoryBadge = document.getElementById('detailCategoryBadge');
  const detailDate = document.getElementById('detailDate');
  const detailUsername = document.getElementById('detailUsername');
  const detailSecret = document.getElementById('detailSecret');
  const detailTagsGroup = document.getElementById('detailTagsGroup');
  const detailTagsList = document.getElementById('detailTagsList');
  const detailNotesGroup = document.getElementById('detailNotesGroup');
  const detailNotesText = document.getElementById('detailNotesText');
  const editItemBtn = document.getElementById('editItemBtn');
  const deleteItemBtn = document.getElementById('deleteItemBtn');
  const toast = document.getElementById('toast');

  // Check if vault already exists in localStorage
  function checkVaultExists() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      isAuthModeLogin = true;
      authTitle.textContent = 'Unlock Vault';
      authSubtitle.textContent = 'Enter your master passphrase to unlock your locally stored secure vault.';
      authSubmitBtn.textContent = 'Unlock Vault';
      confirmGroup.style.display = 'none';
      masterPassConfirmInput.removeAttribute('required');
      toggleAuthModeBtn.textContent = "Don't have a passphrase? Reset & create new vault";
    } else {
      isAuthModeLogin = false;
      authTitle.textContent = 'Initialize Secure Vault';
      authSubtitle.textContent = 'Set a master passphrase to encrypt your credentials and snippets locally using AES-GCM 256-bit cryptography.';
      authSubmitBtn.textContent = 'Create Encrypted Vault';
      confirmGroup.style.display = 'flex';
      masterPassConfirmInput.setAttribute('required', 'true');
      toggleAuthModeBtn.textContent = 'Already have a vault? Unlock existing';
    }
  }

  // Cryptographic Helper Functions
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
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  async function encryptData(key, dataObj) {
    const enc = new TextEncoder();
    const iv = window.crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    const encoded = enc.encode(JSON.stringify(dataObj));
    const ciphertext = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      encoded
    );
    return {
      iv: Array.from(iv),
      ciphertext: Array.from(new Uint8Array(ciphertext))
    };
  }

  async function decryptData(key, ivArray, ciphertextArray) {
    const iv = new Uint8Array(ivArray);
    const ciphertext = new Uint8Array(ciphertextArray);
    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      ciphertext
    );
    const dec = new TextDecoder();
    return JSON.parse(dec.decode(decrypted));
  }

  // Auth Form Submission Handler
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.style.display = 'none';
    const passphrase = masterPassInput.value;

    if (!isAuthModeLogin) {
      const confirmPass = masterPassConfirmInput.value;
      if (passphrase !== confirmPass) {
        showAuthError('Passphrases do not match.');
        return;
      }
      if (passphrase.length < 8) {
        showAuthError('Passphrase must be at least 8 characters long.');
        return;
      }

      try {
        const salt = window.crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
        vaultKey = await deriveKey(passphrase, salt);
        vaultData = [];
        const encryptedPayload = await encryptData(vaultKey, vaultData);

        const storageObject = {
          salt: Array.from(salt),
          iv: encryptedPayload.iv,
          ciphertext: encryptedPayload.ciphertext
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(storageObject));
        unlockVaultSuccess();
      } catch (err) {
        showAuthError('Cryptographic initialization failed: ' + err.message);
      }
    } else {
      // Login Mode
      try {
        const storedRaw = localStorage.getItem(STORAGE_KEY);
        if (!storedRaw) {
          showAuthError('No vault found in local storage.');
          checkVaultExists();
          return;
        }
        const storageObject = JSON.parse(storedRaw);
        const salt = new Uint8Array(storageObject.salt);
        vaultKey = await deriveKey(passphrase, salt);

        vaultData = await decryptData(vaultKey, storageObject.iv, storageObject.ciphertext);
        unlockVaultSuccess();
      } catch (err) {
        showAuthError('Incorrect master passphrase or corrupted vault data.');
      }
    }
  });

  toggleAuthModeBtn.addEventListener('click', () => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && confirmGroup.style.display === 'none') {
      if (confirm('Warning: Switching to create mode will allow resetting your vault if you forgot your passphrase. Existing stored items will be lost if overwritten. Proceed?')) {
        localStorage.removeItem(STORAGE_KEY);
        checkVaultExists();
      }
    } else {
      checkVaultExists();
    }
  });

  function showAuthError(msg) {
    authError.textContent = msg;
    authError.style.display = 'block';
  }

  function unlockVaultSuccess() {
    authOverlay.style.display = 'none';
    appContainer.style.opacity = '1';
    appContainer.style.pointerEvents = 'auto';
    lockStatusBadge.textContent = 'Unlocked';
    lockStatusBadge.className = 'badge unlocked';
    lockVaultBtn.style.display = 'inline-block';
    masterPassInput.value = '';
    masterPassConfirmInput.value = '';
    renderVault();
  }

  // Lock Vault
  lockVaultBtn.addEventListener('click', () => {
    vaultKey = null;
    vaultData = [];
    appContainer.style.opacity = '0.3';
    appContainer.style.pointerEvents = 'none';
    lockStatusBadge.textContent = 'Locked';
    lockStatusBadge.className = 'badge locked';
    lockVaultBtn.style.display = 'none';
    checkVaultExists();
    authOverlay.style.display = 'flex';
  });

  // Save Vault to LocalStorage
  async function persistVault() {
    if (!vaultKey) return;
    try {
      const storedRaw = localStorage.getItem(STORAGE_KEY);
      const storageObject = JSON.parse(storedRaw);
      const salt = new Uint8Array(storageObject.salt);

      const encryptedPayload = await encryptData(vaultKey, vaultData);
      const newStorageObject = {
        salt: Array.from(salt),
        iv: encryptedPayload.iv,
        ciphertext: encryptedPayload.ciphertext
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newStorageObject));
    } catch (err) {
      console.error('Failed to persist encrypted vault:', err);
      alert('Error saving data to local storage.');
    }
  }

  // Password Generator Utility
  function generatePassword(length = 16) {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';
    const array = new Uint32Array(length);
    window.crypto.getRandomValues(array);
    let pass = '';
    for (let i = 0; i < length; i++) {
      pass += chars[array[i] % chars.length];
    }
    return pass;
  }

  genLen.addEventListener('input', (e) => {
    genLenVal.textContent = e.target.value + ' chars';
  });

  genBtn.addEventListener('click', () => {
    genOutput.value = generatePassword(parseInt(genLen.value));
    genOutput.select();
    navigator.clipboard.writeText(genOutput.value);
    showToast('Password generated & copied!');
  });

  modalGenPassBtn.addEventListener('click', () => {
    itemSecretInput.value = generatePassword(20);
    showToast('Strong password generated!');
  });

  // Render Vault Items
  function renderVault() {
    updateCategoryCounts();

    let filtered = vaultData.filter(item => {
      const matchesCat = currentCategory === 'all' || item.category === currentCategory;
      const q = currentSearch.toLowerCase();
      const matchesSearch = !q || 
        item.title.toLowerCase().includes(q) ||
        (item.username && item.username.toLowerCase().includes(q)) ||
        (item.tags && item.tags.some(t => t.toLowerCase().includes(q)));
      return matchesCat && matchesSearch;
    });

    // Sorting
    filtered.sort((a, b) => {
      if (currentSort === 'updated') {
        return new Date(b.updatedAt) - new Date(a.updatedAt);
      } else if (currentSort === 'title') {
        return a.title.localeCompare(b.title);
      } else if (currentSort === 'category') {
        return a.category.localeCompare(b.category);
      }
      return 0;
    });

    itemsGrid.innerHTML = '';
    if (filtered.length === 0) {
      emptyState.style.display = 'flex';
      return;
    }
    emptyState.style.display = 'none';

    filtered.forEach(item => {
      const card = document.createElement('div');
      card.className = 'item-card';
      card.addEventListener('click', () => openDetailModal(item.id));

      const header = document.createElement('div');
      header.className = 'item-card-header';

      const titleEl = document.createElement('h3');
      titleEl.className = 'item-card-title';
      titleEl.textContent = item.title;

      const badge = document.createElement('span');
      badge.className = `badge ${item.category}`;
      badge.textContent = item.category;

      header.appendChild(titleEl);
      header.appendChild(badge);
      card.appendChild(header);

      if (item.username) {
        const userEl = document.createElement('div');
        userEl.className = 'item-card-user';
        userEl.textContent = item.username;
        card.appendChild(userEl);
      } else if (item.category === 'snippet') {
        const snipEl = document.createElement('div');
        snipEl.className = 'item-card-snippet-prev';
        snipEl.textContent = item.secret;
        card.appendChild(snipEl);
      }

      const footer = document.createElement('div');
      footer.className = 'item-card-footer';

      const tagsEl = document.createElement('div');
      tagsEl.className = 'tags-container';
      if (item.tags && item.tags.length > 0) {
        item.tags.slice(0, 3).forEach(tag => {
          const t = document.createElement('span');
          t.className = 'tag';
          t.textContent = '#' + tag.trim();
          tagsEl.appendChild(t);
        });
      }

      const dateEl = document.createElement('span');
      dateEl.textContent = new Date(item.updatedAt).toLocaleDateString();

      footer.appendChild(tagsEl);
      footer.appendChild(dateEl);
      card.appendChild(footer);

      itemsGrid.appendChild(card);
    });
  }

  function updateCategoryCounts() {
    const counts = { all: vaultData.length, credential: 0, apikey: 0, snippet: 0, note: 0 };
    vaultData.forEach(item => {
      if (counts[item.category] !== undefined) {
        counts[item.category]++;
      }
    });

    document.getElementById('countAll').textContent = counts.all;
    document.getElementById('countCredential').textContent = counts.credential;
    document.getElementById('countApikey').textContent = counts.apikey;
    document.getElementById('countSnippet').textContent = counts.snippet;
    document.getElementById('countNote').textContent = counts.note;
  }

  // Category Filter clicks
  categoryList.addEventListener('click', (e) => {
    const li = e.target.closest('li');
    if (!li) return;
    document.querySelectorAll('.category-list li').forEach(el => el.classList.remove('active'));
    li.classList.add('active');
    currentCategory = li.getAttribute('data-cat');
    renderVault();
  });

  searchInput.addEventListener('input', (e) => {
    currentSearch = e.target.value;
    renderVault();
  });

  sortSelect.addEventListener('change', (e) => {
    currentSort = e.target.value;
    renderVault();
  });

  // Modal Open / Close handlers
  newSecretBtn.addEventListener('click', () => openItemModal());
  document.getElementById('emptyCreateBtn').addEventListener('click', () => openItemModal());
  closeModalBtn.addEventListener('click', () => itemModal.style.display = 'none');
  cancelModalBtn.addEventListener('click', () => itemModal.style.display = 'none');

  function openItemModal(itemId = null) {
    itemForm.reset();
    itemIdInput.value = '';
    if (itemId) {
      modalTitle.textContent = 'Edit Secure Item';
      const item = vaultData.find(i => i.id === itemId);
      if (item) {
        itemIdInput.value = item.id;
        itemTitleInput.value = item.title;
        itemCategoryInput.value = item.category;
        itemUsernameInput.value = item.username || '';
        itemSecretInput.value = item.secret;
        itemTagsInput.value = item.tags ? item.tags.join(', ') : '';
        itemNotesInput.value = item.notes || '';
      }
    } else {
      modalTitle.textContent = 'Add New Secure Item';
    }
    itemModal.style.display = 'flex';
  }

  itemForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = itemIdInput.value || 'item_' + Date.now() + Math.random().toString(36).substr(2, 9);
    const title = itemTitleInput.value.trim();
    const category = itemCategoryInput.value;
    const username = itemUsernameInput.value.trim();
    const secret = itemSecretInput.value;
    const tags = itemTagsInput.value ? itemTagsInput.value.split(',').map(t => t.trim()).filter(Boolean) : [];
    const notes = itemNotesInput.value.trim();
    const updatedAt = new Date().toISOString();

    const existingIndex = vaultData.findIndex(i => i.id === id);
    if (existingIndex >= 0) {
      vaultData[existingIndex] = { ...vaultData[existingIndex], title, category, username, secret, tags, notes, updatedAt };
    } else {
      vaultData.push({ id, title, category, username, secret, tags, notes, createdAt: updatedAt, updatedAt });
    }

    await persistVault();
    itemModal.style.display = 'none';
    renderVault();
    showToast('Encrypted item saved securely.');
  });

  // Detail Modal
  function openDetailModal(id) {
    activeItemId = id;
    const item = vaultData.find(i => i.id === id);
    if (!item) return;

    detailModalTitle.textContent = item.title;
    detailCategoryBadge.textContent = item.category;
    detailCategoryBadge.className = `badge ${item.category}`;
    detailDate.textContent = 'Updated: ' + new Date(item.updatedAt).toLocaleString();

    detailUsername.value = item.username || 'N/A';
    detailSecret.value = item.secret;

    detailTagsList.innerHTML = '';
    if (item.tags && item.tags.length > 0) {
      detailTagsGroup.style.display = 'block';
      item.tags.forEach(tag => {
        const t = document.createElement('span');
        t.className = 'tag';
        t.textContent = '#' + tag;
        detailTagsList.appendChild(t);
      });
    } else {
      detailTagsGroup.style.display = 'none';
    }

    if (item.notes) {
      detailNotesGroup.style.display = 'block';
      detailNotesText.textContent = item.notes;
    } else {
      detailNotesGroup.style.display = 'none';
    }

    detailModal.style.display = 'flex';
  }

  closeDetailBtn.addEventListener('click', () => detailModal.style.display = 'none');

  editItemBtn.addEventListener('click', () => {
    detailModal.style.display = 'none';
    openItemModal(activeItemId);
  });

  deleteItemBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to permanently delete this secure item?')) {
      vaultData = vaultData.filter(i => i.id !== activeItemId);
      await persistVault();
      detailModal.style.display = 'none';
      renderVault();
      showToast('Item deleted.');
    }
  });

  // Copy to clipboard actions with auto-clear
  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-clipboard-target');
      const inputEl = document.getElementById(targetId);
      if (!inputEl) return;

      inputEl.select();
      navigator.clipboard.writeText(inputEl.value);
      showToast('Copied to clipboard! Clears in 30s.');

      if (clipboardTimer) clearTimeout(clipboardTimer);
      clipboardTimer = setTimeout(() => {
        navigator.clipboard.writeText('');
      }, 30000);
    });
  });

  // Export backup
  exportBackupBtn.addEventListener('click', () => {
    const storedRaw = localStorage.getItem(STORAGE_KEY);
    if (!storedRaw) return;
    const blob = new Blob([storedRaw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `auravault_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Encrypted backup downloaded.');
  });

  // Import backup
  importBackupFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.salt && parsed.iv && parsed.ciphertext) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
          checkVaultExists();
          alert('Backup imported successfully! Please unlock with your vault master passphrase.');
        } else {
          alert('Invalid backup file format.');
        }
      } catch (err) {
        alert('Failed to parse backup JSON file.');
      }
    };
    reader.readAsText(file);
  });

  // Wipe Vault
  wipeVaultBtn.addEventListener('click', () => {
    if (confirm('WARNING: This will permanently delete all encrypted items and your master passphrase from browser storage. This cannot be undone! Proceed?')) {
      if (prompt('Type "DELETE" to confirm vault destruction:') === 'DELETE') {
        localStorage.removeItem(STORAGE_KEY);
        vaultKey = null;
        vaultData = [];
        location.reload();
      }
    }
  });

  // Toast notification helper
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  // Initialize App state on load
  checkVaultExists();

})();
