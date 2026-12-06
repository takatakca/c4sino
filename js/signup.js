/* C4SINO — production safety gate. No collection before legal and backend approval. */
(function () {
  "use strict";
  const form = document.getElementById("signupForm");
  if (!form) return;
  const status = document.getElementById("formStatus");
  const button = document.getElementById("submitBtn");
  function unavailable() {
    if (status) {
      status.setAttribute("role", "status");
      status.textContent = "Registration is currently unavailable. No account has been created. Please do not enter personal information.";
      status.className = "form-status bad";
    }
  }
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    unavailable();
  });
  for (const field of form.querySelectorAll("input, select, textarea, button")) {
    field.disabled = true;
  }
  if (button) button.disabled = true;
  unavailable();
  const help = document.createElement("p");
  const link = document.createElement("a");
  link.href = "https://bienjouer.lotoquebec.com/fr/";
  link.textContent = "Responsible gambling resources / Ressources de jeu responsable";
  help.appendChild(link);
  form.insertAdjacentElement("afterend", help);
})();
