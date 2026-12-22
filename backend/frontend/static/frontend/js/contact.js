(() => {
  const contactForm = document.querySelector("#contact-form");
  if (!contactForm) return;

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const status = document.querySelector("#contact-status");
    status.hidden = false;
    status.textContent = "Sending...";
    try {
      const formData = new FormData(contactForm);
      const response = await fetch("/api/contact/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData.entries())),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Message could not be sent.");
      }
      status.textContent = data.detail;
      contactForm.reset();
    } catch (error) {
      status.textContent = error.message;
    }
  });
})();
