// Signup, login and admin user management.
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createUser, findByEmail, getAllUsers, updateRole, deleteUser, publicUser, updatePassword } from "../userStore.js";
import { requireLogin, requireAdmin } from "../authMiddleware.js";

const router = Router();

const makeToken = (user) => jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
const fail = (res, status, message) => res.status(status).json({ success: false, error: message });

// Create a new account (always a normal user)
router.post("/signup", async (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (!name || !email || !password) return fail(res, 400, "Name, email and password are required");
  if (password.length < 6) return fail(res, 400, "Password must be at least 6 characters");
  if (findByEmail(email)) return fail(res, 409, "This email is already registered");

  const user = await createUser({ name, email, password });
  res.status(201).json({ success: true, data: { token: makeToken(user), user: publicUser(user) } });
});

// Log in
router.post("/login", async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!email || !password) return fail(res, 400, "Email and password are required");

  const user = findByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return fail(res, 401, "Wrong email or password");
  }
  res.json({ success: true, data: { token: makeToken(user), user: publicUser(user) } });
});

// Who is logged in
router.get("/me", requireLogin, (req, res) => {
  res.json({ success: true, data: publicUser(req.user) });
});

// Change your own password
router.patch("/password", requireLogin, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};
  if (!currentPassword || !newPassword) return fail(res, 400, "Fill in both password boxes");
  if (newPassword.length < 6) return fail(res, 400, "New password must be at least 6 characters");
  if (!(await bcrypt.compare(currentPassword, req.user.password))) {
    return fail(res, 401, "Current password is wrong");
  }
  await updatePassword(req.user.id, newPassword);
  res.json({ success: true, data: { message: "Password changed" } });
});

// ----- Admin only -----
router.get("/users", requireLogin, requireAdmin, (req, res) => {
  res.json({ success: true, data: getAllUsers() });
});

router.patch("/users/:id/role", requireLogin, requireAdmin, (req, res) => {
  const { role } = req.body ?? {};
  if (!["admin", "user"].includes(role)) return fail(res, 400, "Role must be admin or user");
  if (req.params.id === req.user.id) return fail(res, 400, "You cannot change your own role");
  const user = updateRole(req.params.id, role);
  if (!user) return fail(res, 404, "User not found");
  res.json({ success: true, data: user });
});

router.delete("/users/:id", requireLogin, requireAdmin, (req, res) => {
  if (req.params.id === req.user.id) return fail(res, 400, "You cannot delete yourself");
  if (!deleteUser(req.params.id)) return fail(res, 404, "User not found");
  res.json({ success: true, data: { deleted: req.params.id } });
});

export default router;