(() => {
  const API_READY = window.PLStudio.API_READY;
  const CART_STORAGE_KEY = "pl-studio-cart";

  function readCart() {
    const saved = localStorage.getItem(CART_STORAGE_KEY);
    if (!saved) return [];
    try {
      const items = JSON.parse(saved);
      return Array.isArray(items) ? items : [];
    } catch (_error) {
      return [];
    }
  }

  function showStatus(message, isError) {
    const status = document.querySelector("#checkout-status");
    status.textContent = message;
    status.hidden = false;
    status.classList.toggle("checkout-status-error", Boolean(isError));
  }

  function validateForm(form) {
    if (!form.checkValidity()) {
      form.reportValidity();
      return false;
    }
    return true;
  }

  function csrfToken() {
    const input = document.querySelector("[name=csrfmiddlewaretoken]");
    return input ? input.value : "";
  }

  API_READY.then(() => {
    const { PRODUCTS, escapeHtml } = window.PLStudio;
    const cartItems = readCart();
    const container = document.querySelector("#checkout-items");
    const totalElement = document.querySelector("#checkout-total");
    const form = document.querySelector("#checkout-form");
    const customerStep = document.querySelector("#step-customer");
    const paymentStep = document.querySelector("#step-payment");
    const customerTab = document.querySelector("#customer-tab");
    const paymentTab = document.querySelector("#payment-tab");
    const continueButton = document.querySelector("#continue-to-payment");

    function setCurrentStep(showPayment) {
      customerStep.hidden = showPayment;
      paymentStep.hidden = !showPayment;
      customerTab.setAttribute("aria-selected", String(!showPayment));
      paymentTab.setAttribute("aria-selected", String(showPayment));
    }

    function continueToPayment() {
      const requiredFields = customerStep.querySelectorAll("input[required], textarea[required]");
      for (const field of requiredFields) {
        if (!field.checkValidity()) {
          field.reportValidity();
          return;
        }
      }
      setCurrentStep(true);
    }

    continueButton.addEventListener("click", continueToPayment);
    paymentTab.addEventListener("click", continueToPayment);
    customerTab.addEventListener("click", () => setCurrentStep(false));
    form.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || customerStep.hidden || !event.target.matches("input, textarea")) return;
      event.preventDefault();
      continueToPayment();
    });

    form.querySelectorAll(".checkout-payment-option input[type='radio']").forEach((radio) => {
      radio.addEventListener("change", () => {
        form.querySelectorAll(".checkout-payment-option").forEach((option) => {
          option.classList.toggle("is-selected", option.querySelector("input[type='radio']").checked);
        });
      });
    });

    if (!cartItems.length) {
      container.innerHTML = '<p>Your bag is empty.</p>';
      document.querySelector("#pay-button").disabled = true;
      return;
    }

    const prepared = cartItems.map((item) => ({
      ...item,
      product: PRODUCTS.find((product) => product.id === item.productId),
    }));

    if (prepared.some((item) => !item.product)) {
      container.innerHTML = '<p>A product in your bag is unavailable.</p>';
      document.querySelector("#pay-button").disabled = true;
      return;
    }

    const getDiscountedPrice = (product) => Math.round(
      (product.price * (1 - product.discount / 100) + Number.EPSILON) * 100
    ) / 100;
    const total = prepared.reduce((sum, item) => sum + getDiscountedPrice(item.product) * item.quantity, 0);
    container.innerHTML = prepared.map(({ product, quantity }) => `
      <div class="checkout-item">
        <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
        <div class="checkout-item-copy">
          <span class="checkout-item-name">${escapeHtml(product.name)}</span>
          <span class="checkout-item-meta">Qty ${quantity} · ₹${getDiscountedPrice(product).toFixed(2)} each</span>
        </div>
        <strong class="checkout-item-price">₹${(getDiscountedPrice(product) * quantity).toFixed(2)}</strong>
      </div>
    `).join("");
    totalElement.textContent = `₹${total.toFixed(2)}`;
    const itemCountElement = document.querySelector("#checkout-item-count");
    if (itemCountElement) {
      itemCountElement.textContent = String(prepared.reduce((sum, item) => sum + item.quantity, 0));
    }
    document.querySelector("#pay-button").textContent = `Pay ${totalElement.textContent}`;

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!validateForm(form)) return;

      const button = document.querySelector("#pay-button");
      button.disabled = true;
      showStatus("Processing order...", false);

      const formData = new FormData(form);
      const payload = {
        customer_name: formData.get("customer_name"),
        customer_email: formData.get("customer_email"),
        customer_phone: formData.get("customer_phone"),
        shipping_address: formData.get("shipping_address"),
        payment_method: formData.get("payment_method"),
        items: cartItems.map((item) => ({
          product_id: item.productId,
          quantity: item.quantity,
        })),
      };

      try {
        const response = await fetch("/api/orders/place/", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken(),
          },
          body: JSON.stringify(payload),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "The order could not be placed.");

        localStorage.removeItem(CART_STORAGE_KEY);
        window.location.assign(`/checkout/success/${encodeURIComponent(data.order_number)}/`);
      } catch (error) {
        showStatus(error.message || "A server error occurred.", true);
        button.disabled = false;
      }
    });
  });
})();
