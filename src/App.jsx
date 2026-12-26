
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Activity, AirVent, Bell, ChevronRight, CloudSun, Database, FileText, LayoutDashboard,
  LogOut, MapPin, Menu, Plane, Radar, Route, ShieldCheck, UserCircle, Users, Wind, X,
} from "lucide-react";
import { CartesianGrid, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Solutions from "./Solutions.jsx";
import Assistant from "./Assistant.jsx";
import FlightLab from "./FlightLab.jsx";
import Reports from "./Reports.jsx";
import { UavMonitoring, AirQualityMap, Analytics, Alerts, MissionPlanning } from "./Pages.jsx";
import Forecast from "./Forecast.jsx";
import MissionHistory from "./MissionHistory.jsx";
import { getAqiLevel } from "./data/solutions.js";
import * as demo from "./data/demo.js";
import { getQuality } from "./dataQuality.js";
import { api, useApi, useBackendStatus } from "./api.js";
import Login from "./Login.jsx";
import AdminUsers from "./AdminUsers.jsx";
import MyAccount from "./MyAccount.jsx";
import { InfoGrid, PageHeader, PanelHead, Stat } from "./ui.jsx";
import { chartAxis, chartGrid, chartTooltip } from "./chartStyle.js";

const navigation = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "UAV Monitoring", icon: Plane },
  { name: "Air Quality Map", icon: MapPin },
  { name: "Analytics", icon: Activity },
  { name: "Forecast", icon: CloudSun },
  { name: "Alerts", icon: Bell },
  { name: "Mission Planning", icon: Route },
  { name: "Mission History", icon: Database },
  { name: "Flight Lab", icon: Radar },
  { name: "Pollution Solutions", icon: ShieldCheck },
  { name: "Reports", icon: FileText },
  { name: "My Account", icon: UserCircle },
];

const fallbackTelemetry = {
  uavId: "UAV-001",
  lat: 33.6844,
  lng: 73.0479,
  altitude: 50,
  battery: 82
};

function DashboardInfoBadge({
  badgeText,
  label,
  value,
  title,
  description,
  interpretation,
  facts = [],
  checks = [],
  className = ""
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const triggerRef = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    closeRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      triggerRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`tag tag-clickable ${className}`}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`View ${label} details`}
      >
        {badgeText}
        <ChevronRight size={12} />
      </button>

      {open && createPortal(
        <div
          className="stat-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <section
            className="stat-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
          >
            <div className="stat-modal-header">
              <div className="stat-modal-heading">
                <span className="stat-modal-eyebrow">
                  Dashboard information
                </span>

                <h2 id={titleId}>{title || label}</h2>
              </div>

              <button
                ref={closeRef}
                type="button"
                className="stat-modal-close"
                onClick={() => setOpen(false)}
                aria-label="Close details"
              >
                <X size={18} />
              </button>
            </div>

            <div className="stat-modal-scroll">
              <div className="stat-modal-value-grid">
                <div className="stat-modal-value-card">
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>

                {facts.map(([factLabel, factValue]) => (
                  <div
                    className="stat-modal-value-card"
                    key={factLabel}
                  >
                    <span>{factLabel}</span>
                    <strong>{factValue}</strong>
                  </div>
                ))}
              </div>

              <section className="stat-modal-section">
                <h3>What this means</h3>
                <p>{description}</p>
              </section>

              <section className="stat-modal-section">
                <h3>How to interpret it</h3>
                <p>{interpretation}</p>
              </section>

              <section className="stat-modal-section">
                <h3>Recommended checks</h3>
                <ul>
                  {checks.map((check, index) => (
                    <li key={`${index}-${check}`}>{check}</li>
                  ))}
                </ul>
              </section>
            </div>
          </section>
        </div>,
        document.body
      )}
    </>
  );
}

function PollutionTrendChart({ data }) {
  const [range, setRange] = useState("24H");
  const rangeCounts = { "1H": 2, "6H": 6, "24H": 24, "7D": 168 };

  const chartData = (Array.isArray(data) ? data : []).map((item, index) => {
    const timestamp = item.timestamp ?? item.recordedAt ?? item.timeStamp;
    const time = item.time || (
      timestamp
        ? new Date(timestamp).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          })
        : `Sample ${index + 1}`
    );

    return {
      time,
      pm25: item.pm25 == null ? null : Number(item.pm25),
      pm10: item.pm10 == null ? null : Number(item.pm10),
    };
  }).filter((item) => item.pm25 !== null || item.pm10 !== null);

  const visibleData = chartData.slice(-rangeCounts[range]);
  const hasPm10 = visibleData.some(
    (item) => item.pm10 !== null && Number.isFinite(item.pm10)
  );

  return (
    <section className="panel area-a">
      <PanelHead
        title="PM2.5 and PM10 today"
        text="Pollution readings collected during UAV monitoring"
        right={
          <div className="chips">
            {["1H", "6H", "24H", "7D"].map((item) => (
              <button
                key={item}
                type="button"
                className={`chip ${range === item ? "active" : ""}`}
                onClick={() => setRange(item)}
                aria-pressed={range === item}
              >
                {item}
              </button>
            ))}
          </div>
        }
      />

      {visibleData.length > 0 ? (
        <div className="chart">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={visibleData}
              key={range}
              margin={{ top: 18, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid {...chartGrid} vertical={false} />
              <XAxis dataKey="time" {...chartAxis} />
              <YAxis {...chartAxis} width={38} />
              <Tooltip {...chartTooltip} />
              <Legend wrapperStyle={{ fontSize: 11 }} />

              <Line
                type="monotone"
                dataKey="pm25"
                name="PM2.5"
                stroke="#38bdf8"
                strokeWidth={2.5}
                dot={{ r: 3, fill: "#38bdf8" }}
                activeDot={{ r: 6 }}
                connectNulls={false}
                isAnimationActive={true}
                animationDuration={900}
                animationEasing="ease-out"
              >
                {visibleData.length <= 12 && (
                  <LabelList
                    dataKey="pm25"
                    position="top"
                    fill="#7dd3fc"
                    fontSize={9}
                  />
                )}
              </Line>

              {hasPm10 && (
                <Line
                  type="monotone"
                  dataKey="pm10"
                  name="PM10"
                  stroke="#f59e0b"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: "#f59e0b" }}
                  activeDot={{ r: 6 }}
                  connectNulls={false}
                  isAnimationActive={true}
                  animationDuration={1100}
                  animationEasing="ease-out"
                >
                  {visibleData.length <= 12 && (
                    <LabelList
                      dataKey="pm10"
                      position="bottom"
                      fill="#fdba74"
                      fontSize={9}
                    />
                  )}
                </Line>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="chart empty">
          No pollution readings available.
        </div>
      )}

      <div className="pollution-chart-footer">
        <span>Unit: µg/m³</span>
        <span>{visibleData.length} readings displayed</span>
        {!hasPm10 && (
          <span>PM10 history is not available in this data source.</span>
        )}
      </div>
    </section>
  );
}

function Dashboard({ onNavigate, latest, live, updatedAt }) {
  const { data: today } = useApi(
    "/readings/today",
    demo.todayReadings
  );

  const { data: uav, live: uavLive } = useApi(
    "/telemetry",
    fallbackTelemetry,
    { interval: 5000 }
  );

  const level = getAqiLevel(latest.pm25);
  const quality = getQuality(latest);
  const isSimulated = latest.source !== "real";

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(id);
  }, []);

  const stale = updatedAt && now - updatedAt > 2 * 60 * 1000;

  const qualityChecks = quality.reasons.length > 0
    ? [
        ...quality.reasons,
        "Review the sensor and timestamp.",
        "Compare the reading with nearby measurements."
      ]
    : [
        "The current reading passed the configured validation checks.",
        "Review sensor calibration before relying on measurements.",
        "Continue monitoring for missing or unusual values."
      ];

  return (
    <>
      <PageHeader
        title="Air Quality Dashboard"
        text="Current readings from the survey area and the status of UAV-001."
        live={live}
      />

      <div className="data-tags">
        <DashboardInfoBadge
          badgeText={`Quality: ${quality.label}`}
          label="Data quality"
          value={quality.label}
          className={`tag-${quality.label.toLowerCase()}`}
          title="Data Quality Details"
          description="ATMOS AI checks air-quality readings for missing values, negative measurements and other configured data-quality problems before displaying them."
          interpretation={
            quality.reasons.length > 0
              ? "The current reading has one or more validation warnings. Review the listed reasons before relying on this measurement."
              : "The current reading passed the application's configured validation checks. This does not independently confirm sensor calibration or measurement accuracy."
          }
          facts={[
            ["Flagged issues", quality.reasons.length],
            ["Validation result", quality.label]
          ]}
          checks={qualityChecks}
        />

        <DashboardInfoBadge
          badgeText={isSimulated ? "Simulated data" : "Measured data"}
          label="Data source"
          value={isSimulated ? "Simulated data" : "Measured data"}
          title="Data Source Details"
          description={
            isSimulated
              ? "The displayed readings are generated by the project's simulated data provider. They are demonstration values and are not confirmed measurements transmitted by the physical UAV."
              : "The data provider marks these readings as measured data. Verify the sensor and UAV connection before treating them as confirmed physical measurements."
          }
          interpretation={
            isSimulated
              ? "Simulated data allows the dashboard, charts and forecasting features to be tested before the real UAV and sensors are integrated."
              : "Measured data should be checked against sensor metadata, timestamps and telemetry to confirm its origin."
          }
          facts={[
            ["Source flag", latest.source ?? "Not provided"],
            ["Backend connection", live ? "Connected" : "Demo fallback"],
            ["UAV telemetry", uavLive ? "Connected" : "Demo"]
          ]}
          checks={
            isSimulated
              ? [
                  "Use the simulated readings for interface testing only.",
                  "Connect the configured sensor data provider for real measurements.",
                  "Verify the source and timestamp when UAV integration is completed."
                ]
              : [
                  "Verify that the physical sensors are connected.",
                  "Check the UAV telemetry and latest sensor timestamp.",
                  "Review sensor calibration and data-quality status."
                ]
          }
        />

        {updatedAt && (
          <DashboardInfoBadge
            badgeText={`Last updated: ${new Date(updatedAt).toLocaleTimeString()}`}
            label="Last updated"
            value={new Date(updatedAt).toLocaleString()}
            title="Data Freshness Details"
            description="This timestamp shows when the dashboard's latest reading was last updated by its data source."
            interpretation={
              stale
                ? "The latest reading is more than two minutes old. The dashboard may not be showing current environmental conditions."
                : "The latest reading is within the application's two-minute freshness check."
            }
            facts={[
              ["Freshness status", stale ? "Potentially outdated" : "Recent"],
              ["Refresh interval", "30 seconds"]
            ]}
            checks={[
              "Check the backend API connection.",
              "Verify that new readings are arriving.",
              "Compare the timestamp with the sensor's recorded time."
            ]}
          />
        )}
      </div>

      {quality.reasons.length > 0 && (
        <p className="quality-note">
          {quality.reasons.join(". ")}.
        </p>
      )}

      {stale && (
        <div className="stale-warning">
          Data may be outdated. No new readings for over 2 minutes.
        </div>
      )}

      <div className="stats-grid">
        <Stat
          label="PM2.5"
          value={latest.pm25}
          unit="µg/m³"
          icon={Wind}
          note={
            <>
              <span
                className="aqi-dot"
                style={{ background: level.color }}
              />
              {level.label}
            </>
          }
        />

        <Stat
          label="PM10"
          value={latest.pm10 ?? "N/A"}
          unit="µg/m³"
          icon={AirVent}
          note="Coarse particles"
        />

        <Stat
          label="Temperature"
          value={latest.temperature ?? "N/A"}
          unit="°C"
          icon={CloudSun}
          note="Air temperature"
        />

        <Stat
          label="Humidity"
          value={latest.humidity ?? "N/A"}
          unit="%"
          icon={Activity}
          note="Relative humidity"
        />
      </div>

      <div className="fill grid-dashboard">
        <PollutionTrendChart data={today} />

        <section className="panel area-b">
          <PanelHead
            title="UAV status"
            right={
              <span className="status-badge">
                {uavLive ? "Connected" : "Demo"}
              </span>
            }
          />

          <div className="scroll">
            <div className="uav-head">
              <div className="drone-circle">
                <Plane size={26} />
              </div>

              <div>
                <h3>{uav.uavId}</h3>
                <p>{uavLive ? "Sending telemetry" : "Simulated vehicle"}</p>
              </div>
            </div>

            <InfoGrid
              items={[
                ["Latitude", uav.lat],
                ["Longitude", uav.lng],
                ["Altitude", `${uav.altitude} m`],
                ["Battery", `${uav.battery}%`],
              ]}
            />
          </div>
        </section>

        <section className="panel area-c">
          <PanelHead title="System components" />

          <div className="scroll">
            {[
              ["Website", "React frontend", "Ready"],
              ["Backend API", "Node.js and Express", live ? "Connected" : "Offline"],
              ["Database", "MongoDB", "Planned"],
              ["AI forecasting", "Random Forest model", live ? "Running" : "Offline"],
              ["UAV sensors", "Telemetry and air quality", "Planned"],
            ].map(([name, detail, status]) => (
              <div className="detail-row component-row" key={name}>
                <div>
                  <strong>{name}</strong>
                  <small>{detail}</small>
                </div>
                <span>{status}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="panel area-d">
          <PanelHead
            title="Latest alerts"
            right={
              <button
                className="link-btn"
                onClick={() => onNavigate("Alerts")}
              >
                View all
              </button>
            }
          />

          <div className="scroll">
            <div className="alert-card">
              <span className="alert-symbol">!</span>
              <div>
                <strong>High PM2.5 at Parking Area</strong>
                <p>131 µg/m³ during the last survey.</p>
              </div>
            </div>

            <div className="alert-card">
              <span className="alert-symbol amber">!</span>
              <div>
                <strong>Pollution rising at Mall Road</strong>
                <p>Up 35% in the last 3 hours.</p>
              </div>
            </div>

            <button
              className="solution-note solution-link"
              onClick={() => onNavigate("Pollution Solutions")}
            >
              <ShieldCheck size={20} />

              <div>
                <strong>Pollution solutions</strong>
                <p>
                  Air quality is{" "}
                  <b style={{ color: level.color }}>{level.label}</b>.
                  See what to do.
                </p>
              </div>

              <ChevronRight size={17} className="link-arrow" />
            </button>
          </div>
        </section>
      </div>
    </>
  );
}

function MainApp({ user, onLogout }) {
  const [page, setPage] = useState("Dashboard");
  const [menuOpen, setMenuOpen] = useState(false);
  const online = useBackendStatus();

  const {
    data: latest,
    live,
    updatedAt
  } = useApi("/readings/latest", demo.latestReading, {
    interval: 30000
  });

  const go = (name) => {
    setPage(name);
    setMenuOpen(false);
  };

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <Wind size={22} />
          </div>

          <div>
            <strong>
              ATMOS<span>AI</span>
            </strong>
            <small>UAV air quality monitoring</small>
          </div>

          <button
            className="close-menu"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <nav>
          {[
            ...navigation,
            ...(user.role === "admin"
              ? [{ name: "Manage Users", icon: Users }]
              : [])
          ].map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-link ${page === name ? "selected" : ""}`}
              onClick={() => go(name)}
            >
              <Icon size={17} />
              <span>{name}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className={`online-dot ${online ? "" : "off"}`} />

          <div>
            <strong>
              {online === null
                ? "Connecting"
                : online
                  ? "Server connected"
                  : "Server offline"}
            </strong>

            <small>
              {online ? "Showing server data" : "Showing demo data"}
            </small>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button
            className="menu-button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open navigation"
          >
            <Menu />
          </button>

          <div className="breadcrumb">{page}</div>

          <div className="user-box">
            <span>{user.name} ({user.role})</span>

            <button className="logout-btn" onClick={onLogout}>
              <LogOut size={14} />
              Log out
            </button>
          </div>

          {page !== "Reports" && (
            <button
              className="report-btn"
              onClick={() => go("Reports")}
            >
              <FileText size={15} />
              <span>Download report</span>
            </button>
          )}
        </header>

        <div className="page-content">
          <div className="page-anim" key={page}>
            {page === "Dashboard" && (
              <Dashboard
                onNavigate={go}
                latest={latest}
                live={live}
                updatedAt={updatedAt}
              />
            )}

            {page === "UAV Monitoring" && <UavMonitoring />}
            {page === "Air Quality Map" && <AirQualityMap />}
            {page === "Analytics" && <Analytics />}
            {page === "Forecast" && <Forecast />}
            {page === "Alerts" && <Alerts />}
            {page === "Mission Planning" && <MissionPlanning />}
            {page === "Mission History" && <MissionHistory user={user} />}
            {page === "Flight Lab" && <FlightLab />}
            {page === "Pollution Solutions" && (
              <Solutions currentPm25={latest.pm25} />
            )}
            {page === "Reports" && <Reports />}
            {page === "My Account" && <MyAccount user={user} />}

            {page === "Manage Users" && user.role === "admin" && (
              <AdminUsers currentUser={user} />
            )}
          </div>
        </div>
      </main>

      <Assistant />

    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(
    () => Boolean(localStorage.getItem("token"))
  );

  useEffect(() => {
    if (!localStorage.getItem("token")) return;

    api.me()
      .then(setUser)
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setChecking(false));
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  if (checking) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        <span>Loading ATMOS AI...</span>
      </div>
    );
  }

  if (!user) return <Login onLogin={setUser} />;

  return <MainApp user={user} onLogout={logout} />;
}



