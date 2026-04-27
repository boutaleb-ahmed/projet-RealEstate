// auth.js - Gère l'affichage dynamique de la navbar

document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    const role = localStorage.getItem('role');
    const navAdmin = document.getElementById('nav-admin');
    const navAuth = document.getElementById('nav-auth');
    const isAdminPage = window.location.pathname.endsWith('/admin.html') || window.location.pathname.endsWith('/add-property.html');

    if (token) {
        // Utilisateur connecté
        if (navAdmin) navAdmin.style.display = role === 'admin' ? 'block' : 'none';

        if (isAdminPage && role !== 'admin') {
            alert('Access denied. Admin account required.');
            window.location.href = 'index.html';
            return;
        }

        if (navAuth) {
            navAuth.innerHTML = '<a href="#" id="logout-btn" class="btn-link label-medium">Logout</a>';
            document.getElementById('logout-btn').addEventListener('click', (e) => {
                e.preventDefault();
                localStorage.removeItem('token');
                localStorage.removeItem('role');
                localStorage.removeItem('name');
                localStorage.removeItem('userId');
                localStorage.removeItem('email');
                window.location.href = 'index.html'; // Retour à l'accueil
            });
        }
    } else {
        // Utilisateur non connecté
        if (navAdmin) navAdmin.style.display = 'none'; // Cacher Administration
        if (isAdminPage) {
            alert('Please login first.');
            window.location.href = 'login.html';
            return;
        }
        if (navAuth) {
            navAuth.innerHTML = '<a href="login.html" class="btn-link label-medium">Login</a>';
        }
    }
});
