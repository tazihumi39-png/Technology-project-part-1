import fs from "fs";
import bcrypt from "bcryptjs";

const file = "data/users.json";
const users = JSON.parse(fs.readFileSync(file, "utf8"));
const admin = users.find((u) => u.email === "admin@atmos.com");

if (!admin) {
  console.log("No admin found in users.json");
  process.exit(1);
}

admin.password = await bcrypt.hash("admin123", 10);
fs.writeFileSync(file, JSON.stringify(users, null, 2));
console.log("Admin password reset to admin123");
