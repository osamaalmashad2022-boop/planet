document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const errorMessage = document.getElementById('error-message');
    const loginBtn = loginForm.querySelector('.login-btn');

    // Add input animations
    const inputs = [usernameInput, passwordInput];
    inputs.forEach(input => {
        // Check if there's a value on load
        if (input.value.trim() !== '') {
            input.classList.add('has-value');
        }
        
        input.addEventListener('input', () => {
            if (input.value.trim() !== '') {
                input.classList.add('has-value');
            } else {
                input.classList.remove('has-value');
            }
            errorMessage.classList.add('hidden');
        });
    });

    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const username = usernameInput.value.trim();
        const password = passwordInput.value.trim();

        if (!username || !password) {
            showError('يرجى إدخال اسم المستخدم وكلمة المرور');
            return;
        }

        // Show loading state
        loginBtn.classList.add('loading');
        loginBtn.disabled = true;

        // Simulate network delay for animation
        await new Promise(resolve => setTimeout(resolve, 800));

        if (username.toLowerCase() === 'amira' && password === '123') {
            // Success - store user data
            localStorage.setItem('solarSystemUser', JSON.stringify({
                name: username,
                isLoggedIn: true,
                loginTime: new Date().toISOString()
            }));

            // Redirect to main page
            window.location.href = 'index.html';
        } else {
            // Failure
            loginBtn.classList.remove('loading');
            loginBtn.disabled = false;
            showError('اسم المستخدم أو كلمة المرور غير صحيحة');
            
            // Shake animation on card
            const card = document.querySelector('.glass-card');
            card.style.animation = 'none';
            card.offsetHeight;
            card.style.animation = 'cardShake 0.5s ease-in-out';
        }
    });

    function showError(message) {
        errorMessage.textContent = message;
        errorMessage.classList.remove('hidden');
        errorMessage.style.animation = 'none';
        errorMessage.offsetHeight;
        errorMessage.style.animation = 'shake 0.6s ease-in-out';
    }

    // Add keyboard support (Enter to submit)
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !loginBtn.disabled) {
            loginForm.dispatchEvent(new Event('submit'));
        }
    });

    // Focus first input on load
    setTimeout(() => usernameInput.focus(), 1000);
});

// Add shake animation keyframes dynamically
const style = document.createElement('style');
style.textContent = `
    @keyframes cardShake {
        0%, 100% { transform: translateX(0); }
        20%, 60% { transform: translateX(-8px); }
        40%, 80% { transform: translateX(8px); }
    }
`;
document.head.appendChild(style);