(() => {
  const productDisplayDelay = new Promise((resolve) => {
    window.setTimeout(resolve, 2000);
  });

  window.PLStudio.API_READY.then(async () => {
    const {
      CATEGORIES,
      PAGE_SIZE,
      PRODUCTS,
      catalogHref,
      currentPageNumber,
      escapeHtml,
      initializeProductImages,
      paginationMarkup,
      productCard,
    } = window.PLStudio;
    const productGrid = document.querySelector("#catalog-products");
    const form = document.querySelector("#catalog-form");
    const tagFilters = document.querySelector("#tag-filters");
    const discountFilters = document.querySelector("#discount-filters");
    const minimumPriceInput = document.querySelector("#minimum-price");
    const maximumPriceInput = document.querySelector("#maximum-price");
    const minimumPriceLabel = document.querySelector("#minimum-price-label");
    const maximumPriceLabel = document.querySelector("#maximum-price-label");
    const priceRangeFill = document.querySelector("#price-range-fill");
    const productLoader = document.querySelector("#catalog-loader");
    if (!productGrid || !form || !tagFilters || !discountFilters) return;

    const count = document.querySelector("#result-count");
    const pagination = document.querySelector("#catalog-pagination");
    if (window.PLStudio.API_ERROR) {
      productLoader.hidden = true;
      productGrid.innerHTML = '<p class="catalog-load-error" role="alert">Products could not be loaded. Please try again.</p>';
      pagination.innerHTML = "";
      return;
    }

    await productDisplayDelay;

    const parameters = new URLSearchParams(window.location.search);
    let category = parameters.get("category") || "";
    let search = (parameters.get("q") || "").trim();
    const searchInput = form.elements.namedItem("q");
    const categorySelect = form.elements.namedItem("category");
    const clearLink = document.querySelector("#clear-filters");

    function getDiscount(product) {
      return Number.isFinite(Number(product.discount)) ? Number(product.discount) : 0;
    }

    function discountedPrice(product, discount) {
      return Math.round((product.price * (1 - discount / 100) + Number.EPSILON) * 100) / 100;
    }

    const prices = PRODUCTS.map((product) => Number(product.price)).filter(Number.isFinite);
    const minimumPrice = prices.length ? Math.min(...prices) : 0;
    const maximumPrice = prices.length ? Math.max(...prices) : 0;
    const priceRange = maximumPrice - minimumPrice || 1;
    const tags = [...new Set(PRODUCTS.map((product) => product.tag.trim()).filter(Boolean))]
      .sort((first, second) => first.localeCompare(second));
    const discountLevels = [10, 25, 50, 70, 90]
      .filter((level) => PRODUCTS.some((product) => getDiscount(product) >= level));

    function renderCheckboxes(container, items, dataAttribute, labelForItem) {
      container.innerHTML = items.map((item) => {
        const value = typeof item === "string" ? item : String(item);
        const safeValue = escapeHtml(value);
        return `<label class="filter-option"><input type="checkbox" ${dataAttribute}="${safeValue}">${escapeHtml(labelForItem(item))}</label>`;
      }).join("");
    }

    renderCheckboxes(tagFilters, tags, "data-filter-tag", (tag) => tag);
    renderCheckboxes(
      discountFilters,
      discountLevels,
      "data-filter-discount",
      (level) => `${level}% and above`
    );

    function clampPrice(value, fallback) {
      if (value === null || value === "") return fallback;
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) return fallback;
      return Math.min(maximumPrice, Math.max(minimumPrice, parsed));
    }

    let selectedMinimumPrice = clampPrice(parameters.get("min_price"), minimumPrice);
    let selectedMaximumPrice = clampPrice(parameters.get("max_price"), maximumPrice);
    if (selectedMinimumPrice > selectedMaximumPrice) {
      [selectedMinimumPrice, selectedMaximumPrice] = [selectedMaximumPrice, selectedMinimumPrice];
    }

    [minimumPriceInput, maximumPriceInput].forEach((input) => {
      input.min = String(minimumPrice);
      input.max = String(maximumPrice);
      input.step = "0.01";
    });
    minimumPriceInput.value = String(selectedMinimumPrice);
    maximumPriceInput.value = String(selectedMaximumPrice);

    const selectedTags = new Set((parameters.get("tags") || "").split(",").filter((tag) => tags.includes(tag)));
    const selectedDiscounts = new Set(
      (parameters.get("discounts") || "")
        .split(",")
        .map(Number)
        .filter((level) => discountLevels.includes(level))
    );
    tagFilters.querySelectorAll("[data-filter-tag]").forEach((input) => {
      input.checked = selectedTags.has(input.dataset.filterTag);
    });
    discountFilters.querySelectorAll("[data-filter-discount]").forEach((input) => {
      input.checked = selectedDiscounts.has(Number(input.dataset.filterDiscount));
    });

    function formatPrice(value) {
      return `₹${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
    }

    function updatePriceDisplay() {
      selectedMinimumPrice = Number(minimumPriceInput.value);
      selectedMaximumPrice = Number(maximumPriceInput.value);
      minimumPriceLabel.textContent = `Min ${formatPrice(selectedMinimumPrice)}`;
      maximumPriceLabel.textContent = `Max ${formatPrice(selectedMaximumPrice)}`;
      priceRangeFill.style.left = `${((selectedMinimumPrice - minimumPrice) / priceRange) * 100}%`;
      priceRangeFill.style.width = `${((selectedMaximumPrice - selectedMinimumPrice) / priceRange) * 100}%`;
    }

    searchInput.value = search;
    categorySelect.innerHTML += CATEGORIES.map((item) =>
      `<option value="${escapeHtml(item.slug)}">${escapeHtml(item.name)}</option>`
    ).join("");
    categorySelect.value = category;
    function applyFilters(requestedPage) {
      search = searchInput.value.trim();
      category = categorySelect.value;
      selectedMinimumPrice = Number(minimumPriceInput.value);
      selectedMaximumPrice = Number(maximumPriceInput.value);

      const activeTags = [...tagFilters.querySelectorAll("[data-filter-tag]:checked")]
        .map((input) => input.dataset.filterTag);
      const activeDiscounts = [...discountFilters.querySelectorAll("[data-filter-discount]:checked")]
        .map((input) => Number(input.dataset.filterDiscount));
      const next = new URLSearchParams();
      if (search) next.set("q", search);
      if (category) next.set("category", category);
      if (activeTags.length) next.set("tags", activeTags.join(","));
      if (activeDiscounts.length) next.set("discounts", activeDiscounts.join(","));
      if (selectedMinimumPrice > minimumPrice) next.set("min_price", selectedMinimumPrice.toFixed(2));
      if (selectedMaximumPrice < maximumPrice) next.set("max_price", selectedMaximumPrice.toFixed(2));

      window.history.replaceState({}, "", catalogHref(next, requestedPage, "#shop-catalog"));
      clearLink.hidden = !search && !category && !activeTags.length && !activeDiscounts.length
        && selectedMinimumPrice === minimumPrice && selectedMaximumPrice === maximumPrice;

      const normalizedSearch = search.toLocaleLowerCase();
      const filtered = [...PRODUCTS]
        .sort((first, second) => second.id - first.id)
        .filter((product) => {
          const discount = getDiscount(product);
          const matchesCategory = !category || product.category === category;
          const matchesSearch = !normalizedSearch
            || `${product.name} ${product.description} ${product.categoryName}`.toLocaleLowerCase().includes(normalizedSearch);
          const matchesTag = !activeTags.length || activeTags.includes(product.tag);
          const matchesPrice = product.price >= selectedMinimumPrice && product.price <= selectedMaximumPrice;
          const matchesDiscount = !activeDiscounts.length || activeDiscounts.some((level) => discount >= level);
          return matchesCategory && matchesSearch && matchesTag && matchesPrice && matchesDiscount;
        });

      count.textContent = `${filtered.length} pieces`;
      const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
      const page = Math.min(requestedPage || 1, pageCount);
      const pageProducts = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
      productGrid.innerHTML = pageProducts.length
        ? pageProducts.map((product) => productCard(product, false)).join("")
        : '<p class="empty-note">No products match those filters. Try another search.</p>';
      initializeProductImages(productGrid);
      productLoader.hidden = true;

      pageProducts.forEach((product, index) => {
        const discount = getDiscount(product);
        if (discount <= 0) return;

        const card = productGrid.children[index];
        const imageWrapper = card && card.querySelector(".product-visual");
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

      pagination.innerHTML = paginationMarkup(pageCount, page, (nextPage) =>
        catalogHref(next, nextPage, "#shop-catalog")
      );
    }

    tagFilters.addEventListener("change", () => applyFilters(1));
    discountFilters.addEventListener("change", () => applyFilters(1));
    minimumPriceInput.addEventListener("input", () => {
      minimumPriceInput.value = String(Math.min(Number(minimumPriceInput.value), Number(maximumPriceInput.value)));
      updatePriceDisplay();
      applyFilters(1);
    });
    maximumPriceInput.addEventListener("input", () => {
      maximumPriceInput.value = String(Math.max(Number(maximumPriceInput.value), Number(minimumPriceInput.value)));
      updatePriceDisplay();
      applyFilters(1);
    });
    searchInput.addEventListener("input", () => applyFilters(1));
    categorySelect.addEventListener("change", () => applyFilters(1));
    form.addEventListener("submit", (event) => event.preventDefault());

    updatePriceDisplay();
    applyFilters(currentPageNumber());
  });
})();
