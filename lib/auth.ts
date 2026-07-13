// ===== シンプルなログイン認証 =====
// 個人利用ツール向け。ユーザー/パスワードは固定(環境変数 AUTH_USERS で上書き可)。
// セッションは HMAC 署名付きクッキーで保持し、改ざんを防ぐ。
// Web Crypto を使うため middleware(edge) と route handler(node) の双方で動作する。

export const SESSION_COOKIE = "nm_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 30; // 30日

const SECRET =
  process.env.AUTH_SECRET || "nm-baby-name-dev-secret-change-in-prod";

/** ユーザー資格情報。既定は admin/admin, inaishi/inaishi。 */
function getUsers(): Record<string, string> {
  if (process.env.AUTH_USERS) {
    try {
      const parsed = JSON.parse(process.env.AUTH_USERS);
      if (parsed && typeof parsed === "object") return parsed;
    } catch {
      /* ignore malformed */
    }
  }
  return { admin: "admin", inaishi: "inaishi" };
}

/** ユーザー名・パスワードの検証。 */
export function verifyCredentials(username: string, password: string): boolean {
  const users = getUsers();
  return (
    typeof username === "string" &&
    typeof password === "string" &&
    Object.prototype.hasOwnProperty.call(users, username) &&
    users[username] === password
  );
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function hmac(message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return toHex(sig);
}

/** セッショントークン(署名付き)を生成する。 */
export async function createSessionToken(username: string): Promise<string> {
  const payload = `${encodeURIComponent(username)}.${Date.now()}`;
  const sig = await hmac(payload);
  return `${payload}.${sig}`;
}

/** トークンを検証し、正当ならユーザー名を返す。不正なら null。 */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<string | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userEnc, ts, sig] = parts;
  const expected = await hmac(`${userEnc}.${ts}`);
  // 長さ一致 + 定数時間比較
  if (sig.length !== expected.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i++) diff |= sig.charCodeAt(i) ^ expected.charCodeAt(i);
  if (diff !== 0) return null;
  try {
    return decodeURIComponent(userEnc);
  } catch {
    return null;
  }
}
