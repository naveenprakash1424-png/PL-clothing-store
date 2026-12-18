(() => {
  const { PAGE_SIZE, PRODUCTS, currentPageNumber, isLimitedProduct, paginationMarkup, productCard } = window.PLStudio;
  const productsElement = document.querySelector("#home-products");
  const paginationElement = document.querySelector("#home-pagination");
  if (!productsElement || !paginationElement) return;

  const limitedProductsElement = document.querySelector("#limited-product-grid");
  if (limitedProductsElement) {
    const limitedProducts = PRODUCTS.filter(isLimitedProduct);
    limitedProductsElement.innerHTML = limitedProducts.map((product) => productCard(product, true)).join("");
  }

  const pageCount = Math.ceil(PRODUCTS.length / PAGE_SIZE);
  const page = Math.min(currentPageNumber(), pageCount);
  const pageProducts = PRODUCTS.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  productsElement.innerHTML = pageProducts.map((product) => productCard(product, true)).join("");
  paginationElement.innerHTML = paginationMarkup(pageCount, page, (nextPage) => `index.html?page=${nextPage}#shop`);
})();
