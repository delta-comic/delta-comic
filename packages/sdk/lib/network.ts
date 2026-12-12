import { withDiagnostic, type DiagnosticRecorder } from './diagnostic.js'

/** 传给 `ctx.network.request` 的请求描述。 */
export interface ClientNetworkRequest {
  /** 请求目标，可使用 URL、地址字符串或已有 Request 对象。 */
  readonly url: RequestInfo | URL
  /** 标准 Fetch 初始化参数，可传请求头、请求体和取消信号。 */
  readonly init?: RequestInit
}

/** 插件使用的网络接口。返回标准 Response，调用方仍需检查 `response.ok`。 */
export interface ClientNetwork {
  /**
   * 发起指定请求；默认实现记录方法、地址和耗时，避免在 URL 中携带密钥。
   * @param request 目标地址或 Request，以及可选的 Fetch 初始化参数。
   */
  request(request: ClientNetworkRequest): Promise<Response>
  /**
   * 发起 GET 请求，使用 `init.signal` 关联调用方的取消操作。
   * @param url 请求地址。
   * @param init 可设置请求头和取消信号，默认实现会将方法设为 GET。
   */
  get(url: string | URL, init?: RequestInit): Promise<Response>
  /**
   * 发起 POST 请求。请求体通过第二个参数传入，JSON 数据需由调用方序列化。
   * @param url 提交的目标地址。
   * @param body 实际发送的正文，优先于 `init.body`。
   * @param init 请求头、取消信号等选项，方法由默认实现设为 POST。
   */
  post(url: string | URL, body?: BodyInit | null, init?: RequestInit): Promise<Response>
}

/** 为指定插件创建使用 Fetch 的网络接口，并将请求结果写入诊断记录。 */
export const createClientNetwork = (
  diagnostics: DiagnosticRecorder,
  pluginId: string,
): ClientNetwork => {
  const request = ({ url, init }: ClientNetworkRequest) =>
    withDiagnostic(diagnostics, 'client network request', () => fetch(url, init), {
      pluginId,
      method: init?.method ?? 'GET',
      url: String(url),
    })

  return {
    request,
    get: (url, init) => request({ url, init: { ...init, method: 'GET' } }),
    post: (url, body, init) => request({ url, init: { ...init, body, method: 'POST' } }),
  }
}