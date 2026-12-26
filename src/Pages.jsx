
import { useEffect, useMemo, useState } from "react";
import "./pages.css";
import {
  Activity, AlertTriangle, BatteryMedium, Bell, CheckCircle2,
  ChevronRight, Clock, MapPin, Mountain, Navigation,
  Plane, Plus, Radio, Route, Save, Trash2, Wind, Wifi,
} from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line,
  LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { getAqiLevel } from "./data/solutions.js";
import * as demo from "./data/demo.js";
import { api, useApi } from "./api.js";
import { InfoGrid, PageHeader, PanelHead, Stat } from "./ui.jsx";
import { chartAxis, chartGrid, chartTooltip } from "./chartStyle.js";

const GEOFENCE = {
  minLat: 33.6830,
  maxLat: 33.6890,
  minLng: 73.0465,
  maxLng: 73.0530,
};

const insideGeofence = (w) => {
  const lat = Number(w.lat);
  const lng = Number(w.lng);

  return (
    lat >= GEOFENCE.minLat &&
    lat <= GEOFENCE.maxLat &&
    lng >= GEOFENCE.minLng &&
    lng <= GEOFENCE.maxLng
  );
};

function scrollToGraph(id) {
  requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
}

function GraphStat({ label, value, unit, icon: Icon, note, graphId }) {
  return (
    <button
      type="button"
      className="stat-card stat-card-button"
      onClick={() => scrollToGraph(graphId)}
      aria-label={`Go to ${label} graph`}
      title={`Go to ${label} graph`}
    >
      <div className="stat-header">
        <span>{label}</span>
        <div className="stat-icon">
          {Icon && <Icon size={18} />}
        </div>
      </div>

      <div className="stat-value">
        {value ?? "N/A"}
        {unit && <small> {unit}</small>}
      </div>

      {note && <p>{note}</p>}

      <span className="stat-click-hint">
        View graph <ChevronRight size={12} />
      </span>
    </button>
  );
}

export function UavMonitoring() {
  const [live, setLive] = useState({
    count: 0,
    fromServer: false,
    current: demo.simulateTelemetry(0),
    history: Array.from({ length: 12 }, (_, i) => ({
      time: `T-${12 - i}`,
      altitude: 45 + Math.round(Math.sin(i / 2) * 6),
      pm25: 38 + Math.round(Math.cos(i / 3) * 6),
    })),
  });

  useEffect(() => {
    let count = 0;
    let alive = true;

    const step = async () => {
      count += 1;
      let v;
      let fromServer = true;

      try {
        v = await api.telemetry();
      } catch {
        v = demo.simulateTelemetry(count);
        fromServer = false;
      }

      if (!alive) return;

      const time = new Date().toLocaleTimeString([], {
        minute: "2-digit",
        second: "2-digit",
      });

      setLive((s) => ({
        count,
        fromServer,
        current: v,
        history: [
          ...s.history.slice(1),
          {
            time,
            altitude: v.altitude,
            pm25: v.pm25,
          },
        ],
      }));
    };

    step();

    const id = setInterval(step, 2000);

    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const { count: t, history, fromServer } = live;
  const { altitude, speed, battery, signal, pm25, lat, lng } = live.current;

  const sensors = [
    ["PM2.5 / PM10 sensor", "PMS5003 (optical)", "Online"],
    ["Temperature and humidity", "DHT22", "Online"],
    ["GPS module", "NEO-6M, 9 satellites", "Online"],
    ["Telemetry radio", "433 MHz link", signal > 85 ? "Strong" : "Fair"],
  ];

  return (
    <>
      <PageHeader
        title="UAV Monitoring"
        text="Flight data from UAV-001, updated every 2 seconds."
        live={fromServer}
      />

      <div className="stats-grid">
        <GraphStat
          label="Altitude"
          value={altitude}
          unit="m"
          icon={Mountain}
          note="Above take-off point"
          graphId="uav-altitude-chart"
        />

        <Stat
          label="Ground speed"
          value={speed}
          unit="m/s"
          icon={Navigation}
          note="Survey speed"
        />

        <Stat
          label="Battery"
          value={battery}
          unit="%"
          icon={BatteryMedium}
          note={battery < 30 ? "Return to home soon" : "Healthy"}
        />

        <Stat
          label="Signal"
          value={signal}
          unit="%"
          icon={Wifi}
          note="Telemetry link quality"
        />
      </div>

      <div className="fill grid-uav">
        <section
          id="uav-altitude-chart"
          className="panel area-a"
        >
          <PanelHead
            title="Altitude and PM2.5"
            text="Last 12 telemetry packets"
            right={
              <span className="live-pill">
                <span className="online-dot" />
                Live
              </span>
            }
          />

          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <CartesianGrid {...chartGrid} vertical={false} />
                <XAxis dataKey="time" {...chartAxis} />
                <YAxis {...chartAxis} width={32} />
                <Tooltip {...chartTooltip} />
                <Legend wrapperStyle={{ fontSize: 12 }} />

                <Line
                  type="monotone"
                  dataKey="altitude"
                  name="Altitude (m)"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={true}
                  animationDuration={800}
                />

                <Line
                  type="monotone"
                  dataKey="pm25"
                  name="PM2.5 (µg/m³)"
                  stroke="#fb923c"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={true}
                  animationDuration={900}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel area-b">
          <PanelHead
            title="Flight details"
            text="Quadcopter, automatic grid survey"
            right={<span className="status-badge">In flight</span>}
          />

          <div className="scroll">
            <div className="battery-bar">
              <div
                className="battery-fill"
                style={{
                  width: `${battery}%`,
                  background: battery < 30 ? "var(--red)" : "var(--green)",
                }}
              />
            </div>

            <InfoGrid
              items={[
                ["Latitude", lat],
                ["Longitude", lng],
                ["Heading", `${(120 + t * 3) % 360}°`],
                ["Current PM2.5", `${pm25} µg/m³`],
                ["Flight time", `${Math.floor((t * 2) / 60)}m ${(t * 2) % 60}s`],
                ["Mode", "Grid survey"],
              ]}
            />
          </div>
        </section>

        <section className="panel area-c">
          <PanelHead title="On-board sensors" />

          <div className="scroll">
            {sensors.map(([name, detail, status]) => (
              <div className="detail-row component-row" key={name}>
                <div>
                  <strong>{name}</strong>
                  <small>{detail}</small>
                </div>
                <span className="ok-text">{status}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

export function AirQualityMap() {
  const { data, live } = useApi("/map/points", demo.mapData);
  const points = data.points;
  const [selectedId, setSelectedId] = useState("P3");
  const [showRoute, setShowRoute] = useState(true);

  const selected = points.find((p) => p.id === selectedId) ?? points[0];
  const route = data.route
    .map((id) => points.find((p) => p.id === id))
    .filter(Boolean);

  const sorted = [...points].sort((a, b) => b.pm25 - a.pm25);
  const sel = getAqiLevel(selected.pm25);

  return (
    <>
      <PageHeader
        title="Air Quality Map"
        text="Sampling points and the survey route. Click a point to see its reading."
        live={live}
      />

      <div className="fill grid-map">
        <section className="panel">
          <PanelHead
            title="Survey area"
            text={`${points.length} sampling points`}
            right={
              <button
                className={`chip ${showRoute ? "active" : ""}`}
                onClick={() => setShowRoute(!showRoute)}
              >
                <Route size={13} />
                Route
              </button>
            }
          />

          <div className="map-box">
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="map-svg"
            >
              {[20, 40, 60, 80].map((v) => (
                <g key={v}>
                  <line x1={v} y1="0" x2={v} y2="100" className="map-grid" />
                  <line x1="0" y1={v} x2="100" y2={v} className="map-grid" />
                </g>
              ))}

              <path d="M0 55 Q 30 45 50 52 T 100 48" className="map-road" />
              <path d="M45 0 Q 50 40 58 100" className="map-road" />

              {showRoute && (
                <polyline
                  points={route.map((p) => `${p.x},${p.y}`).join(" ")}
                  className="map-route"
                />
              )}
            </svg>

            {points.map((p) => (
              <button
                key={p.id}
                className={`map-point ${selected.id === p.id ? "sel" : ""}`}
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  "--c": getAqiLevel(p.pm25).color,
                }}
                onClick={() => setSelectedId(p.id)}
                title={`${p.name}: ${p.pm25} µg/m³`}
              >
                {p.pm25}
              </button>
            ))}

            <div className="map-drone" style={{ left: "60%", top: "32%" }}>
              <Plane size={15} />
            </div>
          </div>

          <div className="legend">
            {[
              ["Good", "#34d399"],
              ["Moderate", "#facc15"],
              ["Sensitive groups", "#fb923c"],
              ["Unhealthy", "#f87171"],
            ["Very unhealthy", "#ef4444"],
            ].map(([n, c]) => (
              <span key={n}>
                <i style={{ background: c }} />
                {n}
              </span>
            ))}
          </div>
        </section>

        <section className="panel">
          <PanelHead title="Selected point" text={selected.id} />

          <div className="point-card" style={{ "--c": sel.color }}>
            <MapPin size={20} />

            <div>
              <strong>{selected.name}</strong>
              <div className="point-value">
                {selected.pm25} <small>µg/m³</small>
              </div>
              <span className="level-tag">{sel.label}</span>
            </div>
          </div>

          <h3 className="sub-title">Hotspot ranking</h3>

          <div className="scroll">
            {sorted.map((p, i) => (
              <button
                key={p.id}
                className={`rank-row ${selected.id === p.id ? "sel" : ""}`}
                onClick={() => setSelectedId(p.id)}
              >
                <span className="rank-num">{i + 1}</span>
                <span className="rank-name">{p.name}</span>
                <span
                  className="rank-val"
                  style={{ color: getAqiLevel(p.pm25).color }}
                >
                  {p.pm25}
                </span>
              </button>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

export function Analytics() {
  const [range, setRange] = useState("7d");
  const fallback = useMemo(() => demo.makeSeries(range), [range]);

  const { data, live } = useApi(`/readings?range=${range}`, fallback);
  const { data: locations } = useApi("/readings/by-location", demo.byLocation);

  const avg = (k) =>
    Math.round(data.reduce((s, r) => s + r[k], 0) / data.length);

  const peak = Math.max(...data.map((r) => r.pm25));
  const above = data.filter((r) => r.pm25 > 35.4).length;

  return (
    <>
      <PageHeader
        title="Analytics"
        text="PM2.5, PM10, temperature and humidity over time."
        live={live}
      >
        <div className="tabs">
          {[
            ["24h", "24 hours"],
            ["7d", "7 days"],
            ["30d", "30 days"],
          ].map(([r, name]) => (
            <button
              key={r}
              className={range === r ? "active" : ""}
              onClick={() => setRange(r)}
            >
              {name}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="stats-grid">
        <GraphStat
          label="Average PM2.5"
          value={avg("pm25")}
          unit="µg/m³"
          icon={Wind}
          note={getAqiLevel(avg("pm25")).label}
          graphId="analytics-particles-chart"
        />

        <GraphStat
          label="Peak PM2.5"
          value={peak}
          unit="µg/m³"
          icon={AlertTriangle}
          note="Highest reading"
          graphId="analytics-particles-chart"
        />

        <GraphStat
          label="Average PM10"
          value={avg("pm10")}
          unit="µg/m³"
          icon={Activity}
          note="Coarse particles"
          graphId="analytics-particles-chart"
        />

        <GraphStat
          label="Above 35 µg/m³"
          value={above}
          unit={`of ${data.length}`}
          icon={Clock}
          note="Periods above moderate"
          graphId="analytics-particles-chart"
        />
      </div>

      <div className="fill grid-analytics">
        <section
          id="analytics-particles-chart"
          className="panel area-a"
        >
          <PanelHead
            title="Particulate matter"
            text="PM2.5 and PM10 in µg/m³"
          />

          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="gPm10" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#a78bfa" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#a78bfa" stopOpacity={0} />
                  </linearGradient>

                  <linearGradient id="gPm25" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="#38bdf8" stopOpacity={0} />
                  </linearGradient>
                </defs>

                <CartesianGrid {...chartGrid} vertical={false} />
                <XAxis dataKey="label" {...chartAxis} />
                <YAxis {...chartAxis} width={32} />
                <Tooltip {...chartTooltip} />
                <Legend wrapperStyle={{ fontSize: 12 }} />

                <Area
                  type="monotone"
                  dataKey="pm10"
                  name="PM10"
                  stroke="#a78bfa"
                  strokeWidth={2}
                  fill="url(#gPm10)"
                  isAnimationActive={true}
                  animationDuration={900}
                />

                <Area
                  type="monotone"
                  dataKey="pm25"
                  name="PM2.5"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  fill="url(#gPm25)"
                  isAnimationActive={true}
                  animationDuration={1000}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel area-b">
          <PanelHead title="PM2.5 by location" />

          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={locations} layout="vertical" margin={{ left: 6 }}>
                <CartesianGrid {...chartGrid} horizontal={false} />
                <XAxis type="number" {...chartAxis} />
                <YAxis
                  type="category"
                  dataKey="name"
                  {...chartAxis}
                  width={78}
                  interval={0}
                  fontSize={10}
                />
                <Tooltip
                  {...chartTooltip}
                  cursor={{ fill: "rgba(255,255,255,.03)" }}
                />
                <Bar
                  dataKey="pm25"
                  name="PM2.5"
                  fill="#38bdf8"
                  radius={[0, 5, 5, 0]}
                  barSize={11}
                  isAnimationActive={true}
                  animationDuration={900}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section
          id="analytics-weather-chart"
          className="panel area-c"
        >
          <PanelHead
            title="Weather"
            text="Temperature and humidity"
          />

          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data}>
                <CartesianGrid {...chartGrid} vertical={false} />
                <XAxis dataKey="label" {...chartAxis} />
                <YAxis {...chartAxis} width={32} />
                <Tooltip {...chartTooltip} />
                <Legend wrapperStyle={{ fontSize: 12 }} />

                <Line
                  type="monotone"
                  dataKey="temp"
                  name="Temp (°C)"
                  stroke="#fb923c"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={true}
                  animationDuration={900}
                />

                <Line
                  type="monotone"
                  dataKey="humidity"
                  name="Humidity (%)"
                  stroke="#34d399"
                  strokeWidth={2.5}
                  dot={false}
                  isAnimationActive={true}
                  animationDuration={1000}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </>
  );
}

export function Alerts() {
  const { data, live } = useApi("/alerts", demo.alerts);
  const [overrides, setOverrides] = useState({});

  const alerts = data.map((a) =>
    a.id in overrides ? { ...a, resolved: overrides[a.id] } : a
  );

  const [filter, setFilter] = useState("all");

  const shown = alerts.filter(
    (a) =>
      filter === "all" ||
      (filter === "resolved"
        ? a.resolved
        : a.level === filter && !a.resolved)
  );

  const count = (lv) =>
    alerts.filter((a) => a.level === lv && !a.resolved).length;

  const toggle = async (alert) => {
    const resolved = !alert.resolved;

    setOverrides((o) => ({
      ...o,
      [alert.id]: resolved,
    }));

    if (live) {
      try {
        await api.updateAlert(alert.id, { resolved });
      } catch {
      }
    }
  };

  return (
    <>
      <PageHeader
        title="Alerts"
        text="Pollution spikes, sensor warnings and system events."
        live={live}
      />

      <div className="stats-grid">
        <Stat
          label="Critical"
          value={count("critical")}
          icon={AlertTriangle}
          note="Need action now"
          tone="danger"
        />

        <Stat
          label="Warnings"
          value={count("warning")}
          icon={Bell}
          note="Review soon"
        />

        <Stat
          label="Information"
          value={count("info")}
          icon={Radio}
          note="For awareness"
        />

        <Stat
          label="Resolved"
          value={alerts.filter((a) => a.resolved).length}
          icon={CheckCircle2}
          note="Marked as handled"
        />
      </div>

      <div className="fill">
        <section className="panel">
          <PanelHead
            title="Alert feed"
            right={
              <div className="chips">
                {["all", "critical", "warning", "info", "resolved"].map((f) => (
                  <button
                    key={f}
                    className={`chip ${filter === f ? "active" : ""}`}
                    onClick={() => setFilter(f)}
                  >
                    {f}
                  </button>
                ))}
              </div>
            }
          />

          <div className="scroll">
            {shown.length === 0 && (
              <p className="empty">No alerts in this category.</p>
            )}

            {shown.map((a) => (
              <div
                key={a.id}
                className={`alert-item lvl-${a.level} ${a.resolved ? "resolved" : ""}`}
              >
                <span className="alert-icon">
                  {a.level === "critical" ? (
                    <AlertTriangle size={16} />
                  ) : a.level === "warning" ? (
                    <Bell size={16} />
                  ) : (
                    <Radio size={16} />
                  )}
                </span>

                <div className="alert-text">
                  <strong>{a.title}</strong>
                  <p>{a.text}</p>
                  <small>{a.time}, {a.source}</small>
                </div>

                <button
                  className="small-btn"
                  onClick={() => toggle(a)}
                >
                  {a.resolved ? (
                    "Reopen"
                  ) : (
                    <>
                      <CheckCircle2 size={14} />
                      Resolve
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

export function MissionPlanning() {
  const [name, setName] = useState("Parking Area hotspot survey");
  const [pattern, setPattern] = useState("Grid");
  const [altitude, setAltitude] = useState(50);
  const [speed, setSpeed] = useState(6);
  const [interval, setIntervalSec] = useState(30);

  const [waypoints, setWaypoints] = useState([
    { lat: "33.6844", lng: "73.0479" },
    { lat: "33.6851", lng: "73.0488" },
    { lat: "33.6860", lng: "73.0499" },
    { lat: "33.6869", lng: "73.0508" },
  ]);

  const [saved, setSaved] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const distanceKm = (waypoints.length * 0.45).toFixed(2);

  const flightMin = Math.round(
    (distanceKm * 1000) / speed / 60 +
    (waypoints.length * interval) / 60
  );

  const batteryUse = Math.min(
    100,
    Math.round(flightMin * 3.4 + altitude / 10)
  );

  const safe = batteryUse <= 75;

  const outsideList = waypoints
    .map((w, i) => (insideGeofence(w) ? null : i + 1))
    .filter(Boolean);

  const insideFence = outsideList.length === 0;

  const addWaypoint = () => {
    const last = waypoints[waypoints.length - 1] ?? {
      lat: "33.6844",
      lng: "73.0479",
    };

    setWaypoints([
      ...waypoints,
      {
        lat: (Number(last.lat) + 0.0015).toFixed(4),
        lng: (Number(last.lng) + 0.0012).toFixed(4),
      },
    ]);
  };

  const removeWaypoint = (i) =>
    setWaypoints(waypoints.filter((_, idx) => idx !== i));

  const updateWaypoint = (i, key, value) =>
    setWaypoints(
      waypoints.map((w, idx) =>
        idx === i ? { ...w, [key]: value } : w
      )
    );

  const saveMission = async () => {
    const mission = {
      name,
      area: name,
      pattern,
      altitude,
      speed,
      interval,
      waypoints,
      flightMin,
    };

    setSaving(true);

    try {
      const created = await api.createMission(mission);

      setSaved((list) => [
        { ...mission, ...created, points: waypoints.length },
        ...list,
      ]);

      setMessage({
        ok: true,
        text: `Saved as ${created.id}. You can see it in Mission History.`,
      });
    } catch {
      setSaved((list) => [
        {
          ...mission,
          id: `LOCAL-${Date.now()}`,
          points: waypoints.length,
        },
        ...list,
      ]);

      setMessage({
        ok: false,
        text: "Server is offline, so the mission is only saved on this page.",
      });
    }

    setSaving(false);
  };

  return (
    <>
      <PageHeader
        title="Mission Planning"
        text="Set the survey area, height, speed and waypoints."
      />

      <div className="fill grid-two">
        <section className="panel">
          <PanelHead title="Mission settings" />

          <div className="scroll">
            <div className="form-grid">
              <label className="field full">
                <span>Mission name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>

              <label className="field">
                <span>Flight pattern</span>
                <select
                  value={pattern}
                  onChange={(e) => setPattern(e.target.value)}
                >
                  <option>Grid</option>
                  <option>Corridor</option>
                  <option>Circle (plume)</option>
                  <option>Vertical profile</option>
                </select>
              </label>

              <label className="field">
                <span>Sampling interval: <b>{interval} s</b></span>
                <input
                  type="range"
                  min="10"
                  max="60"
                  step="5"
                  value={interval}
                  onChange={(e) => setIntervalSec(Number(e.target.value))}
                />
              </label>

              <label className="field">
                <span>Altitude: <b>{altitude} m</b></span>
                <input
                  type="range"
                  min="20"
                  max="120"
                  step="5"
                  value={altitude}
                  onChange={(e) => setAltitude(Number(e.target.value))}
                />
              </label>

              <label className="field">
                <span>Speed: <b>{speed} m/s</b></span>
                <input
                  type="range"
                  min="2"
                  max="12"
                  value={speed}
                  onChange={(e) => setSpeed(Number(e.target.value))}
                />
              </label>
            </div>

            <div className="wp-head">
              <h3 className="sub-title">Waypoints ({waypoints.length})</h3>
              <button className="small-btn" onClick={addWaypoint}>
                <Plus size={14} /> Add
              </button>
            </div>

            {waypoints.map((w, i) => (
              <div className="wp-row" key={i}>
                <span className="rank-num">{i + 1}</span>

                <input
                  value={w.lat}
                  onChange={(e) =>
                    updateWaypoint(i, "lat", e.target.value)
                  }
                  aria-label="Latitude"
                />

                <input
                  value={w.lng}
                  onChange={(e) =>
                    updateWaypoint(i, "lng", e.target.value)
                  }
                  aria-label="Longitude"
                />

                <button
                  className="icon-btn"
                  onClick={() => removeWaypoint(i)}
                  aria-label="Remove waypoint"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="panel">
          <PanelHead
            title="Estimate"
            text="Calculated from your settings"
          />

          <div className="scroll">
            <InfoGrid
              items={[
                ["Route distance", `${distanceKm} km`],
                ["Flight time", `${flightMin} min`],
                ["Sampling points", waypoints.length],
                ["Battery use", `${batteryUse}%`],
              ]}
            />

            <div className={`check-box ${safe ? "ok" : "bad"}`}>
              {safe ? (
                <CheckCircle2 size={18} />
              ) : (
                <AlertTriangle size={18} />
              )}

              <span>
                {safe
                  ? "Within the safe battery limit of 75%."
                  : "Battery use is too high. Remove waypoints or fly faster."}
              </span>
            </div>

            <div className={`check-box ${insideFence ? "ok" : "bad"}`}>
              {insideFence ? (
                <CheckCircle2 size={18} />
              ) : (
                <AlertTriangle size={18} />
              )}

              <span>
                {insideFence
                  ? "All waypoints are inside the permitted flying area."
                  : `Waypoint ${outsideList.join(", ")} is outside the permitted flying area. Fix it before saving.`}
              </span>
            </div>

            <button
              className="primary-btn"
              onClick={saveMission}
              disabled={
                saving ||
                !safe ||
                !insideFence ||
                waypoints.length === 0
              }
            >
              <Save size={16} />
              {saving ? "Saving..." : "Save mission"}
            </button>

            {message && (
              <p className={`save-msg ${message.ok ? "ok" : "bad"}`}>
                {message.text}
              </p>
            )}

            <h3 className="sub-title">Saved missions</h3>

            {saved.length === 0 && (
              <p className="empty small">No missions saved yet.</p>
            )}

            {saved.map((m) => (
              <div className="detail-row component-row" key={m.id}>
                <div>
                  <strong>{m.name}</strong>
                  <small>
                    {m.pattern}, {m.altitude} m, {m.points} points
                  </small>
                </div>
                <span>{m.flightMin} min</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
