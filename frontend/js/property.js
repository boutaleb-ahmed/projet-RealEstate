/* property.js — load property details from backend */

const mainImg = document.getElementById('gallery-main-img');
const thumbBtns = document.querySelectorAll('.thumb-btn');
const navbar = document.querySelector('[data-navbar]');
const navToggle = document.querySelector('[data-nav-toggle]');
const header = document.querySelector('[data-header]');
const urlParams = new URLSearchParams(window.location.search);
const propId = urlParams.get('id') || '1';
let currentIndex = 0;

function resolveImageSrc(imageValue, fallback = '../images/1.0.jpg') {
    if (!imageValue) return fallback;
    if (imageValue.startsWith('data:') || imageValue.startsWith('http')) return imageValue;
    return `../images/${imageValue}`;
}

function switchPhoto(btn, src) {
    if (!mainImg) return;
    mainImg.src = src;
    thumbBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    thumbBtns.forEach((b, i) => {
        if (b === btn) currentIndex = i;
    });
}

function nextPhoto() {
    if (!thumbBtns.length) return;
    currentIndex = (currentIndex + 1) % thumbBtns.length;
    const btn = thumbBtns[currentIndex];
    switchPhoto(btn, btn.querySelector('img').src);
}

function prevPhoto() {
    if (!thumbBtns.length) return;
    currentIndex = (currentIndex - 1 + thumbBtns.length) % thumbBtns.length;
    const btn = thumbBtns[currentIndex];
    switchPhoto(btn, btn.querySelector('img').src);
}

window.switchPhoto = switchPhoto;
window.nextPhoto = nextPhoto;
window.prevPhoto = prevPhoto;

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function formatType(value) {
    if (!value) return '-';
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatListing(value) {
    const map = {
        buy: 'Buy',
        rent: 'Rent',
        sell: 'Sell',
        sale: 'Sell',
        exchange: 'Buy'
    };
    return map[value] || '-';
}

function setProximityLine(id, value, label) {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = `${value || '-'} from a <strong>${label}</strong>`;
}

function fillGallery(images = {}) {
    const gallery = [
        resolveImageSrc(images.gal1, '../images/1.1.jpg'),
        resolveImageSrc(images.gal2, '../images/1.2.jpg'),
        resolveImageSrc(images.gal3, '../images/1.3.jpg'),
        resolveImageSrc(images.gal4, '../images/1.4.jpg')
    ];

    if (mainImg) {
        mainImg.src = resolveImageSrc(images.main, gallery[0]);
        mainImg.alt = 'Main property photo';
    }

    thumbBtns.forEach((btn, i) => {
        const img = btn.querySelector('img');
        if (!img) return;
        img.src = gallery[i];
        img.alt = `Photo ${i + 1}`;
        btn.classList.toggle('active', i === 0);
        btn.setAttribute('onclick', `switchPhoto(this, '${gallery[i]}')`);
    });
    currentIndex = 0;
}

async function loadProperty() {
    try {
        const res = await fetch(`http://localhost:3000/api/properties/${propId}`);
        if (!res.ok) throw new Error('Property not found');
        const data = await res.json();

        setText('prop-title', data.title || 'Property');
        setText('prop-address', data.address || data.city || 'N/A');
        setText('prop-price', data.price ? `${Number(data.price).toLocaleString()} DZD` : 'Contact us');
        setText('prop-listing', formatListing(data.listing));
        setText('prop-desc', data.description || 'No description');
        setText('detail-type', formatType(data.propertyType || data.type));
        setText('detail-listed', formatListing(data.listing));
        setText('detail-avail', data.availability || '-');
        setText('detail-rooms', data.rooms || '-');
        setText('detail-bath', data.bathrooms || '-');
        setText('detail-area', data.area ? `${data.area} m²` : '-');
        setText('detail-contact', data.contact || '-');

        const proximity = data.proximity || {};
        setProximityLine('prox-mosque', proximity.mosque, 'Mosque');
        setProximityLine('prox-primary', proximity.primary, 'Primary School');
        setProximityLine('prox-secondary', proximity.secondary, 'Secondary School');
        setProximityLine('prox-high', proximity.high, 'High School');
        setProximityLine('prox-nursery', proximity.nursery, 'Nursery');
        setProximityLine('prox-bus', proximity.bus, 'Bus Stop');
        const metroEl = document.getElementById('prox-metro');
        if (metroEl) metroEl.innerHTML = `${proximity.metro || '-'} to the nearest <strong>Metro Station</strong>`;

        fillGallery(data.images || {});
    } catch (err) {
        console.error('Error loading property:', err);
    }
}

if (navToggle && navbar) {
    navToggle.addEventListener('click', () => {
        navbar.classList.toggle('active');
        navToggle.classList.toggle('active');
    });
}

if (header) {
    window.addEventListener('scroll', () => {
        header.classList.toggle('active', window.scrollY >= 100);
    });
}

loadProperty();
