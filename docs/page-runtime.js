/* ============================================================
   页面脚本生命周期
   ------------------------------------------------------------
   文档站切换页面时只替换右侧内容，左侧导航不重载。页面自己的内联脚本
   会跟着新内容重新执行，但旧页面挂在 document / window 上的监听器不会
   自动消失 —— 它们闭包里引用的节点已经被替换掉，下一次主题切换或窗口
   缩放就会读到 null 并抛错。

   所以页面脚本把「跨页面存活的监听」注册到这里，切页时统一解绑：

     DocsPage.on(document, "themechange", render);
     DocsPage.on(window, "resize", measure);
     DocsPage.observe(observer);
     DocsPage.timeout(fn, 2600);

   元素上的监听不用登记 —— 节点被替换时会一起消失。

   ⚠️ 本文件必须在页面脚本之前加载（<head> 里，同步、非 module）。
   ⚠️ 它只服务文档站，不进发布包。
   ============================================================ */
(function () {
  "use strict";

  var cleanups = [];

  function push(fn) {
    cleanups.push(fn);
  }

  window.DocsPage = {
    /** 注册全局监听，切页时自动解绑 */
    on: function (target, type, handler, options) {
      target.addEventListener(type, handler, options);
      push(function () { target.removeEventListener(type, handler, options); });
      return handler;
    },

    /**
     * 「页面内容就绪」回调。
     *
     * 直接用 window.load 在软导航下不会触发 —— 那一次 load 在首屏就
     * 已经过去了，切页后新脚本注册的 load 监听永远等不到。这里判断
     * 文档状态：已经 complete 就立刻执行，否则挂 load。
     */
    ready: function (fn) {
      if (document.readyState === "complete") {
        window.setTimeout(fn, 0);
        return;
      }
      window.addEventListener("load", fn, { once: true });
      push(function () { window.removeEventListener("load", fn); });
    },

    /** 登记 ResizeObserver / IntersectionObserver 等需要 disconnect 的对象 */
    observe: function (observer) {
      push(function () { observer.disconnect(); });
      return observer;
    },

    /** 登记定时器，切页时自动清除 */
    timeout: function (fn, ms) {
      var id = window.setTimeout(fn, ms);
      push(function () { window.clearTimeout(id); });
      return id;
    },

    /** 解绑本页注册的全部监听与观察者。切页前调用，不重复调用即可。 */
    cleanup: function () {
      while (cleanups.length) {
        var fn = cleanups.pop();
        try {
          fn();
        } catch (e) {
          /* 单个清理失败不阻塞其它清理 */
        }
      }
    },
  };
})();
