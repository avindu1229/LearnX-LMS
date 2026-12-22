// Tiny test helpers for the LearnX API end-to-end test (no extra packages: Node 20+ fetch).
export const BASE = process.env.API_URL ?? 'http://localhost:5296/api'

let passed = 0,
  failed = 0
const failures = []
let section = ''

export function part(name) {
  section = name
  console.log(`\n=== ${name} ===`)
}

export function check(name, ok, detail = '') {
  if (ok) {
    passed++
    console.log(`  PASS  ${name}`)
  } else {
    failed++
    failures.push(`${section}: ${name} ${detail}`)
    console.log(`  FAIL  ${name} ${detail}`)
  }
}

export function summary() {
  console.log(`\n${passed} passed, ${failed} failed`)
  for (const f of failures) console.log(`  - ${f}`)
  return failed
}

/** A signed-in (or anonymous) user with their own cookie. */
export class Client {
  constructor(name) {
    this.name = name
    this.cookie = ''
  }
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
  upload(p, form) {
    return this.req('POST', p, undefined, { form })
  }
  async login(email, password) {
    const r = await this.post('/auth/login', { email, password })
    if (r.status !== 200) throw new Error(`${this.name} login failed: ${r.status} ${JSON.stringify(r.data)}`)
    this.user = r.data
    return r.data
  }
}

/** A real one-page PDF with the given lines of text (enough for text extraction). */
export function makePdf(lines) {
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  const content = 'BT /F1 12 Tf 50 750 Td 16 TL ' + lines.map((l) => `(${esc(l)}) Tj T*`).join(' ') + ' ET'
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let out = '%PDF-1.4\n'
  const offsets = []
  objs.forEach((o, i) => {
    offsets.push(out.length)
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = out.length
  out +=
    `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` +
    offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new Blob([out], { type: 'application/pdf' })
}

export const rand = () => Math.random().toString(36).slice(2, 8)
