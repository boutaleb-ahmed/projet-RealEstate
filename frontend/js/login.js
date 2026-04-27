/* login.js — Logique connexion */

const form = document.getElementById('login-form');

// Navbar toggle
const navbar   = document.querySelector('[data-navbar]');
const navToggle = document.querySelector('[data-nav-toggle]');
if (navToggle) navToggle.addEventListener('click', () => {
    navbar.classList.toggle('active');
    navToggle.classList.toggle('active');
});

// Soumission du formulaire → sera connecté à POST /api/auth/login
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const email    = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
        const res  = await fetch('http://localhost:3000/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        
        if (!res.ok) { 
            alert(data.error || 'Incorrect email or password.'); 
            return; 
        }
        
        localStorage.setItem('token', data.token);
        localStorage.setItem('role', data.role);
        localStorage.setItem('name', data.name);
        localStorage.setItem('userId', data.id);
        localStorage.setItem('email', data.email);
        window.location.href = data.role === 'admin' ? 'admin.html' : 'index.html';
    } catch {
        alert('Error connecting to the server.');
    }
});
