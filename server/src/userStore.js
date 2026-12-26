// Saves users in a simple JSON file (server/data/users.json).
// Later you can replace this with MongoDB.
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";

const FILE = path.resolve("data/users.json");

function readUsers() {
  if (!fs.existsSync(FILE)) return [];
  return JSON.parse(fs.readFileSync(FILE, "utf8"));
}

function saveUsers(users) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(users, null, 2));
}

// Never send the password back to the website
export const publicUser = ({ password, ...rest }) => rest; // eslint-disable-line no-unused-vars

export const findByEmail = (email) => readUsers().find((u) => u.email === email.toLowerCase());
export const findById = (id) => readUsers().find((u) => u.id === id);
export const getAllUsers = () => readUsers().map(publicUser);

export async function createUser({ name, email, password, role = "user" }) {
  const users = readUsers();
  const user = {
    id: Date.now().toString(),
    name,
    email: email.toLowerCase(),
    password: await bcrypt.hash(password, 10), // password is stored encrypted
    role,
    createdAt: new Date().toISOString(),
  };
  users.push(user);
  saveUsers(users);
  return user;
}

export function updateRole(id, role) {
  const users = readUsers();
  const user = users.find((u) => u.id === id);
  if (!user) return null;
  user.role = role;
  saveUsers(users);
  return publicUser(user);
}

export function deleteUser(id) {
  const users = readUsers();
  const left = users.filter((u) => u.id !== id);
  if (left.length === users.length) return false;
  saveUsers(left);
  return true;
}

// Saves a new password (stored encrypted)
export async function updatePassword(id, newPassword) {
  const users = readUsers();
  const user = users.find((u) => u.id === id);
  if (!user) return false;
  user.password = await bcrypt.hash(newPassword, 10);
  saveUsers(users);
  return true;
}

// Creates the first admin from the .env file if it does not exist yet
export async function createDefaultAdmin() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) return;
  if (findByEmail(ADMIN_EMAIL)) return;
  await createUser({ name: "Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD, role: "admin" });
  console.log(`Admin account created: ${ADMIN_EMAIL}`);
}