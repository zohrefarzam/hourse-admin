// Signed, expiring session cookie. Uses Web Crypto so it works in both proxy and server actions.
export const SESSION_COOKIE = "ht_session";
export const SESSION_TTL_S = 60 * 60 * 8;

const enc = new TextEncoder();

async function sign(payload: string): Promise<string> {
  const secret = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || "";
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payload)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export async function createToken(): Promise<string> {
  const exp = String(Math.floor(Date.now() / 1000) + SESSION_TTL_S);
  return `${exp}.${await sign(exp)}`;
}

export async function verifyToken(token: string | undefined): Promise<boolean> {
  if (!token || !(process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD)) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now() / 1000) return false;
  return safeEqual(sig, await sign(exp));
}

export function credentialsMatch(user: string, pass: string) {
  const u = process.env.ADMIN_USERNAME;
  const p = process.env.ADMIN_PASSWORD;
  if (!u || !p) return false;
  return safeEqual(user, u) && safeEqual(pass, p);
}
