/**
 * Password hashing for the local demo auth: PBKDF2-HMAC-SHA256 with a random per-user salt.
 *
 * Uses Web Crypto when available. Browsers only expose `crypto.subtle` in secure contexts
 * (https:// or localhost), so when the app is opened over plain http on a LAN IP we fall back
 * to a pure-JS implementation that produces byte-identical results.
 */

export const PBKDF2_ITERATIONS = 100_000
const enc = new TextEncoder()

export const randomBytes = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n))
export const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
export const fromHex = (hex) => new Uint8Array(hex.match(/../g).map((h) => parseInt(h, 16)))
export const randomToken = (bytes = 24) => toHex(randomBytes(bytes))
export const newSalt = () => toHex(randomBytes(16))

/** Constant-time comparison of two hex strings. */
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Derive a hex hash from a password. */
export async function hashPassword(password, saltHex, iterations = PBKDF2_ITERATIONS) {
  const salt = fromHex(saltHex)
  const subtle = globalThis.crypto?.subtle
  if (subtle) {
    try {
      const key = await subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
      const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256)
      return toHex(new Uint8Array(bits))
    } catch {
      /* fall through to the JS implementation */
    }
  }
  return toHex(pbkdf2Sha256(enc.encode(password), salt, iterations, 32))
}

/** SHA-256 hex of a short string (used for one-time reset codes). */
export async function sha256Hex(text) {
  const subtle = globalThis.crypto?.subtle
  if (subtle) {
    try {
      return toHex(new Uint8Array(await subtle.digest('SHA-256', enc.encode(text))))
    } catch {
      /* fall through */
    }
  }
  return toHex(sha256(enc.encode(text)))
}

/* ---------------- Pure-JS SHA-256 / PBKDF2 fallback ---------------- */

const K = new Int32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
])
const IV = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]

function processBlock(H, bytes, off, W) {
  for (let i = 0; i < 16; i++) {
    const j = off + i * 4
    W[i] = (bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]
  }
  for (let i = 16; i < 64; i++) {
    const x = W[i - 15]
    const y = W[i - 2]
    const s0 = ((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)
    const s1 = ((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10)
    W[i] = (W[i - 16] + s0 + W[i - 7] + s1) | 0
  }
  let a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7]
  for (let i = 0; i < 64; i++) {
    const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))
    const ch = (e & f) ^ (~e & g)
    const t1 = (h + S1 + ch + K[i] + W[i]) | 0
    const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))
    const maj = (a & b) ^ (a & c) ^ (b & c)
    const t2 = (S0 + maj) | 0
    h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0
  }
  H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0
  H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0
}

/** Hash `msg`, continuing from state `init` that has already absorbed `prefixLen` bytes. */
function finish(init, msg, prefixLen, W) {
  const H = Int32Array.from(init)
  const len = msg.length
  const padded = new Uint8Array(((len + 9 + 63) >> 6) << 6)
  padded.set(msg)
  padded[len] = 0x80
  const bits = (prefixLen + len) * 8
  const end = padded.length
  padded[end - 5] = Math.floor(bits / 2 ** 32) & 0xff
  padded[end - 4] = (bits >>> 24) & 0xff
  padded[end - 3] = (bits >>> 16) & 0xff
  padded[end - 2] = (bits >>> 8) & 0xff
  padded[end - 1] = bits & 0xff
  for (let off = 0; off < padded.length; off += 64) processBlock(H, padded, off, W)
  const out = new Uint8Array(32)
  for (let i = 0; i < 8; i++) {
    out[i * 4] = H[i] >>> 24
    out[i * 4 + 1] = (H[i] >>> 16) & 0xff
    out[i * 4 + 2] = (H[i] >>> 8) & 0xff
    out[i * 4 + 3] = H[i] & 0xff
  }
  return out
}

export function sha256(bytes) {
  return finish(IV, bytes, 0, new Int32Array(64))
}

export function pbkdf2Sha256(password, salt, iterations, dkLen) {
  const W = new Int32Array(64)
  const key = password.length > 64 ? sha256(password) : password
  const ipad = new Uint8Array(64).fill(0x36)
  const opad = new Uint8Array(64).fill(0x5c)
  for (let i = 0; i < key.length; i++) {
    ipad[i] ^= key[i]
    opad[i] ^= key[i]
  }
  // Pre-absorb the padded key blocks once; each HMAC then costs one block per side.
  const iState = Int32Array.from(IV)
  const oState = Int32Array.from(IV)
  processBlock(iState, ipad, 0, W)
  processBlock(oState, opad, 0, W)
  const hmac = (msg) => finish(oState, finish(iState, msg, 64, W), 64, W)

  const blocks = Math.ceil(dkLen / 32)
  const out = new Uint8Array(blocks * 32)
  for (let bi = 1; bi <= blocks; bi++) {
    const first = new Uint8Array(salt.length + 4)
    first.set(salt)
    first.set([bi >>> 24, (bi >>> 16) & 0xff, (bi >>> 8) & 0xff, bi & 0xff], salt.length)
    let u = hmac(first)
    const t = u.slice()
    for (let it = 1; it < iterations; it++) {
      u = hmac(u)
      for (let j = 0; j < 32; j++) t[j] ^= u[j]
    }
    out.set(t, (bi - 1) * 32)
  }
  return out.slice(0, dkLen)
}
