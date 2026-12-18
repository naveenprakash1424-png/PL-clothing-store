(() => {
  const CART_STORAGE_KEY = "pl-studio-cart";
  const PAGE_SIZE = 10;
  const CATEGORIES = [
    { slug: "tshirts", name: "T-shirts" },
    { slug: "outerwear", name: "Outerwear" },
    { slug: "bottoms", name: "Bottoms" },
    { slug: "accessories", name: "Accessories" },
    { slug: "new-arrivals", name: "New arrivals" },
  ];
  const PRODUCTS = [
    { id: 1, name: "Essential Heavyweight Tee", description: "Washed cotton / White", price: 32, tag: "Bestseller", category: "tshirts", categoryName: "T-shirts", image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=600&q=85" },
    { id: 2, name: "Utility Overshirt", description: "Relaxed fit / Stone", price: 68, tag: "New", category: "outerwear", categoryName: "Outerwear", image: "https://images.unsplash.com/photo-1551488831-00ddcb6c6bd3?auto=format&fit=crop&w=600&q=85" },
    { id: 3, name: "Everyday Canvas Jacket", description: "Heavy canvas / Black", price: 94, tag: "Limited", category: "outerwear", categoryName: "Outerwear", image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=85" },
    { id: 4, name: "Studio Logo Cap", description: "Cotton twill / Black", price: 28, tag: "New", category: "accessories", categoryName: "Accessories", image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=600&q=85" },
    { id: 5, name: "Studio Graphic Tee", description: "Heavy cotton / Charcoal", price: 38, tag: "New", category: "tshirts", categoryName: "T-shirts", image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=600&q=85" },
    { id: 6, name: "Relaxed Fit Tee", description: "Organic cotton / Black", price: 34, tag: "Essential", category: "tshirts", categoryName: "T-shirts", image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=600&q=85" },
    { id: 7, name: "Everyday Long Sleeve", description: "Soft jersey / Ecru", price: 42, tag: "New", category: "tshirts", categoryName: "T-shirts", image: "https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=600&q=85" },
    { id: 8, name: "Core Pullover Hoodie", description: "Brushed fleece / Grey", price: 76, tag: "Bestseller", category: "outerwear", categoryName: "Outerwear", image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=600&q=85" },
    { id: 9, name: "Studio Zip Hoodie", description: "Heavy fleece / Navy", price: 82, tag: "New", category: "outerwear", categoryName: "Outerwear", image: "https://images.unsplash.com/photo-1578681994506-b8f463449011?auto=format&fit=crop&w=600&q=85" },
    { id: 10, name: "Daily Crewneck", description: "Cotton blend / Sand", price: 64, tag: "Essential", category: "outerwear", categoryName: "Outerwear", image: "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=600&q=85" },
    { id: 11, name: "Utility Coach Jacket", description: "Water-resistant / Olive", price: 98, tag: "Limited", category: "outerwear", categoryName: "Outerwear", image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=600&q=85" },
    { id: 12, name: "Everyday Cargo Pant", description: "Relaxed fit / Olive", price: 72, tag: "New", category: "bottoms", categoryName: "Bottoms", image: "https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&w=600&q=85" },
    { id: 13, name: "Relaxed Denim Jean", description: "Washed denim / Blue", price: 78, tag: "Essential", category: "bottoms", categoryName: "Bottoms", image: "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=600&q=85" },
    { id: 14, name: "Studio Track Pant", description: "Cotton jersey / Black", price: 58, tag: "New", category: "bottoms", categoryName: "Bottoms", image: "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?auto=format&fit=crop&w=600&q=85" },
    { id: 15, name: "Rib Knit Beanie", description: "Soft knit / Charcoal", price: 26, tag: "New", category: "accessories", categoryName: "Accessories", image: "https://images.unsplash.com/photo-1576871337622-98d48d1cf531?auto=format&fit=crop&w=600&q=85" },
    { id: 16, name: "Daily Carry Pack", description: "Durable canvas / Black", price: 64, tag: "Essential", category: "accessories", categoryName: "Accessories", image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=600&q=85" },
    { id: 17, name: "Daily Low Sneaker", description: "Canvas / Off-white", price: 84, tag: "New", category: "accessories", categoryName: "Accessories", image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=600&q=85" },
    { id: 18, name: "Crossbody Utility Bag", description: "Lightweight nylon / Black", price: 46, tag: "Essential", category: "accessories", categoryName: "Accessories", image: "https://images.unsplash.com/photo-1559563458-527698bf5295?auto=format&fit=crop&w=600&q=85" },
    { id: 19, name: "Studio Layering Vest", description: "Quilted shell / Stone", price: 88, tag: "New", category: "new-arrivals", categoryName: "New arrivals", image: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=600&q=85" },
    { id: 20, name: "Studio Essentials Pouch", description: "Utility nylon / Black", price: 24, tag: "Essential", category: "accessories", categoryName: "Accessories", image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=600&q=85" },
  ];

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  function isLimitedProduct(product) {
    return product.tag.trim().toLowerCase() === "limited";
  }

  function productCard(product, homePage) {
    const limitedClass = isLimitedProduct(product) ? " product-tag-limited" : "";
    const articleClass = homePage ? "product" : "product product-card";
    const imageClass = homePage ? "product-image" : "product-image product-visual";
    return `<article class="${articleClass}">
    <div class="${imageClass}">
      <span class="product-tag${limitedClass}">${escapeHtml(product.tag)}</span>
      <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
      <div class="quick-add"><button class="btn btn--light add-button" type="button" data-add-product="${product.id}">Add to bag</button></div>
    </div>
    <div class="product-info">
      <span class="product-name">${escapeHtml(product.name)}<span class="product-type">${escapeHtml(product.description)}</span></span>
      <span class="price">$${product.price}</span>
    </div>
  </article>`;
  }

  function paginationMarkup(pageCount, currentPage, makeHref) {
    if (pageCount <= 1) return "";
    let markup = "";
    if (currentPage > 1) {
      markup += `<a class="pagination-step" href="${escapeHtml(makeHref(currentPage - 1))}">Previous</a>`;
    }
    for (let number = 1; number <= pageCount; number += 1) {
      markup += number === currentPage
        ? `<span class="pagination-current">${number}</span>`
        : `<a href="${escapeHtml(makeHref(number))}">${number}</a>`;
    }
    if (currentPage < pageCount) {
      markup += `<a class="pagination-step" href="${escapeHtml(makeHref(currentPage + 1))}">Next</a>`;
    }
    return markup;
  }

  function currentPageNumber() {
    const requested = Number.parseInt(new URLSearchParams(window.location.search).get("page") || "1", 10);
    return Number.isInteger(requested) && requested > 0 ? requested : 1;
  }

  function catalogHref(parameters, page, hash) {
    const next = new URLSearchParams(parameters);
    if (page > 1) next.set("page", String(page));
    else next.delete("page");
    const query = next.toString();
    return `shop.html${query ? `?${query}` : ""}${hash || ""}`;
  }

  function readCart() {
    const saved = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return [];
    const items = JSON.parse(saved);
    if (!Array.isArray(items) || items.some((item) =>
      !Number.isInteger(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100
    )) {
      throw new Error("Saved bag data is invalid. Clear your browser's PL Studio bag data and try again.");
    }
    return items;
  }

  function saveCart(items) {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  }

  function showStorageError(error) {
    console.error(error);
    window.alert(`Your bag could not be saved in this browser: ${error.message}`);
  }

  function addProductToCart(productId) {
    try {
      if (!PRODUCTS.some((product) => product.id === productId)) {
        throw new Error("This product is not available.");
      }
      const items = readCart();
      const existing = items.find((item) => item.productId === productId);
      if (existing && existing.quantity >= 100) {
        window.alert("You have reached the available quantity for this item.");
        return;
      }
      if (existing) existing.quantity += 1;
      else items.push({ productId, quantity: 1 });
      saveCart(items);
      window.location.href = "cart.html";
    } catch (error) {
      showStorageError(error);
    }
  }

  const menuToggle = document.querySelector(".menu-toggle");
  const primaryNav = document.querySelector("#primary-nav");
  if (menuToggle && primaryNav) {
    menuToggle.addEventListener("click", () => {
      primaryNav.classList.toggle("is-open");
    });

    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        primaryNav.classList.remove("is-open");
      });
    });
  }

  const newsletterForm = document.querySelector(".newsletter");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const status = newsletterForm.nextElementSibling;
      status.textContent = "Newsletter signup is not connected in this demo.";
      status.hidden = false;
    });
  }

  document.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-add-product]");
    if (addButton) addProductToCart(Number.parseInt(addButton.dataset.addProduct, 10));
  });

  window.PLStudio = Object.freeze({
    CATEGORIES,
    PAGE_SIZE,
    PRODUCTS,
    catalogHref,
    currentPageNumber,
    escapeHtml,
    isLimitedProduct,
    paginationMarkup,
    productCard,
    readCart,
    saveCart,
    showStorageError,
  });
})();
