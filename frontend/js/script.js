const navbar = document.querySelector("[data-navbar]");
const navToggle = document.querySelector("[data-nav-toggle]");

navToggle.addEventListener("click", () => {
    navbar.classList.toggle("active");
    navToggle.classList.toggle("active");
});

const header = document.querySelector("[data-header]");

window.addEventListener("scroll", () => {
    if (window.scrollY >= 100) {
        header.classList.add("active");
    } else {
        header.classList.remove("active");
    }
});

const favBtns = document.querySelectorAll(".fav-btn");

favBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        btn.classList.toggle("active");
    });
});

function resolveImageSrc(imageValue) {
    if (!imageValue) return '../images/1.0.jpg';
    if (imageValue.startsWith('data:') || imageValue.startsWith('http')) return imageValue;
    return `../images/${imageValue}`;
}

const fallbackProperties = [
    {
        id: '1',
        title: 'Cova Home Realty',
        city: 'Cheraga',
        price: 45157000,
        area: 400,
        bathrooms: 2,
        rooms: 3,
        listing: 'sell',
        images: { main: '1.0.jpg' }
    },
    {
        id: '2',
        title: 'Villa Point du Jour',
        city: 'Oran',
        price: 60000000,
        area: 129,
        bathrooms: 2,
        rooms: 3,
        listing: 'sell',
        images: { main: '2.0.jpg' }
    },
    {
        id: '3',
        title: 'Appartement Ain Benian',
        city: 'Alger',
        price: 45157000,
        area: 300,
        bathrooms: 2,
        rooms: 3,
        listing: 'rent',
        images: { main: '3.0.jpg' }
    }
];

function formatListing(value) {
    const map = { buy: 'Buy', rent: 'Rent', sell: 'Sell', sale: 'Sell', exchange: 'Buy' };
    return map[value] || 'Sell';
}

function normalizeListing(value) {
    if (value === 'sale') return 'sell';
    if (value === 'exchange') return 'buy';
    return value || '';
}

let allHomeProperties = [];

function renderCards(list, properties) {
    list.innerHTML = '';
    if (!properties.length) {
        list.innerHTML = `<p class="body-medium" style="padding: 16px;">No properties found.</p>`;
        return;
    }

    properties.forEach(prop => {
        const mainImg = resolveImageSrc(prop.images && prop.images.main);
        
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-banner">
            <figure class="img-holder" style="width: 585;height:390;">
                <img src="${mainImg}" alt="${prop.title || 'Property'}" class="img-cover" width="585" height="390" onerror="this.onerror=null; this.src='../images/1.0.jpg';">
            </figure>
            <span class="badge label-medium">${formatListing(prop.listing)}</span>
            <button class="icon-btn fav-btn" aria-label="add to favorite">
            <span><i class="far fa-heart" aria-hidden="true"></i></span>
            </button>
            </div> 
            <div class="card-content">
            <span class="title-large">${prop.price ? Number(prop.price).toLocaleString() + ' DZD' : 'Contact us'}</span>
            <h3>
                <a href="propety.html?id=${prop.id}" class="title-small card-title">${prop.title || 'Property ' + prop.id}</a>
            </h3>
            <address class="body-medium card-text">${prop.city || 'Alger'}</address>
            <div class="card-meta-list">
                <div class="meta-item">
                <i class="fas fa-ruler-combined"></i>
                <div class="meta-text label-medium">${prop.area || 0} m²</div>
                </div>
                <div class="meta-item">
                <i class="fas fa-bath"></i>
                <div class="meta-text label-medium">${prop.bathrooms || 1} Bath(s)</div>
                </div>
                <div class="meta-item">
                <i class="fas fa-door-open"></i>
                <div class="meta-text label-medium">${prop.rooms || 1} Rooms</div>
                </div>
            </div>
            </div>
        `;
        list.appendChild(card);
    });

    const dynamicFavBtns = list.querySelectorAll(".fav-btn");
    dynamicFavBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            btn.classList.toggle("active");
        });
    });
}

function applySearchFilters() {
    const list = document.getElementById('home-property-list');
    if (!list) return;

    const searchForm = document.querySelector('.search-bar');
    if (!searchForm) {
        renderCards(list, allHomeProperties);
        return;
    }

    const listingValue = searchForm.querySelector('[name="want-to"]')?.value || 'any';
    const typeValue = searchForm.querySelector('[name="property-type"]')?.value || 'any';
    const locationValue = (searchForm.querySelector('[name="location"]')?.value || '').trim().toLowerCase();

    const filtered = allHomeProperties.filter((prop) => {
        const normalizedListing = normalizeListing(prop.listing);
        const normalizedType = (prop.propertyType || prop.type || '').toLowerCase();
        const normalizedCity = (prop.city || '').toLowerCase();
        const normalizedAddress = (prop.address || '').toLowerCase();
        const normalizedTitle = (prop.title || '').toLowerCase();

        const matchesListing = listingValue === 'any' || normalizedListing === listingValue;
        const matchesType = typeValue === 'any' || normalizedType === typeValue;
        const matchesLocation = !locationValue
            || normalizedCity.includes(locationValue)
            || normalizedAddress.includes(locationValue)
            || normalizedTitle.includes(locationValue);

        return matchesListing && matchesType && matchesLocation;
    });

    renderCards(list, filtered);
}

function bindSearchForm() {
    const searchForm = document.querySelector('.search-bar');
    if (!searchForm) return;

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        applySearchFilters();
    });
}

// Fetch properties for home page slider
async function loadHomeProperties() {
    const list = document.getElementById('home-property-list');
    if (!list) return;

    try {
        const res = await fetch('http://localhost:3000/api/properties');
        const properties = await res.json();
        allHomeProperties = Array.isArray(properties) && properties.length ? properties : fallbackProperties;
        applySearchFilters();

    } catch (err) {
        console.error("Error loading home properties:", err);
        allHomeProperties = fallbackProperties;
        applySearchFilters();
    }
}

// Slider controls
const slideLeftBtn = document.getElementById('slide-left');
const slideRightBtn = document.getElementById('slide-right');
const propertyList = document.getElementById('home-property-list');

if (slideLeftBtn && slideRightBtn && propertyList) {
    slideLeftBtn.addEventListener('click', () => {
        const firstCard = propertyList.querySelector('.card');
        if (!firstCard) return;
        const cardWidth = firstCard.offsetWidth + 16; // width + gap
        propertyList.scrollBy({ left: -cardWidth, behavior: 'smooth' });
    });
    slideRightBtn.addEventListener('click', () => {
        const firstCard = propertyList.querySelector('.card');
        if (!firstCard) return;
        const cardWidth = firstCard.offsetWidth + 16;
        propertyList.scrollBy({ left: cardWidth, behavior: 'smooth' });
    });
}

document.addEventListener('DOMContentLoaded', () => {
    bindSearchForm();
    loadHomeProperties();
});
