// Auth check - redirect to login if not signed in
(function() {
    const isLoggedIn = localStorage.getItem('shababPay_loggedIn') === 'true';
    const path = window.location.pathname || '';
    const isLoginPage = path.includes('login');
    const isDashboard = path.includes('dashboard');
    
    if (!isLoggedIn && !isLoginPage && isDashboard) {
        window.location.replace('login.html');
        return;
    }
})();
