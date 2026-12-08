const VALID_NAME = "Rick";
const VALID_EMAIL = "rick@example.com";

const form = document.querySelector("form");
const nameInput = document.getElementById("traveler");
const emailInput = document.getElementById("email");
const emailError = document.getElementById("email-error");
const message = document.getElementById("form-message");

// Подія 1: натискання кнопки «Надіслати» (submit форми)
form.addEventListener("submit", (event) => {
  event.preventDefault(); // сторінка не перезавантажується

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();

  if (name === VALID_NAME && email === VALID_EMAIL) {
    message.textContent = `Вітаємо, ${name}! Заявку прийнято.`;
    message.className = "form-message success";
  } else {
    message.textContent = "Невірне ім'я або пошта. Спробуйте ще раз.";
    message.className = "form-message error";
  }
});

// Подія 2: втрата фокуса полем пошти — перевірка формату
emailInput.addEventListener("blur", () => {
  const value = emailInput.value.trim();
  const isValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  emailError.textContent = value && !isValid ? "Некоректний формат пошти" : "";
});

// Додаткове завдання: різні дії на ту саму подію (клік по кнопці) залежно від
// вибраного виміру - тільки через систему подій, без if чи switch.
// Клік створює подію з назвою "portal:<вимір>", а на кожен вимір підписана своя функція.
const portalButton = document.getElementById("open-portal");
const dimensionSelect = document.getElementById("dimension");
const portalOutput = document.getElementById("portal-output");

portalButton.addEventListener("click", () => {
  document.dispatchEvent(new CustomEvent(`portal:${dimensionSelect.value}`));
});

document.addEventListener("portal:c137", () => {
  portalOutput.textContent = "Портал до C-137 відкрито. Ласкаво просимо додому!";
  portalOutput.className = "portal-output portal-green";
});

document.addEventListener("portal:citadel", () => {
  portalOutput.textContent = "Цитадель Ріків вимагає перепустку. Охорона вже йде…";
  portalOutput.className = "portal-output portal-blue";
});

document.addEventListener("portal:unknown", () => {
  portalOutput.textContent = "Невідомий вимір… Координати нестабільні, тримайтеся!";
  portalOutput.className = "portal-output portal-pink";
});
