(() => {
  const contactForm = document.querySelector("#contact-form");
  if (!contactForm) return;

  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = document.querySelector("#contact-status");
    status.textContent = "This frontend-only demo does not send or store submissions.";
    status.hidden = false;
  });
})();
