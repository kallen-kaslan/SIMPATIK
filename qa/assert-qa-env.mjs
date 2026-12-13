const required = {
  QA_SANDBOX: "1",
  NODE_ENV: "development",
  PORT: "3100",
  DATABASE_URL: "",
  ADMIN_EMAIL: "",
  ADMIN_PASSWORD_HASH: "",
  E2E_ADMIN_EMAIL: "",
  E2E_ADMIN_PASSWORD: "",
  E2E_ADMIN_PASSWORD_HASH: "",
  SESSION_SECRET: "qa-only-session-secret-32-characters",
};

for (const [name, expected] of Object.entries(required)) {
  if (process.env[name] !== expected) {
    throw new Error(`QA environment rejected: ${name} is not the approved QA value.`);
  }
}

for (const name of ["ADMIN_EMAIL", "ADMIN_PASSWORD", "ADMIN_PASSWORD_HASH", "E2E_ADMIN_EMAIL", "E2E_ADMIN_PASSWORD", "E2E_ADMIN_PASSWORD_HASH"]) {
  if (process.env[name]) {
    throw new Error(`QA environment rejected: ${name} must be absent.`);
  }
}

console.log("QA environment guard passed: synthetic, no database, loopback profile.");
