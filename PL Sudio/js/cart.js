(() => {
  const { PRODUCTS, escapeHtml, readCart, saveCart, showStorageError } = window.PLStudio;

  function renderCart() {
    const content = document.querySelector("#cart-content");
    const error = document.querySelector("#cart-error");
    if (!content || !error) return;

    let items;
    try {
      items = readCart();
    } catch (exception) {
      error.textContent = exception.message;
      error.hidden = false;
      return;
    }

    const cartProducts = items.map((item) => ({
      ...item,
      product: PRODUCTS.find((product) => product.id === item.productId),
    }));
    if (cartProducts.some((item) => !item.product)) {
      error.textContent = "A product in your saved bag is no longer available. Remove it to continue.";
      error.hidden = false;
      return;
    }
    error.hidden = true;

    if (cartProducts.length === 0) {
      content.innerHTML = `<div class="empty-cart">
      <p class="eyebrow">Nothing in your bag yet</p>
      <h2>Find your everyday.</h2>
      <p>Explore the collection and add something made for your rotation.</p>
      <a class="btn btn--light" href="shop.html">Shop the collection</a>
    </div>`;
      return;
    }

    const subtotal = cartProducts.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    content.innerHTML = `<div class="cart-layout">
    <div class="cart-items">${cartProducts.map(({ product, quantity }) => `
      <article class="cart-item" data-cart-product="${product.id}">
        <div class="cart-thumb"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}"></div>
        <div class="cart-item-copy">
          <p class="eyebrow">${escapeHtml(product.categoryName)}</p>
          <h2>${escapeHtml(product.name)}</h2>
          <p>${escapeHtml(product.description)}</p>
          <strong>$${product.price.toFixed(2)}</strong>
          <div class="cart-actions">
            <div class="quantity-form">
              <label>
                <span class="visually-hidden">Quantity for ${escapeHtml(product.name)}</span>
                <input type="number" min="1" max="100" value="${quantity}" data-quantity>
              </label>
              <button class="btn btn--outline" type="button" data-cart-action="update">Update</button>
            </div>
            <button class="btn btn--primary" type="button" data-cart-action="remove">Remove</button>
          </div>
        </div>
        <strong class="line-total">$${(product.price * quantity).toFixed(2)}</strong>
      </article>`).join("")}</div>
    <aside class="cart-summary">
      <p class="eyebrow">Order summary</p>
      <h2>Subtotal <span>$${subtotal.toFixed(2)}</span></h2>
      <p>Shipping and any applicable taxes are calculated at checkout.</p>
      <button class="btn btn--light checkout-button" type="button" disabled>Checkout coming soon</button>
      <button class="btn btn--outline cart-clear-button" type="button" data-cart-action="clear">Empty bag</button>
    </aside>
  </div>`;
  }

  document.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-cart-action]");
    if (!actionButton) return;

    try {
      const items = readCart();
      const action = actionButton.dataset.cartAction;
      if (action === "clear") {
        saveCart([]);
      } else {
        const article = actionButton.closest("[data-cart-product]");
        const productId = Number.parseInt(article.dataset.cartProduct, 10);
        const item = items.find((entry) => entry.productId === productId);
        if (!item) throw new Error("This item is no longer in your saved bag.");
        if (action === "remove") {
          saveCart(items.filter((entry) => entry.productId !== productId));
        } else {
          const quantity = Number.parseInt(article.querySelector("[data-quantity]").value, 10);
          if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
            window.alert("Choose a quantity between 1 and 100.");
            return;
          }
          item.quantity = quantity;
          saveCart(items);
        }
      }
      renderCart();
    } catch (error) {
      showStorageError(error);
    }
  });

  renderCart();
})();
