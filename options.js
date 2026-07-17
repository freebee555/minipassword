const form = document.getElementById("credentials-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const clearButton = document.getElementById("clear");
const status = document.getElementById("status");

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

chrome.storage.local.get(["username", "password"], (credentials) => {
  usernameInput.value = credentials.username || "";
  passwordInput.value = credentials.password || "";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  chrome.storage.local.set({
    username: usernameInput.value,
    password: passwordInput.value
  }, () => {
    showStatus("配置已保存");
  });
});

clearButton.addEventListener("click", () => {
  chrome.storage.local.remove(["username", "password"], () => {
    form.reset();
    showStatus("配置已清除");
  });
});
