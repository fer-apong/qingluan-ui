/**
 * 复制到剪贴板（初始口令发放用）。
 *
 * ⚠️ navigator.clipboard 只在安全上下文（HTTPS / localhost）存在——
 *    青鸾Admin 是自托管交付，客户内网常见 http:// 局域网地址，那里
 *    clipboard 为 undefined。降级：临时 textarea + execCommand（文档站
 *    IconWall 同款，已验证）；两条路都失败返回 false，调用方明确提示，
 *    不静默。
 *
 * 只返回成功与否，不弹提示——反馈形态由调用方决定（按钮闪「已复制」
 * 或 toast）。
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* 安全上下文之外的拒绝走降级 */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
