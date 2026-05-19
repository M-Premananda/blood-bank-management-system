/**
 * Full UI + API audit for BBMS
 * Run: node scripts/ui-audit.mjs
 */
const BASE = "http://localhost:5000";
const FE = "http://localhost:5173";

const results = { pass: [], fail: [], warn: [] };

function log(status, area, msg) {
  const row = { area, msg };
  results[status].push(row);
  const icon = status === "pass" ? "✅" : status === "warn" ? "⚠️" : "❌";
  console.log(`${icon} [${area}] ${msg}`);
}

async function json(method, path, body, token) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  return { res, data };
}

async function login(email, password) {
  const { res, data } = await json("POST", "/api/auth/login", { email, password });
  if (!res.ok) throw new Error(data.message || `Login failed ${res.status}`);
  return data.token;
}

async function setupTestUsers(adminToken) {
  const ts = Date.now();
  const donorEmail = `audit.donor.${ts}@test.com`;
  const hospitalEmail = `audit.hospital.${ts}@test.com`;
  const labEmail = `audit.lab.${ts}@test.com`;
  const pwd = "Test@123456";

  const donorBody = {
    role: "donor",
    fullName: "Audit Donor",
    email: donorEmail,
    password: pwd,
    phone: "9876543210",
    emergencyContact: "9876543211",
    age: 25,
    gender: "Male",
    bloodGroup: "O+",
    weight: 70,
    address: { street: "1 Test St", city: "Mumbai", state: "MH", pincode: "400001" },
  };

  let r = await json("POST", "/api/auth/register", donorBody);
  if (!r.res.ok) log("fail", "Setup", `Donor register: ${r.data.message}`);
  else log("pass", "Setup", "Donor registered");

  const facilityBase = {
    password: pwd,
    phone: "9876543212",
    emergencyContact: "9876543213",
    address: { street: "2 Test St", city: "Mumbai", state: "MH", pincode: "400002" },
    registrationNumber: `REG${ts}`,
    facilityCategory: "Private",
    documents: { registrationProof: { url: "http://example.com/doc.pdf" } },
  };

  r = await json("POST", "/api/auth/register", {
    ...facilityBase,
    role: "hospital",
    name: "Audit Hospital",
    email: hospitalEmail,
    facilityType: "hospital",
  });
  if (!r.res.ok) log("fail", "Setup", `Hospital register: ${r.data.message}`);
  else log("pass", "Setup", "Hospital registered");

  r = await json("POST", "/api/auth/register", {
    ...facilityBase,
    role: "blood-lab",
    name: "Audit Blood Lab",
    email: labEmail,
    facilityType: "blood-lab",
    registrationNumber: `LAB${ts}`,
  });
  if (!r.res.ok) log("fail", "Setup", `Lab register: ${r.data.message}`);
  else log("pass", "Setup", "Lab registered");

  // Approve via admin APIs
  const facRes = await json("GET", "/api/admin/facilities", null, adminToken);
  const facilityList = facRes.data?.facilities || facRes.data || [];
  if (facRes.res.ok && Array.isArray(facilityList)) {
    for (const f of facilityList.filter((x) => [hospitalEmail, labEmail].includes(x.email))) {
      if (f.status === "pending") {
        const ap = await json("PUT", `/api/admin/facility/approve/${f._id}`, null, adminToken);
        if (ap.res.ok) log("pass", "Setup", `Approved facility ${f.email}`);
        else log("fail", "Setup", `Approve facility ${f.email}: ${ap.data.message}`);
      }
    }
  }

  const pend = await json("GET", "/api/admin/donors/pending", null, adminToken);
  const pendingList = pend.data?.pendingDonors || [];
  const pendingDonor = pendingList.find((d) => d.email === donorEmail);
  if (pendingDonor?._id) {
    const ap = await json("PUT", `/api/admin/donor/approve/${pendingDonor._id}`, null, adminToken);
    if (ap.res.ok) log("pass", "Setup", "Donor approved");
    else log("fail", "Setup", `Donor approve: ${ap.data.message}`);
  } else {
    log("warn", "Setup", "Pending donor not found for approval");
  }

  return { donorEmail, hospitalEmail, labEmail, pwd };
}

async function testApi(name, method, path, token, expectOk = true) {
  const { res, data } = await json(method, path, null, token);
  if (expectOk && res.ok) log("pass", name, `${method} ${path} → ${res.status}`);
  else if (!expectOk && !res.ok) log("pass", name, `${method} ${path} → expected fail ${res.status}`);
  else log("fail", name, `${method} ${path} → ${res.status} ${data.message || ""}`);
  return { res, data };
}

async function runApiAudit() {
  console.log("\n=== API AUDIT ===\n");

  // Seed admin attempt
  try {
    const { execSync } = await import("child_process");
    const { fileURLToPath } = await import("url");
    const { dirname, join } = await import("path");
    const backendDir = join(dirname(fileURLToPath(import.meta.url)), "..", "backend");
    execSync("node seedAdmin.js", { cwd: backendDir, stdio: "pipe" });
    log("pass", "Setup", "Admin seed script ran");
  } catch {
    log("warn", "Setup", "Admin seed skipped or already exists");
  }

  let adminToken;
  try {
    adminToken = await login("suraj@admin.com", "bbms@admin");
    log("pass", "Auth", "Admin login");
  } catch (e) {
    log("fail", "Auth", `Admin login: ${e.message}`);
    return;
  }

  const users = await setupTestUsers(adminToken);

  // Admin APIs
  await testApi("Admin Dashboard", "GET", "/api/admin/dashboard", adminToken);
  await testApi("Admin Facilities", "GET", "/api/admin/facilities", adminToken);
  await testApi("Admin Donors", "GET", "/api/admin/donors", adminToken);
  await testApi("Admin Donors All", "GET", "/api/admin/donors/all", adminToken);

  // Donor
  let donorToken;
  try {
    donorToken = await login(users.donorEmail, users.pwd);
    log("pass", "Auth", "Donor login");
  } catch (e) {
    log("fail", "Auth", `Donor login: ${e.message}`);
  }
  if (donorToken) {
    await testApi("Donor Profile", "GET", "/api/donor/profile", donorToken);
    await testApi("Donor History", "GET", "/api/donor/history", donorToken);
    await testApi("Donor Camps", "GET", "/api/donor/camps", donorToken);
    await testApi("Donor Stats", "GET", "/api/donor/stats", donorToken);
  }

  // Hospital
  let hospitalToken;
  try {
    hospitalToken = await login(users.hospitalEmail, users.pwd);
    log("pass", "Auth", "Hospital login");
  } catch (e) {
    log("fail", "Auth", `Hospital login: ${e.message}`);
  }
  if (hospitalToken) {
    await testApi("Hospital Dashboard", "GET", "/api/hospital/dashboard", hospitalToken);
    await testApi("Hospital Stock", "GET", "/api/hospital/blood/stock", hospitalToken);
    await testApi("Hospital Requests", "GET", "/api/hospital/blood/requests", hospitalToken);
    await testApi("Hospital Donors", "GET", "/api/hospital/donors", hospitalToken);
    await testApi("Facility Profile", "GET", "/api/facility/profile", hospitalToken);
    await testApi("Facility Labs", "GET", "/api/facility/labs", hospitalToken);
  }

  // Lab
  let labToken;
  try {
    labToken = await login(users.labEmail, users.pwd);
    log("pass", "Auth", "Blood lab login");
  } catch (e) {
    log("fail", "Auth", `Lab login: ${e.message}`);
  }
  if (labToken) {
    await testApi("Lab Dashboard", "GET", "/api/blood-lab/dashboard", labToken);
    await testApi("Lab Stock", "GET", "/api/blood-lab/blood/stock", labToken);
    await testApi("Lab Camps", "GET", "/api/blood-lab/camps", labToken);
    await testApi("Lab Requests", "GET", "/api/blood-lab/blood/requests", labToken);
    await testApi("Lab History", "GET", "/api/blood-lab/history", labToken);
    await testApi("Lab Donor Search", "GET", "/api/blood-lab/donors/search?q=test", labToken);
  }

  // Public auth
  const fp = await json("POST", "/api/auth/forgot-password", { email: "suraj@admin.com" });
  if (fp.res.ok) log("pass", "Forgot Password API", "Returns OK for valid email");
  else log("fail", "Forgot Password API", fp.data.message || fp.res.status);

  return { adminToken, donorToken, hospitalToken, labToken };
}

async function runPlaywrightAudit(tokens) {
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    log("warn", "Browser", "Playwright not installed — skipping browser UI checks");
    return;
  }

  console.log("\n=== BROWSER UI AUDIT ===\n");

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  const consoleErrors = [];

  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => consoleErrors.push(err.message));

  async function visit(path, label, opts = {}) {
    const errorsBefore = consoleErrors.length;
    try {
      await page.goto(`${FE}${path}`, { waitUntil: "networkidle", timeout: 20000 });
      await page.waitForTimeout(800);
      const title = await page.title();
      const bodyText = await page.locator("body").innerText();
      const isBlank = bodyText.trim().length < 20;
      const newErrors = consoleErrors.slice(errorsBefore).filter(
        (e) => !e.includes("favicon") && !e.includes("DevTools")
      );
      if (opts.expectLoginRedirect && page.url().includes("/login")) {
        log("pass", label, `Redirected to login (${path})`);
      } else if (isBlank && !opts.allowBlank) {
        log("fail", label, `Page appears empty: ${path}`);
      } else if (newErrors.length) {
        log("warn", label, `${path} — console errors: ${newErrors.slice(0, 2).join("; ")}`);
      } else {
        log("pass", label, `${path} loaded (${title || "ok"})`);
      }
    } catch (e) {
      log("fail", label, `${path}: ${e.message}`);
    }
  }

  const publicRoutes = [
    ["/", "Landing"],
    ["/login", "Login"],
    ["/register/donor", "Donor Register"],
    ["/register/facility", "Facility Register"],
    ["/forgot-password", "Forgot Password"],
    ["/about", "About"],
    ["/contact", "Contact"],
  ];

  const brokenFooterRoutes = [
    ["/mission", "Footer: Mission"],
    ["/stories", "Footer: Stories"],
    ["/news", "Footer: News"],
    ["/eligibility", "Footer: Eligibility"],
    ["/process", "Footer: Process"],
    ["/benefits", "Footer: Benefits"],
    ["/request-blood", "Footer: Blood Request"],
    ["/inventory", "Footer: Inventory (public)"],
    ["/emergency", "Footer: Emergency"],
  ];

  for (const [path, label] of publicRoutes) await visit(path, label);
  for (const [path, label] of brokenFooterRoutes) {
    await visit(path, label, { allowBlank: true });
    const blank = (await page.locator("body").innerText()).trim().length < 30;
    if (blank) log("fail", label, `No route defined — blank page at ${path}`);
    else log("warn", label, `Route ${path} has content but is not in App.jsx`);
  }

  async function loginAndVisit(email, password, routes, roleLabel) {
    await page.goto(`${FE}/login`);
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', password);
    await page.click('button[type="submit"]');
    await page.waitForTimeout(2500);
    if (page.url().includes("/login")) {
      log("fail", roleLabel, `Login failed for ${email}`);
      return;
    }
    log("pass", roleLabel, `Logged in → ${page.url()}`);
    for (const [path, label] of routes) {
      await visit(path, label);
    }
  }

  if (tokens.adminToken) {
    await loginAndVisit("suraj@admin.com", "bbms@admin", [
      ["/admin", "Admin Dashboard"],
      ["/admin/verification", "Admin Verification"],
      ["/admin/donors", "Admin Donors"],
      ["/admin/facilities", "Admin Facilities"],
    ], "Admin");
  }

  await browser.close();
}

async function main() {
  console.log("BBMS UI Audit — ensure frontend :5173 and backend :5000 are running\n");
  try {
    const fe = await fetch(FE);
    if (!fe.ok) throw new Error("frontend down");
    log("pass", "Infra", "Frontend reachable");
  } catch {
    log("fail", "Infra", "Frontend not reachable at " + FE);
    process.exit(1);
  }
  try {
    const be = await fetch(`${BASE}/api/doc`);
    if (!be.ok) throw new Error("backend down");
    log("pass", "Infra", "Backend reachable");
  } catch {
    log("fail", "Infra", "Backend not reachable at " + BASE);
    process.exit(1);
  }

  const tokens = await runApiAudit();
  await runPlaywrightAudit(tokens);

  console.log("\n=== SUMMARY ===");
  console.log(`✅ Pass: ${results.pass.length}`);
  console.log(`⚠️  Warn: ${results.warn.length}`);
  console.log(`❌ Fail: ${results.fail.length}`);
  if (results.fail.length) {
    console.log("\nFailures:");
    results.fail.forEach((f) => console.log(`  - [${f.area}] ${f.msg}`));
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
