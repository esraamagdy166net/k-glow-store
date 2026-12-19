const HAIR_PRODUCTS = PRODUCTS.filter(function (product) {
    return product.line === "hair";
});

const productsContainer = document.getElementById("hairGrid");
const detailsOverlay = document.getElementById("hairDetailsOverlay");

let selectedBrands = [];
let selectedCategories = [];
let selectedHairTypes = [];

let searchText = "";
let sortType = "default";
let openedProductId = null;

// Open and close the catalog
function openCatalog() {
    document.getElementById("hairCareChoice").style.display = "none";
    document.getElementById("page-hair").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

document.getElementById("openHair").addEventListener("click", openCatalog);

document.getElementById("backToHairCare").addEventListener("click", function () {

    document.getElementById("page-hair").style.display = "none";

    document.getElementById("hairCareChoice").style.display = "block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

});

// Filters
function createFilters() {

    let brands = [];
    let categories = [];
    let hairTypes = [];

    HAIR_PRODUCTS.forEach(function (product) {

        if (!brands.includes(product.brand)) {
            brands.push(product.brand);
        }

        if (!categories.includes(product.category)) {
            categories.push(product.category);
        }

        typeTokens(product.hairType).forEach(function (token) {
            if (!hairTypes.includes(token)) {
                hairTypes.push(token);
            }
        });

    });

    categories.sort();
    hairTypes.sort();

    document.getElementById("hairBrandFilters").innerHTML = brands.map(function (brand) {
        return `
            <label class="hair-filter-option">
                <input type="checkbox" value="${esc(brand)}" class="hair-brand-filter">
                ${esc(brand)}
            </label>
        `;
    }).join("");

    document.getElementById("hairCategoryFilters").innerHTML = categories.map(function (category) {
        return `
            <label class="hair-filter-option">
                <input type="checkbox" value="${esc(category)}" class="hair-category-filter">
                ${esc(category)}
            </label>
        `;
    }).join("");

    document.getElementById("hairTypeFilters").innerHTML = hairTypes.map(function (hairType) {
        return `
            <label class="hair-filter-option">
                <input type="checkbox" value="${esc(hairType)}" class="hair-type-filter">
                ${esc(hairType.charAt(0).toUpperCase() + hairType.slice(1))}
            </label>
        `;
    }).join("");

}

createFilters();

// Show the products
function displayProducts() {

    let filteredProducts = HAIR_PRODUCTS.filter(function (product) {

        let brandMatch =
            selectedBrands.length === 0 ||
            selectedBrands.includes(product.brand);

        let categoryMatch =
            selectedCategories.length === 0 ||
            selectedCategories.includes(product.category);

        let hairMatch =
            selectedHairTypes.length === 0 ||
            typeTokens(product.hairType).some(function (token) {
                return selectedHairTypes.includes(token);
            });

        let searchMatch = searchOf(product).includes(searchText.toLowerCase());

        return brandMatch && categoryMatch && hairMatch && searchMatch;

    });

    document.getElementById("hairProductsCount").textContent =
        "Showing " + filteredProducts.length +
        " of " + HAIR_PRODUCTS.length + " products";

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
            <div class="hair-product-card" data-id="${product.id}">

                <div class="hair-product-image">
                    <img class="hair-product-main-img"
                         src="${product.img}"
                         alt="${esc(product.name)}"
                         loading="lazy">

                    <button class="hair-favorite-btn${isFav(product.id) ? " on" : ""}" type="button"
                            data-fav="${product.id}" aria-label="Add to favorites">
                        <i class="fa-regular fa-heart"></i>
                    </button>
                </div>

                <div class="hair-product-info">
                    <h3>${esc(product.brand)}</h3>
                    <h4>${esc(product.name)}</h4>

                    <p class="hair-product-description">${esc(product.description)}</p>
                    <p class="hair-product-category">Category: ${esc(product.category)}</p>
                    <p class="hair-product-hair">Hair Type: ${esc(product.hairType)}</p>
                    <p class="hair-product-ingredients">Ingredients: ${esc(product.ingredients)}</p>

                    <div class="hair-product-bottom">
                        <p class="hair-product-price">${money(product.price)}</p>

                        <button class="hair-cart-btn" type="button" data-add="${product.id}">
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

    document.getElementById("hairDetailsImg").src = product.img;
    document.getElementById("hairDetailsImg").alt = product.name;

    document.getElementById("hairDetailsContent").innerHTML = `

        <h3>${esc(product.brand)}</h3>

        <h2>${esc(product.name)}</h2>

        <p>${esc(product.description)}</p>

        <p><strong>Category:</strong> ${esc(product.category)}</p>

        <p><strong>Hair Type:</strong> ${esc(product.hairType)}</p>

        <p><strong>Ingredients:</strong> ${esc(product.ingredients)}</p>

        <p class="hair-details-price">${money(product.price)}</p>

        <button class="hair-details-cart-btn" type="button" data-add="${product.id}">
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

    const clickedImage = event.target.closest(".hair-product-main-img");

    if (!clickedImage) return;

    showDetails(Number(clickedImage.closest(".hair-product-card").dataset.id));

});

document.getElementById("hairCloseDetails").addEventListener("click", hideDetails);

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
document.getElementById("hairBrandFilters").addEventListener("change", function () {

    selectedBrands = [];

    document.querySelectorAll(".hair-brand-filter:checked").forEach(function (input) {
        selectedBrands.push(input.value);
    });

    displayProducts();

});

// Category Filter
document.getElementById("hairCategoryFilters").addEventListener("change", function () {

    selectedCategories = [];

    document.querySelectorAll(".hair-category-filter:checked").forEach(function (input) {
        selectedCategories.push(input.value);
    });

    displayProducts();

});

// Hair Type Filter
document.getElementById("hairTypeFilters").addEventListener("change", function () {

    selectedHairTypes = [];

    document.querySelectorAll(".hair-type-filter:checked").forEach(function (input) {
        selectedHairTypes.push(input.value);
    });

    displayProducts();

});

// Search
document.getElementById("hairSearchInput").addEventListener("input", function () {

    searchText = this.value.trim();

    displayProducts();

});

// Clear All Filters
document.getElementById("hairClearFilters").addEventListener("click", function () {

    selectedBrands = [];
    selectedCategories = [];
    selectedHairTypes = [];

    searchText = "";

    document.getElementById("hairSearchInput").value = "";

    document.querySelectorAll(".hair-filter-sidebar input[type='checkbox']").forEach(function (input) {
        input.checked = false;
    });

    displayProducts();

});

// Sort
const sortSelect = document.getElementById("hairSortSelect");

sortSelect.addEventListener("change", function () {
    sortType = sortSelect.value;
    displayProducts();
});

// Mobile filter toggle
document.getElementById("hairFilterToggle").addEventListener("click", function () {
    document.getElementById("hairFilterSidebar").classList.toggle("open");
});

// Prices follow the USD / EGP switch in the top bar
document.addEventListener("currencychange", function () {
    displayProducts();

    if (openedProductId !== null) {
        showDetails(openedProductId);
    }
});

// A search from the navbar (haircare.html?q=...) opens the catalog directly
const urlSearch = new URLSearchParams(location.search).get("q");

if (urlSearch) {
    searchText = urlSearch.trim();
    document.getElementById("hairSearchInput").value = searchText;
    openCatalog();
}

displayProducts();
