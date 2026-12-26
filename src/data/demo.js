// Demo data for the frontend.
// The website shows this data only when the backend server is not running.
// Keep it the same as server/src/providers/mockProvider.js.

export const latestReading = { pm25: 42, pm10: 65, temperature: 27, humidity: 61 };

export const todayReadings = [
  { time: "09:00", pm25: 28 },
  { time: "10:00", pm25: 35 },
  { time: "11:00", pm25: 31 },
  { time: "12:00", pm25: 42 },
  { time: "13:00", pm25: 48 },
  { time: "14:00", pm25: 39 },
];

// Simulated flight values for step number t (one step every 2 seconds)
export function simulateTelemetry(t) {
  return {
    uavId: "UAV-001",
    altitude: 50 + Math.round(Math.sin(t / 3) * 5),
    speed: Number((6 + Math.sin(t / 2) * 1.5).toFixed(1)),
    battery: Math.max(20, 82 - Math.floor(t / 4)),
    signal: 88 + Math.round(Math.cos(t) * 6),
    pm25: 40 + Math.round(Math.sin(t / 2.5) * 7),
    lat: Number((33.6844 + t * 0.00004).toFixed(5)),
    lng: Number((73.0479 + t * 0.00003).toFixed(5)),
  };
}

// Campus sampling points (x/y = position on the website map, 0 to 100)
export const mapData = {
  points: [
    { id: "P1", name: "Main Gate", x: 15, y: 75, pm25: 64 },
    { id: "P2", name: "Parking Area", x: 38, y: 52, pm25: 131 },
    { id: "P3", name: "Mall Road", x: 62, y: 38, pm25: 82 },
    { id: "P4", name: "IT Department", x: 85, y: 20, pm25: 24 },
  ],
  route: ["P1", "P2", "P3", "P4"],
};

export function makeSeries(range) {
  if (range === "24h") {
    return Array.from({ length: 24 }, (_, h) => ({
      label: `${String(h).padStart(2, "0")}:00`,
      pm25: Math.round(30 + 18 * Math.sin((h - 6) / 3.8) + (h > 17 && h < 22 ? 12 : 0)),
      pm10: Math.round(55 + 22 * Math.sin((h - 6) / 3.8) + (h > 7 && h < 10 ? 15 : 0)),
      temp: Math.round(19 + 8 * Math.sin((h - 8) / 4.5)),
      humidity: Math.round(62 - 15 * Math.sin((h - 8) / 4.5)),
    }));
  }
  const days = range === "30d" ? 30 : 7;
  return Array.from({ length: days }, (_, d) => ({
    label: days === 7 ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][d] : `D${d + 1}`,
    pm25: Math.round(38 + 14 * Math.sin(d / 2.2) + (d % 6 === 4 ? 18 : 0)),
    pm10: Math.round(62 + 20 * Math.sin(d / 2.2) + (d % 5 === 2 ? 15 : 0)),
    temp: Math.round(24 + 4 * Math.cos(d / 3)),
    humidity: Math.round(58 + 10 * Math.sin(d / 4)),
  }));
}

export const byLocation = [
  { name: "Parking Area", pm25: 118 }, { name: "Mall Road", pm25: 79 },
  { name: "Main Gate", pm25: 61 }, { name: "IT Department", pm25: 26 },
];

export const forecast = {
  model: { algorithm: "LSTM neural network", r2: 0.87, mae: 5.2, lastTrained: "2 days ago", status: "Prototype" },
  hourly: Array.from({ length: 24 }, (_, i) => {
    const h = (14 + i) % 24;
    const pred = Math.round(40 + 16 * Math.sin((i - 2) / 4) + (i > 14 ? 10 : 0));
    return {
      label: `${String(h).padStart(2, "0")}:00`,
      actual: i < 8 ? Math.round(39 + 10 * Math.sin(i / 2.5)) : null,
      predicted: pred,
      range: [pred - 6 - Math.round(i / 3), pred + 6 + Math.round(i / 3)],
    };
  }),
  daily: [
    { day: "Today", pm25: 44, temp: 27, icon: "sun" },
    { day: "Wed", pm25: 61, temp: 25, icon: "wind" },
    { day: "Thu", pm25: 78, temp: 23, icon: "sun" },
    { day: "Fri", pm25: 52, temp: 24, icon: "sun" },
    { day: "Sat", pm25: 33, temp: 26, icon: "rain" },
  ],
};

export const alerts = [
  { id: 1, level: "critical", title: "PM2.5 above 125 µg/m³", text: "Parking Area reading 131 µg/m³ during survey.", time: "10 min ago", source: "UAV-001", resolved: false },
  { id: 2, level: "critical", title: "Battery low", text: "UAV-001 battery at 24%. Return-to-home triggered.", time: "25 min ago", source: "UAV-001", resolved: false },
  { id: 3, level: "warning", title: "Rising pollution trend", text: "PM2.5 increased 35% in the last 3 hours at Mall Road.", time: "1 h ago", source: "Analytics", resolved: false },
  { id: 4, level: "warning", title: "High humidity", text: "Humidity above 85%, so PM readings may be too high.", time: "2 h ago", source: "Sensor", resolved: false },
  { id: 5, level: "warning", title: "Telemetry dropout", text: "Link lost for 14 s. Data was buffered and synced.", time: "3 h ago", source: "Radio", resolved: false },
  { id: 6, level: "info", title: "Smog likely on Thursday", text: "Model predicts a daily average around 78 µg/m³.", time: "5 h ago", source: "Forecast", resolved: false },
  { id: 7, level: "info", title: "Mission completed", text: "Grid survey M-014 finished with 4 of 4 points sampled.", time: "Yesterday", source: "Mission", resolved: false },
];

export const missions = [
  { id: "M-014", date: "02 Nov 2026", area: "Parking Area / Main Gate", pattern: "Grid", duration: 22, points: 4, avg: 74, max: 131, status: "Completed" },
  { id: "M-013", date: "31 Oct 2026", area: "Mall Road", pattern: "Corridor", duration: 18, points: 7, avg: 56, max: 68, status: "Completed" },
  { id: "M-012", date: "29 Oct 2026", area: "Parking Area", pattern: "Circle (plume)", duration: 15, points: 6, avg: 102, max: 147, status: "Completed" },
  { id: "M-011", date: "27 Oct 2026", area: "IT Department / Mall Road", pattern: "Grid", duration: 9, points: 4, avg: 41, max: 49, status: "Aborted" },
  { id: "M-010", date: "24 Oct 2026", area: "Main Gate", pattern: "Vertical profile", duration: 12, points: 5, avg: 63, max: 71, status: "Completed" },
  { id: "M-009", date: "21 Oct 2026", area: "IT Department", pattern: "Grid", duration: 20, points: 9, avg: 19, max: 26, status: "Completed" },
  { id: "M-008", date: "18 Oct 2026", area: "Mall Road", pattern: "Corridor", duration: 17, points: 8, avg: 69, max: 88, status: "Partial" },
];

export const altitudeProfile = {
  wind: { direction: 225, speed: 3.2 }, // direction the wind blows from (degrees), speed in m/s
  inversion: { from: 50, to: 70 },      // metres
  levels: [
    { altitude: 0, morning: 96, afternoon: 58 },
    { altitude: 10, morning: 94, afternoon: 56 },
    { altitude: 20, morning: 91, afternoon: 55 },
    { altitude: 30, morning: 88, afternoon: 53 },
    { altitude: 40, morning: 84, afternoon: 51 },
    { altitude: 50, morning: 79, afternoon: 49 },
    { altitude: 60, morning: 52, afternoon: 47 },
    { altitude: 70, morning: 38, afternoon: 45 },
    { altitude: 80, morning: 33, afternoon: 43 },
    { altitude: 100, morning: 29, afternoon: 40 },
    { altitude: 120, morning: 27, afternoon: 38 },
  ],
};