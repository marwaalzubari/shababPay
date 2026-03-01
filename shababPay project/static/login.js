// If already logged in, redirect to dashboard
if (localStorage.getItem('shababPay_loggedIn') === 'true') {
    window.location.replace('dashboard.html');
}

// Auth helper - set logged in state
function setLoggedIn(email, name) {
    localStorage.setItem('shababPay_loggedIn', 'true');
    localStorage.setItem('shababPay_userEmail', email || '');
    localStorage.setItem('shababPay_userName', name || '');
}

// Login / Signup toggle
document.addEventListener('DOMContentLoaded', function() {
    const loginCard = document.getElementById('loginCard');
    const signupCard = document.getElementById('signupCard');
    const showSignupBtn = document.getElementById('showSignup');
    const showLoginBtn = document.getElementById('showLogin');

    if (showSignupBtn) {
        showSignupBtn.addEventListener('click', function(e) {
            e.preventDefault();
            loginCard.style.display = 'none';
            signupCard.style.display = 'block';
        });
    }

    if (showLoginBtn) {
        showLoginBtn.addEventListener('click', function(e) {
            e.preventDefault();
            signupCard.style.display = 'none';
            loginCard.style.display = 'block';
        });
    }

    // Login form
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('email').value;
            setLoggedIn(email, null);
            window.location.href = 'dashboard.html';
        });
    }

    // Signup form
    const signupForm = document.getElementById('signupForm');
    if (signupForm) {
        signupForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const email = document.getElementById('signup-email').value;
            const name = document.getElementById('signup-name').value;
            setLoggedIn(email, name);
            window.location.href = 'dashboard.html';
        });
    }
});
