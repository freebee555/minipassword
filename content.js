const usernameTypes = new Set(["email", "text", "tel", "url"]);
const usernameHints = /user|login|email|account|name|账号|用户名|邮箱/i;

function isVisible(element) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden";
}

function isEditable(element) {
  return !element.disabled && !element.readOnly && isVisible(element);
}

function setInputValue(input, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  if (setter) {
    setter.call(input, value);
  } else {
    input.value = value;
  }
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

function findUsername(scope) {
  const candidates = [...scope.querySelectorAll("input")].filter((input) => {
    const type = (input.type || "text").toLowerCase();
    return usernameTypes.has(type) && isEditable(input);
  });

  return candidates.sort((first, second) => {
    const firstText = `${first.autocomplete} ${first.name} ${first.id} ${first.placeholder}`;
    const secondText = `${second.autocomplete} ${second.name} ${second.id} ${second.placeholder}`;
    const firstScore = (first.autocomplete === "username" ? 4 : 0) + (usernameHints.test(firstText) ? 2 : 0) + (first.type === "email" ? 1 : 0);
    const secondScore = (second.autocomplete === "username" ? 4 : 0) + (usernameHints.test(secondText) ? 2 : 0) + (second.type === "email" ? 1 : 0);
    return secondScore - firstScore;
  })[0];
}

function fillForm(username, password) {
  const passwordInputs = [...document.querySelectorAll('input[type="password"]')].filter(isEditable);
  if (!passwordInputs.length) {
    return false;
  }

  const passwordInput = passwordInputs[0];
  const scope = passwordInput.form || document;
  const usernameInput = findUsername(scope);
  let filled = false;

  if (usernameInput && !usernameInput.value) {
    setInputValue(usernameInput, username);
    filled = true;
  }
  if (!passwordInput.value) {
    setInputValue(passwordInput, password);
    filled = true;
  }

  return filled;
}

function fillFromStorage() {
  chrome.storage.local.get(["username", "password"], (credentials) => {
    if (credentials.username && credentials.password) {
      fillForm(credentials.username, credentials.password);
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "fill") {
    return;
  }
  chrome.storage.local.get(["username", "password"], (credentials) => {
    const filled = Boolean(credentials.username && credentials.password) && fillForm(credentials.username, credentials.password);
    sendResponse({ filled });
  });
  return true;
});

fillFromStorage();
chrome.storage.onChanged.addListener(fillFromStorage);

let observerTimer;
const observer = new MutationObserver(() => {
  clearTimeout(observerTimer);
  observerTimer = setTimeout(fillFromStorage, 100);
});
observer.observe(document.documentElement, { childList: true, subtree: true });
