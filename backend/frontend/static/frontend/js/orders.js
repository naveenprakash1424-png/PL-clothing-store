(() => {
  const csrfInput = document.querySelector("[name=csrfmiddlewaretoken]");
  const csrfToken = csrfInput ? csrfInput.value : "";
  const filterTabs = Array.from(document.querySelectorAll(".orders-tab"));
  const dateFrom = document.querySelector("#orders-date-from");
  const dateTo = document.querySelector("#orders-date-to");
  const clearFiltersLink = document.querySelector("#orders-clear-filter");
  const emptyState = document.querySelector("#orders-empty-state");
  const statusMessage = document.querySelector("#orders-history-status");
  let confirmingButton = null;

  function formatDate(value) {
    const parts = value.split("-");
    if (parts.length !== 3) return value;
    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    if (!year || month < 1 || month > 12 || day < 1 || day > 31) return value;

    const lastTwoDigits = day % 100;
    const suffix = lastTwoDigits >= 11 && lastTwoDigits <= 13
      ? "th"
      : day % 10 === 1
        ? "st"
        : day % 10 === 2
          ? "nd"
          : day % 10 === 3
            ? "rd"
            : "th";
    return `${day}${suffix} ${monthNames[month - 1]} ${year}`;
  }

  document.querySelectorAll("[data-order-date-display]").forEach((dateElement) => {
    dateElement.textContent = formatDate(dateElement.dateTime);
  });

  function selectedFilter() {
    const activeTab = filterTabs.find((tab) => tab.getAttribute("aria-selected") === "true");
    return activeTab ? activeTab.dataset.orderFilter : "all";
  }

  function filterOrders() {
    const activeFilter = selectedFilter();
    const from = dateFrom.value;
    const to = dateTo.value;
    let visibleCount = 0;

    document.querySelectorAll("[data-order-card]").forEach((card) => {
      const orderDate = card.dataset.orderDate;
      const matchesStatus = activeFilter === "all" || card.dataset.orderStatus === activeFilter;
      const matchesFrom = !from || orderDate >= from;
      const matchesTo = !to || orderDate <= to;
      const visible = matchesStatus && matchesFrom && matchesTo;
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    });

    emptyState.hidden = visibleCount > 0;
    clearFiltersLink.hidden = !from && !to;
  }

  function selectAllOrders() {
    dateFrom.value = "";
    dateTo.value = "";
    filterTabs.forEach((tab) => {
      tab.setAttribute("aria-selected", String(tab.dataset.orderFilter === "all"));
    });
    filterOrders();
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      filterTabs.forEach((item) => item.setAttribute("aria-selected", String(item === tab)));
      filterOrders();
    });
  });

  dateFrom.addEventListener("change", filterOrders);
  dateTo.addEventListener("change", filterOrders);
  clearFiltersLink.addEventListener("click", (event) => {
    event.preventDefault();
    selectAllOrders();
  });
  document.querySelector("#orders-show-all").addEventListener("click", selectAllOrders);

  function resetCancelConfirmation(button) {
    button.dataset.confirming = "false";
    button.classList.remove("is-confirming");
    button.replaceChildren();
    const icon = document.createElement("span");
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "✕";
    button.append(icon, document.createTextNode(" Cancel order"));
    if (confirmingButton === button) confirmingButton = null;
  }

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (confirmingButton && (!(target instanceof Element) || !target.closest(".order-cancel-button"))) {
      resetCancelConfirmation(confirmingButton);
    }
  });

  function markOrderCancelled(card) {
    card.dataset.orderStatus = "cancelled";
    card.dataset.orderTotal = "0.00";
    card.classList.add("is-cancelled");

    card.querySelectorAll("[data-item-status-text]").forEach((status) => {
      status.textContent = "Cancelled";
      status.classList.remove("status-processing", "status-delivered");
      status.classList.add("status-cancelled");
    });
    card.querySelectorAll("[data-item-date-label]").forEach((label) => {
      label.textContent = "Cancelled on";
    });
    card.querySelectorAll("[data-item-date-value]").forEach((date) => {
      date.textContent = "Date unavailable";
    });

    const invoiceButton = card.querySelector(".invoice-button");
    if (invoiceButton) invoiceButton.remove();

    const cancelCell = card.querySelector(".order-history-cancel-cell");
    if (cancelCell) cancelCell.remove();
    card.querySelector(".order-history-footer").classList.add("order-history-footer-cancelled");
    card.querySelector("[data-payment-copy]").textContent = "Order cancelled";
    card.querySelector("[data-order-total-display]").textContent = "₹0.00";
  }

  document.querySelectorAll(".order-cancel-button").forEach((button) => {
    button.addEventListener("click", async () => {
      if (button.dataset.confirming !== "true") {
        if (confirmingButton && confirmingButton !== button) {
          resetCancelConfirmation(confirmingButton);
        }
        confirmingButton = button;
        button.dataset.confirming = "true";
        button.classList.add("is-confirming");
        button.textContent = "Confirm cancel";
        return;
      }

      const card = button.closest("[data-order-card]");
      button.disabled = true;
      button.textContent = "Cancelling...";
      statusMessage.hidden = true;

      try {
        const response = await fetch(`/api/orders/${encodeURIComponent(button.dataset.orderNumber)}/status/`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrfToken,
          },
          body: JSON.stringify({ status: "cancelled" }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || "Order cancellation failed.");
        if (data.status !== "cancelled") throw new Error("The order was not cancelled.");

        markOrderCancelled(card);
        confirmingButton = null;
        statusMessage.textContent = `Order ${data.order_number} cancelled.`;
        statusMessage.hidden = false;
        filterOrders();
      } catch (error) {
        statusMessage.textContent = error.message || "Order cancellation failed.";
        statusMessage.hidden = false;
        button.disabled = false;
        resetCancelConfirmation(button);
      }
    });
  });

  filterOrders();
})();
