// Checks the login token that the website sends with each request.
import jwt from "jsonwebtoken";
import { findById } from "./userStore.js";

export function requireLogin(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, error: "Please log in first" });

  try {
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = findById(id);
    if (!user) return res.status(401).json({ success: false, error: "User not found" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ success: false, error: "Session expired, please log in again" });
  }
}

export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return res.status(403).json({ success: false, error: "Admins only" });
  }
  next();
}