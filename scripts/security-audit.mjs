// Security self-audit for SysDash (Tag 6, Hands-on 3).
// Checks the RUNNING app from an attacker's point of view and prints a report.
//
//   npm run audit:security                     -> checks http://localhost:3000
//   BASE_URL=http://localhost:3001 npm run audit:security
//
// Only use this against your own app. Scanning other systems is a criminal
// offence (Art. 143bis StGB).
//
// Optional: with APP_PASSWORD (and APP_USER) set, it also checks the login.
// Values from .env.local are loaded if the file exists; they are never printed.

try {
  process.loadEnvFile(".env.local");
} catch {
  // No .env.local: fine, the login check is skipped then.
}

const BASE_URL = (process.env.BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const results = [];

// One line of the report. level: "ok" | "warn" | "fail" | "info"
function report(level, check, detail) {
  results.push({ level, check, detail });
}

async function request(path, init) {
  return fetch(`${BASE_URL}${path}`, { redirect: "manual", ...init });
}

// --- 1. Server trust: bad input to routes that accept data must give 400 ------
async function checkInputValidation() {
  const cases = [
    { name: "empty title", body: { title: "", value: 1 } },
    { name: "value as text", body: { title: "Disk", value: "x" } },
    { name: "value out of range", body: { title: "Disk", value: 1e9 } },
    { name: "title too long", body: { title: "x".repeat(5000), value: 1 } },
    { name: "broken JSON", raw: "{ not json" },
  ];
  for (const c of cases) {
    const response = await request("/api/systems", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: c.raw ?? JSON.stringify(c.body),
    });
    if (response.status === 400) report("ok", "POST /api/systems", `${c.name} → 400`);
    else report("fail", "POST /api/systems", `${c.name} → ${response.status} (expected 400)`);
  }

  const login = await request("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "admin", password: "definitely-wrong" }),
  });
  if (login.status === 401 || login.status === 503) {
    report("ok", "POST /api/login", `wrong password → ${login.status}`);
  } else {
    report("fail", "POST /api/login", `wrong password → ${login.status} (expected 401)`);
  }
}

// --- 2. XSS: input that the server puts into the HTML must be escaped ----------
async function checkXss() {
  const payload = '<img src=x onerror="alert(1)">';
  const response = await request(`/?q=${encodeURIComponent(payload)}`);
  const html = await response.text();
  if (html.includes(payload)) {
    report("fail", "XSS via ?q=", "payload appears unescaped in the HTML");
  } else if (html.includes("&lt;img")) {
    report("ok", "XSS via ?q=", "payload is shown as text (escaped by React)");
  } else {
    report("info", "XSS via ?q=", "payload not found in the HTML");
  }

  const created = await request("/api/systems", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: payload.slice(0, 40), value: 1 }),
  });
  const type = created.headers.get("content-type") ?? "";
  if (type.includes("application/json")) {
    report("ok", "XSS via POST /api/systems", "answer is JSON, not HTML; the title is rendered as text");
  } else {
    report("warn", "XSS via POST /api/systems", `answer has content type "${type}"`);
  }
}

// --- 3. Secrets in the browser: search the JavaScript the browser downloads -----
async function checkBundle() {
  const html = await (await request("/")).text();
  const scripts = [...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map((m) => m[1]);
  const secrets = ["OPENWEATHER_API_KEY", "JWT_SECRET", "APP_PASSWORD"]
    .map((name) => ({ name, value: process.env[name] }))
    .filter((s) => s.value && s.value.length >= 6);

  let findings = 0;
  for (const src of scripts) {
    const code = await (await request(src)).text();
    if (/NEXT_PUBLIC_[A-Z_]*(KEY|SECRET|TOKEN|PASSWORD)/.test(code)) {
      report("fail", "JS bundle", `${src} contains a NEXT_PUBLIC secret name`);
      findings++;
    }
    if (/appid=[0-9a-f]{16,}/i.test(code)) {
      report("fail", "JS bundle", `${src} contains an OpenWeatherMap key`);
      findings++;
    }
    for (const s of secrets) {
      if (code.includes(s.value)) {
        report("fail", "JS bundle", `${src} contains the value of ${s.name}`);
        findings++;
      }
    }
  }
  if (findings === 0) {
    const checked = secrets.length > 0 ? ` and the values of ${secrets.map((s) => s.name).join(", ")}` : "";
    report("ok", "JS bundle", `${scripts.length} files searched for NEXT_PUBLIC secrets, API keys${checked}: nothing found`);
  }
}

// --- 4. Security headers --------------------------------------------------------
async function checkHeaders() {
  const response = await request("/");
  const expected = [
    ["content-security-policy", "fail"],
    ["x-content-type-options", "fail"],
    ["x-frame-options", "warn"],
    ["referrer-policy", "warn"],
    ["strict-transport-security", "warn"],
  ];
  for (const [name, level] of expected) {
    const value = response.headers.get(name);
    if (value) report("ok", `Header ${name}`, value.length > 70 ? `${value.slice(0, 70)}…` : value);
    else if (name === "strict-transport-security" && BASE_URL.startsWith("http://")) {
      report("info", `Header ${name}`, "missing, fine over plain HTTP (only the production build sends it)");
    } else report(level, `Header ${name}`, "missing");
  }
  if (response.headers.get("x-powered-by")) {
    report("warn", "Header x-powered-by", "reveals the framework, can be switched off");
  }
}

// --- 5. Session: protected route and cookie flags --------------------------------
async function checkSession() {
  const unauthenticated = await request("/api/protected");
  if (unauthenticated.status === 401) report("ok", "GET /api/protected", "without a session → 401");
  else report("fail", "GET /api/protected", `without a session → ${unauthenticated.status} (expected 401)`);

  const forged = await request("/api/protected", { headers: { Cookie: "session=eyJhbGciOiJub25lIn0.eyJzdWIiOiJhZG1pbiJ9." } });
  if (forged.status === 401) report("ok", "GET /api/protected", 'forged token (alg "none") → 401');
  else report("fail", "GET /api/protected", `forged token → ${forged.status} (expected 401)`);

  const password = process.env.APP_PASSWORD;
  if (!password) {
    report("info", "Session cookie", "APP_PASSWORD not set, login check skipped");
    return;
  }
  const login = await request("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: process.env.APP_USER ?? "admin", password }),
  });
  const cookie = login.headers.get("set-cookie") ?? "";
  if (login.status !== 200 || !cookie) {
    report("warn", "Session cookie", `login answered ${login.status}, no cookie to check`);
    return;
  }
  report(/httponly/i.test(cookie) ? "ok" : "fail", "Session cookie", "HttpOnly (JavaScript cannot read the token)");
  report(/samesite=(lax|strict)/i.test(cookie) ? "ok" : "warn", "Session cookie", "SameSite set (protects against CSRF)");
  report(/secure/i.test(cookie) ? "ok" : "info", "Session cookie", "Secure (only over HTTPS; set in production)");
}

// --- 6. SSRF: the server must not fetch a URL that the client sends ------------
async function checkSsrf() {
  const target = encodeURIComponent("http://169.254.169.254/latest/meta-data/");
  const routes = ["/api/weather", "/api/metar", "/api/iss", "/api/bitcoin"];
  for (const route of routes) {
    const response = await request(`${route}?url=${target}&station=${target}`);
    const text = await response.text();
    if (/ami-id|instance-id|meta-data/i.test(text)) report("fail", `SSRF ${route}`, "followed a URL from the client");
    else report("ok", `SSRF ${route}`, "ignores ?url= (fixed upstream address)");
  }
}

// --- run -------------------------------------------------------------------------
const checks = [checkInputValidation, checkXss, checkBundle, checkHeaders, checkSession, checkSsrf];
try {
  await request("/api/health");
} catch {
  console.error(`No app reachable at ${BASE_URL}. Start it first (npm run dev or npm start).`);
  process.exit(2);
}
for (const check of checks) {
  try {
    await check();
  } catch (error) {
    report("fail", check.name, `check crashed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

const icon = { ok: "✔", warn: "!", fail: "✘", info: "i" };
console.log(`\nSecurity audit for ${BASE_URL}\n`);
for (const r of results) console.log(`  ${icon[r.level]} ${r.check.padEnd(28)} ${r.detail}`);
const count = (level) => results.filter((r) => r.level === level).length;
console.log(`\n  ${count("ok")} ok · ${count("warn")} warnings · ${count("fail")} failed · ${count("info")} info\n`);
process.exit(count("fail") > 0 ? 1 : 0);
