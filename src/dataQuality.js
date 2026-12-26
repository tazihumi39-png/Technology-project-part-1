// Checks one reading and says if it looks valid.
export function getQuality(r) {
  const errors = [];
  const warnings = [];
  const { pm25, pm10, humidity } = r;

  if (pm25 == null || pm10 == null || r.temperature == null || humidity == null) errors.push("A value is missing");
  if (pm25 < 0 || pm10 < 0) errors.push("PM value is negative");
  if (humidity < 0 || humidity > 100) errors.push("Humidity must be between 0 and 100%");

  if (humidity > 95 && humidity <= 100) warnings.push("Very high humidity, so PM may read too high");
  if (pm10 != null && pm25 > pm10) warnings.push("PM2.5 is higher than PM10");
  if (pm25 > 500) warnings.push("Unusually high PM2.5");

  const label = errors.length ? "Invalid" : warnings.length ? "Suspect" : "Valid";
  return { label, reasons: [...errors, ...warnings] };
}