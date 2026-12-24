// Talks to the backend, like a browser does.
export const BASE = process.env.API_URL ?? 'http://localhost:5296/api'

/** A signed-in (or anonymous) user with their own cookie. */
export class Client {
  constructor(name) {
    this.name = name
    this.cookie = ''
  }

  /** Sends one request. The sign-in cookie is kept, just like in a browser. */
  async req(method, path, body, { form } = {}) {
    const headers = {}
    if (this.cookie) headers.cookie = this.cookie
    let payload
    if (form) payload = form
    else if (body !== undefined) {
      headers['content-type'] = 'application/json'
      payload = JSON.stringify(body)
    }
    const res = await fetch(BASE + path, { method, headers, body: payload, redirect: 'manual' })
    const set = res.headers.get('set-cookie')
    if (set) {
      const m = /learnx_session=[^;]*/.exec(set)
      if (m) this.cookie = m[0]
    }
    const text = await res.text()
    let data = null
    try {
      data = text ? JSON.parse(text) : null
    } catch {
      data = text
    }
    return { status: res.status, data, headers: res.headers }
  }

  // Short names for the usual requests.
  get(p) {
    return this.req('GET', p)
  }
  post(p, b = {}) {
    return this.req('POST', p, b)
  }
  put(p, b = {}) {
    return this.req('PUT', p, b)
  }
  del(p) {
    return this.req('DELETE', p)
  }

  /** Sends a file. */
  upload(p, form) {
    return this.req('POST', p, undefined, { form })
  }

  /** Signs in, and stops the test if that fails. */
  async login(email, password) {
    const r = await this.post('/auth/login', { email, password })
    if (r.status !== 200) throw new Error(`${this.name} login failed: ${r.status} ${JSON.stringify(r.data)}`)
    this.user = r.data
    return r.data
  }
}
