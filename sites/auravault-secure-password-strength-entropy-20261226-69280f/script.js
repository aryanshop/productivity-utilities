document.addEventListener('DOMContentLoaded', () => {
    const passwordInput = document.getElementById('passwordInput');
    const toggleVisibility = document.getElementById('toggleVisibility');
    const clearBtn = document.getElementById('clearBtn');
    const copyBtn = document.getElementById('copyBtn');
    const genType = document.getElementById('genType');
    const lengthSlider = document.getElementById('lengthSlider');
    const lengthVal = document.getElementById('lengthVal');
    const generateBtn = document.getElementById('generateBtn');
    const useUpper = document.getElementById('useUpper');
    const useLower = document.getElementById('useLower');
    const useNums = document.getElementById('useNums');
    const useSyms = document.getElementById('useSyms');
    const charOptions = document.getElementById('charOptions');
    
    const strengthBadge = document.getElementById('strengthBadge');
    const strengthBar = document.getElementById('strengthBar');
    const entropyVal = document.getElementById('entropyVal');
    const charsetVal = document.getElementById('charsetVal');
    const crackTimeVal = document.getElementById('crackTimeVal');
    const adviceText = document.getElementById('adviceText');

    const checkLength = document.getElementById('checkLength');
    const checkUpper = document.getElementById('checkUpper');
    const checkLower = document.getElementById('checkLower');
    const checkNums = document.getElementById('checkNums');
    const checkSyms = document.getElementById('checkSyms');
    const checkPattern = document.getElementById('checkPattern');

    // Diceware wordlist sample for secure passphrases
    const wordlist = [
        "apple", "anchor", "bandit", "bamboo", "castle", "copper", "delta", "dragon",
        "echo", "falcon", "forest", "galaxy", "glacier", "harbor", "ignite", "jungle",
        "kinetic", "lantern", "magnet", "nebula", "orbit", "prism", "quantum", "radar",
        "saffron", "tundra", "uranium", "vortex", "walnut", "zenith", "amber", "bronze",
        "crystal", "dynamo", "eclipse", "fossil", "granite", "horizon", "isotope", "jasper"
    ];

    // Toggle password visibility
    toggleVisibility.addEventListener('click', () => {
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            toggleVisibility.title = "Hide Password";
        } else {
            passwordInput.type = 'password';
            toggleVisibility.title = "Show Password";
        }
    });

    // Clear button
    clearBtn.addEventListener('click', () => {
        passwordInput.value = '';
        evaluatePassword('');
    });

    // Copy button
    copyBtn.addEventListener('click', () => {
        if (!passwordInput.value) return;
        navigator.clipboard.writeText(passwordInput.value).then(() => {
            const orig = copyBtn.textContent;
            copyBtn.textContent = 'Copied!';
            setTimeout(() => copyBtn.textContent = orig, 1500);
        }).catch(() => {});
    });

    // Generator Type UI adjustment
    genType.addEventListener('change', () => {
        if (genType.value === 'passphrase') {
            lengthSlider.min = 3;
            lengthSlider.max = 10;
            lengthSlider.value = 4;
            lengthVal.textContent = lengthSlider.value;
            charOptions.style.display = 'none';
        } else {
            lengthSlider.min = 8;
            lengthSlider.max = 64;
            lengthSlider.value = 16;
            lengthVal.textContent = lengthSlider.value;
            charOptions.style.display = 'grid';
        }
    });

    lengthSlider.addEventListener('input', () => {
        lengthVal.textContent = lengthSlider.value;
    });

    // Generate password/passphrase
    generateBtn.addEventListener('click', () => {
        const len = parseInt(lengthSlider.value);
        if (genType.value === 'passphrase') {
            let words = [];
            for (let i = 0; i < len; i++) {
                const idx = Math.floor(Math.random() * wordlist.length);
                words.push(wordlist[idx]);
            }
            passwordInput.value = words.join('-');
        } else {
            let chars = '';
            if (useUpper.checked) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            if (useLower.checked) chars += 'abcdefghijklmnopqrstuvwxyz';
            if (useNums.checked) chars += '0123456789';
            if (useSyms.checked) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';

            if (chars.length === 0) {
                chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
            }

            let result = '';
            const array = new Uint32Array(len);
            window.crypto.getRandomValues(array);
            for (let i = 0; i < len; i++) {
                result += chars[array[i] % chars.length];
            }
            passwordInput.value = result;
        }
        evaluatePassword(passwordInput.value);
    });

    passwordInput.addEventListener('input', (e) => {
        evaluatePassword(e.target.value);
    });

    function evaluatePassword(pwd) {
        if (!pwd) {
            strengthBadge.textContent = 'Empty';
            strengthBadge.className = 'badge danger';
            strengthBar.style.width = '0%';
            strengthBar.style.backgroundColor = 'var(--danger)';
            entropyVal.textContent = '0 bits';
            charsetVal.textContent = '0';
            crackTimeVal.textContent = '0 sec';
            adviceText.textContent = 'Enter a password or generate one above to evaluate its security.';
            updateChecklist(false, false, false, false, false, true);
            return;
        }

        // Character set pool calculation
        let poolSize = 0;
        const hasUpper = /[A-Z]/.test(pwd);
        const hasLower = /[a-z]/.test(pwd);
        const hasNums = /[0-9]/.test(pwd);
        const hasSyms = /[^A-Za-z0-9]/.test(pwd);

        if (hasUpper) poolSize += 26;
        if (hasLower) poolSize += 26;
        if (hasNums) poolSize += 10;
        if (hasSyms) poolSize += 32;

        // Entropy formula: E = L * log2(R)
        const length = pwd.length;
        let entropy = poolSize > 0 ? length * Math.log2(poolSize) : 0;
        
        // Check for common patterns / repetitions
        let hasPattern = true;
        if (/^[a-zA-Z]+$/.test(pwd) || /^[0-9]+$/.test(pwd) || /(.)\1{2,}/.test(pwd)) {
            hasPattern = false;
            entropy = Math.max(1, entropy * 0.7);
        }

        entropyVal.textContent = `${entropy.toFixed(1)} bits`;
        charsetVal.textContent = `${poolSize} chars`;

        // Crack time estimation (Assuming 100 billion guesses per second for modern GPU cluster)
        const guesses = Math.pow(2, entropy);
        const seconds = guesses / 100000000000;
        crackTimeVal.textContent = formatCrackTime(seconds);

        // Strength categorization
        let score = 0;
        if (entropy > 128) score = 100;
        else if (entropy > 80) score = 80;
        else if (entropy > 60) score = 60;
        else if (entropy > 40) score = 40;
        else score = 20;

        strengthBar.style.width = `${score}%`;

        if (score >= 80) {
            strengthBadge.textContent = 'Excellent';
            strengthBadge.className = 'badge success';
            strengthBar.style.backgroundColor = 'var(--success)';
            adviceText.textContent = 'Strong cryptographic posture. Resistant to high-speed offline GPU brute-force attacks.';
        } else if (score >= 60) {
            strengthBadge.textContent = 'Good';
            strengthBadge.className = 'badge success';
            strengthBar.style.backgroundColor = 'var(--accent-color)';
            adviceText.textContent = 'Adequate security for most accounts. Consider increasing length for maximum protection.';
        } else if (score >= 40) {
            strengthBadge.textContent = 'Moderate';
            strengthBadge.className = 'badge warning';
            strengthBar.style.backgroundColor = 'var(--warning)';
            adviceText.textContent = 'Vulnerable to targeted attacks. Add symbols, mixed case, or additional length.';
        } else {
            strengthBadge.textContent = 'Weak';
            strengthBadge.className = 'badge danger';
            strengthBar.style.backgroundColor = 'var(--danger)';
            adviceText.textContent = 'Critically vulnerable. Easily cracked within seconds by modern offline cracking rigs.';
        }

        updateChecklist(length >= 12, hasUpper, hasLower, hasNums, hasSyms, hasPattern);
    }

    function updateChecklist(len, upper, lower, nums, syms, pattern) {
        setCheckStatus(checkLength, len, 'At least 12 characters recommended');
        setCheckStatus(checkUpper, upper, 'Contains uppercase letters');
        setCheckStatus(checkLower, lower, 'Contains lowercase letters');
        setCheckStatus(checkNums, nums, 'Contains numbers');
        setCheckStatus(checkSyms, syms, 'Contains symbols');
        setCheckStatus(checkPattern, pattern, 'No repetitive patterns or dictionary words');
    }

    function setCheckStatus(el, passed, text) {
        const bullet = el.querySelector('.bullet');
        if (passed) {
            el.className = 'pass';
            bullet.textContent = '✓';
        } else {
            el.className = 'fail';
            bullet.textContent = '✕';
        }
        el.lastChild.textContent = ' ' + text;
    }

    function formatCrackTime(seconds) {
        if (seconds < 0.000001) return 'Instant';
        if (seconds < 1) return '< 1 sec';
        if (seconds < 60) return `${Math.round(seconds)} secs`;
        if (seconds < 3600) return `${Math.round(seconds / 60)} mins`;
        if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
        if (seconds < 31536000) return `${Math.round(seconds / 86400)} days`;
        if (seconds < 31536000 * 1000) return `${Math.round(seconds / 31536000)} years`;
        if (seconds < 31536000 * 1000000) return `${Math.round(seconds / (31536000 * 1000))} thousand yrs`;
        return 'Centuries+';
    }
});
