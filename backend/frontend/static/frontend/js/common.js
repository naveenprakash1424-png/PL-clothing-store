(() => {
  const CART_STORAGE_KEY = "pl-studio-cart";
  const PAGE_SIZE = 8;
  let CATEGORIES = [];
  let PRODUCTS = [];

  async function loadApiData() {
    const [categoryResponse, productResponse] = await Promise.all([
      fetch("/api/categories/"),
      fetch("/api/products/"),
    ]);
    if (!categoryResponse.ok || !productResponse.ok) {
      throw new Error("The store API could not be loaded.");
    }
    CATEGORIES = await categoryResponse.json();
    const productData = await productResponse.json();
    PRODUCTS = (Array.isArray(productData) ? productData : productData.results || []).map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      price: Number(product.price),
      discount: Number(product.discount) || 0,
      tag: product.tag,
      category: product.category_slug,
      categoryName: product.category.name,
      image: product.image,
    }));
  }

  let API_ERROR = null;
  const API_READY = loadApiData().catch((error) => {
    API_ERROR = error;
    console.error(error);
  });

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
    const template = document.querySelector("#product-card-template");
    if (!template) return "";
    const card = template.content.cloneNode(true);
    const article = card.querySelector(".product");
    const imageContainer = card.querySelector(".product-image");
    const tag = card.querySelector(".product-tag");
    const image = card.querySelector("img");
    const button = card.querySelector(".add-button");
    const name = card.querySelector(".product-name");
    const type = card.querySelector(".product-type");
    const price = card.querySelector(".price");

    article.className = homePage ? "product" : "product product-card";
    imageContainer.className = homePage ? "product-image" : "product-image product-visual";
    tag.textContent = product.tag;
    tag.classList.toggle("product-tag-limited", isLimitedProduct(product));
    image.src = product.image;
    image.alt = product.name;
    button.dataset.addProduct = String(product.id);
    name.insertBefore(document.createTextNode(product.name), type);
    type.textContent = product.description;
    price.textContent = `₹${product.price}`;

    const wrapper = document.createElement("div");
    wrapper.appendChild(card);
    return wrapper.innerHTML;
  }

  function initializeProductImages(container) {
    container.querySelectorAll(".product-image > img").forEach((image) => {
      const wrapper = image.parentElement;
      if (!wrapper) return;

      if (image.complete) {
        wrapper.classList.add(image.naturalWidth > 0 ? "is-loaded" : "is-error");
        return;
      }

      image.addEventListener("load", () => wrapper.classList.add("is-loaded"), { once: true });
      image.addEventListener("error", () => wrapper.classList.add("is-error"), { once: true });
    });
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
      window.location.assign("/cart.html");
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
    newsletterForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const status = newsletterForm.nextElementSibling;
      const emailInput = newsletterForm.elements.namedItem("email");
      status.hidden = false;
      status.textContent = "Subscribing...";
      try {
        const response = await fetch("/api/newsletter/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: emailInput.value }),
        });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.email ? data.email.join(" ") : "Subscription failed.");
        }
        status.textContent = data.detail;
        newsletterForm.reset();
      } catch (error) {
        status.textContent = error.message;
      }
    });
  }

  document.addEventListener("click", (event) => {
    const addButton = event.target.closest("[data-add-product]");
    if (addButton) addProductToCart(Number.parseInt(addButton.dataset.addProduct, 10));
  });

  window.PLStudio = Object.freeze({
    get CATEGORIES() { return CATEGORIES; },
    PAGE_SIZE,
    get PRODUCTS() { return PRODUCTS; },
    API_READY,
    get API_ERROR() { return API_ERROR; },
    catalogHref,
    currentPageNumber,
    escapeHtml,
    initializeProductImages,
    isLimitedProduct,
    paginationMarkup,
    productCard,
    readCart,
    saveCart,
    showStorageError,
  });
})();
