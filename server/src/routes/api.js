// API routes used by the website.
// Only 4 routes: all data, the ML prediction, and two for saving.
import { Router } from "express";
import data, { dataSource } from "../dataService.js";
import { requireLogin } from "../authMiddleware.js";
import { getPrediction } from "../mlModel.js";

const router = Router();

const ok = (res, payload, status = 200) => res.status(status).json({ success: true, source: dataSource, data: payload });
const fail = (res, status, message) => res.status(status).json({ success: false, error: message });

// 1. All data for the website in one response
router.get("/data", (req, res) => {
  const all = data.getAllData();
  ok(res, { ...all, latest: { ...all.latest, source: dataSource } });
});

// 2. Machine learning prediction
router.get("/predict", (req, res) => ok(res, getPrediction()));

// 3. The UAV sends new readings here (used next semester)
router.post("/readings", (req, res) => {
  const { pm25, pm10, temperature, humidity, lat, lng, altitude, uavId } = req.body ?? {};

  // Missing value
  if (pm25 === undefined || pm25 === null) {
    return fail(res, 400, "pm25 is missing");
  }
  // Must be numbers
  for (const [name, value] of Object.entries({ pm25, pm10, temperature, humidity })) {
    if (value !== undefined && typeof value !== "number") {
      return fail(res, 400, `${name} must be a number`);
    }
  }
  // Negative pollution values
  if (pm25 < 0 || (pm10 !== undefined && pm10 < 0)) {
    return fail(res, 400, "PM values cannot be negative");
  }
  // Out of range
  if (pm25 > 1000) {
    return fail(res, 400, "pm25 must be between 0 and 1000");
  }
  // Humidity range
  if (humidity !== undefined && (humidity < 0 || humidity > 100)) {
    return fail(res, 400, "humidity must be between 0 and 100");
  }

  const saved = data.addReading({ pm25, pm10, temperature, humidity, lat, lng, altitude, uavId: uavId ?? "UAV-001" });
  ok(res, saved, 201);
});

// 4. Save a new mission
router.post("/missions", requireLogin, (req, res) => {
  const body = req.body ?? {};
  if (!body.name || typeof body.name !== "string") return fail(res, 400, "Mission name is required");
  ok(res, data.createMission(body), 201);
});

export default router;