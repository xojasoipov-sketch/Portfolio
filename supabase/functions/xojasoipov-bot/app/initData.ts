/**
 * Telegram signs what it hands a mini app with a key derived from the bot
 * token (core.telegram.org/bots/webapps, "Validating data received via the
 * Mini App"). Anything that fails the check is a stranger, whatever it claims.
 */
export interface AppUser {
  id: number;
  first_name?: string;
  username?: string;
}

const MAX_AGE_S = 24 * 3600;
const enc = new TextEncoder();

async function hmac(key: Uint8Array<ArrayBuffer>, text: string): Promise<Uint8Array<ArrayBuffer>> {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(text)));
}

export async function signInitData(fields: [string, string][], token: string): Promise<string> {
  const text = fields
    .map(([k, v]) => `${k}=${v}`)
    .sort()
    .join("\n");
  const secret = await hmac(enc.encode("WebAppData"), token);
  return [...(await hmac(secret, text))].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function verifyInitData(raw: string, token: string, now = Date.now()): Promise<AppUser | null> {
  const params = new URLSearchParams(raw);
  const given = params.get("hash") ?? "";
  params.delete("hash");
  const want = await signInitData([...params], token);
  if (given.length !== want.length) return null;
  let diff = 0;
  for (let i = 0; i < want.length; i++) diff |= given.charCodeAt(i) ^ want.charCodeAt(i);
  if (diff !== 0) return null;

  const age = now / 1000 - Number(params.get("auth_date"));
  if (!(age < MAX_AGE_S && age > -300)) return null; // NaN fails too
  try {
    const user = JSON.parse(params.get("user") ?? "");
    return Number.isSafeInteger(user?.id) && !user.is_bot ? user : null;
  } catch {
    return null;
  }
}
