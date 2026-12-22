(() => {
  const AUTOPLAY_DELAY = 5000;

  function initHeroSlideshow() {
    const hero = document.querySelector(".hero");
    if (!hero) return;

    const slides = [...hero.querySelectorAll(".hero-slide")];
    const counter = document.querySelector("#hero-current");
    if (!slides.length) return;

    let activeIndex = 0;
    let autoplayTimer = null;
    const reducedMotionQuery = typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;
    const liveRegion = hero.matches("[aria-live]") ? hero : hero.querySelector("[aria-live]");
    const originalLiveMode = liveRegion ? liveRegion.getAttribute("aria-live") : null;

    function showSlide(index) {
      activeIndex = (index + slides.length) % slides.length;
      slides.forEach((slide, slideIndex) => {
        const isActive = slideIndex === activeIndex;
        slide.classList.toggle("is-active", isActive);
        slide.style.opacity = isActive ? "1" : "0";
        slide.style.zIndex = isActive ? "1" : "0";
      });
      if (counter) counter.textContent = String(activeIndex + 1);
    }

    function syncAutoplay() {
      if (autoplayTimer !== null) {
        window.clearTimeout(autoplayTimer);
        autoplayTimer = null;
      }

      const keyboardFocusInHero = hero.querySelector("button:focus-visible, a:focus-visible");
      const shouldRun = slides.length > 1
        && !(reducedMotionQuery && reducedMotionQuery.matches)
        && !keyboardFocusInHero
        && !document.hidden;

      if (liveRegion) {
        if (shouldRun) {
          liveRegion.setAttribute("aria-live", "off");
        } else if (originalLiveMode === null) {
          liveRegion.removeAttribute("aria-live");
        } else {
          liveRegion.setAttribute("aria-live", originalLiveMode);
        }
      }

      if (!shouldRun) return;

      autoplayTimer = window.setTimeout(() => {
        autoplayTimer = null;
        showSlide(activeIndex + 1);
        syncAutoplay();
      }, AUTOPLAY_DELAY);
    }

    hero.querySelectorAll("[data-hero-action]").forEach((button) => {
      button.addEventListener("click", () => {
        showSlide(activeIndex + (button.dataset.heroAction === "next" ? 1 : -1));
        syncAutoplay();
      });
    });

    hero.addEventListener("focusin", syncAutoplay);
    hero.addEventListener("focusout", syncAutoplay);
    document.addEventListener("visibilitychange", syncAutoplay);
    if (reducedMotionQuery) {
      if (typeof reducedMotionQuery.addEventListener === "function") {
        reducedMotionQuery.addEventListener("change", syncAutoplay);
      } else if (typeof reducedMotionQuery.addListener === "function") {
        reducedMotionQuery.addListener(syncAutoplay);
      }
    }

    showSlide(0);
    syncAutoplay();
  }

  initHeroSlideshow();

  window.PLStudio.API_READY.then(() => {
  const { PAGE_SIZE, PRODUCTS, currentPageNumber, escapeHtml, initializeProductImages, isLimitedProduct, paginationMarkup, productCard } = window.PLStudio;
  const productsElement = document.querySelector("#home-products");
  const paginationElement = document.querySelector("#home-pagination");
  const limitedProductsElement = document.querySelector("#limited-product-grid");
  const limitedPaginationElement = document.querySelector("#limited-product-pagination");
  if (!productsElement || !paginationElement) return;

  function getDiscount(product) {
    if (Object.prototype.hasOwnProperty.call(product, "discount")) {
      return typeof product.discount === "number" && Number.isFinite(product.discount) && product.discount > 0
        ? product.discount
        : 0;
    }
    return 0;
  }

  function discountedPrice(product, discount) {
    return Math.round((product.price * (1 - discount / 100) + Number.EPSILON) * 100) / 100;
  }

  function applyDiscounts(grid, products) {
    if (!grid) return;
    products.forEach((product, index) => {
      const discount = getDiscount(product);
      if (discount <= 0) return;

      const card = grid.children[index];
      const imageWrapper = card && card.querySelector(".product-image");
      const price = card && card.querySelector(".price");
      if (!imageWrapper || !price) return;

      const safeDiscount = escapeHtml(discount);
      imageWrapper.insertAdjacentHTML(
        "beforeend",
        `<div class="discount-tag" aria-label="${safeDiscount} percent off"><small>Sale</small>-${safeDiscount}%</div>`
      );
      price.classList.add("price--discounted");
      price.innerHTML = `<span class="sale-price">₹${discountedPrice(product, discount).toFixed(2)}</span><s class="original-price">₹${escapeHtml(product.price)}</s>`;
    });
  }

  const limitedProducts = PRODUCTS.filter(isLimitedProduct);
  if (limitedProductsElement && limitedPaginationElement) {
    const limitedPageCount = Math.max(1, Math.ceil(limitedProducts.length / PAGE_SIZE));
    const requestedLimitedPage = Number.parseInt(
      new URLSearchParams(window.location.search).get("limited_page") || "1",
      10
    );
    const limitedPage = Number.isInteger(requestedLimitedPage) && requestedLimitedPage > 0
      ? Math.min(requestedLimitedPage, limitedPageCount)
      : 1;
    const pageLimitedProducts = limitedProducts.slice(
      (limitedPage - 1) * PAGE_SIZE,
      limitedPage * PAGE_SIZE
    );
    limitedProductsElement.innerHTML = pageLimitedProducts
      .map((product) => productCard(product, true))
      .join("");
    initializeProductImages(limitedProductsElement);
    applyDiscounts(limitedProductsElement, pageLimitedProducts);
    limitedPaginationElement.innerHTML = paginationMarkup(limitedPageCount, limitedPage, (nextPage) => {
      const parameters = new URLSearchParams(window.location.search);
      parameters.set("limited_page", String(nextPage));
      return `index.html?${parameters.toString()}#limited-products`;
    });
  }

  const pageCount = Math.ceil(PRODUCTS.length / PAGE_SIZE);
  const page = Math.min(currentPageNumber(), pageCount);
  const pageProducts = PRODUCTS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  productsElement.innerHTML = pageProducts.map((product) => productCard(product, true)).join("");
  initializeProductImages(productsElement);
  applyDiscounts(productsElement, pageProducts);
  paginationElement.innerHTML = paginationMarkup(pageCount, page, (nextPage) => {
    const parameters = new URLSearchParams(window.location.search);
    parameters.set("page", String(nextPage));
    return `index.html?${parameters.toString()}#shop`;
  });
  });
})();
