/* add-property.js — simple add/edit property form */

const form = document.getElementById('property-form');
const urlParams = new URLSearchParams(window.location.search);
const editId = urlParams.get('id');
let currentProperty = null;

function normalizeListing(value) {
    if (value === 'sale') return 'sell';
    if (value === 'exchange') return 'buy';
    return value || 'sell';
}

function normalizePropertyType(value) {
    return value || 'apartment';
}

function translateErrorDetail(detail) {
    if (!detail || typeof detail !== 'string') return detail;

    let msg = detail;
    msg = msg.replace(/^property\./, '');
    msg = msg.replace(/\.([a-z])/g, (_, c) => ` > ${c.toUpperCase()}`);
    msg = msg.replace(/\bid is required\b/gi, "Identifiant : ce champ est obligatoire.");
    msg = msg.replace(/\bmust be string\b/gi, "valeur invalide : texte attendu.");
    msg = msg.replace(/\bmust be number\b/gi, "valeur invalide : nombre attendu.");
    msg = msg.replace(/\bhas invalid format\b/gi, "format invalide.");
    msg = msg.replace(/\bis required\b/gi, "ce champ est obligatoire.");
    msg = msg.replace(/\bmust be one of:\s*/gi, "valeur non autorisée. Choix possibles : ");
    msg = msg.replace(/\bmust be >\s*/gi, "doit être supérieur à ");
    return msg;
}

const navbar = document.querySelector('[data-navbar]');
const navToggle = document.querySelector('[data-nav-toggle]');
if (navToggle && navbar) {
    navToggle.addEventListener('click', () => {
        navbar.classList.toggle('active');
        navToggle.classList.toggle('active');
    });
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        if (!file) {
            resolve(null);
            return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function buildImages(existingImages = {}) {
    const main = await fileToBase64(document.getElementById('img_main').files[0]);
    const gal1 = await fileToBase64(document.getElementById('img_gal1').files[0]);
    const gal2 = await fileToBase64(document.getElementById('img_gal2').files[0]);
    const gal3 = await fileToBase64(document.getElementById('img_gal3').files[0]);
    const gal4 = await fileToBase64(document.getElementById('img_gal4').files[0]);

    return {
        main: main || existingImages.main || null,
        gal1: gal1 || existingImages.gal1 || null,
        gal2: gal2 || existingImages.gal2 || null,
        gal3: gal3 || existingImages.gal3 || null,
        gal4: gal4 || existingImages.gal4 || null
    };
}

function fillForm(data) {
    document.getElementById('title').value = data.title || '';
    document.getElementById('price').value = data.price || '';
    document.getElementById('propertyType').value = normalizePropertyType(data.propertyType || data.type);
    document.getElementById('listing').value = normalizeListing(data.listing);
    document.getElementById('city').value = data.city || '';
    document.getElementById('address').value = data.address || '';
    document.getElementById('rooms').value = data.rooms || '';
    document.getElementById('bathrooms').value = data.bathrooms || '';
    document.getElementById('area').value = data.area || '';
    document.getElementById('availability').value = data.availability || 'immediate';
    document.getElementById('contact').value = data.contact || '';
    document.getElementById('description').value = data.description || '';

    const proximity = data.proximity || {};
    document.getElementById('prox_mosque').value = proximity.mosque || '';
    document.getElementById('prox_primary').value = proximity.primary || '';
    document.getElementById('prox_secondary').value = proximity.secondary || '';
    document.getElementById('prox_high').value = proximity.high || '';
    document.getElementById('prox_nursery').value = proximity.nursery || '';
    document.getElementById('prox_bus').value = proximity.bus || '';
    document.getElementById('prox_metro').value = proximity.metro || '';
}

if (editId) {
    document.getElementById('form-title').textContent = 'Edit Property';
    document.getElementById('page-label').textContent = 'Edit Property';

    const userId = localStorage.getItem('userId') || '';
    fetch(`http://localhost:3000/api/properties/${editId}?ownerId=${encodeURIComponent(userId)}`)
        .then((res) => {
            if (!res.ok) throw new Error('Not found');
            return res.json();
        })
        .then((data) => {
            currentProperty = data;
            fillForm(data);
        })
        .catch((err) => console.error('Error loading property:', err));
}

form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userId = localStorage.getItem('userId') || '';

    const images = await buildImages(currentProperty?.images || {});
    const propertyData = {
        title: document.getElementById('title').value.trim(),
        price: Number(document.getElementById('price').value),
        propertyType: document.getElementById('propertyType').value,
        listing: document.getElementById('listing').value,
        city: document.getElementById('city').value.trim(),
        address: document.getElementById('address').value.trim(),
        rooms: Number(document.getElementById('rooms').value),
        bathrooms: Number(document.getElementById('bathrooms').value),
        area: Number(document.getElementById('area').value),
        availability: document.getElementById('availability').value,
        contact: document.getElementById('contact').value.trim(),
        description: document.getElementById('description').value.trim(),
        proximity: {
            mosque: document.getElementById('prox_mosque').value.trim(),
            primary: document.getElementById('prox_primary').value.trim(),
            secondary: document.getElementById('prox_secondary').value.trim(),
            high: document.getElementById('prox_high').value.trim(),
            nursery: document.getElementById('prox_nursery').value.trim(),
            bus: document.getElementById('prox_bus').value.trim(),
            metro: document.getElementById('prox_metro').value.trim()
        },
        images
    };

    const method = editId ? 'PUT' : 'POST';
    const url = editId
        ? `http://localhost:3000/api/properties/${editId}`
        : 'http://localhost:3000/api/properties';

    try {
        const res = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'x-user-id': userId
            },
            body: JSON.stringify(propertyData)
        });

        if (!res.ok) {
            const err = await res.json();
            const formattedDetails = Array.isArray(err.details)
                ? err.details.map(translateErrorDetail)
                : [];
            const details = formattedDetails.length ? `\n- ${formattedDetails.join('\n- ')}` : '';
            alert(`${err.error || 'Erreur de validation'}${details}`);
            return;
        }

        alert(editId ? 'Bien mis à jour avec succès.' : 'Bien ajouté avec succès.');
        window.location.href = 'admin.html';
    } catch (error) {
        alert('Erreur de connexion au serveur.');
    }
});
