/* register.js — Logique Inscription */

const form = document.getElementById('register-form');

// Navbar toggle
const navbar   = document.querySelector('[data-navbar]');
const navToggle = document.querySelector('[data-nav-toggle]');
if (navToggle) navToggle.addEventListener('click', () => {
    navbar.classList.toggle('active');
    navToggle.classList.toggle('active');
});

// Soumission du formulaire
form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const name            = document.getElementById('name').value;
    const email           = document.getElementById('email').value;
    const password        = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirm-password').value;

    // 1. Vérifier si les mots de passe correspondent
    if (password !== confirmPassword) {
        alert('Error: Passwords do not match.');
        return;
    }

    try {
        const res  = await fetch('http://localhost:3000/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password }) // On n'envoie pas le confirmPassword au backend
        });
        const data = await res.json();
        
        if (!res.ok) { 
            alert(data.error); 
            return; 
        }
        
        alert('Account successfully created! Please log in.');
        window.location.href = 'login.html';
    } catch {
        alert('Error connecting to the server.');
    }
});
