(() => {
  const { API_READY, escapeHtml, readCart, saveCart, showStorageError } = window.PLStudio;

  const FREE_SHIPPING_THRESHOLD = 150;
  const TAX_RATE = 0.0518;
  const SHIPPING_RATES = {
    pickup: 0,
    standard: 9.95,
    priority: 19.95,
  };

  let selectedShippingMethod = "standard";

  function addBusinessDays(startDate, businessDays) {
    const date = new Date(startDate);
    let remainingDays = businessDays;
    while (remainingDays > 0) {
      date.setDate(date.getDate() + 1);
      if (date.getDay() !== 0 && date.getDay() !== 6) remainingDays -= 1;
    }
    return date;
  }

  function formatDeliveryDate(date) {
    return new Intl.DateTimeFormat("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    }).format(date);
  }

  function getDeliveryRange(startBusinessDays, endBusinessDays) {
    const today = new Date();
    return `Arrives ${formatDeliveryDate(addBusinessDays(today, startBusinessDays))} – ${formatDeliveryDate(addBusinessDays(today, endBusinessDays))}`;
  }

  const DELIVERY_RANGES = {
    standard: getDeliveryRange(3, 5),
    priority: getDeliveryRange(1, 2),
  };

  function formatMoney(value) {
    return `₹${value.toFixed(2)}`;
  }

  function getProductPrice(product) {
    const discount = typeof product.discount === "number" && Number.isFinite(product.discount) && product.discount > 0
      ? product.discount
      : 0;
    return discount > 0
      ? Math.round((product.price * (1 - discount / 100) + Number.EPSILON) * 100) / 100
      : product.price;
  }

  function getShippingCost(subtotal) {
    if (selectedShippingMethod === "standard" && subtotal >= FREE_SHIPPING_THRESHOLD) return 0;
    return SHIPPING_RATES[selectedShippingMethod];
  }

  function updateShippingDetails(subtotal) {
    const shippingCost = getShippingCost(subtotal);
    const progressText = document.querySelector("[data-free-shipping-text]");
    const progressBar = document.querySelector("[data-free-shipping-progress]");
    const progressTrack = document.querySelector(".free-shipping-track");
    const standardPrice = document.querySelector("[data-shipping-price='standard']");
    const shippingLine = document.querySelector("[data-summary-shipping]");
    const deliveryText = document.querySelector("[data-estimated-delivery]");

    if (progressText && progressBar) {
      const progress = Math.min(subtotal / FREE_SHIPPING_THRESHOLD, 1) * 100;
      progressBar.style.width = `${progress}%`;
      progressBar.style.backgroundColor = progress >= 100
        ? "#16883E"
        : progress >= 71
          ? "#F2B01E"
          : progress >= 36
            ? "#F28C28"
            : "#E10600";
      if (progressTrack) {
        progressTrack.setAttribute("aria-valuenow", String(Math.min(subtotal, FREE_SHIPPING_THRESHOLD)));
      }
      if (subtotal >= FREE_SHIPPING_THRESHOLD) {
        progressText.innerHTML = '<strong class="free-shipping-unlocked">✓ Free standard shipping unlocked</strong>';
      } else {
        progressText.innerHTML = `Add <strong>${formatMoney(FREE_SHIPPING_THRESHOLD - subtotal)}</strong> more for free standard shipping`;
      }
    }

    if (standardPrice) {
      standardPrice.innerHTML = subtotal >= FREE_SHIPPING_THRESHOLD
        ? '<span class="shipping-free-price">Free</span><s>₹9.95</s>'
        : formatMoney(SHIPPING_RATES.standard);
    }

    if (shippingLine) {
      shippingLine.textContent = shippingCost === 0 ? "Free" : formatMoney(shippingCost);
    }

    if (deliveryText) {
      deliveryText.textContent = selectedShippingMethod === "pickup"
        ? "Ready for pickup today in 2 hours"
        : DELIVERY_RANGES[selectedShippingMethod];
    }

    document.querySelectorAll("[data-shipping-option]").forEach((option) => {
      const pickupDetails = option.querySelector(".shipping-details");
      if (pickupDetails) pickupDetails.hidden = selectedShippingMethod !== "pickup";
    });
  }

  function updateSummary(subtotal) {
    const salesTax = subtotal * TAX_RATE;
    const shippingCost = getShippingCost(subtotal);
    const estimatedTotal = subtotal + salesTax + shippingCost;

    const subtotalElement = document.querySelector("[data-summary-subtotal]");
    const taxElement = document.querySelector("[data-summary-tax]");
    const totalElement = document.querySelector("[data-summary-total]");

    if (subtotalElement) subtotalElement.textContent = formatMoney(subtotal);
    if (taxElement) taxElement.textContent = formatMoney(salesTax);
    if (totalElement) totalElement.textContent = formatMoney(estimatedTotal);
    updateShippingDetails(subtotal);
  }

  function renderCart() {
    const { PRODUCTS } = window.PLStudio;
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
      <a class="btn btn--light" href="/shop.html">Shop the collection</a>
    </div>`;
      return;
    }

    const subtotal = cartProducts.reduce((sum, item) => sum + getProductPrice(item.product) * item.quantity, 0);
    content.innerHTML = `<div class="cart-table">
    <div class="cart-header" aria-hidden="true">
      <div>Product</div>
      <div>Qty</div>
      <div>Price</div>
      <div>Total price</div>
    </div>
    ${cartProducts.map(({ product, quantity }) => `
      <article class="cart-row" data-cart-product="${product.id}">
        <div class="cart-product">
          <div class="cart-thumb"><img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}"></div>
          <div class="cart-item-copy">
            <p class="cart-category">${escapeHtml(product.categoryName)}</p>
            <h2 class="cart-item-name">${escapeHtml(product.name)}</h2>
            <button class="cart-remove" type="button" data-cart-action="remove">Remove</button>
          </div>
        </div>
        <div class="cart-qty">
          <div class="quantity-stepper" role="group" aria-label="Quantity for ${escapeHtml(product.name)}">
            <button type="button" data-cart-action="decrease" aria-label="Decrease quantity" ${quantity <= 1 ? "disabled" : ""}>−</button>
            <span class="quantity-value" data-quantity aria-live="polite">${quantity}</span>
            <button type="button" data-cart-action="increase" aria-label="Increase quantity" ${quantity >= 100 ? "disabled" : ""}>+</button>
          </div>
        </div>
        <div class="cart-price">${formatMoney(getProductPrice(product))}</div>
        <div class="cart-line-total" data-line-total>${formatMoney(getProductPrice(product) * quantity)}</div>
      </article>`).join("")}
  </div>
  <div class="cart-lower">
    <section class="shipping-method" aria-labelledby="shipping-method-title">
      <h2 id="shipping-method-title">Shipping method</h2>
      <div class="free-shipping-progress">
        <p data-free-shipping-text></p>
        <div class="free-shipping-track" role="progressbar" aria-label="Progress toward free standard shipping" aria-valuemin="0" aria-valuemax="${FREE_SHIPPING_THRESHOLD}" aria-valuenow="${Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}">
          <span data-free-shipping-progress style="width: 0%"></span>
        </div>
      </div>
      <div class="shipping-options">
        <label class="shipping-option" data-shipping-option="pickup">
          <input type="radio" name="shipping-method" value="pickup" aria-label="In store pickup" ${selectedShippingMethod === "pickup" ? "checked" : ""}>
          <span class="shipping-radio" aria-hidden="true"></span>
          <span class="shipping-option-content">
            <span class="shipping-option-heading"><strong>In store pickup</strong><span class="shipping-tag shipping-tag--free">Free</span></span>
            <span class="shipping-delivery">Ready today in 2 hours</span>
            <span class="shipping-details" hidden>
              <span>45 Kearny St., San Francisco, CA</span>
              <span>Store hours: Monday–Sunday, 10am–8pm</span>
              <span>Bring your order email and a photo ID.</span>
            </span>
          </span>
          <span class="shipping-option-price shipping-option-price--free">Free</span>
        </label>
        <label class="shipping-option" data-shipping-option="standard">
          <input type="radio" name="shipping-method" value="standard" aria-label="Standard shipping" ${selectedShippingMethod === "standard" ? "checked" : ""}>
          <span class="shipping-radio" aria-hidden="true"></span>
          <span class="shipping-option-content">
            <span class="shipping-option-heading"><strong>Standard shipping</strong><span class="shipping-tag shipping-tag--popular">Most popular</span></span>
            <span class="shipping-delivery">${DELIVERY_RANGES.standard} (3 to 5 business days)</span>
          </span>
          <span class="shipping-option-price" data-shipping-price="standard">${formatMoney(SHIPPING_RATES.standard)}</span>
        </label>
        <label class="shipping-option" data-shipping-option="priority">
          <input type="radio" name="shipping-method" value="priority" aria-label="Priority shipping" ${selectedShippingMethod === "priority" ? "checked" : ""}>
          <span class="shipping-radio" aria-hidden="true"></span>
          <span class="shipping-option-content">
            <span class="shipping-option-heading"><strong>Priority shipping</strong><span class="shipping-tag shipping-tag--popular">Fastest</span></span>
            <span class="shipping-delivery">${DELIVERY_RANGES.priority} (1 to 2 business days)</span>
          </span>
          <span class="shipping-option-price">${formatMoney(SHIPPING_RATES.priority)}</span>
        </label>
      </div>
    </section>
    <aside class="cart-summary" aria-labelledby="order-summary-title">
      <h2 id="order-summary-title">Order summary</h2>
      <div class="summary-lines">
        <p class="summary-line"><span>Subtotal</span><span data-summary-subtotal>${formatMoney(subtotal)}</span></p>
        <p class="summary-line"><span>Sales tax</span><span data-summary-tax>${formatMoney(subtotal * TAX_RATE)}</span></p>
        <p class="summary-line"><span>Shipping</span><span data-summary-shipping>${formatMoney(getShippingCost(subtotal))}</span></p>
        <p class="summary-line summary-line--total"><span>Estimated total</span><span data-summary-total>${formatMoney(subtotal + subtotal * TAX_RATE + getShippingCost(subtotal))}</span></p>
      </div>
      <div class="estimated-delivery">
        <strong>Estimated delivery</strong>
        <p data-estimated-delivery>${DELIVERY_RANGES.standard}</p>
      </div>
      <p class="summary-note">Shipping and any applicable taxes are confirmed at checkout.</p>
      <div class="summary-actions">
        <a class="btn checkout-button" href="/checkout/">Pay now</a>
        <button class="btn cart-clear-button" type="button" data-cart-action="clear">Empty bag</button>
      </div>
    </aside>
  </div>`;

    const subtotalElement = content.querySelector("[data-summary-subtotal]");
    if (subtotalElement) updateSummary(subtotal);
  }

  function getSubtotal() {
    const { PRODUCTS } = window.PLStudio;
    let items;
    try {
      items = readCart();
    } catch (error) {
      showStorageError(error);
      return 0;
    }
    return items.reduce((sum, item) => {
      const product = PRODUCTS.find((entry) => entry.id === item.productId);
      return product ? sum + getProductPrice(product) * item.quantity : sum;
    }, 0);
  }

  document.addEventListener("click", (event) => {
    const actionButton = event.target.closest("[data-cart-action]");
    if (!actionButton) return;

    try {
      const items = readCart();
      const action = actionButton.dataset.cartAction;

      if (action === "clear") {
        saveCart([]);
        API_READY.then(renderCart);
        return;
      }

      const article = actionButton.closest("[data-cart-product]");
      if (!article) return;
      const productId = Number.parseInt(article.dataset.cartProduct, 10);
      const item = items.find((entry) => entry.productId === productId);
      if (!item) throw new Error("This item is no longer in your saved bag.");

      if (action === "remove") {
        const remainingItems = items.filter((entry) => entry.productId !== productId);
        saveCart(remainingItems);
        if (remainingItems.length === 0) {
          API_READY.then(renderCart);
        } else {
          article.remove();
          updateSummary(getSubtotal());
        }
        return;
      }

      if (action === "decrease" || action === "increase") {
        const nextQuantity = action === "decrease" ? item.quantity - 1 : item.quantity + 1;
        if (nextQuantity < 1 || nextQuantity > 100) return;

        item.quantity = nextQuantity;
        saveCart(items);

        const quantityElement = article.querySelector("[data-quantity]");
        const decreaseButton = article.querySelector('[data-cart-action="decrease"]');
        const increaseButton = article.querySelector('[data-cart-action="increase"]');
        const lineTotalElement = article.querySelector("[data-line-total]");
        const product = window.PLStudio.PRODUCTS.find((entry) => entry.id === productId);
        if (!product) return;

        quantityElement.textContent = String(nextQuantity);
        decreaseButton.disabled = nextQuantity <= 1;
        increaseButton.disabled = nextQuantity >= 100;
        lineTotalElement.textContent = formatMoney(getProductPrice(product) * nextQuantity);
        updateSummary(getSubtotal());
      }
    } catch (error) {
      showStorageError(error);
    }
  });

  document.addEventListener("change", (event) => {
    const shippingInput = event.target.closest('input[name="shipping-method"]');
    if (!shippingInput) return;
    selectedShippingMethod = SHIPPING_RATES[shippingInput.value] === undefined ? "standard" : shippingInput.value;
    updateSummary(getSubtotal());
  });

  API_READY.then(renderCart);
})();
