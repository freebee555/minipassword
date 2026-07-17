const state = document.getElementById("state");
const fillButton = document.getElementById("fill");
const optionsButton = document.getElementById("options");
const status = document.getElementById("status");

function showStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

chrome.storage.local.get(["username", "password"], (credentials) => {
  const hasCredentials = Boolean(credentials.username && credentials.password);
  state.textContent = hasCredentials ? "已配置用户名和密码" : "尚未配置用户名和密码";
  fillButton.disabled = !hasCredentials;
});

fillButton.addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab.id) {
    showStatus("无法获取当前页面", true);
    return;
  }

  try {
    const result = await chrome.tabs.sendMessage(tab.id, { type: "fill" });
    if (result?.filled) {
      showStatus("已填写当前页面");
    } else if (result?.found) {
      showStatus("登录字段已有内容");
    } else {
      showStatus("未找到可填写的密码输入框");
    }
  } catch {
    showStatus("当前页面不支持填写", true);
  }
});

optionsButton.addEventListener("click", () => {
  chrome.runtime.openOptionsPage();
});
