/** 统一错误结构（契约公共模型）：message 一律中文、直接给原因与修法。 */
export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

/** 401 统一出口：订阅方（App）负责跳登录页。返回退订函数。 */
type UnauthorizedListener = () => void;
let unauthorizedListener: UnauthorizedListener | null = null;

export function onUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListener = listener;
  return () => {
    if (unauthorizedListener === listener) {
      unauthorizedListener = null;
    }
  };
}

async function parseError(response: Response): Promise<ApiError> {
  const payload = (await response.json().catch(() => null)) as
    | { code?: string; message?: string }
    | null;
  return new ApiError(
    payload?.code ?? "UNKNOWN",
    payload?.message ?? "请求失败，请稍后重试",
    response.status,
  );
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  // CSRF 纵深第二道：全部请求带自定义头（后端过滤器对写方法强校验）
  const isForm = init?.body instanceof FormData;
  const headers: Record<string, string> = {
    "X-Requested-With": "XMLHttpRequest",
    ...(init?.body !== undefined && !isForm ? { "Content-Type": "application/json" } : {}),
    ...((init?.headers as Record<string, string>) ?? {}),
  };
  const response = await fetch(`/api${path}`, {
    ...init,
    credentials: "include",
    headers,
  });

  if (response.status === 401) {
    const error = await parseError(response);
    unauthorizedListener?.();
    throw error;
  }
  if (response.status === 204) {
    return undefined as T;
  }
  if (!response.ok) {
    throw await parseError(response);
  }
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  put: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "PUT",
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  /** multipart 上传（FormData 直接作 body，浏览器自动设 Content-Type 边界） */
  postForm: <T>(path: string, form: FormData) => request<T>(path, { method: "POST", body: form }),
  /**
   * 鉴权下载（审计 CSV 等流式接口）：fetch 带 cookie → blob → 临时
   * <a> 触发浏览器保存。下载走鉴权流式接口的裁定 —— 不能给 <a href>
   * 直链（cookie 之外还要带 CSRF 头，且 401 需要走统一出口）。
   * 404/403 等错误响应先按 JSON 解析成中文错误，不落成损坏的 csv 文件。
   */
  download: async (path: string, fallbackName: string): Promise<void> => {
    const response = await fetch(`/api${path}`, {
      credentials: "include",
      headers: { "X-Requested-With": "XMLHttpRequest" },
    });
    if (!response.ok) {
      throw await parseError(response);
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download =
      response.headers.get("Content-Disposition")?.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i)?.[1] ??
      fallbackName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  },
};
