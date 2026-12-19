(async function () {
  const api = globalThis.browser || globalThis.chrome;

  const render = async () => {
    const { tutorial = {}, lastResetAt } = await api.storage.local.get(["tutorial", "lastResetAt"]);
    document.getElementById("tutorial").textContent = JSON.stringify(tutorial, null, 2);
    document.getElementById("last-reset").textContent = lastResetAt ? new Date(lastResetAt).toLocaleString() : "never";
  };

  for (const button of document.querySelectorAll("button")) {
    button.addEventListener("click", async () => {
      await api.runtime.sendMessage({ type: button.dataset.message, step: button.dataset.step });
      await render();
    });
  }

  await render();
})();
