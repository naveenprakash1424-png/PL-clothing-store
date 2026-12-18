(() => {
  const { CATEGORIES, PAGE_SIZE, PRODUCTS, catalogHref, currentPageNumber, escapeHtml, paginationMarkup, productCard } = window.PLStudio;
  const productGrid = document.querySelector("#catalog-products");
  const form = document.querySelector("#catalog-form");
  if (!productGrid || !form) return;

  const parameters = new URLSearchParams(window.location.search);
  const category = parameters.get("category") || "";
  const search = (parameters.get("q") || "").trim();
  const searchInput = form.elements.namedItem("q");
  const categorySelect = form.elements.namedItem("category");
  const count = document.querySelector("#result-count");
  const categoryNav = document.querySelector("#catalog-categories");
  const clearLink = document.querySelector("#clear-filters");

  searchInput.value = search;
  categorySelect.innerHTML += CATEGORIES.map((item) =>
    `<option value="${item.slug}">${escapeHtml(item.name)}</option>`
  ).join("");
  categorySelect.value = category;
  categoryNav.innerHTML = CATEGORIES.map((item) =>
    `<a href="${escapeHtml(catalogHref(new URLSearchParams({ category: item.slug }), 1, "#shop-catalog"))}">${escapeHtml(item.name)}</a>`
  ).join("");
  clearLink.hidden = !search && !category;

  const normalizedSearch = search.toLocaleLowerCase();
  const filtered = PRODUCTS.filter((product) => {
    const matchesCategory = !category || product.category === category;
    const matchesSearch = !normalizedSearch
      || `${product.name} ${product.description} ${product.categoryName}`.toLocaleLowerCase().includes(normalizedSearch);
    return matchesCategory && matchesSearch;
  });
  count.textContent = `${filtered.length} pieces`;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(currentPageNumber(), pageCount);
  const pageProducts = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  productGrid.innerHTML = pageProducts.length
    ? pageProducts.map((product) => productCard(product, false)).join("")
    : '<p class="empty-note">No products match those filters. Try another search.</p>';

  const pagination = document.querySelector("#catalog-pagination");
  pagination.innerHTML = paginationMarkup(pageCount, page, (nextPage) =>
    catalogHref(parameters, nextPage, "#shop-catalog")
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const next = new URLSearchParams();
    const nextSearch = searchInput.value.trim();
    const nextCategory = categorySelect.value;
    if (nextSearch) next.set("q", nextSearch);
    if (nextCategory) next.set("category", nextCategory);
    window.location.href = catalogHref(next, 1, "#shop-catalog");
  });
})();
