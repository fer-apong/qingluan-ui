import { inject, provide, ref, type InjectionKey, type Ref } from "vue";

/* ============================================================
   图标 sprite 路径
   ─────────────────────────────────────────────────────────
   组件不能假设 sprite 放在哪个 URL —— 包安装位置、静态资源
   前缀、CDN 路径都可能不同。所以路径通过 provide/inject 传，
   在应用根组件挂一次即可：

     // App.vue
     import { provideIconSprite } from 'ui-standards'
     provideIconSprite('/node_modules/ui-standards/src/icons')

   不提供时的回退是 '/icons'（把图标复制到 public/icons 的
   项目用这个默认值就够）。

   为什么用 provide/inject 而不是模块级单例：
   SSR 下模块在多个请求间共享，一旦某个请求改了路径，
   会污染其他请求的渲染结果。
   ============================================================ */

const ICON_SPRITE_KEY: InjectionKey<Ref<string>> = Symbol("ui-icon-sprite");

const DEFAULT_SPRITE = "/icons";

/**
 * 在应用根组件的 setup 里同步调用一次。
 * 必须同步 —— provide 只在 setup 的执行阶段有效。
 */
export function provideIconSprite(path: string): void {
  provide(ICON_SPRITE_KEY, ref(path.replace(/\/+$/, "")));
}

/** 组件内部使用：读取注入的路径，没有则回退默认值 */
export function useIconSprite(): Ref<string> {
  // 第三个参数 true 表示把默认值当工厂函数调用。
  // 不能直接传 ref() 实例 —— 那样所有组件会共享同一个 Ref。
  return inject(
    ICON_SPRITE_KEY,
    () => ref(DEFAULT_SPRITE),
    true,
  );
}
