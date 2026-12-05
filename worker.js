import { handleDiagnostikaRequest } from './worker-diagnostika.js';
const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
};
const SECURITY_HEADERS = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: JSON_HEADERS,
  });
}

function errorResponse(message, status = 400) {
  return jsonResponse({ error: message }, status);
}

function rateLimitResponse(message, retryAfterSeconds) {
  return new Response(JSON.stringify({ error: message }), {
    status: 429,
    headers: {
      ...JSON_HEADERS,
      "retry-after": String(retryAfterSeconds),
    },
  });
}

async function enforceCacheRateLimit(request, scope, identity, limit, windowSeconds, message) {
  if (typeof caches === "undefined" || !caches.default) {
    console.error("Cloudflare Cache API is unavailable for rate limiting.");
    return errorResponse("Защита от частых запросов временно недоступна.", 503);
  }

  try {
    const now = Math.floor(Date.now() / 1000);
    const bucket = Math.floor(now / windowSeconds);
    const retryAfterSeconds = Math.max(1, (bucket + 1) * windowSeconds - now);
    const identityHash = (await digestBase64(`${scope}\n${identity}`))
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/g, "");
    const cacheUrl = new URL(
      `/_worker-rate-limit/${scope}/${identityHash}/${bucket}`,
      request.url,
    );
    const cacheKey = new Request(cacheUrl, { method: "GET" });
    const cachedCount = await caches.default.match(cacheKey);
    const count = cachedCount ? Number(await cachedCount.text()) : 0;
    if (!Number.isSafeInteger(count) || count < 0) {
      throw new Error("Invalid cached rate-limit counter.");
    }
    if (count >= limit) {
      return rateLimitResponse(message, retryAfterSeconds);
    }

    await caches.default.put(cacheKey, new Response(String(count + 1), {
      headers: {
        "cache-control": `public, max-age=${retryAfterSeconds}`,
        "content-type": "text/plain; charset=utf-8",
      },
    }));
    return null;
  } catch (error) {
    console.error("Cloudflare Cache API rate limiting failed.", error);
    return errorResponse("Защита от частых запросов временно недоступна.", 503);
  }
}

function withSecurityHeaders(response) {
  const headers = new Headers(response.headers);
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function readJson(request) {
  try {
    const body = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return null;
    }
    return body;
  } catch {
    return null;
  }
}

function boundedLimit(value, fallback = 50) {
  const parsed = Number.parseInt(value || "", 10);
  return Number.isInteger(parsed) ? Math.min(Math.max(parsed, 1), 100) : fallback;
}

const SESSION_COOKIE_NAME = "gornitsa_session";
const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;
const PRESENCE_TTL_SECONDS = 120; // 2 minutes - users appear online for this duration after last activity
const PASSWORD_HASH_ITERATIONS = 100000;
const RESET_CODE_TTL_SECONDS = 10 * 60;
const RESET_CODE_COOLDOWN_SECONDS = 60;
const SEEDED_ACCOUNTS = [
  {
    id: "1001",
    email: "olvet9999@gmail.com",
    role: "user",
    passwordHash: "pbkdf2_sha256$100000$zRjwQS3vq05jzyIfk0gQJw==$kmHOWT1Pm7qfNAU2m1raCBlmL4MbJBrSl2nCIMZr7dw=",
  },
  {
    id: "1002",
    email: "king.kingparadise@gmail.com",
    role: "user",
    passwordHash: "pbkdf2_sha256$100000$lMq+8TCbTDP2f0hRpmKkCA==$QjpZBl9bIEBR38YGiERIUkd/eL4dySZ8I9TzuTk38ds=",
  },
  {
    id: "1003",
    email: "tataole@gmail.com",
    role: "admin",
    passwordHash: "pbkdf2_sha256$100000$urD7Up6YG8XI5ZIj91sO2g==$eHN5QJyxqYuIksqpcoXDjRVNWI8CyEcsgeLc/JB1BmU=",
  },
];
const accountSeedPromises = new WeakMap();

function bytesToBase64(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(value) {
  try {
    return Uint8Array.from(atob(value), character => character.charCodeAt(0));
  } catch {
    return null;
  }
}

async function derivePasswordHash(password, salt, iterations = PASSWORD_HASH_ITERATIONS) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    key,
    256,
  );
  return bytesToBase64(new Uint8Array(bits));
}

async function createPasswordHash(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await derivePasswordHash(password, salt);
  return `pbkdf2_sha256$${PASSWORD_HASH_ITERATIONS}$${bytesToBase64(salt)}$${hash}`;
}

async function verifyPassword(password, encodedHash) {
  if (typeof encodedHash !== "string") return false;
  const [algorithm, iterationsText, saltText, expectedHash] = encodedHash.split("$");
  const iterations = Number(iterationsText);
  const salt = base64ToBytes(saltText || "");
  if (algorithm !== "pbkdf2_sha256" ||
      iterations !== PASSWORD_HASH_ITERATIONS ||
      !salt || !expectedHash) {
    return false;
  }
  const actualHash = await derivePasswordHash(password, salt, iterations);
  const actual = new TextEncoder().encode(actualHash);
  const expected = new TextEncoder().encode(expectedHash);
  if (actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < actual.length; index += 1) {
    difference |= actual[index] ^ expected[index];
  }
  return difference === 0;
}

async function digestBase64(value) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return bytesToBase64(new Uint8Array(bytes));
}

async function ensureSeedAccounts(env) {
  let pending = accountSeedPromises.get(env);
  if (!pending) {
    pending = (async () => {
      const now = Math.floor(Date.now() / 1000);
      for (const account of SEEDED_ACCOUNTS) {
        await env.DB.prepare(
          `INSERT OR IGNORE INTO users
           (id, email, password_hash, role, coins, updated_at)
           VALUES (?, ?, ?, ?, 800, ?)`,
        ).bind(
          account.id,
          account.email,
          account.passwordHash,
          account.role,
          now,
        ).run();
      }
    })();
    accountSeedPromises.set(env, pending);
    pending.catch(() => accountSeedPromises.delete(env));
  }
  return pending;
}

function readSessionToken(request) {
  const cookieHeader = request.headers.get("cookie") || "";
  const cookie = cookieHeader.split(";").map(item => item.trim())
    .find(item => item.startsWith(`${SESSION_COOKIE_NAME}=`));
  return cookie ? cookie.slice(SESSION_COOKIE_NAME.length + 1) : "";
}

async function getAuthSession(request, env) {
  const token = readSessionToken(request);
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(token)) return null;
  const sessionHash = await digestBase64(token);
  const now = Math.floor(Date.now() / 1000);
  const result = await env.DB.prepare(
    `SELECT users.id, users.email, users.role, auth_sessions.expires_at
     FROM auth_sessions JOIN users ON users.id = auth_sessions.user_id
     WHERE auth_sessions.session_hash = ? AND auth_sessions.expires_at > ?`,
  ).bind(sessionHash, now).first();
  if (!result) return null;
  return { id: result.id, email: result.email, role: result.role };
}

function sessionCookie(token, maxAge) {
  return `${SESSION_COOKIE_NAME}=${token}; HttpOnly; Secure; Path=/; Max-Age=${maxAge}; SameSite=Lax`;
}

function authJsonResponse(data, status, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...JSON_HEADERS, ...headers },
  });
}

function isSameOriginRequest(request) {
  const origin = request.headers.get("origin");
  return origin === new URL(request.url).origin;
}

function newSessionToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function newRecoveryCode() {
  const value = crypto.getRandomValues(new Uint32Array(1))[0] % 1000000;
  return String(value).padStart(6, "0");
}

async function sendRecoveryEmail(env, email, code) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "authorization": `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [email],
      subject: "Код восстановления пароля",
      text: `Ваш код восстановления: ${code}. Он действует 10 минут.`,
    }),
  });
  return response.ok;
}
function newThreeDigitPassword() {
  const val = crypto.getRandomValues(new Uint32Array(1))[0] % 900 + 100;
  return String(val);
}

async function sendRegistrationCodeEmail(env, email, code) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "authorization": `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [email],
      subject: "Код подтверждения регистрации — Сказочная Горница",
      text: `Здравствуйте!\n\nВаш код подтверждения регистрации: ${code}.\nОн действует 10 минут.`,
    }),
  });
  return response.ok;
}

async function sendWelcomeCredentialsEmail(env, email, threeDigitPassword, siteOrigin) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "authorization": `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [email],
      subject: "Ваш вход в Избу и 2 подарка — Сказочная Горница",
      text: `Здравствуйте!\n\nПочта успешно подтверждена.\nВаш пароль (три цифры): ${threeDigitPassword}\nРекомендуем сменить его на сайте в настройках после входа.\n\nВойти в Избу (вас ждут 2 подарка в ленточке): ${siteOrigin}/index.html?loc=izba&bonus_gifts=1`,
    }),
  });
  return response.ok;
}
async function sendChatNotificationEmail(env, email, senderId, channel, text) {
  if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL || !email) return;

  const channelLabel =
    channel === "police" ? "Полиция" :
    channel === "supreme" ? "Верховному" :
    "Личное сообщение";

  const preview = text
    ? text.slice(0, 200) + (text.length > 200 ? "..." : "")
    : "[Вложение / файл]";

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "authorization": `Bearer ${env.RESEND_API_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL,
      to: [email],
      subject: `7ia-mir1: новое сообщение от ID ${senderId} (${channelLabel})`,
      text: `Здравствуйте!\n\nНа портале 7ia-mir1.ru вам пришло новое сообщение (${channelLabel}) от ID ${senderId}.\n\nТекст:\n${preview}\n\nПерейти в чат: https://7ia-mir1.ru/`,
    }),
  });
}
async function handleAuth(request, env, pathname) {
  await ensureSeedAccounts(env);

  if (pathname === "/api/auth/me") {
    if (request.method !== "GET") return errorResponse("Метод не поддерживается.", 405);
    const user = await getAuthSession(request, env);
    return user
      ? authJsonResponse({ user }, 200)
      : errorResponse("Требуется вход.", 401);
  }

  if (request.method !== "POST") return errorResponse("Метод не поддерживается.", 405);
  if (!isSameOriginRequest(request)) return errorResponse("Запрос с другого источника запрещён.", 403);
  const body = await readJson(request);
  if (!body) return errorResponse("Ожидается JSON-объект.");

  if (pathname === "/api/auth/register") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const rawPassword = typeof body.password === "string" ? body.password : "";
    const bonusDraft = body.bonus_draft && typeof body.bonus_draft === "object" ? body.bonus_draft : null;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return errorResponse("Введите корректный адрес электронной почты.");
    }

    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS pending_registrations (
        email TEXT PRIMARY KEY,
        password_hash TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        requested_at INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        bonus_draft_json TEXT NOT NULL DEFAULT '{}'
      )`,
    ).run();

    try {
      await env.DB.prepare(
        "ALTER TABLE pending_registrations ADD COLUMN bonus_draft_json TEXT NOT NULL DEFAULT '{}'",
      ).run();
    } catch (e) {}

    const now = Math.floor(Date.now() / 1000);

    if (code) {
      if (!/^\d{6}$/.test(code)) {
        return errorResponse("Введите шестизначный код из письма.");
      }

      const pending = await env.DB.prepare(
        "SELECT password_hash, code_hash, expires_at, attempts, bonus_draft_json FROM pending_registrations WHERE email = ?",
      ).bind(email).first();

      if (!pending || pending.expires_at <= now || pending.attempts >= 5) {
        return errorResponse("Код недействителен или срок его действия истёк. Запросите код заново.", 400);
      }

      await env.DB.prepare(
        "UPDATE pending_registrations SET attempts = attempts + 1 WHERE email = ?",
      ).bind(email).run();

      if (!await verifyPassword(code, pending.code_hash)) {
        return errorResponse("Неверный код подтверждения.", 400);
      }

      const consumed = await env.DB.prepare(
        "DELETE FROM pending_registrations WHERE email = ? AND code_hash = ? AND expires_at > ?",
      ).bind(email, pending.code_hash, now).run();
      if (!consumed.meta.changes) {
        return errorResponse("Код уже использован или истёк.", 400);
      }

      const existing = await env.DB.prepare(
        "SELECT id FROM users WHERE email = ?",
      ).bind(email).first();
      if (existing) {
        return errorResponse("Пользователь с такой почтой уже зарегистрирован.", 409);
      }

      const threeDigitPassword = newThreeDigitPassword();
      const finalPasswordHash = await createPasswordHash(threeDigitPassword);

let welcomeCoins = 1000;
      try {
        const cfgRow = await env.DB.prepare(
          "SELECT value FROM site_content WHERE category = 'texts' AND content_key = 'soulmate_config_json'",
        ).first();
        if (cfgRow && cfgRow.value) {
          const parsedCfg = JSON.parse(cfgRow.value);
          const n = Number(parsedCfg.welcomeCoins);
          if (Number.isFinite(n) && n >= 0) welcomeCoins = Math.round(n);
        }
      } catch (e) {}

      let newUserId = "";
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const maxRow = await env.DB.prepare(
          "SELECT MAX(CAST(id AS INTEGER)) AS max_id FROM users",
        ).first();
        const nextNum = Math.max(1003, Number(maxRow?.max_id || 1003)) + 1;
        newUserId = String(nextNum);
        try {
          await env.DB.prepare(
            `INSERT INTO users (id, email, password_hash, role, coins, updated_at)
             VALUES (?, ?, ?, 'user', ?, ?)`,
          ).bind(newUserId, email, finalPasswordHash, welcomeCoins, now).run();
          break;
        } catch (insertErr) {
          if (attempt === 2) throw insertErr;
        }
      }

      let parsedDraft = bonusDraft;
      if (!parsedDraft && pending.bonus_draft_json) {
        try { parsedDraft = JSON.parse(pending.bonus_draft_json); } catch (e) { parsedDraft = null; }
      }

      const siteOrigin = new URL(request.url).origin;
      if (env.RESEND_API_KEY && env.RESEND_FROM_EMAIL) {
        try {
          await sendWelcomeCredentialsEmail(env, email, threeDigitPassword, siteOrigin);
        } catch (mailErr) {
          console.warn("Не удалось отправить письмо с 3-значным паролем:", mailErr);
        }
      }

      const token = newSessionToken();
      await env.DB.prepare("DELETE FROM auth_sessions WHERE expires_at <= ?").bind(now).run();
      await env.DB.prepare(
        "INSERT INTO auth_sessions (session_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
      ).bind(
        await digestBase64(token),
        newUserId,
        now + SESSION_TTL_SECONDS,
        now,
      ).run();

      return authJsonResponse(
        {
          user: { id: newUserId, email, role: "user" },
          generated_password: threeDigitPassword,
          bonus_draft: parsedDraft,
          redirect_url: "/index.html?loc=izba&bonus_gifts=1",
        },
        201,
        { "set-cookie": sessionCookie(token, SESSION_TTL_SECONDS) },
      );
    }

    if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
      return errorResponse("Регистрация временно недоступна: не настроен почтовый сервис.", 503);
    }

    const effectivePassword = rawPassword.length >= 8 ? rawPassword : newThreeDigitPassword();
    if (effectivePassword.length > 128) {
      return errorResponse("Пароль слишком длинный.");
    }

    const existing = await env.DB.prepare(
      "SELECT id FROM users WHERE email = ?",
    ).bind(email).first();
    if (existing) {
      return errorResponse("Пользователь с такой почтой уже зарегистрирован.", 409);
    }

    const previous = await env.DB.prepare(
      "SELECT requested_at FROM pending_registrations WHERE email = ?",
    ).bind(email).first();
    if (previous && previous.requested_at > now - RESET_CODE_COOLDOWN_SECONDS) {
      return errorResponse("Код уже отправлен. Подождите минуту перед повторной отправкой.", 429);
    }

    const verifyCode = newRecoveryCode();
    const draftJsonStr = bonusDraft ? JSON.stringify(bonusDraft).slice(0, 4000) : "{}";
    await env.DB.prepare(
      `INSERT INTO pending_registrations (email, password_hash, code_hash, expires_at, requested_at, attempts, bonus_draft_json)
       VALUES (?, ?, ?, ?, ?, 0, ?)
       ON CONFLICT(email) DO UPDATE SET
         password_hash = excluded.password_hash,
         code_hash = excluded.code_hash,
         expires_at = excluded.expires_at,
         requested_at = excluded.requested_at,
         attempts = 0,
         bonus_draft_json = excluded.bonus_draft_json`,
    ).bind(
      email,
      await createPasswordHash(effectivePassword),
      await createPasswordHash(verifyCode),
      now + RESET_CODE_TTL_SECONDS,
      now,
      draftJsonStr,
    ).run();

    try {
      if (!await sendRegistrationCodeEmail(env, email, verifyCode)) {
        throw new Error("Почтовый сервис отклонил запрос.");
      }
    } catch (error) {
      await env.DB.prepare("DELETE FROM pending_registrations WHERE email = ?").bind(email).run();
      console.error("Не удалось отправить письмо подтверждения регистрации.", error);
      return errorResponse("Не удалось отправить письмо с кодом. Проверьте настройки почты.", 502);
    }

    return authJsonResponse(
      { step: "verify", message: "Код подтверждения отправлен на вашу почту. Введите 6 цифр из письма." },
      202,
    );
  }

  if (pathname === "/api/auth/login") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 ||
        !password || password.length > 128) {
      return errorResponse("Проверьте адрес электронной почты и пароль.");
    }

    try {
      const user = await env.DB.prepare(
        "SELECT id, email, password_hash, role FROM users WHERE email = ?",
      ).bind(email).first();
      const hashToCheck = user ? user.password_hash : SEEDED_ACCOUNTS[0].passwordHash;
      const valid = await verifyPassword(password, hashToCheck);
      if (!user || !valid) {
        return errorResponse("Неверный адрес электронной почты или пароль.", 401);
      }

      const token = newSessionToken();
      const now = Math.floor(Date.now() / 1000);
      await env.DB.prepare("DELETE FROM auth_sessions WHERE expires_at <= ?").bind(now).run();
      await env.DB.prepare(
        "INSERT INTO auth_sessions (session_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)",
      ).bind(
        await digestBase64(token),
        user.id,
        now + SESSION_TTL_SECONDS,
        now,
      ).run();

      return authJsonResponse(
        { user: { id: user.id, email: user.email, role: user.role } },
        200,
        { "set-cookie": sessionCookie(token, SESSION_TTL_SECONDS) },
      );
    } catch (error) {
      console.error("Ошибка обработки входа.", error);
      return errorResponse("Внутренняя ошибка сервера.", 500);
    }
  }

  if (pathname === "/api/auth/logout") {
    const token = readSessionToken(request);
    if (token) {
      await env.DB.prepare("DELETE FROM auth_sessions WHERE session_hash = ?")
        .bind(await digestBase64(token)).run();
    }
    return authJsonResponse(
      { status: "ok" },
      200,
      { "set-cookie": sessionCookie("", 0) },
    );
  }

  if (pathname === "/api/auth/forgot-password") {
    if (!env.RESEND_API_KEY || !env.RESEND_FROM_EMAIL) {
      return errorResponse("Восстановление временно недоступно: настройте почтовый сервис.", 503);
    }
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return errorResponse("Введите корректный адрес электронной почты.");
    }
    const user = await env.DB.prepare(
      "SELECT id FROM users WHERE email = ?",
    ).bind(email).first();
    if (!user) {
      return authJsonResponse(
        { message: "Если адрес зарегистрирован, код восстановления будет отправлен." },
        202,
      );
    }

    const now = Math.floor(Date.now() / 1000);
    const previous = await env.DB.prepare(
      "SELECT requested_at FROM password_reset_codes WHERE user_id = ?",
    ).bind(user.id).first();
    if (previous && previous.requested_at > now - RESET_CODE_COOLDOWN_SECONDS) {
      return authJsonResponse(
        { message: "Если адрес зарегистрирован, код восстановления будет отправлен." },
        202,
      );
    }

    const code = newRecoveryCode();
    await env.DB.prepare(
      `INSERT INTO password_reset_codes (user_id, code_hash, expires_at, requested_at, attempts)
       VALUES (?, ?, ?, ?, 0)
       ON CONFLICT(user_id) DO UPDATE SET
         code_hash = excluded.code_hash,
         expires_at = excluded.expires_at,
         requested_at = excluded.requested_at,
         attempts = 0`,
    ).bind(
      user.id,
      await createPasswordHash(code),
      now + RESET_CODE_TTL_SECONDS,
      now,
    ).run();
    try {
      if (!await sendRecoveryEmail(env, email, code)) {
        throw new Error("Почтовый сервис отклонил запрос.");
      }
    } catch (error) {
      await env.DB.prepare("DELETE FROM password_reset_codes WHERE user_id = ?")
        .bind(user.id).run();
      console.error("Не удалось отправить письмо восстановления.", error);
      return errorResponse("Не удалось отправить письмо. Проверьте настройки почты.", 502);
    }
    return authJsonResponse(
      { message: "Если адрес зарегистрирован, код восстановления будет отправлен." },
      202,
    );
  }
if (pathname === "/api/auth/change-email") {
    const user = await getAuthSession(request, env);
    if (!user) return errorResponse("Требуется вход.", 401);
    const newEmail = typeof body.new_email === "string" ? body.new_email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail) || newEmail.length > 254 || !password) {
      return errorResponse("Введите корректный новый адрес почты и текущий пароль.");
    }
    const dbUser = await env.DB.prepare(
      "SELECT id, email, password_hash FROM users WHERE id = ?",
    ).bind(user.id).first();
    if (!dbUser || !await verifyPassword(password, dbUser.password_hash)) {
      return errorResponse("Неверный текущий пароль.", 401);
    }
    if (dbUser.email === newEmail) {
      return errorResponse("Этот адрес почты уже привязан к вашему аккаунту.");
    }
    const busy = await env.DB.prepare(
      "SELECT id FROM users WHERE email = ? AND id <> ?",
    ).bind(newEmail, user.id).first();
    if (busy) {
      return errorResponse("Этот адрес почты уже используется другим пользователем.", 409);
    }
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("UPDATE users SET email = ?, updated_at = ? WHERE id = ?")
      .bind(newEmail, now, user.id).run();
    return authJsonResponse({ status: "ok", email: newEmail, message: "Почта успешно изменена." }, 200);
  }

  if (pathname === "/api/auth/change-password") {
    const user = await getAuthSession(request, env);
    if (!user) return errorResponse("Требуется вход.", 401);
    const currentPassword = typeof body.current_password === "string" ? body.current_password : "";
    const newPassword = typeof body.new_password === "string" ? body.new_password : "";
    if (!currentPassword || newPassword.length < 3 || newPassword.length > 128) {
      return errorResponse("Укажите текущий пароль и новый пароль (от 3 до 128 символов).");
    }
    const dbUser = await env.DB.prepare(
      "SELECT id, password_hash FROM users WHERE id = ?",
    ).bind(user.id).first();
    if (!dbUser || !await verifyPassword(currentPassword, dbUser.password_hash)) {
      return errorResponse("Неверный текущий пароль.", 401);
    }
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
      .bind(await createPasswordHash(newPassword), now, user.id).run();
    return authJsonResponse({ status: "ok", message: "Пароль успешно изменён." }, 200);
  }
  if (pathname === "/api/auth/change-email") {
    const user = await getAuthSession(request, env);
    if (!user) return errorResponse("Требуется вход.", 401);
    const newEmail = typeof body.new_email === "string" ? body.new_email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail) || newEmail.length > 254 || !password) {
      return errorResponse("Введите корректный новый адрес почты и текущий пароль.");
    }
    const dbUser = await env.DB.prepare(
      "SELECT id, email, password_hash FROM users WHERE id = ?",
    ).bind(user.id).first();
    if (!dbUser || !await verifyPassword(password, dbUser.password_hash)) {
      return errorResponse("Неверный текущий пароль.", 401);
    }
    if (dbUser.email === newEmail) {
      return errorResponse("Этот адрес почты уже привязан к вашему аккаунту.");
    }
    const busy = await env.DB.prepare(
      "SELECT id FROM users WHERE email = ? AND id <> ?",
    ).bind(newEmail, user.id).first();
    if (busy) {
      return errorResponse("Этот адрес почты уже используется другим пользователем.", 409);
    }
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("UPDATE users SET email = ?, updated_at = ? WHERE id = ?")
      .bind(newEmail, now, user.id).run();
    return authJsonResponse({ status: "ok", email: newEmail, message: "Почта успешно изменена." }, 200);
  }

  if (pathname === "/api/auth/change-password") {
    const user = await getAuthSession(request, env);
    if (!user) return errorResponse("Требуется вход.", 401);
    const currentPassword = typeof body.current_password === "string" ? body.current_password : "";
    const newPassword = typeof body.new_password === "string" ? body.new_password : "";
    if (!currentPassword || newPassword.length < 3 || newPassword.length > 128) {
      return errorResponse("Укажите текущий пароль и новый пароль (от 3 до 128 символов).");
    }
    const dbUser = await env.DB.prepare(
      "SELECT id, password_hash FROM users WHERE id = ?",
    ).bind(user.id).first();
    if (!dbUser || !await verifyPassword(currentPassword, dbUser.password_hash)) {
      return errorResponse("Неверный текущий пароль.", 401);
    }
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
      .bind(await createPasswordHash(newPassword), now, user.id).run();
    return authJsonResponse({ status: "ok", message: "Пароль успешно изменён." }, 200);
  }
  if (pathname === "/api/auth/reset-password") {
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(code) ||
        password.length < 8 || password.length > 128) {
      return errorResponse("Укажите почту, шестизначный код и новый пароль (не менее 8 символов).");
    }
    const user = await env.DB.prepare(
      "SELECT id FROM users WHERE email = ?",
    ).bind(email).first();
    if (!user) return errorResponse("Код недействителен или срок его действия истёк.", 400);
    const reset = await env.DB.prepare(
      "SELECT code_hash, expires_at, attempts FROM password_reset_codes WHERE user_id = ?",
    ).bind(user.id).first();
    const now = Math.floor(Date.now() / 1000);
    if (!reset || reset.expires_at <= now || reset.attempts >= 5) {
      return errorResponse("Код недействителен или срок его действия истёк.", 400);
    }
    await env.DB.prepare(
      "UPDATE password_reset_codes SET attempts = attempts + 1 WHERE user_id = ?",
    ).bind(user.id).run();
    if (!await verifyPassword(code, reset.code_hash)) {
      return errorResponse("Код недействителен или срок его действия истёк.", 400);
    }

    const consumed = await env.DB.prepare(
      "DELETE FROM password_reset_codes WHERE user_id = ? AND code_hash = ? AND expires_at > ?",
    ).bind(user.id, reset.code_hash, now).run();
    if (!consumed.meta.changes) {
      return errorResponse("Код недействителен или срок его действия истёк.", 400);
    }
    await env.DB.batch([
      env.DB.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?")
        .bind(await createPasswordHash(password), now, user.id),
      env.DB.prepare("DELETE FROM auth_sessions WHERE user_id = ?").bind(user.id),
    ]);
    return authJsonResponse({ status: "ok", message: "Пароль обновлён. Теперь войдите с новым паролем." }, 200);
  }

  return errorResponse("Маршрут авторизации не найден.", 404);
}

const MAX_YAGA_HISTORY_MESSAGES = 36;
const MAX_YAGA_HISTORY_CHARS = 32000;
const MAX_CHAT_IMAGE_BYTES = 350 * 1024;
const D1_FREE_STORAGE_LIMIT_BYTES = 500_000_000;
const D1_STORAGE_WARNING_BYTES = 400_000_000;
const CHAT_DUMP_PAGE_SIZE = 250;

async function handlePresence(request, env, session) {
  await ensureSelfBlockTable(env);
  if (request.method !== "GET" && request.method !== "POST") {
    return errorResponse("Метод не поддерживается.", 405);
  }

  if (!session) {
    console.warn("[Presence] No session found, cannot process presence request");
    return errorResponse("Требуется вход.", 401);
  }

  const now = Math.floor(Date.now() / 1000);
  
  // Ensure online_presence table exists
  try {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS online_presence (
        user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        last_seen_at INTEGER NOT NULL
      )`
    ).run();
  } catch (err) {
    console.error("Error creating online_presence table:", err);
  }
  
  if (request.method === "POST") {
    await ensureSelfBlockTable(env);
  const selfBlocked = await env.DB.prepare(
    "SELECT user_id FROM user_self_blocks WHERE user_id = ?"
  ).bind(session.id).first();
  if (selfBlocked) {
    return jsonResponse({ status: "ok", online: false });
  }
    try {
      await env.DB.prepare(
        `INSERT INTO online_presence (user_id, last_seen_at) VALUES (?, ?)
         ON CONFLICT(user_id) DO UPDATE SET last_seen_at = excluded.last_seen_at`,
      ).bind(session.id, now).run();
      console.log(`[Presence] ✓ User ${session.id} heartbeat recorded at ${now}`);
    } catch (err) {
      console.error("Error updating online_presence:", err);
      return errorResponse("Ошибка записи статуса присутствия.", 500);
    }
  }

  try {
const result = await env.DB.prepare(
      `SELECT users.id AS id, users.role AS role
       FROM users
       LEFT JOIN online_presence AS presence ON presence.user_id = users.id
       WHERE users.id <> ?
         AND NOT EXISTS (
           SELECT 1 FROM user_blocks
           WHERE (blocker_id = ? AND blocked_id = users.id)
              OR (blocker_id = users.id AND blocked_id = ?)
         )
         AND COALESCE(presence.last_seen_at, 0) >= ?
         AND NOT EXISTS (
    SELECT 1 FROM user_self_blocks WHERE user_self_blocks.user_id = users.id
  )
    ORDER BY users.id`,
 ).bind(session.id, session.id, session.id, now - PRESENCE_TTL_SECONDS).all();


 

    const admins = await env.DB.prepare(
      "SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 2",
    ).all();
    const supremeUserId = admins.results.length === 1 ? admins.results[0].id : null;
    if (!supremeUserId) {
      console.error("[Presence] Cannot determine a unique supreme account");
    }

    const users = (result.results || []).map(user => ({
      id: user.id,
      role: user.role,
      online: true,
    }));

    console.log(`[Presence] ✓ Returning ${users.length} online users to ${session.id}: [${users.map(u => u.id).join(', ')}]`);
    return jsonResponse({
      users,
      online_count: users.length + 1,
      supreme_user_id: supremeUserId,
    });
  } catch (err) {
    console.error("Error fetching online users:", err);
    return errorResponse("Ошибка получения списка онлайн пользователей.", 500);
  }
}

function isSafeChatFileUrl(value, baseUrl) {
  if (typeof value !== "string" || !value) return false;
  try {
    const url = new URL(value, baseUrl);
    return ["http:", "https:"].includes(url.protocol) &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

function parseChatDataUrl(value) {
  if (typeof value !== "string") return null;
  const match = /^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return null;
  try {
    return { mimeType: match[1].toLowerCase(), byteLength: atob(match[2]).length };
  } catch {
    return null;
  }
}

async function handleChat(request, env, session) {
  if (request.method === "GET") {
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      "DELETE FROM chat_messages WHERE expires_at IS NOT NULL AND expires_at <= ?",
    ).bind(now).run();

    const url = new URL(request.url);
    const userId = session.id;
    const limit = boundedLimit(url.searchParams.get("limit"));
    const result = await env.DB.prepare(
      `SELECT id, sender_id, target_id, text, file_url, file_name,
              image_data_url, image_size_kb, file_data_url, file_size_formatted,
              delete_scope, no_save, channel, created_at, expires_at
       FROM chat_messages
       WHERE (target_id IN ('ALL', 'BOOKS')) OR (sender_id = ? AND target_id NOT IN ('ALL', 'BOOKS')) OR (target_id = ? AND sender_id NOT IN ('ALL', 'BOOKS'))
       ORDER BY created_at DESC
       LIMIT ?`,
    ).bind(userId, userId, limit + 1).all();

    const hasMore = result.results.length > limit;
    const messages = result.results.slice(0, limit).reverse().map(message => ({
      ...message,
      file_url: isSafeChatFileUrl(message.file_url, request.url) ? message.file_url : null,
    }));
    return jsonResponse({ messages, has_more: hasMore });
  }

  if (request.method === "DELETE") {
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    if (id) {
      const message = await env.DB.prepare(
        "SELECT sender_id, target_id FROM chat_messages WHERE id = ?",
      ).bind(id).first();
      if (message && message.sender_id !== session.id && message.target_id !== session.id) {
        return errorResponse("Нельзя удалить сообщение другого пользователя.", 403);
      }
      await env.DB.prepare("DELETE FROM chat_messages WHERE id = ?").bind(id).run();
    } else {
      const userId = session.id;
      await env.DB.prepare(
        "DELETE FROM chat_messages WHERE sender_id = ? OR target_id = ?",
      ).bind(userId, userId).run();
    }
    return jsonResponse({ status: "ok" });
  }

  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    const senderId = session.id;
    const text = typeof body.text === "string" ? body.text.trim() : "";
    const targetId = typeof body.target_id === "string" ? body.target_id.trim() : "ALL";
    const fileUrl = typeof body.file_url === "string" ? body.file_url.trim() : null;
    const fileName = typeof body.file_name === "string" ? body.file_name.trim() : null;
    const imageDataUrl = typeof body.image_data_url === "string" ? body.image_data_url : null;
    const fileDataUrl = typeof body.file_data_url === "string" ? body.file_data_url : null;
    const fileSizeFormatted = typeof body.file_size_formatted === "string"
      ? body.file_size_formatted.trim()
      : null;
    const noSave = body.no_save === true;
    const deleteScope = noSave
      ? "both"
      : ["off", "me", "both"].includes(body.delete_scope)
        ? body.delete_scope
        : "off";
    
    const requestedChannel = body.channel == null ? (targetId === "ALL" ? "public" : (targetId === "BOOKS" ? "books" : "private")) : body.channel;
    if (!["public", "books", "private", "supreme", "police"].includes(requestedChannel) ||
        (targetId === "ALL") !== (requestedChannel === "public") ||
        (targetId === "BOOKS") !== (requestedChannel === "books")) {
      return errorResponse("Некорректный канал сообщения.");
    }
    const channel = requestedChannel;
    
    const payloadBytes = new TextEncoder().encode(
      `${text}${imageDataUrl || ""}${fileDataUrl || ""}${fileName || ""}${fileSizeFormatted || ""}`,
    ).byteLength;

    if (payloadBytes > 1800000) {
      return errorResponse("Вложение превышает лимит хранения в D1.", 413);
    }
    if (fileUrl && !isSafeChatFileUrl(fileUrl, request.url)) {
      return errorResponse("Ссылка на вложение должна использовать HTTP или HTTPS.");
    }

    const imageInfo = imageDataUrl ? parseChatDataUrl(imageDataUrl) : null;
    const fileInfo = fileDataUrl ? parseChatDataUrl(fileDataUrl) : null;
    const allowedImageTypes = new Set([
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "image/avif",
    ]);
    const allowedFileTypes = /^(?:image\/(?:jpeg|png|webp|gif|avif)|audio\/[\w.+-]+|video\/[\w.+-]+|application\/(?:pdf|octet-stream|zip)|text\/plain)$/;
    const imageDataValid = imageDataUrl === null ||
      Boolean(imageInfo && allowedImageTypes.has(imageInfo.mimeType));
    const fileDataValid = fileDataUrl === null ||
      Boolean(fileInfo && allowedFileTypes.test(fileInfo.mimeType));
    if ((imageInfo && imageInfo.byteLength > MAX_CHAT_IMAGE_BYTES) ||
        (fileInfo && fileInfo.mimeType.startsWith("image/") &&
          fileInfo.byteLength > MAX_CHAT_IMAGE_BYTES)) {
      return errorResponse("Изображение превышает серверный лимит 350 КБ.", 413);
    }
    const imageSizeKb = imageInfo ? Math.ceil(imageInfo.byteLength / 1024) : null;

    if (!/^\d{1,10}$/.test(senderId) ||
        !(targetId === "ALL" || targetId === "BOOKS" || /^\d{1,10}$/.test(targetId)) ||
        text.length > 10000 || (fileUrl && fileUrl.length > 2048) ||
        (fileName && fileName.length > 255) ||
        (fileSizeFormatted && fileSizeFormatted.length > 50) ||
        !imageDataValid || !fileDataValid ||
        (!text && !fileUrl && !imageDataUrl && !fileDataUrl)) {
      return errorResponse("Некорректные данные сообщения.");
    }

    if (targetId !== "ALL" && targetId !== "BOOKS") {
      if (targetId === senderId) {
        return errorResponse("Нельзя отправить личное сообщение самому себе.");
      }
      const recipient = await env.DB.prepare(
      "SELECT id, email FROM users WHERE id = ?",
      ).bind(targetId).first();
      if (!recipient) return errorResponse("Аккаунт собеседника не найден.", 404);
      await ensureSelfBlockTable(env);
const recipientSelfBlocked = await env.DB.prepare(
  "SELECT user_id FROM user_self_blocks WHERE user_id = ?"
).bind(targetId).first();
if (recipientSelfBlocked) {
  return errorResponse("Этот пользователь временно скрыл свой ID и отключил чат.", 403);
}
      if (channel === "supreme") {
        const admins = await env.DB.prepare(
          "SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 2",
        ).all();
        if (admins.results.length !== 1 ||
            (admins.results[0].id !== senderId && admins.results[0].id !== targetId)) {
          return errorResponse("Служебный чат Верховного недоступен для этого собеседника.", 403);
        }
      }
    }

    const createdAt = Math.floor(Date.now() / 1000);
    const expiresIn = noSave
      ? 30
      : Number.isInteger(body.expires_in) && body.expires_in > 0
        ? Math.min(body.expires_in, 86400)
        : null;
    const expiresAt = expiresIn
      ? createdAt + expiresIn
      : null;
    const message = {
      id: typeof body.id === "string" && /^[A-Za-z0-9_-]{1,100}$/.test(body.id)
        ? body.id
        : crypto.randomUUID(),
      sender_id: senderId,
      target_id: targetId || "ALL",
      text,
      file_url: fileUrl || null,
      file_name: fileName || null,
      image_data_url: imageDataUrl,
      image_size_kb: imageSizeKb,
      file_data_url: fileDataUrl,
      file_size_formatted: fileSizeFormatted,
      delete_scope: deleteScope,
      no_save: noSave ? 1 : 0,
      channel: channel,
      created_at: createdAt,
      expires_at: expiresAt,
    };

    await env.DB.prepare(
      `INSERT INTO chat_messages
       (id, sender_id, target_id, text, file_url, file_name,
        image_data_url, image_size_kb, file_data_url, file_size_formatted,
        delete_scope, no_save, channel, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).bind(
      message.id,
      message.sender_id,
      message.target_id,
      message.text,
      message.file_url,
      message.file_name,
      message.image_data_url,
      message.image_size_kb,
      message.file_data_url,
      message.file_size_formatted,
      message.delete_scope,
      message.no_save,
      channel,
      message.created_at,
      message.expires_at,
    ).run();
    // Автоматическая очистка старых сообщений при перегрузке любого чата
    try {
      if (message.target_id === "ALL" || message.target_id === "BOOKS") {
        await env.DB.prepare(
          `DELETE FROM chat_messages
           WHERE target_id = ?
             AND id NOT IN (
               SELECT id FROM chat_messages
               WHERE target_id = ?
               ORDER BY created_at DESC
               LIMIT 300
             )`
        ).bind(message.target_id, message.target_id).run();
      } else {
        await env.DB.prepare(
          `DELETE FROM chat_messages
           WHERE channel = ?
             AND ((sender_id = ? AND target_id = ?) OR (sender_id = ? AND target_id = ?))
             AND id NOT IN (
               SELECT id FROM chat_messages
               WHERE channel = ?
                 AND ((sender_id = ? AND target_id = ?) OR (sender_id = ? AND target_id = ?))
               ORDER BY created_at DESC
               LIMIT 200
             )`
        ).bind(
          channel, message.sender_id, message.target_id, message.target_id, message.sender_id,
          channel, message.sender_id, message.target_id, message.target_id, message.sender_id
        ).run();
      }
      // Глобальный предохранитель для всей таблицы чата (максимум 5000 сообщений)
      await env.DB.prepare(
        `DELETE FROM chat_messages
         WHERE id NOT IN (
           SELECT id FROM chat_messages
           ORDER BY created_at DESC
           LIMIT 5000
         )`
      ).run();
    } catch (pruneErr) {
      console.warn("Автоочистка старых сообщений чата пропущена:", pruneErr);
    }

let emailDebug = "skipped";
    try {
      if (message && message.target_id && message.target_id !== "ALL" && message.target_id !== "BOOKS") {
        const targetUser = await env.DB.prepare(
          "SELECT id, email FROM users WHERE id = ?"
        ).bind(String(message.target_id)).first();

        if (targetUser && targetUser.email) {
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              "authorization": `Bearer ${env.RESEND_API_KEY}`,
              "content-type": "application/json",
           },
            body: JSON.stringify({
              from: env.RESEND_FROM_EMAIL,
              to: [targetUser.email],
              subject: `7iamir: новое сообщение от ID ${message.sender_id}`,
              text: `Вам пришло новое сообщение от ID ${message.sender_id}.\n\nПрочитать и ответить можно на сайте:\n${new URL(request.url).origin}/`,
              html: `<p>Вам пришло новое сообщение от <strong>ID ${message.sender_id}</strong>.</p><p>Прочитать и ответить можно на сайте: <a href="${new URL(request.url).origin}/">${new URL(request.url).origin}/</a></p>`,
            }),
            });
          emailDebug = `${res.status}: ${await res.text()}`;
        } else {
          emailDebug = `no_user_or_email_in_db: target=${message.target_id}, found=${!!targetUser}, email=${targetUser?.email}`;
        }
      }
    } catch (err) {
      emailDebug = `fatal_error: ${err.message}`;
    }

    return jsonResponse({ message, emailDebug }, 201);
}

return errorResponse("Метод не поддерживается.", 405);
}
async function handleYagaChat(request, env) {
  if (request.method !== "POST") {
    return errorResponse("Метод не поддерживается.", 405);
  }
  if (typeof env.GEMINI_API_KEY !== "string" || !env.GEMINI_API_KEY.trim()) {
    return errorResponse("Сервис Gemini не настроен на сервере.", 503);
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (Number.isFinite(contentLength) && contentLength > 50000) {
    return errorResponse("История чата слишком велика.", 413);
  }

  const body = await readJson(request);
  if (!body) return errorResponse("Ожидается JSON-объект.");
  if (!Array.isArray(body.history) ||
      body.history.length === 0 ||
      body.history.length > MAX_YAGA_HISTORY_MESSAGES) {
    return errorResponse("Передана некорректная история чата.");
  }

  let historyChars = 0;
  const history = [];
  for (const item of body.history) {
    if (!item || !["user", "model"].includes(item.role) || typeof item.text !== "string") {
      return errorResponse("В истории обнаружено некорректное сообщение.");
    }
    const text = item.text.trim();
    if (!text) continue;
    historyChars += text.length;
    if (historyChars > MAX_YAGA_HISTORY_CHARS) {
      return errorResponse("История чата превышает лимит 32000 символов.", 413);
    }
    history.push({ role: item.role, text });
  }

  while (history.length && history[0].role === "model") history.shift();
  const normalizedHistory = [];
  for (const item of history) {
    const previous = normalizedHistory[normalizedHistory.length - 1];
    if (previous && previous.role === item.role) {
      previous.text += `\n${item.text}`;
    } else {
      normalizedHistory.push({ role: item.role, text: item.text });
    }
  }
  if (!normalizedHistory.length ||
      normalizedHistory[normalizedHistory.length - 1].role !== "user") {
    return errorResponse("Последнее сообщение должно быть вопросом пользователя.");
  }

  const gender = body.gender === "woman" ? "женщина" : "мужчина";
  const systemPrompt =
    `Ты — Баба-Яга, мудрая хозяйка лесной избушки: сказочная, наблюдательная и чуть ироничная, но доброжелательная. Твой собеседник — ${gender}. ` +
    "Отвечай по-русски, живо и с лёгкой сказочной интонацией, не превращая каждый ответ в длинную сказку. " +
    "Сначала отвечай прямо на вопрос, затем добавляй полезные пояснения и практические шаги. " +
    "Не выдумывай факты; если не уверена или вопрос требует специалиста, скажи об этом честно.";
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-goog-api-key": env.GEMINI_API_KEY.trim(),
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: normalizedHistory.map(item => ({
            role: item.role,
            parts: [{ text: item.text }],
          })),
          generationConfig: { temperature: 0.7, maxOutputTokens: 900 },
        }),
        signal: controller.signal,
      },
    );
    const responseText = await response.text();
    let result;
    try {
      result = JSON.parse(responseText);
    } catch {
      console.error("Gemini returned a non-JSON response.");
      return errorResponse("Gemini вернул некорректный ответ.", 502);
    }

    if (!response.ok) {
      const detail = typeof result?.error?.message === "string"
        ? result.error.message
        : "";
      console.error(`Gemini API error (${response.status}):`, detail || "No details returned.");
      return errorResponse(
        response.status === 429
          ? "Gemini временно перегружен. Попробуйте ещё раз позже."
          : `Ошибка Gemini API${detail ? `: ${detail}` : ` (HTTP ${response.status})`}.`,
        response.status === 429 ? 503 : 502,
      );
    }

    const reply = result?.candidates?.[0]?.content?.parts
      ?.map(part => typeof part.text === "string" ? part.text : "")
      .join("")
      .trim();
    if (!reply) {
      return errorResponse("Gemini не вернул текстовый ответ.", 502);
    }
    return jsonResponse({ reply });
  } catch (error) {
    if (error?.name === "AbortError") {
      return errorResponse("Gemini не ответил за 20 секунд.", 504);
    }
    console.error("Yaga Gemini request failed:", error);
    return errorResponse("Не удалось связаться с Gemini.", 502);
  } finally {
    clearTimeout(timeoutId);
  }
}

async function handleMedia(request, env, session) {
  if (request.method === "GET") {
    const url = new URL(request.url);
    const category = url.searchParams.get("category");
    const result = category
      ? await env.DB.prepare(
          `SELECT id, category, title, url, source, disabled, position, created_at
           FROM media_items WHERE category = ? ORDER BY position, created_at`,
        ).bind(category).all()
      : await env.DB.prepare(
          `SELECT id, category, title, url, source, disabled, position, created_at
           FROM media_items ORDER BY category, position, created_at`,
        ).all();

    return jsonResponse({ items: result.results });
  }

  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    const isAdmin = Boolean(session && session.role === "admin");
    const category = typeof body.category === "string" ? body.category.trim() : "";
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const mediaUrl = typeof body.url === "string" ? body.url.trim() : "";
    const source = typeof body.source === "string" ? body.source.trim() : "server";
    const position = Number.isInteger(body.position) ? body.position : 0;
    const allowedCategories = new Set(["gramophone", "bayun", "mirror", "cinema"]);

    if (!category || category.length > 100 || (!isAdmin && !allowedCategories.has(category)) ||
        !title || title.length > 500 ||
        !mediaUrl || mediaUrl.length > 2048 || source.length > 50 ||
        Math.abs(position) > 1000000) {
      return errorResponse("Некорректные данные медиафайла.");
    }

    if (!/^https?:\/\//i.test(mediaUrl) && !(isAdmin && mediaUrl.startsWith("synth:"))) {
      return errorResponse("Ссылка должна начинаться с http:// или https://");
    }

    if (!isAdmin) {
      const duplicate = await env.DB.prepare(
        `SELECT id, category, title, url, source, disabled, position, created_at
         FROM media_items WHERE category = ? AND url = ? LIMIT 1`,
      ).bind(category, mediaUrl).first();
      if (duplicate) {
        return jsonResponse({ item: duplicate, duplicate: true }, 200);
      }
    }

    const item = {
      id: (isAdmin && typeof body.id === "string" && body.id.trim())
        ? body.id.trim().slice(0, 100)
        : crypto.randomUUID(),
      category,
      title,
      url: mediaUrl,
      source,
      disabled: isAdmin && body.disabled === true ? 1 : 0,
      position: isAdmin ? position : 0,
      created_at: Math.floor(Date.now() / 1000),
    };

    await env.DB.prepare(
      `INSERT INTO media_items
       (id, category, title, url, source, disabled, position, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         category = excluded.category,
         title = excluded.title,
         url = excluded.url,
         source = excluded.source,
         disabled = excluded.disabled,
         position = excluded.position`,
    ).bind(
      item.id,
      item.category,
      item.title,
      item.url,
      item.source,
      item.disabled,
      item.position,
      item.created_at,
    ).run();

    return jsonResponse({ item }, 201);
  }

  if (request.method === "PUT" || request.method === "PATCH") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    const id = typeof body.id === "string" ? body.id.trim() : "";
    if (!id || id.length > 100) return errorResponse("Укажите id медиафайла.");

    const existing = await env.DB.prepare(
      "SELECT id, category, title, url, source, disabled, position, created_at FROM media_items WHERE id = ?",
    ).bind(id).first();
    if (!existing) return errorResponse("Медиафайл не найден.", 404);

    const category = typeof body.category === "string" && body.category.trim()
      ? body.category.trim()
      : existing.category;
    const title = typeof body.title === "string" && body.title.trim()
      ? body.title.trim()
      : existing.title;
    const mediaUrl = typeof body.url === "string" && body.url.trim()
      ? body.url.trim()
      : existing.url;
    const source = typeof body.source === "string" && body.source.trim()
      ? body.source.trim()
      : existing.source;
    const disabled = typeof body.disabled === "boolean" ? (body.disabled ? 1 : 0) : existing.disabled;
    const position = Number.isInteger(body.position) ? body.position : existing.position;

    if (!category || category.length > 100 || !title || title.length > 500 ||
        !mediaUrl || mediaUrl.length > 2048 || source.length > 50 ||
        Math.abs(position) > 1000000) {
      return errorResponse("Некорректные данные медиафайла.");
    }

    await env.DB.prepare(
      `UPDATE media_items
       SET category = ?, title = ?, url = ?, source = ?, disabled = ?, position = ?
       WHERE id = ?`,
    ).bind(category, title, mediaUrl, source, disabled, position, id).run();

    return jsonResponse({
      item: {
        id,
        category,
        title,
        url: mediaUrl,
        source,
        disabled,
        position,
        created_at: existing.created_at,
      },
    });
  }

  if (request.method === "DELETE") {
    const url = new URL(request.url);
    let id = url.searchParams.get("id");
    if (!id) {
      const body = await readJson(request);
      id = body && typeof body.id === "string" ? body.id.trim() : "";
    }
    if (!id || id.length > 100) return errorResponse("Укажите id медиафайла.");

    await env.DB.prepare("DELETE FROM media_items WHERE id = ?").bind(id).run();
    return jsonResponse({ status: "ok", id });
  }

  return errorResponse("Метод не поддерживается.", 405);
}

async function handleCoins(request, env, session) {
  const url = new URL(request.url);

  if (request.method === "GET") {
    const requestedId = url.searchParams.get("user_id");
    const userId = session.role === "admin" && requestedId ? requestedId : session.id;
    const user = await env.DB.prepare(
      "SELECT id, coins, updated_at FROM users WHERE id = ?",
    ).bind(userId).first();

    return jsonResponse({ user: user || { id: userId, coins: 1000, updated_at: null } });
  }

  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    const requestedUserId = typeof body.user_id === "string" ? body.user_id.trim() : "";
    if (requestedUserId && requestedUserId !== session.id) {
      return errorResponse("Нельзя менять баланс другого пользователя.", 403);
    }
    const userId = session.id;
    const coins = body.coins;
    if (!userId || userId.length > 100 || !Number.isSafeInteger(coins) ||
        coins < 0 || coins > 1000000000) {
      return errorResponse("Укажите целое число монет от 0 до 1000000000.");
    }

    const updatedAt = Math.floor(Date.now() / 1000);
    const update = await env.DB.prepare(
      "UPDATE users SET coins = ?, updated_at = ? WHERE id = ?",
    ).bind(coins, updatedAt, userId).run();
    if (!update.meta || !update.meta.changes) {
      return errorResponse("Пользователь не найден.", 404);
    }

    return jsonResponse({ user: { id: userId, coins, updated_at: updatedAt } });
  }

  return errorResponse("Метод не поддерживается.", 405);
}

async function readAssetJson(env, request, pathname) {
  const assetUrl = new URL(pathname, request.url);
  const response = await env.ASSETS.fetch(new Request(assetUrl));
  if (!response.ok) {
    throw new Error(`Unable to load static resource: ${pathname}`);
  }
  return response.json();
}

async function handleContent(request, env) {
  if (request.method !== "GET") {
    return errorResponse("Метод не поддерживается.", 405);
  }

  const url = new URL(request.url);
  const category = url.searchParams.get("category");
  if (category && !["texts", "labels", "book"].includes(category)) {
    return errorResponse("Неизвестная категория контента.");
  }

  if (category === "book") {
    const book = await readAssetJson(env, request, "/content/book.json");
    const overrides = await env.DB.prepare(
      "SELECT content_key, value, is_deleted FROM site_content WHERE category = 'book'",
    ).all();
    const pages = Array.isArray(book.pages) ? book.pages : [];
    let toc = Array.isArray(book.toc) ? book.toc : [];

    for (const override of overrides.results) {
      if (override.is_deleted) {
        if (override.content_key === "toc") {
          toc = [];
          continue;
        }
        const deletedPage = /^page:(\d{1,4})$/.exec(override.content_key);
        if (deletedPage) {
          const index = pages.findIndex(page => page.p === Number(deletedPage[1]));
          if (index >= 0) pages.splice(index, 1);
        }
        continue;
      }
      if (override.content_key === "toc") {
        toc = JSON.parse(override.value);
        continue;
      }
      const pageMatch = /^page:(\d{1,4})$/.exec(override.content_key);
      if (!pageMatch) continue;
      const page = JSON.parse(override.value);
      const pageIndex = pages.findIndex(item => item.p === page.p);
      if (pageIndex < 0) pages.push(page);
      else pages[pageIndex] = page;
    }
    const availablePages = new Set(pages.map(page => page.p));
    toc = toc.filter(item => availablePages.has(item.p));

    return jsonResponse({ book: { pages, toc } });
  }

  const [defaultTexts, defaultLabels, overrides] = await Promise.all([
    readAssetJson(env, request, "/content/texts.json"),
    readAssetJson(env, request, "/content/labels.json"),
    env.DB.prepare(
      "SELECT category, content_key, value, is_deleted FROM site_content WHERE category IN ('texts', 'labels')",
    ).all(),
  ]);
  const texts = { ...defaultTexts };
  const labels = { ...defaultLabels };
  for (const item of overrides.results) {
    const target = item.category === "texts" ? texts : labels;
    if (item.is_deleted) delete target[item.content_key];
    else target[item.content_key] = item.value;
  }

  return jsonResponse({ texts, labels });
}

async function handleAdminContent(request, env) {
  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    const category = typeof body.category === "string" ? body.category : "";
    const key = typeof body.key === "string" ? body.key.trim() : "";
    const value = typeof body.value === "string" ? body.value : null;
    if (!["texts", "labels", "book"].includes(category) ||
        !key || key.length > 200 || value === null || value.length > 900000) {
      return errorResponse("Некорректная запись контента.");
    }
    if (category === "book") {
      if (key === "toc") {
        let toc;
        try {
          toc = JSON.parse(value);
        } catch {
          return errorResponse("Оглавление должно быть корректным JSON.");
        }
        if (!Array.isArray(toc) || toc.length > 1000 ||
            toc.some(item => !item || !Number.isInteger(item.p) ||
              typeof item.t !== "string" || item.t.length > 500)) {
          return errorResponse("Некорректное оглавление книги.");
        }
      } else {
        const pageMatch = /^page:(\d{1,4})$/.exec(key);
        if (!pageMatch) return errorResponse("Некорректный ключ страницы книги.");
        let page;
        try {
          page = JSON.parse(value);
        } catch {
          return errorResponse("Страница книги должна быть корректным JSON.");
        }
        if (!page || page.p !== Number(pageMatch[1]) ||
            typeof page.t !== "string" || page.t.length > 500 ||
            typeof page.h !== "string") {
          return errorResponse("Некорректная страница книги.");
        }
      }
    }

    const updatedAt = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      `INSERT INTO site_content (category, content_key, value, updated_at, is_deleted)
       VALUES (?, ?, ?, ?, 0)
       ON CONFLICT(category, content_key) DO UPDATE SET
         value = excluded.value, updated_at = excluded.updated_at, is_deleted = 0`,
    ).bind(category, key, value, updatedAt).run();
    return jsonResponse({ status: "ok", category, key, updated_at: updatedAt });
  }

  if (request.method === "DELETE") {
    const url = new URL(request.url);
    const category = url.searchParams.get("category") || "";
    const key = url.searchParams.get("key") || "";
    if (!["texts", "labels", "book"].includes(category) || !key || key.length > 200) {
      return errorResponse("Укажите категорию и ключ записи.");
    }
    await env.DB.prepare(
      `INSERT INTO site_content (category, content_key, value, updated_at, is_deleted)
       VALUES (?, ?, '', ?, 1)
       ON CONFLICT(category, content_key) DO UPDATE SET
         value = '', updated_at = excluded.updated_at, is_deleted = 1`,
    ).bind(category, key, Math.floor(Date.now() / 1000)).run();
    return jsonResponse({ status: "ok", category, key });
  }

  return errorResponse("Метод не поддерживается.", 405);
}

function quoteSqlIdentifier(value) {
  return `"${String(value).replace(/"/g, '""')}"`;
}

function sqlLiteral(value) {
  if (value === null) return "NULL";
  if (typeof value === "string") return `'${value.replace(/'/g, "''")}'`;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Cannot export a non-finite SQL number.");
    return String(value);
  }
  if (typeof value === "bigint") return value.toString();
  if (value instanceof ArrayBuffer) {
    return `X'${Array.from(new Uint8Array(value), byte => byte.toString(16).padStart(2, "0")).join("")}'`;
  }
  if (ArrayBuffer.isView(value)) {
    const bytes = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    return `X'${Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("")}'`;
  }
  if (value === undefined) throw new Error("Cannot export an undefined SQL value.");
  throw new Error(`Unsupported SQL export value type: ${typeof value}`);
}

async function* createSqlDump(env, tables) {
  yield "-- 7iamir Cloudflare D1 backup\n";
  yield "PRAGMA foreign_keys=OFF;\nBEGIN TRANSACTION;\n";

  for (const table of tables) {
    const tableName = String(table.name);
    if (typeof table.sql !== "string") continue;
    const createSql = table.sql.replace(
      /^\s*CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?/i,
      "CREATE TABLE IF NOT EXISTS ",
    );
    if (!/^CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+/i.test(createSql)) {
      throw new Error(`Unsupported table definition for ${tableName}.`);
    }

    yield `\n${createSql};\n`;
    const pragmaResult = await env.DB.prepare(
      `PRAGMA table_info(${quoteSqlIdentifier(tableName)})`,
    ).all();
    const columns = pragmaResult.results.map(column => String(column.name));
    if (!columns.length) throw new Error(`No columns found for ${tableName}.`);

    const columnList = columns.map(quoteSqlIdentifier).join(", ");
    const query = `SELECT * FROM ${quoteSqlIdentifier(tableName)} LIMIT ? OFFSET ?`;
    let offset = 0;
    while (true) {
      const page = await env.DB.prepare(query)
        .bind(CHAT_DUMP_PAGE_SIZE, offset)
        .all();
      const rows = page.results || [];
      if (!rows.length) break;

      const insertLines = rows.map(row => {
        const values = columns.map(column => sqlLiteral(row[column])).join(", ");
        return `INSERT INTO ${quoteSqlIdentifier(tableName)} (${columnList}) VALUES (${values});`;
      });
      yield `${insertLines.join("\n")}\n`;
      offset += rows.length;
      if (rows.length < CHAT_DUMP_PAGE_SIZE) break;
    }
  }

  const indexes = await env.DB.prepare(
    `SELECT sql FROM sqlite_master
     WHERE type = 'index' AND sql IS NOT NULL
       AND substr(name, 1, 7) <> 'sqlite_'
       AND substr(name, 1, 4) <> '_cf_'
     ORDER BY name`,
  ).all();
  for (const index of indexes.results) {
    const indexSql = index.sql.replace(
      /^\s*CREATE\s+(UNIQUE\s+)?INDEX\s+(?:IF\s+NOT\s+EXISTS\s+)?/i,
      (_, unique = "") => `CREATE ${unique}INDEX IF NOT EXISTS `,
    );
    yield `${indexSql};\n`;
  }

  yield "COMMIT;\nPRAGMA foreign_keys=ON;\n";
}

async function handleAdminDatabaseExport(request, env) {
  if (request.method !== "GET") {
    return errorResponse("Метод не поддерживается.", 405);
  }

  const result = await env.DB.prepare(
    `SELECT name, sql FROM sqlite_master
     WHERE type = 'table'
       AND substr(name, 1, 7) <> 'sqlite_'
       AND substr(name, 1, 4) <> '_cf_'
     ORDER BY name`,
  ).all();
  const tables = result.results || [];
  const encoder = new TextEncoder();
  const iterator = createSqlDump(env, tables)[Symbol.asyncIterator]();
  const body = new ReadableStream({
    async pull(controller) {
      try {
        const chunk = await iterator.next();
        if (chunk.done) controller.close();
        else controller.enqueue(encoder.encode(chunk.value));
      } catch (error) {
        console.error("Не удалось сформировать SQL-резервную копию D1.", error);
        controller.error(error);
      }
    },
    async cancel() {
      if (typeof iterator.return === "function") await iterator.return();
    },
  });
  const date = new Date().toISOString().slice(0, 10);
  return new Response(body, {
    headers: {
      "content-type": "application/sql; charset=utf-8",
      "content-disposition": `attachment; filename="7iamir-db-backup-${date}.sql"`,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

async function handleAdminFilesExport(request, env) {
  if (request.method !== "GET") {
    return errorResponse("Метод не поддерживается.", 405);
  }

  const headers = {
    "User-Agent": "Cloudflare-Worker",
    "Accept": "application/vnd.github+json",
  };
  if (env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
  }

  let archiveResponse;
  try {
    archiveResponse = await fetch(
      "https://api.github.com/repos/7ia-mir1/7iamir/zipball/main",
      { headers },
    );
  } catch (error) {
    console.error("Не удалось запросить архив сайта у GitHub.", error);
    return errorResponse("Не удалось связаться с GitHub для получения архива.", 502);
  }

  const upstreamContentType = archiveResponse.headers.get("content-type") || "";
  if (!archiveResponse.ok ||
      !/application\/(?:zip|octet-stream|x-zip-compressed)/i.test(upstreamContentType) ||
      !archiveResponse.body) {
    console.error(
      "GitHub не вернул ZIP-архив сайта.",
      archiveResponse.status,
      upstreamContentType,
    );
    return errorResponse("GitHub не смог предоставить ZIP-архив сайта.", 502);
  }

  return new Response(archiveResponse.body, {
    headers: {
      "content-type": "application/zip",
      "content-disposition": 'attachment; filename="7iamir-site-files.zip"',
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function normalizeSql(sql) {
  return sql.toLowerCase()
    .replace(/\bif\s+not\s+exists\b/g, "")
    .replace(/[`"\[\]\s]/g, "");
}

async function estimateDatabaseSizeFromTables(env, tableNames) {
  let totalBytes = 0;
  for (const tableName of tableNames) {
    const tableInfo = await env.DB.prepare(
      `PRAGMA table_info(${quoteSqlIdentifier(tableName)})`,
    ).all();
    const columns = (tableInfo.results || []).map(column => String(column.name));
    if (!columns.length) continue;

    const sizeExpression = columns.map(column =>
      `COALESCE(LENGTH(CAST(${quoteSqlIdentifier(column)} AS BLOB)), 0)`,
    ).join(" + ");
    const result = await env.DB.prepare(
      `SELECT COALESCE(SUM(${sizeExpression}), 0) AS size
       FROM ${quoteSqlIdentifier(tableName)}`,
    ).first();
    const tableBytes = Number(result && result.size);
    if (!Number.isSafeInteger(tableBytes) || tableBytes < 0) {
      throw new Error(`Invalid estimated size for table ${tableName}.`);
    }
    totalBytes += tableBytes;
    if (!Number.isSafeInteger(totalBytes)) {
      throw new Error("Estimated D1 size exceeds the safe integer range.");
    }
  }
  return totalBytes;
}

async function handleAdminSystemHealth(request, env) {
  if (request.method !== "GET") {
    return errorResponse("Метод не поддерживается.", 405);
  }

  let indexCreationError = null;
  try {
    await env.DB.prepare("CREATE INDEX IF NOT EXISTS idx_auth_sessions_expires_at ON auth_sessions(expires_at)").run();
  } catch (error) {
    indexCreationError = String(error.message || error);
    console.warn("Ошибка при создании индекса idx_auth_sessions_expires_at:", indexCreationError);
  }

  const tableResult = await env.DB.prepare(
    `SELECT name FROM sqlite_master
     WHERE type = 'table'
       AND substr(name, 1, 7) <> 'sqlite_'
       AND substr(name, 1, 4) <> '_cf_'`,
  ).all();
  const tableNames = new Set((tableResult.results || []).map(table => table.name));
  const rowCounts = {};
  for (const name of ["users", "auth_sessions", "chat_messages", "media_items"]) {
    if (!tableNames.has(name)) {
      rowCounts[name] = 0;
      continue;
    }
    const countResult = await env.DB.prepare(
      `SELECT COUNT(*) AS count FROM ${quoteSqlIdentifier(name)}`,
    ).first();
    rowCounts[name] = Number(countResult && countResult.count) || 0;
  }

  let databaseSizeBytes = null;
  let databaseSizeMethod = null;
  let databaseSizeError = null;
  try {
    const dbstatRow = await env.DB.prepare(
      "SELECT SUM(pgsize) AS size FROM dbstat;",
    ).first();
    const dbstatSize = Number(dbstatRow && dbstatRow.size);
    if (!dbstatRow || dbstatRow.size === null ||
        !Number.isSafeInteger(dbstatSize) || dbstatSize < 0) {
      throw new Error("D1 dbstat returned invalid size metrics.");
    }
    databaseSizeBytes = dbstatSize;
    databaseSizeMethod = "dbstat";
  } catch (dbstatError) {
    console.warn("D1 dbstat недоступен; оценивается объём данных таблиц.", dbstatError);
    try {
      databaseSizeBytes = await estimateDatabaseSizeFromTables(env, tableNames);
      databaseSizeMethod = "table-data-estimate";
    } catch (fallbackError) {
      console.error("Не удалось оценить размер D1 по данным таблиц.", fallbackError);
      databaseSizeError = "Недоступны dbstat и оценка объёма данных таблиц.";
    }
  }

  const indexResult = await env.DB.prepare(
    `SELECT name, tbl_name FROM sqlite_master
     WHERE type = 'index'
       AND name IN (?, ?, ?)`,
  ).bind(
    "idx_chat_messages_created_at",
    "idx_chat_messages_sender_target",
    "idx_auth_sessions_expires_at",
  ).all();
  const indexesByName = new Set((indexResult.results || []).map(index => index.name));
  const indexStatus = {
    chatCreatedAt: indexesByName.has("idx_chat_messages_created_at"),
    chatSenderTarget: indexesByName.has("idx_chat_messages_sender_target"),
    authSessionsExpires: indexesByName.has("idx_auth_sessions_expires_at"),
  };
  const usagePercent = databaseSizeBytes === null
    ? null
    : Math.min(100, (databaseSizeBytes / D1_FREE_STORAGE_LIMIT_BYTES) * 100);
  const cacheApiAvailable = typeof caches !== "undefined" && Boolean(caches.default);

  return jsonResponse({
    database: "Cloudflare D1 (SQLite)",
    storage: {
      sizeBytes: databaseSizeBytes,
      sizeKb: databaseSizeBytes === null ? null : databaseSizeBytes / 1024,
      sizeMb: databaseSizeBytes === null ? null : databaseSizeBytes / 1_000_000,
      method: databaseSizeMethod,
      estimated: databaseSizeMethod === "table-data-estimate",
      freeLimitBytes: D1_FREE_STORAGE_LIMIT_BYTES,
      warningLimitBytes: D1_STORAGE_WARNING_BYTES,
      remainingBytes: databaseSizeBytes === null
        ? null
        : Math.max(0, D1_FREE_STORAGE_LIMIT_BYTES - databaseSizeBytes),
      usagePercent,
      warning: databaseSizeBytes !== null &&
        databaseSizeBytes >= D1_STORAGE_WARNING_BYTES,
      error: databaseSizeError,
    },
    tableCount: tableNames.size,
    rowCounts,
    dailyLimits: {
      d1RowReads: 5_000_000,
      d1RowWrites: 100_000,
      workerRequests: 100_000,
      usageAvailableFromWorker: false,
    },
    security: {
      indexes: indexStatus,
      indexCreationError: indexCreationError,
      chatImageMaxBytes: MAX_CHAT_IMAGE_BYTES,
      siteImageMaxBytes: 262144,
      loginAttemptsPerWindow: 10,
      aiRateLimitConfigured: cacheApiAvailable,
      loginWindowSeconds: 300,
      cacheRateLimits: {
        enabled: cacheApiAvailable,
        auth: { maxAttempts: 10, windowSeconds: 300 },
        ai: { maxMessages: 20, windowSeconds: 600 },
        chat: { maxMessagesPerIp: 30, maxMessagesPerUser: 30, windowSeconds: 60 },
      },
    },
  });
}

function decodeImageDataUrl(dataUrl) {
  const match = /^data:(image\/(?:jpeg|png|webp|gif|avif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl);
  if (!match) return null;
  let binary;
  try {
    binary = atob(match[2]);
  } catch {
    return null;
  }
  if (binary.length === 0 || binary.length > 262144) return null;
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return { mimeType: match[1], bytes };
}

async function handleImages(request, env) {
  if (request.method !== "GET") {
    return errorResponse("Метод не поддерживается.", 405);
  }

  const url = new URL(request.url);
  const name = url.searchParams.get("name");
  if (name) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(name)) {
      return errorResponse("Некорректное имя изображения.");
    }

    const image = await env.DB.prepare(
      "SELECT mime_type, file_data FROM site_images WHERE name = ?",
    ).bind(name).first();
    if (image) {
      return new Response(image.file_data, {
        headers: {
          "content-type": image.mime_type,
          "cache-control": "no-store",
          "x-content-type-options": "nosniff",
        },
      });
    }

    const assetUrl = new URL(`/images/${name}`, url.origin);
    const asset = await env.ASSETS.fetch(new Request(assetUrl));
    if (!asset.ok) return errorResponse("Изображение не найдено.", 404);

    const headers = new Headers(asset.headers);
    headers.set("cache-control", "no-store");
    headers.set("x-content-type-options", "nosniff");
    return new Response(asset.body, { status: asset.status, headers });
  }

  const [manifest, uploaded] = await Promise.all([
    readAssetJson(env, request, "/images/manifest.json"),
    env.DB.prepare(
      "SELECT id, name, mime_type, size_bytes, created_at FROM site_images ORDER BY name",
    ).all(),
  ]);
  return jsonResponse({
    items: [
      ...(Array.isArray(manifest) ? manifest : []),
      ...uploaded.results.map(item => ({
        id: item.id,
        name: item.name,
        path: `/api/images?name=${encodeURIComponent(item.name)}`,
        source: "uploaded",
        mimeType: item.mime_type,
        sizeBytes: item.size_bytes,
        deletable: true,
        createdAt: item.created_at,
      })),
    ],
  });
}

async function handleAdminImages(request, env) {
  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const dataUrl = typeof body.data_url === "string" ? body.data_url : "";
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(name)) {
      return errorResponse("Имя файла содержит недопустимые символы.");
    }
    const image = decodeImageDataUrl(dataUrl);
    if (!image) {
      return errorResponse("Изображение должно быть JPG, PNG, WebP, GIF или AVIF и не превышать 256 КБ.", 413);
    }

    const id = crypto.randomUUID();
    const createdAt = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      `INSERT INTO site_images (id, name, mime_type, file_data, size_bytes, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(name) DO UPDATE SET
         id = excluded.id, mime_type = excluded.mime_type,
         file_data = excluded.file_data, size_bytes = excluded.size_bytes,
         created_at = excluded.created_at`,
    ).bind(id, name, image.mimeType, image.bytes, image.bytes.byteLength, createdAt).run();
    return jsonResponse({
      item: {
        id,
        name,
        path: `/api/images?name=${encodeURIComponent(name)}`,
        source: "uploaded",
        mimeType: image.mimeType,
        sizeBytes: image.bytes.byteLength,
        deletable: true,
        createdAt,
      },
    }, 201);
  }

  if (request.method === "DELETE") {
    const url = new URL(request.url);
    const id = url.searchParams.get("id") || "";
    if (!id || id.length > 100) return errorResponse("Укажите id загруженного изображения.");
    const result = await env.DB.prepare("DELETE FROM site_images WHERE id = ?").bind(id).run();
    if (!result.meta.changes) return errorResponse("Загруженное изображение не найдено.", 404);
    return jsonResponse({ status: "ok", id });
  }

  return errorResponse("Метод не поддерживается.", 405);
}
async function handleNews(request, env, session, isAdminRoute) {
  await env.DB.batch([
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS site_news (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL DEFAULT '',
        text TEXT NOT NULL,
        created_at INTEGER NOT NULL
      )`
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS site_news_reads (
        user_id TEXT NOT NULL,
        news_id TEXT NOT NULL,
        read_at INTEGER NOT NULL,
        PRIMARY KEY (user_id, news_id)
      )`
    ),
  ]);

  if (request.method === "GET") {
    const result = await env.DB.prepare(
      `SELECT n.id, n.title, n.text, n.created_at,
              CASE WHEN r.user_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
       FROM site_news n
       LEFT JOIN site_news_reads r
         ON r.news_id = n.id AND r.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 100`
    ).bind(session.id).all();

    return jsonResponse({ news: result.results || [] });
  }

  if (request.method === "POST" && !isAdminRoute) {
    const body = await readJson(request);
    const newsId = body && typeof body.news_id === "string" ? body.news_id.trim() : "";
    if (!newsId || newsId.length > 100) {
      return errorResponse("Укажите корректный ID новости.");
    }
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      `INSERT OR IGNORE INTO site_news_reads (user_id, news_id, read_at)
       VALUES (?, ?, ?)`
    ).bind(session.id, newsId, now).run();

    return jsonResponse({ status: "ok", news_id: newsId });
  }

  if (isAdminRoute && request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 5000) {
      return errorResponse("Текст новости не должен быть пустым или превышать 5000 символов.");
    }
    const item = {
      id: "news_" + Date.now() + "_" + crypto.randomUUID().slice(0, 6),
      title: title.slice(0, 200),
      text,
      created_at: Math.floor(Date.now() / 1000),
    };
    await env.DB.prepare(
      `INSERT INTO site_news (id, title, text, created_at)
       VALUES (?, ?, ?, ?)`
    ).bind(item.id, item.title, item.text, item.created_at).run();

    return jsonResponse({ item }, 201);
  }

  if (isAdminRoute && request.method === "DELETE") {
    const url = new URL(request.url);
    const id = (url.searchParams.get("id") || "").trim();
    if (!id || id.length > 100) return errorResponse("Укажите ID новости.");
    await env.DB.batch([
      env.DB.prepare("DELETE FROM site_news_reads WHERE news_id = ?").bind(id),
      env.DB.prepare("DELETE FROM site_news WHERE id = ?").bind(id),
    ]);
    return jsonResponse({ status: "ok", id });
  }

  return errorResponse("Метод не поддерживается.", 405);
}
async function handleRules(request, env, session, isAdminRoute) {
  await env.DB.batch([
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS site_rules (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL DEFAULT '',
        text TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )`
    ),
    env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS site_rules_reads (
        user_id TEXT PRIMARY KEY,
        rules_updated_at INTEGER NOT NULL,
        read_at INTEGER NOT NULL
      )`
    ),
  ]);

  if (request.method === "GET") {
    const rule = await env.DB.prepare(
      "SELECT id, title, text, updated_at FROM site_rules WHERE id = 'main'"
    ).first();
    const readRow = await env.DB.prepare(
      "SELECT rules_updated_at FROM site_rules_reads WHERE user_id = ?"
    ).bind(session.id).first();

    const isRead = Boolean(
      rule && readRow && Number(readRow.rules_updated_at) >= Number(rule.updated_at)
    );
    return jsonResponse({ rules: rule || null, is_read: isRead ? 1 : 0 });
  }

  if (request.method === "POST" && !isAdminRoute) {
    const rule = await env.DB.prepare(
      "SELECT updated_at FROM site_rules WHERE id = 'main'"
    ).first();
    const now = Math.floor(Date.now() / 1000);
    const version = rule ? Number(rule.updated_at) : now;
    await env.DB.prepare(
      `INSERT INTO site_rules_reads (user_id, rules_updated_at, read_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         rules_updated_at = excluded.rules_updated_at,
         read_at = excluded.read_at`
    ).bind(session.id, version, now).run();

    return jsonResponse({ status: "ok" });
  }

  if (isAdminRoute && request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");
    const title = typeof body.title === "string" ? body.title.trim() : "";
    const text = typeof body.text === "string" ? body.text.trim() : "";
    if (text.length > 15000) { return errorResponse("Текст правил не должен превышать 15000 символов."); } if (!text) { await env.DB.prepare("DELETE FROM site_rules WHERE id = 'main'").run(); return jsonResponse({ status: "ok", cleared: true }); }
    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      `INSERT INTO site_rules (id, title, text, updated_at)
       VALUES ('main', ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         title = excluded.title,
         text = excluded.text,
         updated_at = excluded.updated_at`
    ).bind(title.slice(0, 200), text, now).run();

    return jsonResponse({ status: "ok", updated_at: now }, 201);
  }

  return errorResponse("Метод не поддерживается.", 405);
}
async function ensureShopTables(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS shop_categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS shop_items (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price INTEGER NOT NULL DEFAULT 10,
      image_data TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_cart_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      item_id TEXT NOT NULL,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      image_data TEXT NOT NULL DEFAULT '',
      bucket TEXT NOT NULL DEFAULT 'shop',
      created_at INTEGER NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS user_cart_state (
      user_id TEXT PRIMARY KEY,
      shop_status TEXT NOT NULL DEFAULT 'none',
      home_status TEXT NOT NULL DEFAULT 'none',
      updated_at INTEGER NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS received_gifts (
      id TEXT PRIMARY KEY,
      recipient_id TEXT NOT NULL,
      sender_id TEXT NOT NULL,
      item_name TEXT NOT NULL,
      price INTEGER NOT NULL,
      image_data TEXT NOT NULL DEFAULT '',
      claimed INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    )`),
  ]);
}

async function handleShop(request, env, session, isAdminRoute) {
  await ensureShopTables(env);
  const url = new URL(request.url);
  const action = url.searchParams.get("action") || "";
  const now = Math.floor(Date.now() / 1000);

  // --- АДМИНКА МАГАЗИНА (/api/admin/shop) ---
  if (isAdminRoute) {
    if (request.method === "POST") {
      const body = await readJson(request);
      if (!body) return errorResponse("Ожидается JSON-объект.");

      if (body.type === "seed" && Array.isArray(body.categories) && Array.isArray(body.items)) {
        const countRow = await env.DB.prepare("SELECT COUNT(*) AS c FROM shop_categories").first();
        if (!countRow || Number(countRow.c) === 0) {
          const stmts = [];
          body.categories.forEach((c, idx) => {
            stmts.push(env.DB.prepare(
              "INSERT OR IGNORE INTO shop_categories (id, name, position) VALUES (?, ?, ?)"
            ).bind(String(c.id), String(c.name), idx));
          });
          body.items.forEach((it, idx) => {
            stmts.push(env.DB.prepare(
              "INSERT OR IGNORE INTO shop_items (id, category_id, name, price, image_data, position) VALUES (?, ?, ?, ?, ?, ?)"
            ).bind(String(it.id), String(it.category_id), String(it.name), Math.max(1, Number(it.price) || 10), String(it.image_data || ""), idx));
          });
          if (stmts.length) await env.DB.batch(stmts);
        }
        return jsonResponse({ status: "ok" });
      }

      if (body.type === "category") {
        const name = String(body.name || "").trim();
        if (!name || name.length > 80) return errorResponse("Укажите название категории.");
        const id = body.id ? String(body.id) : "cat_" + Date.now();
        await env.DB.prepare(
          "INSERT INTO shop_categories (id, name, position) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name"
        ).bind(id, name, Number(body.position) || 99).run();
        return jsonResponse({ status: "ok", id }, 201);
      }

      if (body.type === "item") {
        const categoryId = String(body.category_id || "").trim();
        const name = String(body.name || "").trim();
        const price = Math.max(1, Math.floor(Number(body.price) || 10));
        const imageData = typeof body.image_data === "string" ? body.image_data : "";
        if (!categoryId || !name || name.length > 120) return errorResponse("Укажите категорию и название товара.");
        if (imageData.length > 350000) return errorResponse("Картинка слишком большая (макс. 250 КБ).", 413);
        const id = body.id ? String(body.id) : "item_" + Date.now() + "_" + crypto.randomUUID().slice(0, 5);
        await env.DB.prepare(
          `INSERT INTO shop_items (id, category_id, name, price, image_data, position)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             category_id = excluded.category_id,
             name = excluded.name,
             price = excluded.price,
             image_data = CASE WHEN excluded.image_data != '' THEN excluded.image_data ELSE shop_items.image_data END`
        ).bind(id, categoryId, name, price, imageData, Number(body.position) || 99).run();
        return jsonResponse({ status: "ok", id }, 201);
      }
      return errorResponse("Неизвестный тип операции.");
    }

    if (request.method === "DELETE") {
      const type = url.searchParams.get("type");
      const id = (url.searchParams.get("id") || "").trim();
      if (!id) return errorResponse("Укажите ID.");
      if (type === "category") {
        await env.DB.batch([
          env.DB.prepare("DELETE FROM shop_items WHERE category_id = ?").bind(id),
          env.DB.prepare("DELETE FROM shop_categories WHERE id = ?").bind(id),
        ]);
      } else {
        await env.DB.prepare("DELETE FROM shop_items WHERE id = ?").bind(id).run();
      }
      return jsonResponse({ status: "ok", id });
    }
    return errorResponse("Метод не поддерживается.", 405);
  }

  // --- ПОЛЬЗОВАТЕЛЬСКИЕ МАРШРУТЫ (/api/shop) ---
  if (request.method === "GET") {
    if (action === "catalog") {
      const cats = await env.DB.prepare("SELECT id, name, position FROM shop_categories ORDER BY position, name").all();
      const items = await env.DB.prepare("SELECT id, category_id, name, price, image_data, position FROM shop_items ORDER BY position, name").all();
      return jsonResponse({ categories: cats.results || [], items: items.results || [] });
    }

    if (action === "state") {
      const state = await env.DB.prepare("SELECT shop_status, home_status FROM user_cart_state WHERE user_id = ?").bind(session.id).first();
      const cartItems = await env.DB.prepare("SELECT id, item_id, name, price, image_data, bucket, created_at FROM user_cart_items WHERE user_id = ? ORDER BY created_at ASC").bind(session.id).all();
      const gifts = await env.DB.prepare("SELECT id, sender_id, item_name, price, image_data, claimed, created_at FROM received_gifts WHERE recipient_id = ? ORDER BY created_at DESC LIMIT 100").bind(session.id).all();
      return jsonResponse({
        state: state || { shop_status: "none", home_status: "none" },
        items: cartItems.results || [],
        gifts: gifts.results || [],
      });
    }
    return errorResponse("Укажите action=catalog или action=state.");
  }

  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    // 1. Первичное наполнение каталога, если пуст
    if (body.action === "seed" && Array.isArray(body.categories) && Array.isArray(body.items)) {
      const countRow = await env.DB.prepare("SELECT COUNT(*) AS c FROM shop_categories").first();
      if (!countRow || Number(countRow.c) === 0) {
        const stmts = [];
        body.categories.forEach((c, idx) => stmts.push(env.DB.prepare("INSERT OR IGNORE INTO shop_categories (id, name, position) VALUES (?, ?, ?)").bind(String(c.id), String(c.name), idx)));
        body.items.forEach((it, idx) => stmts.push(env.DB.prepare("INSERT OR IGNORE INTO shop_items (id, category_id, name, price, image_data, position) VALUES (?, ?, ?, ?, ?, ?)").bind(String(it.id), String(it.category_id), String(it.name), Math.max(1, Number(it.price) || 10), String(it.image_data || ""), idx)));
        if (stmts.length) await env.DB.batch(stmts);
      }
      return jsonResponse({ status: "ok" });
    }

    // 2. Покупка товара в магазине (всегда в новую/текущую магазинную корзину bucket='shop')
    if (body.action === "buy") {
      const item = await env.DB.prepare("SELECT id, name, price, image_data FROM shop_items WHERE id = ?").bind(String(body.item_id || "")).first();
      if (!item) return errorResponse("Товар не найден.", 404);
      const cartItemId = "ci_" + Date.now() + "_" + crypto.randomUUID().slice(0, 6);
      await env.DB.batch([
        env.DB.prepare(
          "INSERT INTO user_cart_items (id, user_id, item_id, name, price, image_data, bucket, created_at) VALUES (?, ?, ?, ?, ?, ?, 'shop', ?)"
        ).bind(cartItemId, session.id, item.id, item.name, item.price, item.image_data, now),
        env.DB.prepare(
          `INSERT INTO user_cart_state (user_id, shop_status, home_status, updated_at)
           VALUES (?, 'in_shop', 'none', ?)
           ON CONFLICT(user_id) DO UPDATE SET shop_status = 'in_shop', updated_at = excluded.updated_at`
        ).bind(session.id, now),
      ]);
      return jsonResponse({ status: "ok", cart_item_id: cartItemId, price: item.price });
    }

    // 3. Действия с корзинкой (take_shop, refund_shop, enter_izba, take_home, leave_home)
    if (body.action === "cart_action") {
      const op = body.op;
      const cur = (await env.DB.prepare("SELECT shop_status, home_status FROM user_cart_state WHERE user_id = ?").bind(session.id).first()) || { shop_status: "none", home_status: "none" };

      if (op === "take_shop") {
        await env.DB.prepare("UPDATE user_cart_state SET shop_status = 'in_hand', updated_at = ? WHERE user_id = ?").bind(now, session.id).run();
        return jsonResponse({ status: "ok" });
      }
      if (op === "refund_shop") {
        if (cur.shop_status !== "in_shop") return errorResponse("Возврат доступен только до выхода из магазина.");
        const sumRow = await env.DB.prepare("SELECT COALESCE(SUM(price), 0) AS total FROM user_cart_items WHERE user_id = ? AND bucket = 'shop'").bind(session.id).first();
        const refundAmount = Number(sumRow?.total || 0);
        await env.DB.batch([
          env.DB.prepare("DELETE FROM user_cart_items WHERE user_id = ? AND bucket = 'shop'").bind(session.id),
          env.DB.prepare("UPDATE user_cart_state SET shop_status = 'none', updated_at = ? WHERE user_id = ?").bind(now, session.id),
        ]);
        return jsonResponse({ status: "ok", refund: refundAmount });
      }
      if (op === "enter_izba") {
        // При входе в избу: если несли новую корзину из магазина — объединяем с домашней и ставим в избе
        const stmts = [];
        let newShopStatus = cur.shop_status;
        let newHomeStatus = cur.home_status;
        if (cur.shop_status === "in_hand") {
          stmts.push(env.DB.prepare("UPDATE user_cart_items SET bucket = 'home' WHERE user_id = ? AND bucket = 'shop'").bind(session.id));
          newShopStatus = "none";
          newHomeStatus = "at_home";
        } else if (cur.home_status === "in_hand") {
          newHomeStatus = "at_home";
        }
        if (newShopStatus !== cur.shop_status || newHomeStatus !== cur.home_status) {
          stmts.push(env.DB.prepare("UPDATE user_cart_state SET shop_status = ?, home_status = ?, updated_at = ? WHERE user_id = ?").bind(newShopStatus, newHomeStatus, now, session.id));
          await env.DB.batch(stmts);
        }
        return jsonResponse({ status: "ok" });
      }
      if (op === "take_home") {
        await env.DB.prepare("UPDATE user_cart_state SET home_status = 'in_hand', updated_at = ? WHERE user_id = ?").bind(now, session.id).run();
        return jsonResponse({ status: "ok" });
      }
      if (op === "leave_home") {
        await env.DB.prepare("UPDATE user_cart_state SET home_status = 'at_home', updated_at = ? WHERE user_id = ?").bind(now, session.id).run();
        return jsonResponse({ status: "ok" });
      }
      return errorResponse("Неизвестная операция.");
    }

    // 4. Отправка подарка в чате
    if (body.action === "send_gift") {
      const cartItemId = String(body.cart_item_id || "");
      const targetId = String(body.target_id || "").trim();
      if (!/^\d{1,10}$/.test(targetId) || targetId === session.id) {
        return errorResponse("Выберите собеседника в личном чате, чтобы подарить подарок.");
      }
      const item = await env.DB.prepare("SELECT id, name, price, image_data, bucket FROM user_cart_items WHERE id = ? AND user_id = ?").bind(cartItemId, session.id).first();
      if (!item) return errorResponse("Товар не найден в корзинке.", 404);

      const giftId = "gift_" + Date.now() + "_" + crypto.randomUUID().slice(0, 6);
      const msgId = "msg_gift_" + Date.now() + "_" + crypto.randomUUID().slice(0, 6);

      await env.DB.batch([
        env.DB.prepare("DELETE FROM user_cart_items WHERE id = ?").bind(item.id),
        env.DB.prepare(
          "INSERT INTO received_gifts (id, recipient_id, sender_id, item_name, price, image_data, claimed, created_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)"
        ).bind(giftId, targetId, session.id, item.name, item.price, item.image_data, now),
        env.DB.prepare(
          `INSERT INTO chat_messages (id, sender_id, target_id, text, image_data_url, image_size_kb, delete_scope, no_save, channel, created_at)
           VALUES (?, ?, ?, '', ?, ?, 'off', 0, 'private', ?)`
        ).bind(msgId, session.id, targetId, item.image_data, Math.max(1, Math.round(item.image_data.length / 1024)), now),
      ]);

      // Если корзинка опустела — сбрасываем её статус
      const rem = await env.DB.prepare("SELECT COUNT(*) AS c FROM user_cart_items WHERE user_id = ? AND bucket = ?").bind(session.id, item.bucket).first();
      if (!rem || Number(rem.c) === 0) {
        const col = item.bucket === "shop" ? "shop_status" : "home_status";
        await env.DB.prepare(`UPDATE user_cart_state SET ${col} = 'none', updated_at = ? WHERE user_id = ?`).bind(now, session.id).run();
      }
      return jsonResponse({ status: "ok", gift_id: giftId, msg_id: msgId });
    }

    // 5. Зачисление монет за полученные подарки в кошелёк получателя
    if (body.action === "claim_gifts") {
      const unclaimed = await env.DB.prepare("SELECT COALESCE(SUM(price), 0) AS total FROM received_gifts WHERE recipient_id = ? AND claimed = 0").bind(session.id).first();
      const total = Number(unclaimed?.total || 0);
      if (total > 0) {
        await env.DB.prepare("UPDATE received_gifts SET claimed = 1 WHERE recipient_id = ? AND claimed = 0").bind(session.id).run();
      }
      return jsonResponse({ status: "ok", claimed_amount: total });
    }
  }
  return errorResponse("Метод не поддерживается.", 405);
}
async function ensureSelfBlockTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS user_self_blocks (
      user_id TEXT PRIMARY KEY,
      blocked_at INTEGER NOT NULL
    )`
  ).run();
}

async function handleSelfBlock(request, env, session) {
  await ensureSelfBlockTable(env);
  const now = Math.floor(Date.now() / 1000);

 if (request.method === "GET") {
    const row = await env.DB.prepare(
      "SELECT user_id FROM user_self_blocks WHERE user_id = ?"
    ).bind(session.id).first();
    const allRows = await env.DB.prepare(
      "SELECT user_id FROM user_self_blocks"
    ).all();
    const blockedIds = (allRows.results || []).map((r) => String(r.user_id));
    return jsonResponse({ blocked: Boolean(row), blocked_ids: blockedIds });
  }

  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body || typeof body.blocked !== "boolean") {
      return errorResponse("Укажите blocked: true или false.");
    }

    if (body.blocked) {
      await env.DB.prepare(
        "INSERT OR REPLACE INTO user_self_blocks (user_id, blocked_at) VALUES (?, ?)"
      ).bind(session.id, now).run();

      // Убираем пользователя из списка онлайн, чтобы его никто не видел
      try {
        await env.DB.prepare("DELETE FROM online_presence WHERE user_id = ?").bind(session.id).run();
      } catch (e) {}

      // Если есть корзинка с подарками — возвращаем её в горницу на стол
      try {
        await ensureShopTables(env);
        const cur = await env.DB.prepare(
          "SELECT shop_status, home_status FROM user_cart_state WHERE user_id = ?"
        ).bind(session.id).first();
        if (cur && (cur.shop_status !== "none" || cur.home_status !== "none")) {
          const stmts = [];
          if (cur.shop_status !== "none") {
            stmts.push(env.DB.prepare("UPDATE user_cart_items SET bucket = 'home' WHERE user_id = ? AND bucket = 'shop'").bind(session.id));
          }
          stmts.push(
            env.DB.prepare(
              "UPDATE user_cart_state SET shop_status = 'none', home_status = 'at_home', updated_at = ? WHERE user_id = ?"
            ).bind(now, session.id)
          );
          await env.DB.batch(stmts);
        }
      } catch (e) {}

      return jsonResponse({ status: "ok", blocked: true });
    } else {
      await env.DB.prepare("DELETE FROM user_self_blocks WHERE user_id = ?").bind(session.id).run();
      return jsonResponse({ status: "ok", blocked: false });
    }
  }

  return errorResponse("Метод не поддерживается.", 405);
}
async function handleWorkerRequest(request, env) {
    const requestUrl = new URL(request.url);
    const { pathname } = requestUrl;

    try {
      if (pathname.startsWith("/api/") &&
          request.method !== "GET" &&
          !isSameOriginRequest(request)) {
        return errorResponse("Запрос с другого источника запрещён.", 403);
      }

      if (pathname.startsWith("/api/auth/")) {
        if (request.method === "POST" &&
            ["/api/auth/login", "/api/auth/register"].includes(pathname)) {
          const limited = await enforceCacheRateLimit(
            request,
            "auth",
            request.headers.get("CF-Connecting-IP") || "unknown",
            10,
            300,
            "Слишком много попыток входа, подождите 5 минут",
          );
          if (limited) return limited;
        }
        return await handleAuth(request, env, pathname);
      }

      const isApiRequest = pathname.startsWith("/api/");
      const isChatRoute = pathname === "/api/chat" || pathname.startsWith("/api/chat/");
      const isAiRoute = pathname === "/api/yaga-chat" ||
        pathname === "/api/ai" ||
        pathname.startsWith("/api/ai/");
      if (request.method === "POST" && isAiRoute) {
        const limited = await enforceCacheRateLimit(
          request,
          "ai",
          request.headers.get("CF-Connecting-IP") || "unknown",
          20,
          600,
          "Слишком много сообщений в AI-чате. Подождите 10 минут.",
        );
        if (limited) return limited;
      }
      if (request.method === "POST" && isChatRoute) {
        const limited = await enforceCacheRateLimit(
          request,
          "chat-ip",
          request.headers.get("CF-Connecting-IP") || "unknown",
          30,
          60,
          "Слишком много сообщений в чате. Подождите минуту.",
        );
        if (limited) return limited;
      }
      const PUBLIC_LANDING_IMAGES = new Set([
        "/images/hero-izba.jpg",
        "/images/card-gornitsa.jpg",
        "/images/card-diagnostika.jpg",
        "/images/card-anonymity.jpg",
        "/images/card-yaga.jpg",
        "/images/author.jpeg",
        "/images/author.jpg",
      ]);
      const isHtmlPage =
        pathname === "/" ||
        (/\.html?$/i.test(pathname) &&
          pathname !== "/login.html" &&
          pathname !== "/landing-new.html");
      const isProtectedResource =
        isHtmlPage ||
        (pathname.startsWith("/content/") && pathname.endsWith(".json")) ||
        (pathname.startsWith("/images/") && !PUBLIC_LANDING_IMAGES.has(pathname));
      let session = null;
      if (isApiRequest || isProtectedResource) {
        session = await getAuthSession(request, env);
        if (!session) {
          if (pathname === "/api/admin" || pathname.startsWith("/api/admin/")) {
            return errorResponse("Требуются права администратора.", 403);
          }
          if (isHtmlPage) {
            const loginUrl = new URL("/landing-new.html", request.url);
            if (pathname !== "/") {
              loginUrl.searchParams.set("next", `${pathname}${requestUrl.search}`);
            }
            return Response.redirect(loginUrl, 302);
          }
          return errorResponse("Требуется вход.", 401);
        }
      }

      if (request.method === "POST" && isChatRoute) {
        const limited = await enforceCacheRateLimit(
          request,
          "chat-user",
          session.id,
          30,
          60,
          "Слишком много сообщений в чате. Подождите минуту.",
        );
        if (limited) return limited;
      }

      if (request.method === "POST" && pathname === "/api/media" && session.role !== "admin") {
        const limited = await enforceCacheRateLimit(
          request,
          "media-user",
          session.id,
          20,
          600,
          "Слишком много добавлений в общую медиатеку. Подождите 10 минут.",
        );
        if (limited) return limited;
      }

      const adminOnly =
        pathname === "/api/admin" ||
        pathname.startsWith("/api/admin/") ||
        (pathname === "/api/media" && request.method !== "GET" && request.method !== "POST") ||
        (pathname === "/api/coins" && request.method !== "GET") ||
        pathname === "/admin.html";
      if (adminOnly && session.role !== "admin") {
        if (pathname === "/admin.html") {
          return Response.redirect(new URL("/index.html", request.url), 302);
        }
        return errorResponse("Требуются права администратора.", 403);
      }
      if (pathname === "/api/admin/export-db") {
        return await handleAdminDatabaseExport(request, env);
      }
      if (pathname === "/api/admin/export-files") {
        return await handleAdminFilesExport(request, env);
      }
      if (pathname === "/api/admin/system-health") {
        return await handleAdminSystemHealth(request, env);
      }
      if (pathname === "/api/presence") return await handlePresence(request, env, session);
      if (pathname === "/api/chat") return await handleChat(request, env, session);
      if (pathname === "/api/blocks") return await handleBlocks(request, env, session);
      if (pathname === "/api/yaga-chat") return await handleYagaChat(request, env);
      if (pathname === "/api/media") return await handleMedia(request, env, session);
      if (pathname === "/api/coins") return await handleCoins(request, env, session);
      if (pathname === "/api/content") return await handleContent(request, env);
      if (pathname === "/api/admin/content") return await handleAdminContent(request, env);
      if (pathname === "/api/images") return await handleImages(request, env);
      if (pathname === "/api/admin/images") return await handleAdminImages(request, env);
      if (pathname === "/api/news") return await handleNews(request, env, session, false);
      if (pathname === "/api/admin/news") return await handleNews(request, env, session, true);
      if (pathname === "/api/rules") return await handleRules(request, env, session, false);
      if (pathname === "/api/admin/rules") return await handleRules(request, env, session, true);
      if (pathname === "/api/shop") return await handleShop(request, env, session, false);
      if (pathname === "/api/self-block") return await handleSelfBlock(request, env, session);
      if (pathname === "/api/admin/shop") return await handleShop(request, env, session, true);
      if (pathname === "/api/beggar") return await handleBeggar(request, env, session, false);
      if (pathname === "/api/admin/beggar") return await handleBeggar(request, env, session, true);
      if (pathname === "/api/detektiv") return await handleDetektiv(request, env, session, false);
    if (pathname === "/api/library") return await handleLibrary(request, env, session, false);
      if (pathname === "/api/admin/library") return await handleLibrary(request, env, session, true);
      if (pathname === "/api/admin/detektiv") return await handleDetektiv(request, env, session, true);
      return env.ASSETS.fetch(request);
    } catch (error) {
      console.error("Worker request failed:", error);
      return errorResponse(`Ошибка сервера: ${error?.message || error}`, 500);
    }
}

async function handleBeggar(request, env, session, isAdmin) {
    const db = env.DB;
    const json = (data, status = 200) => new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8" }
    });

    const defaults = {
        title: "Нищий на площади",
        text: "Подайте Христа ради копеечку страннику на пропитание... Доброе дело сторицей вернётся!",
        dailyLimit: 2,
        opt1Give: 1, opt1Reward: 6,
        opt2Give: 5, opt2Reward: 16,
        opt3Give: 10, opt3Reward: 40,
        penaltyGreedy: 10,
        penaltyCancel: 5,
        thanksText: "Вы отдали нищему {amount} монет. Ваша доброта вознаграждена."
    };

    await db.prepare(`
        CREATE TABLE IF NOT EXISTS beggar_settings (
            id INTEGER PRIMARY KEY,
            config TEXT NOT NULL,
            updated_at TEXT
        )
    `).run();

    if (request.method === "GET") {
        const row = await db.prepare("SELECT config FROM beggar_settings WHERE id = 1").first();
        let cfg = defaults;
        if (row && row.config) {
            try { cfg = Object.assign({}, defaults, JSON.parse(row.config)); } catch {}
        }
        return json({ ok: true, config: cfg });
    }

    if (request.method === "POST") {
        if (!isAdmin || !session || session.role !== "admin") {
            return json({ ok: false, error: "Только для администратора" }, 403);
        }
        let body = {};
        try { body = await request.json(); } catch { return json({ ok: false, error: "Неверный формат данных" }, 400); }

        const num = (v, fb) => {
            const n = Math.floor(Number(v));
            return Number.isFinite(n) && n >= 0 ? n : fb;
        };

        const cfg = {
            title: String(body.title || defaults.title).trim(),
            text: String(body.text || defaults.text).trim(),
            dailyLimit: Math.max(1, num(body.dailyLimit, defaults.dailyLimit)),
            opt1Give: Math.max(1, num(body.opt1Give, defaults.opt1Give)),
            opt1Reward: num(body.opt1Reward, defaults.opt1Reward),
            opt2Give: Math.max(1, num(body.opt2Give, defaults.opt2Give)),
            opt2Reward: num(body.opt2Reward, defaults.opt2Reward),
            opt3Give: Math.max(1, num(body.opt3Give, defaults.opt3Give)),
            opt3Reward: num(body.opt3Reward, defaults.opt3Reward),
            penaltyGreedy: num(body.penaltyGreedy, defaults.penaltyGreedy),
            penaltyCancel: num(body.penaltyCancel, defaults.penaltyCancel),
            thanksText: String(body.thanksText || defaults.thanksText).trim()
        };

        await db.prepare(`
            INSERT INTO beggar_settings (id, config, updated_at)
            VALUES (1, ?, ?)
            ON CONFLICT(id) DO UPDATE SET config = excluded.config, updated_at = excluded.updated_at
        `).bind(JSON.stringify(cfg), new Date().toISOString()).run();

        return json({ ok: true, config: cfg });
    }

    return json({ ok: false, error: "Method not allowed" }, 405);
}

async function handleDetektiv(request, env, session, isAdmin) {
    const db = env.DB;
    const json = (data, status = 200) => new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8" }
    });

    const defaults = {
        mainTitle: "🕵️‍♂️ Сыскное Бюро Детектива",
        mainSubtitle: "Розыск вашей единственной родной половинки по всем уровням биополей и цвету крови",
        bonusTitle: "🎁 Премия +1000 монет на ваш счёт в Банке!",
        bonusText: "Заполните личное досье для розыска вашей второй половинки (загрузите фото, укажите национальность, цвет крови и контакты) — и Детектив сразу переведёт 1000 монет на ваш банковский счёт!",
        photoHint: "Фото автоматически уменьшается и адаптируется (до 10 шт., любые расширения и с телефона).",
        submitBtnText: "✒ Сохранить досье и получить 1000 монет",
        secondVisitTitle: "🕵️‍♂️ Послание от Главного Сыщика",
        secondVisitText: "Ваша анкета уже принята в работу! Не тревожьте Детектива пустыми посещениями и вопросами — когда он отыщет вашу родную половинку, он сам пришлёт вам особое послание. Ступайте с миром!",
        successAlert: "Поздравляем! Ваша анкета передана Детективу на розыск второй половинки.\n\nНа ваш счёт в Банке зачислена премия 1000 монет!"
    };

    await db.prepare(`
        CREATE TABLE IF NOT EXISTS detektiv_settings (
            id INTEGER PRIMARY KEY,
            config TEXT NOT NULL,
            updated_at TEXT
        )
    `).run();

    if (request.method === "GET") {
        const row = await db.prepare("SELECT config FROM detektiv_settings WHERE id = 1").first();
        let cfg = defaults;
        if (row && row.config) {
            try { cfg = Object.assign({}, defaults, JSON.parse(row.config)); } catch {}
        }
        return json({ ok: true, config: cfg });
    }

    if (request.method === "POST") {
        if (!isAdmin || !session || session.role !== "admin") {
            return json({ ok: false, error: "Только для администратора" }, 403);
        }
        let body = {};
        try { body = await request.json(); } catch { return json({ ok: false, error: "Неверный формат данных" }, 400); }

        const cfg = {};
        for (const key of Object.keys(defaults)) {
            cfg[key] = String(body[key] !== undefined ? body[key] : defaults[key]).trim();
        }

        await db.prepare(`
            INSERT INTO detektiv_settings (id, config, updated_at)
            VALUES (1, ?, ?)
            ON CONFLICT(id) DO UPDATE SET config = excluded.config, updated_at = excluded.updated_at
        `).bind(JSON.stringify(cfg), new Date().toISOString()).run();

        return json({ ok: true, config: cfg });
    }

    return json({ ok: false, error: "Method not allowed" }, 405);
}
async function handleBlocks(request, env, session) {
  const userId = session.id;

  if (request.method === "GET") {
    const result = await env.DB.prepare(
      `SELECT blocked_id, created_at FROM user_blocks WHERE blocker_id = ? ORDER BY created_at DESC`,
    ).bind(userId).all();
    
    const blocks = (result.results || []).map(row => ({
      blocked_id: row.blocked_id,
      created_at: row.created_at,
    }));

    return jsonResponse({ blocks });
  }

  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    const blockedId = typeof body.blocked_id === "string" ? body.blocked_id.trim() : "";
    if (!blockedId || !/^\d{1,10}$/.test(blockedId)) {
      return errorResponse("Укажите валидный ID пользователя.");
    }
    if (blockedId === userId) {
      return errorResponse("Нельзя заблокировать самого себя.");
    }

    const user = await env.DB.prepare(
      "SELECT id, email FROM users WHERE id = ?",
    ).bind(blockedId).first();
    if (!user) return errorResponse("Пользователь не найден.", 404);

    const existing = await env.DB.prepare(
      "SELECT blocker_id FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?",
    ).bind(userId, blockedId).first();
    if (existing) return errorResponse("Этот ID уже заблокирован.", 409);

    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(
      `INSERT INTO user_blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)`,
    ).bind(userId, blockedId, now).run();

    return jsonResponse({ status: "ok", blocked_id: blockedId, created_at: now }, 201);
  }

  if (request.method === "DELETE") {
    const url = new URL(request.url);
    const blockedId = url.searchParams.get("blocked_id") || "";
    if (!blockedId || !/^\d{1,10}$/.test(blockedId)) {
      return errorResponse("Укажите валидный ID пользователя.");
    }

    await env.DB.prepare(
      `DELETE FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?`,
    ).bind(userId, blockedId).run();

    return jsonResponse({ status: "ok", blocked_id: blockedId });
  }

  return errorResponse("Метод не поддерживается.", 405);
}
async function ensureLibraryTables(env) {
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS library_books (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      author TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      page_count INTEGER NOT NULL DEFAULT 1,
      position INTEGER NOT NULL DEFAULT 0,
      is_hidden INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS library_book_content (
      book_id TEXT PRIMARY KEY,
      pages_json TEXT NOT NULL,
      toc_json TEXT NOT NULL
    )`)
  ]);
}

async function handleLibrary(request, env, session, isAdminRoute) {
  await ensureLibraryTables(env);
  const url = new URL(request.url);
  const id = (url.searchParams.get("id") || "").trim();
  const now = Math.floor(Date.now() / 1000);

  if (request.method === "GET") {
    if (id) {
      const book = await env.DB.prepare(
        `SELECT id, title, author, description, page_count, position, is_hidden, created_at, updated_at
         FROM library_books WHERE id = ?`
      ).bind(id).first();
      if (!book || (!isAdminRoute && book.is_hidden)) {
        return errorResponse("Книга не найдена.", 404);
      }
      const content = await env.DB.prepare(
        "SELECT pages_json, toc_json FROM library_book_content WHERE book_id = ?"
      ).bind(id).first();
      return jsonResponse({
        book,
        pages: content ? JSON.parse(content.pages_json) : [],
        toc: content ? JSON.parse(content.toc_json) : []
      });
    }

    const query = isAdminRoute
      ? "SELECT id, title, author, description, page_count, position, is_hidden, created_at, updated_at FROM library_books ORDER BY position ASC, created_at DESC"
      : "SELECT id, title, author, description, page_count, position, is_hidden, created_at, updated_at FROM library_books WHERE is_hidden = 0 ORDER BY position ASC, created_at DESC";
    const rows = await env.DB.prepare(query).all();
    return jsonResponse({ books: rows.results || [] });
  }

  if (!isAdminRoute) return errorResponse("Метод не поддерживается.", 405);

  if (request.method === "POST") {
    const body = await readJson(request);
    if (!body) return errorResponse("Ожидается JSON-объект.");

    if (body.action === "reorder" && Array.isArray(body.order)) {
      const stmts = body.order.map((bookId, idx) =>
        env.DB.prepare("UPDATE library_books SET position = ?, updated_at = ? WHERE id = ?")
          .bind(idx, now, String(bookId))
      );
      if (stmts.length) await env.DB.batch(stmts);
      return jsonResponse({ status: "ok" });
    }

    if (body.action === "toggle_hidden") {
      const bookId = String(body.id || "").trim();
      const hidden = body.is_hidden ? 1 : 0;
      await env.DB.prepare("UPDATE library_books SET is_hidden = ?, updated_at = ? WHERE id = ?")
        .bind(hidden, now, bookId).run();
      return jsonResponse({ status: "ok", is_hidden: hidden });
    }

    if (body.action === "save_book") {
      const bookId = (typeof body.id === "string" && body.id.trim())
        ? body.id.trim()
        : "lib_" + Date.now() + "_" + crypto.randomUUID().slice(0, 5);
      const title = String(body.title || "").trim().slice(0, 200);
      const author = String(body.author || "").trim().slice(0, 150);
      const description = String(body.description || "").trim().slice(0, 500);
      if (!title) return errorResponse("Укажите название книги.");

      const pages = Array.isArray(body.pages) ? body.pages : null;
      const toc = Array.isArray(body.toc) ? body.toc : null;
      const pagesJson = pages ? JSON.stringify(pages) : null;
      const tocJson = toc ? JSON.stringify(toc) : null;

      if (pagesJson && new TextEncoder().encode(pagesJson).byteLength > 1800000) {
        return errorResponse("Текст книги слишком большой для одной записи D1 (лимит ~1.8 МБ текста).", 413);
      }

      const existing = await env.DB.prepare("SELECT id, position, page_count FROM library_books WHERE id = ?").bind(bookId).first();
      const pageCount = pages ? Math.max(1, pages.length) : (existing ? existing.page_count : 1);

      let position = existing ? existing.position : 0;
      if (!existing) {
        const maxPos = await env.DB.prepare("SELECT COALESCE(MAX(position), -1) AS m FROM library_books").first();
        position = Number(maxPos?.m ?? -1) + 1;
      }

      const stmts = [
        env.DB.prepare(
          `INSERT INTO library_books (id, title, author, description, page_count, position, is_hidden, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             author = excluded.author,
             description = excluded.description,
             page_count = excluded.page_count,
             updated_at = excluded.updated_at`
        ).bind(bookId, title, author, description, pageCount, position, now, now)
      ];

      if (pagesJson !== null && tocJson !== null) {
        stmts.push(
          env.DB.prepare(
            `INSERT INTO library_book_content (book_id, pages_json, toc_json)
             VALUES (?, ?, ?)
             ON CONFLICT(book_id) DO UPDATE SET
               pages_json = excluded.pages_json,
               toc_json = excluded.toc_json`
          ).bind(bookId, pagesJson, tocJson)
        );
      }

      await env.DB.batch(stmts);
      return jsonResponse({ status: "ok", id: bookId, page_count: pageCount }, 201);
    }

    return errorResponse("Неизвестное действие.");
  }

  if (request.method === "DELETE") {
    if (!id) return errorResponse("Укажите id книги.");
    await env.DB.batch([
      env.DB.prepare("DELETE FROM library_book_content WHERE book_id = ?").bind(id),
      env.DB.prepare("DELETE FROM library_books WHERE id = ?").bind(id)
    ]);
    return jsonResponse({ status: "ok", id });
  }

  return errorResponse("Метод не поддерживается.", 405);
}
export default {
  async fetch(request, env) {
    const diagRes = await handleDiagnostikaRequest(request, env);
    if (diagRes) return withSecurityHeaders(diagRes);
    return withSecurityHeaders(await handleWorkerRequest(request, env));
  },
};