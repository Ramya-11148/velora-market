require("dotenv").config();
const app = require("./app");
const { ensureSeedData } = require("./data/seedData");
const { getAdminAuthConfig } = require("./services/adminAuthService");

const PORT = Number(process.env.PORT || 5000);

async function start() {
  const seeded = await ensureSeedData();
  if (seeded) {
    console.log("Initialized backend/data/database.json with default catalog & demo customer.");
  }

  const adminCfg = getAdminAuthConfig();
  app.listen(PORT, () => {
    console.log(`Velora Express API running at http://localhost:${PORT}`);
    console.log(`Data store: backend/data/database.json`);
    console.log(
      adminCfg.configured
        ? "Admin auth: Local bcrypt + JWT authentication enabled"
        : "Admin auth: NOT configured (set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env)"
    );
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
