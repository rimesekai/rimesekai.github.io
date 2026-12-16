/**
 * UI Assets — Shape-Following M3 Ripple Micro-Library (ripple.js)
 * 提炼自 materialwebunofficial/antigravity-themes (src/theme-host.js)
 *
 * 特点：
 * - 零依赖、无需改变宿主 DOM 结构，不污染宿主 overflow: hidden
 * - 在顶层固定层 (#ui-ripple-layer) 创建裁剪框，每帧同步宿主 box 与动态 border-radius
 * - 完美匹配按压圆角闭合（如 20px -> 12px）弹簧动画，涟漪边缘绝不溢出或闪烁方角
 * - 自动遵循 prefers-reduced-motion: reduce 与 [data-motion="none"] / [data-ripple="off"]
 *
 * 用法：
 *   1. 默认自动挂载 [data-ripple] 或 button / [role="button"]；
 *   2. 可通过 UIAssetsRipple.attach({ selector: '.my-btn', opacity: 0.1 }) 自定义目标与透明度。
 */
(function (global) {
  "use strict";

  const DEFAULT_SELECTOR =
    '[data-ripple], button:not([data-ripple="off"]), a[href][data-ripple], [role="button"]:not([data-ripple="off"])';

  let rippleLayer = null;
  let bound = false;
  let activeConfig = {
    selector: DEFAULT_SELECTOR,
    exclude: '.m3-switch, .ui-m3-switch, [data-ripple="off"]',
    opacity: 0.1,
    durationIn: 225,
    durationFade: 150,
    disabledCheck: null,
  };

  const reducedMotion =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : null;

  function isMotionDisabled() {
    if (reducedMotion?.matches) return true;
    const root = document.documentElement;
    if (root.getAttribute("data-motion") === "none") return true;
    if (root.getAttribute("data-md-theme") === "paper") {
      return true;
    }
    return false;
  }

  function ensureLayer() {
    if (rippleLayer?.isConnected) return rippleLayer;
    rippleLayer = document.createElement("div");
    rippleLayer.id = "ui-ripple-layer";
    rippleLayer.setAttribute("aria-hidden", "true");
    rippleLayer.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:2147482000;contain:strict;";
    document.body.appendChild(rippleLayer);
    return rippleLayer;
  }

  function onPointerDown(e) {
    if (e.button !== 0 || isMotionDisabled()) return;
    if (activeConfig.disabledCheck && activeConfig.disabledCheck(e)) return;

    const target = e.target instanceof Element ? e.target.closest(activeConfig.selector) : null;
    if (!target || (activeConfig.exclude && target.matches(activeConfig.exclude))) return;
    if (target.disabled || target.getAttribute("aria-disabled") === "true") return;

    const x = e.clientX;
    const y = e.clientY;
    const start = performance.now();
    let released = false;
    let onRelease = null;

    const release = () => {
      released = true;
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointercancel", release, true);
      onRelease?.();
    };
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);

    requestAnimationFrame(() => {
      if (!target.isConnected) return;
      const box = target.getBoundingClientRect();
      if (box.width < 8 || box.height < 8) return;
      const cs = getComputedStyle(target);
      const layer = ensureLayer();

      const clip = document.createElement("div");
      clip.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px;border-radius:${cs.borderRadius};overflow:hidden;`;

      const endR = Math.hypot(box.width, box.height) / 2 + 16;
      const startScale = (Math.max(box.width, box.height) * 0.3) / endR;
      const cx = box.width / 2;
      const cy = box.height / 2;

      const ink = document.createElement("div");
      ink.style.cssText = `position:absolute;left:${cx - endR}px;top:${cy - endR}px;width:${endR * 2}px;height:${endR * 2}px;border-radius:50%;background:${cs.color};opacity:0;`;

      clip.appendChild(ink);
      layer.appendChild(clip);

      ink.animate(
        [
          { transform: `translate(${x - box.left - cx}px, ${y - box.top - cy}px) scale(${startScale})` },
          { transform: "none" },
        ],
        { duration: activeConfig.durationIn, easing: "cubic-bezier(0.4, 0, 0.2, 1)", fill: "forwards" }
      );
      ink.animate([{ opacity: 0 }, { opacity: activeConfig.opacity }], {
        duration: 75,
        fill: "forwards",
      });

      const fadeOut = () => {
        const wait = Math.max(0, activeConfig.durationIn - (performance.now() - start));
        setTimeout(() => {
          ink
            .animate([{ opacity: activeConfig.opacity }, { opacity: 0 }], {
              duration: activeConfig.durationFade,
              fill: "forwards",
            })
            .finished.finally(() => clip.remove());
          setTimeout(() => clip.remove(), activeConfig.durationFade + 250);
        }, wait);
      };

      if (released) fadeOut();
      else onRelease = fadeOut;

      const follow = () => {
        if (!clip.isConnected || !target.isConnected) return;
        const b = target.getBoundingClientRect();
        clip.style.left = `${b.left}px`;
        clip.style.top = `${b.top}px`;
        clip.style.width = `${b.width}px`;
        clip.style.height = `${b.height}px`;
        clip.style.borderRadius = getComputedStyle(target).borderRadius;
        requestAnimationFrame(follow);
      };
      requestAnimationFrame(follow);
    });
  }

  function attach(options) {
    if (options) Object.assign(activeConfig, options);
    if (!bound) {
      bound = true;
      window.addEventListener("pointerdown", onPointerDown, true);
    }
    return { detach };
  }

  function detach() {
    if (bound) {
      bound = false;
      window.removeEventListener("pointerdown", onPointerDown, true);
    }
    rippleLayer?.remove();
    rippleLayer = null;
  }

  global.UIAssetsRipple = { attach, detach };

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => attach());
    } else {
      attach();
    }
  }
})(typeof window !== "undefined" ? window : globalThis);
