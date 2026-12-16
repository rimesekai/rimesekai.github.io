/**
 * Component: Queued Top-Layer Snackbar Helper (snackbar.js)
 */
(function (global) {
  "use strict";

  const queue = [];
  let active = false;
  let timerId = 0;

  function ensureHost() {
    let host = document.getElementById("ui-assets-snackbar");
    if (!host) {
      host = document.createElement("div");
      host.id = "ui-assets-snackbar";
      host.className = "ui-snackbar";
      host.setAttribute("popover", "manual");
      host.setAttribute("role", "status");
      host.setAttribute("aria-live", "polite");
      host.innerHTML =
        '<span class="ui-snackbar__msg"></span>' +
        '<button type="button" class="ui-snackbar__action" hidden></button>';
      document.body.appendChild(host);
    }
    return host;
  }

  function flush() {
    if (active || queue.length === 0) return;
    const item = queue.shift();
    const host = ensureHost();
    const msgEl = host.querySelector(".ui-snackbar__msg");
    const actEl = host.querySelector(".ui-snackbar__action");

    msgEl.textContent = item.message;
    if (item.actionLabel) {
      actEl.hidden = false;
      actEl.textContent = item.actionLabel;
      actEl.onclick = () => {
        if (typeof item.onAction === "function") item.onAction();
        dismiss();
      };
    } else {
      actEl.hidden = true;
      actEl.onclick = null;
    }

    active = true;
    try {
      if (typeof host.showPopover === "function") host.showPopover();
      else host.hidden = false;
    } catch {
      host.hidden = false;
    }

    clearTimeout(timerId);
    timerId = setTimeout(dismiss, item.duration || 2600);
  }

  function dismiss() {
    clearTimeout(timerId);
    const host = document.getElementById("ui-assets-snackbar");
    if (host) {
      try {
        if (typeof host.hidePopover === "function") host.hidePopover();
        else host.hidden = true;
      } catch {
        host.hidden = true;
      }
    }
    active = false;
    if (queue.length > 0) setTimeout(flush, 90);
  }

  function show(message, options = {}) {
    queue.push({ message, ...options });
    flush();
  }

  global.UIAssetsSnackbar = { show, dismiss };
})(typeof window !== "undefined" ? window : globalThis);
