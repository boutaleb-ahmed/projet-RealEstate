/* admin.js — Logique Admin Dashboard */

// Navbar toggle
const navbar = document.querySelector('[data-navbar]');
const navToggle = document.querySelector('[data-nav-toggle]');
if (navToggle) navToggle.addEventListener('click', () => {
    navbar.classList.toggle('active');
    navToggle.classList.toggle('active');
});

function resolveImageSrc(imageValue) {
    if (!imageValue) return '../images/1.0.jpg';
    if (imageValue.startsWith('data:') || imageValue.startsWith('http')) return imageValue;
    return `../images/${imageValue}`;
}

function formatListing(value) {
    const map = { buy: 'Buy', rent: 'Rent', sell: 'Sell', sale: 'Sell', exchange: 'Buy' };
    return map[value] || 'Sell';
}

// Load properties from Backend
async function loadProperties() {
    const tbody = document.getElementById('properties-tbody');
    if (!tbody) return;
    const userId = localStorage.getItem('userId');
    if (!userId) {
        tbody.innerHTML = '';
        return;
    }

    try {
        const res = await fetch(`http://localhost:3000/api/properties?ownerId=${encodeURIComponent(userId)}`);
        const properties = await res.json();
        
        tbody.innerHTML = ''; // Clear existing static rows
        
        properties.forEach(prop => {
            const mainImg = resolveImageSrc(prop.images && prop.images.main);
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><img src="${mainImg}" alt="" class="td-img" onerror="this.onerror=null; this.src='../images/1.0.jpg';"></td>
                <td>${prop.title || 'Property ' + prop.id}</td>
                <td>${prop.city || 'N/A'}</td>
                <td>${(prop.propertyType || prop.type) ? (prop.propertyType || prop.type).charAt(0).toUpperCase() + (prop.propertyType || prop.type).slice(1) : 'Apartment'}</td>
                <td>${prop.price ? prop.price.toLocaleString() + ' DZD' : 'N/A'}</td>
                <td><span class="td-badge">${formatListing(prop.listing)}</span></td>
                <td>
                    <div class="td-actions">
                        <a href="add-property.html?id=${prop.id}" class="btn-edit">
                            <i class="fa-solid fa-pen"></i> Edit
                        </a>
                        <button class="btn-delete" onclick="deleteProperty('${prop.id}')">
                            <i class="fa-solid fa-trash"></i> Delete
                        </button>
                    </div>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (err) {
        console.error("Error loading properties:", err);
    }
}

// Load properties when page loads
document.addEventListener('DOMContentLoaded', loadProperties);

// Delete a property
async function deleteProperty(id) {
    if (confirm("Are you sure you want to delete this property?")) {
        const userId = localStorage.getItem('userId');
        try {
            const res = await fetch(`http://localhost:3000/api/properties/${id}`, {
                method: 'DELETE',
                headers: { 'x-user-id': userId || '' }
            });
            if (res.ok) {
                loadProperties(); // Reload table
            } else {
                alert("Error deleting property.");
            }
        } catch (err) {
            alert("Error connecting to server.");
        }
    }
}
