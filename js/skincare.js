const SKIN_PRODUCTS = PRODUCTS.filter(function (product) {
    return product.line === "skin";
});

const productsContainer = document.getElementById("skinGrid");
const detailsOverlay = document.getElementById("detailsOverlay");

let selectedBrands = [];
let selectedCategories = [];
let selectedSkinTypes = [];

let searchText = "";
let sortType = "default";
let openedProductId = null;

// Open and close the catalog
function openCatalog() {
    document.getElementById("careChoice").style.display = "none";
    document.getElementById("page-skin").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

document.getElementById("openSkin").addEventListener("click", openCatalog);

document.getElementById("backToCare").addEventListener("click", function () {

    document.getElementById("page-skin").style.display = "none";

    document.getElementById("careChoice").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});

// Filters
function createFilters() {

    let brands = [];
    let categories = [];
    let skinTypes = [];

    SKIN_PRODUCTS.forEach(function (product) {

        if (!brands.includes(product.brand)) {
            brands.push(product.brand);
        }

        if (!categories.includes(product.category)) {
            categories.push(product.category);
        }

        typeTokens(product.skinType).forEach(function (token) {
            if (!skinTypes.includes(token)) {
                skinTypes.push(token);
            }
        });

    });

    categories.sort();
    skinTypes.sort();

    document.getElementById("brandFilters").innerHTML = brands.map(function (brand) {
        return `
            <label class="filter-option">
                <input type="checkbox" value="${esc(brand)}" class="brand-filter">
                ${esc(brand)}
            </label>
        `;
    }).join("");

    document.getElementById("categoryFilters").innerHTML = categories.map(function (category) {
        return `
            <label class="filter-option">
                <input type="checkbox" value="${esc(category)}" class="category-filter">
                ${esc(category)}
            </label>
        `;
    }).join("");

    document.getElementById("skinTypeFilters").innerHTML = skinTypes.map(function (skinType) {
        return `
            <label class="filter-option">
                <input type="checkbox" value="${esc(skinType)}" class="skin-filter">
                ${esc(skinType.charAt(0).toUpperCase() + skinType.slice(1))}
            </label>
        `;
    }).join("");

}

createFilters();

// Show the products
function displayProducts() {

    let filteredProducts = SKIN_PRODUCTS.filter(function (product) {

        let brandMatch =
            selectedBrands.length === 0 ||
            selectedBrands.includes(product.brand);

        let categoryMatch =
            selectedCategories.length === 0 ||
            selectedCategories.includes(product.category);

        let skinMatch =
            selectedSkinTypes.length === 0 ||
            typeTokens(product.skinType).some(function (token) {
                return selectedSkinTypes.includes(token);
            });

        let searchMatch = searchOf(product).includes(searchText.toLowerCase());

        return brandMatch && categoryMatch && skinMatch && searchMatch;

    });

    document.getElementById("productsCount").textContent =
        "Showing " + filteredProducts.length +
        " of " + SKIN_PRODUCTS.length + " products";

    let sortedProducts = [...filteredProducts];

    if (sortType === "az") {

        sortedProducts.sort(function (a, b) {
            return a.name.localeCompare(b.name);
        });

    } else if (sortType === "low") {

        sortedProducts.sort(function (a, b) {
            return a.price - b.price;
        });

    } else if (sortType === "high") {

        sortedProducts.sort(function (a, b) {
            return b.price - a.price;
        });

    }

    if (sortedProducts.length === 0) {
        productsContainer.innerHTML = "<p class=\"no-products\">No products found.</p>";
        return;
    }

    productsContainer.innerHTML = sortedProducts.map(function (product) {

        return `
            <div class="product-card" data-id="${product.id}">

                <div class="product-image">
                    <img class="product-main-img"
                         src="${product.img}"
                         alt="${esc(product.name)}"
                         loading="lazy">

                    <button class="favorite-btn${isFav(product.id) ? " on" : ""}" type="button"
                            data-fav="${product.id}" aria-label="Add to favorites">
                        <i class="fa-regular fa-heart"></i>
                    </button>
                </div>

                <div class="product-info">
                    <h3>${esc(product.brand)}</h3>
                    <h4>${esc(product.name)}</h4>

                    <p class="product-description">${esc(product.description)}</p>
                    <p class="product-category">Category: ${esc(product.category)}</p>
                    <p class="product-skin">Skin Type: ${esc(product.skinType)}</p>
                    <p class="product-ingredients">Ingredients: ${esc(product.ingredients)}</p>

                    <div class="product-bottom">
                        <p class="product-price">${money(product.price)}</p>

                        <button class="cart-btn" type="button" data-add="${product.id}">
                            <i class="fa-solid fa-cart-shopping"></i>
                            Add to Cart
                        </button>
                    </div>
                </div>

            </div>
        `;

    }).join("");

}

// Product details popup
function showDetails(id) {

    const product = byId(id);

    if (!product) return;

    openedProductId = id;

    document.getElementById("detailsImg").src = product.img;
    document.getElementById("detailsImg").alt = product.name;

    document.getElementById("detailsContent").innerHTML = `

        <h3>${esc(product.brand)}</h3>

        <h2>${esc(product.name)}</h2>

        <p>${esc(product.description)}</p>

        <p><strong>Category:</strong> ${esc(product.category)}</p>

        <p><strong>Skin Type:</strong> ${esc(product.skinType)}</p>

        <p><strong>Ingredients:</strong> ${esc(product.ingredients)}</p>

        <p class="details-price">${money(product.price)}</p>

        <button class="details-cart-btn" type="button" data-add="${product.id}">
            <i class="fa-solid fa-cart-shopping"></i>
            Add to Cart
        </button>

    `;

    detailsOverlay.style.display = "flex";

}

function hideDetails() {
    detailsOverlay.style.display = "none";
    openedProductId = null;
}

productsContainer.addEventListener("click", function (event) {

    const clickedImage = event.target.closest(".product-main-img");

    if (!clickedImage) return;

    showDetails(Number(clickedImage.closest(".product-card").dataset.id));

});

document.getElementById("closeDetails").addEventListener("click", hideDetails);

// Close when clicking outside the card
detailsOverlay.addEventListener("click", function (event) {

    if (event.target === this) {
        hideDetails();
    }

});

document.addEventListener("keydown", function (event) {

    if (event.key === "Escape" && openedProductId !== null) {
        hideDetails();
    }

});

// Brand Filter
document.getElementById("brandFilters").addEventListener("change", function () {

    selectedBrands = [];

    document.querySelectorAll(".brand-filter:checked").forEach(function (input) {
        selectedBrands.push(input.value);
    });

    displayProducts();

});

// Category Filter
document.getElementById("categoryFilters").addEventListener("change", function () {

    selectedCategories = [];

    document.querySelectorAll(".category-filter:checked").forEach(function (input) {
        selectedCategories.push(input.value);
    });

    displayProducts();

});

// Skin Type Filter
document.getElementById("skinTypeFilters").addEventListener("change", function () {

    selectedSkinTypes = [];

    document.querySelectorAll(".skin-filter:checked").forEach(function (input) {
        selectedSkinTypes.push(input.value);
    });

    displayProducts();

});

// Search
document.getElementById("searchInput").addEventListener("input", function () {

    searchText = this.value.trim();

    displayProducts();

});

// Clear All Filters
document.getElementById("clearFilters").addEventListener("click", function () {

    selectedBrands = [];
    selectedCategories = [];
    selectedSkinTypes = [];

    searchText = "";

    document.getElementById("searchInput").value = "";

    document.querySelectorAll(".filter-sidebar input[type='checkbox']").forEach(function (input) {
        input.checked = false;
    });

    displayProducts();

});

// Sort
const sortSelect = document.getElementById("sortSelect");

sortSelect.addEventListener("change", function () {
    sortType = sortSelect.value;
    displayProducts();
});

// Mobile filter toggle
document.getElementById("filterToggle").addEventListener("click", function () {
    document.getElementById("filterSidebar").classList.toggle("open");
});

// Prices follow the USD / EGP switch in the top bar
document.addEventListener("currencychange", function () {
    displayProducts();

    if (openedProductId !== null) {
        showDetails(openedProductId);
    }
});

// A search from the navbar (skincare.html?q=...) opens the catalog directly
const urlSearch = new URLSearchParams(location.search).get("q");

if (urlSearch) {
    searchText = urlSearch.trim();
    document.getElementById("searchInput").value = searchText;
    openCatalog();
}

displayProducts();
