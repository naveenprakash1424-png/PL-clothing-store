document.addEventListener("DOMContentLoaded", () => {
  const bagTile = document.querySelector("[data-profile-bag-tile]");
  const bagCount = document.querySelector("[data-profile-bag-count]");
  if (!bagTile || !bagCount) return;
  if (!window.PLStudio || typeof window.PLStudio.readCart !== "function") {
    throw new Error("The PL Studio cart reader is unavailable.");
  }

  const itemCount = window.PLStudio.readCart().reduce((total, item) => total + item.quantity, 0);
  bagCount.textContent = String(itemCount);
  bagTile.hidden = false;
});
