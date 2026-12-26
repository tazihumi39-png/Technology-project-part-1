
import { useEffect, useMemo, useRef, useState } from "react";

import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Compass,
  Layers,
  Pause,
  Play,
  Plane,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { getAqiLevel } from "./data/solutions.js";
import * as demo from "./data/demo.js";
import { useApi } from "./api.js";
import { PageHeader, PanelHead } from "./ui.jsx";
import {
  chartAxis,
  chartGrid,
  chartTooltip,
} from "./chartStyle.js";

import "./flightlab.css";

const stops = [
  [0, [34, 197, 94]],
  [9, [163, 230, 53]],
  [35.4, [234, 179, 8]],
  [55.4, [249, 115, 22]],
  [125.4, [239, 68, 68]],
  [225.4, [185, 28, 28]],
  [500, [127, 29, 29]],
];

function colorFor(value) {
  const v = Math.max(
    0,
    Math.min(500, Number(value) || 0)
  );

  for (let i = 1; i < stops.length; i++) {
    const [v1, c1] = stops[i];
    const [v0, c0] = stops[i - 1];

    if (v <= v1) {
      const t = (v - v0) / (v1 - v0);

      return c0.map((c, k) =>
        Math.round(c + (c1[k] - c) * t)
      );
    }
  }

  return stops[stops.length - 1][1];
}

function idw(x, y, points) {
  let numerator = 0;
  let denominator = 0;

  for (const point of points) {
    const distanceSquared =
      (point.x - x) ** 2 +
      (point.y - y) ** 2;

    if (distanceSquared < 0.01) {
      return point.pm25;
    }

    const weight = 1 / distanceSquared;

    numerator += weight * point.pm25;
    denominator += weight;
  }

  return denominator > 0
    ? numerator / denominator
    : 0;
}

function Heatmap({ points = [] }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;

    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    if (!ctx) return;

    const W = 120;
    const H = 75;

    canvas.width = W;
    canvas.height = H;

    ctx.clearRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = true;

    if (!points.length) return;

    const image = ctx.createImageData(W, H);

    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const x = (i / (W - 1)) * 100;
        const y = (j / (H - 1)) * 100;

        const [r, g, b] = colorFor(
          idw(x, y, points)
        );

        const index = (j * W + i) * 4;

        image.data[index] = r;
        image.data[index + 1] = g;
        image.data[index + 2] = b;
        image.data[index + 3] = 95;
      }
    }

    ctx.putImageData(image, 0, 0);
  }, [points]);

  return (
    <canvas
      ref={ref}
      className="heat-canvas"
      aria-hidden="true"
    />
  );
}

function MissionReplay({ map, wind }) {
  const route = useMemo(() => {
    const points = Array.isArray(map?.points)
      ? map.points
      : [];

    const routeIds = Array.isArray(map?.route)
      ? map.route
      : [];

    return routeIds
      .map((id) =>
        points.find((point) => point.id === id)
      )
      .filter(Boolean);
  }, [map]);

  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [fullHeat, setFullHeat] = useState(false);

  const last = Math.max(0, route.length - 1);

  useEffect(() => {
    if (!playing || last === 0) return undefined;

    let frame;
    let previous = performance.now();

    const tick = (now) => {
      const delta = (now - previous) / 1000;
      previous = now;

      setProgress((current) => {
        const next = Math.min(
          last,
          current + delta * 0.6 * speed
        );

        if (next >= last) {
          setPlaying(false);
        }

        return next;
      });

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [playing, speed, last]);

  const visitedCount = route.length
    ? Math.min(route.length, Math.floor(progress) + 1)
    : 0;

  const visited = route.slice(0, visitedCount);

  const a = route[Math.floor(progress)] ?? route[0];

  const b =
    route[Math.min(last, Math.floor(progress) + 1)] ??
    a;

  const fraction = progress - Math.floor(progress);

  const drone = a && b
    ? {
        x: a.x + (b.x - a.x) * fraction,
        y: a.y + (b.y - a.y) * fraction,
      }
    : { x: 0, y: 0 };

  const done = route.length > 0 && progress >= last;

  const average = visited.length
    ? Math.round(
        visited.reduce(
          (sum, point) => sum + Number(point.pm25 || 0),
          0
        ) / visited.length
      )
    : 0;

  const worst = visited.reduce(
    (maximum, point) =>
      point.pm25 > (maximum?.pm25 ?? -1)
        ? point
        : maximum,
    null
  );

  const toggle = () => {
    if (!route.length) return;

    if (done) {
      setProgress(0);
    }

    setPlaying((current) => !current || done);
  };

  const windDirection = Number(wind?.direction ?? 0);
  const windSpeed = Number(wind?.speed ?? 0);

  return (
    <section className="panel">
      <PanelHead
        title="Mission replay"
        text="The pollution map builds up as each point is sampled."
        right={
          <label className="heat-toggle">
            <input
              type="checkbox"
              checked={fullHeat}
              onChange={(event) =>
                setFullHeat(event.target.checked)
              }
            />
            Full heatmap
          </label>
        }
      />

      <div className="replay-grid">
        <div className="replay-left">
          <div className="map-box replay-map">
            <Heatmap
              points={fullHeat ? route : visited}
            />

            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="map-svg"
            >
              <polyline
                points={route
                  .map((point) => `${point.x},${point.y}`)
                  .join(" ")}
                className="replay-path"
              />

              <polyline
                points={[
                  ...visited.map(
                    (point) => `${point.x},${point.y}`
                  ),
                  ...(route.length
                    ? [`${drone.x},${drone.y}`]
                    : []),
                ].join(" ")}
                className="replay-flown"
              />
            </svg>

            {route.map((point, index) => {
              const seen = index < visitedCount;

              const level = getAqiLevel(
                Number(point.pm25)
              );

              return (
                <span
                  key={point.id}
                  className={`replay-point ${
                    seen ? "seen" : ""
                  }`}
                  style={{
                    left: `${point.x}%`,
                    top: `${point.y}%`,
                    "--c": level.color,
                  }}
                  title={`${point.name}: ${point.pm25} µg/m³`}
                >
                  {seen ? point.pm25 : index + 1}
                </span>
              );
            })}

            {route.length > 0 && (
              <span
                className="replay-drone"
                style={{
                  left: `${drone.x}%`,
                  top: `${drone.y}%`,
                }}
              >
                <Plane size={14} />
              </span>
            )}

            <div
              className="wind-rose"
              title={`Wind from ${windDirection}° at ${windSpeed} m/s`}
            >
              <Compass size={13} />

              <svg
                width="12"
                height="12"
                viewBox="0 0 12 12"
                style={{
                  transform: `rotate(${windDirection + 180}deg)`,
                }}
              >
                <path
                  d="M6 1 L9.5 10 L6 8 L2.5 10 Z"
                  fill="currentColor"
                />
              </svg>

              <small>{windSpeed} m/s</small>
            </div>
          </div>

          <div className="replay-controls">
            <button
              className="primary-btn replay-play"
              onClick={toggle}
              disabled={!route.length}
            >
              {playing ? (
                <>
                  <Pause size={15} />
                  Pause
                </>
              ) : (
                <>
                  <Play size={15} />
                  {done
                    ? "Replay"
                    : progress > 0
                      ? "Resume"
                      : "Start flight"}
                </>
              )}
            </button>

            <button
              className="icon-btn"
              onClick={() => {
                setPlaying(false);
                setProgress(0);
              }}
              aria-label="Restart mission"
            >
              <RotateCcw size={15} />
            </button>

            <div className="chips">
              {[1, 2, 4].map((value) => (
                <button
                  key={value}
                  className={`chip ${
                    speed === value ? "active" : ""
                  }`}
                  onClick={() => setSpeed(value)}
                >
                  {value}x
                </button>
              ))}
            </div>

            <div
              className="replay-bar"
              role="progressbar"
              aria-valuenow={
                route.length
                  ? Math.round((progress / last) * 100)
                  : 0
              }
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span
                style={{
                  width: route.length
                    ? `${(progress / Math.max(1, last)) * 100}%`
                    : "0%",
                }}
              />
            </div>
          </div>
        </div>

        <div className="replay-side">
          <div className="replay-stats">
            <div>
              <span>Points sampled</span>
              <strong>
                {visitedCount} of {route.length}
              </strong>
            </div>

            <div>
              <span>Average PM2.5</span>
              <strong
                style={{
                  color: getAqiLevel(average).color,
                }}
              >
                {average}
              </strong>
            </div>

            <div>
              <span>Worst point</span>
              <strong>
                {worst?.name ?? "N/A"}
              </strong>
            </div>
          </div>

          <h3 className="sub-title">Flight log</h3>

          <div className="scroll flight-log">
            {visited
              .slice()
              .reverse()
              .map((point, index) => {
                const level = getAqiLevel(
                  Number(point.pm25)
                );

                return (
                  <div
                    key={point.id}
                    className={`log-row ${
                      index === 0 ? "latest" : ""
                    }`}
                  >
                    <span
                      className="log-dot"
                      style={{
                        background: level.color,
                      }}
                    />

                    <span className="log-name">
                      {point.id}, {point.name}
                    </span>

                    <strong style={{ color: level.color }}>
                      {point.pm25}
                    </strong>
                  </div>
                );
              })}

            {!visited.length && (
              <p className="empty small">
                No flight route points available.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function AltitudeProfile({ profile }) {
  const levels = Array.isArray(profile?.levels)
    ? profile.levels
    : [];

  const inversion = profile?.inversion ?? {
    from: 50,
    to: 70,
  };

  const ground = levels[0];

  const above =
    levels.find(
      (level) => level.altitude >= inversion.to
    ) ?? levels[levels.length - 1];

  const drop =
    ground && above && Number(ground.morning) > 0
      ? Math.round(
          ((ground.morning - above.morning) /
            ground.morning) *
            100
        )
      : 0;

  return (
    <section className="panel">
      <PanelHead
        title="Altitude profile"
        text="PM2.5 measured while the UAV climbs straight up. A ground station cannot collect this."
      />

      {levels.length > 0 ? (
        <div className="profile-grid">
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={levels}
                layout="vertical"
                margin={{ left: 4, right: 12 }}
              >
                <CartesianGrid {...chartGrid} />

                <XAxis
                  type="number"
                  {...chartAxis}
                />

                <YAxis
                  type="number"
                  dataKey="altitude"
                  domain={[0, 120]}
                  ticks={[0, 20, 40, 60, 80, 100, 120]}
                  reversed
                  {...chartAxis}
                  width={44}
                  tickFormatter={(value) => `${value} m`}
                />

                <ReferenceArea
                  y1={inversion.from}
                  y2={inversion.to}
                  fill="#f59e0b"
                  fillOpacity={0.12}
                />

                <Tooltip
                  {...chartTooltip}
                  labelFormatter={(value) =>
                    `Altitude ${value} m`
                  }
                />

                <Legend
                  wrapperStyle={{ fontSize: 12 }}
                />

                <Line
                  type="monotone"
                  dataKey="morning"
                  name="Morning 08:00"
                  stroke="#f97316"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                  isAnimationActive
                  animationDuration={1000}
                />

                <Line
                  type="monotone"
                  dataKey="afternoon"
                  name="Afternoon 15:00"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                  activeDot={{ r: 6 }}
                  isAnimationActive
                  animationDuration={1200}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="scroll profile-notes">
            <div className="profile-fact">
              <strong>{drop}%</strong>
              <span>
                lower PM2.5 above {inversion.to} m in the morning
              </span>
            </div>

            <div className="inversion-tag">
              <span />
              Inversion layer at {inversion.from} to{" "}
              {inversion.to} m
            </div>

            <p>
              In the morning, cold air near the ground traps
              pollution under a warmer layer of air. This is
              called a temperature inversion. By the afternoon
              the sun heats the ground, the air mixes, and the
              line becomes almost straight.
            </p>

            <p>
              Flying vertical profiles shows how deep the
              polluted layer is, not only how bad it is at
              ground level.
            </p>
          </div>
        </div>
      ) : (
        <p className="empty">
          Altitude profile data is not available.
        </p>
      )}
    </section>
  );
}

const checklist = [
  {
    group: "Aircraft",
    items: [
      "Battery charged above 90%",
      "Propellers checked for cracks",
      "Frame and arms locked",
      "Spare battery packed",
    ],
  },
  {
    group: "Sensors",
    items: [
      "PM sensor warmed up (30 s)",
      "Sensor inlet clean",
      "GPS lock with 8 or more satellites",
      "SD card has free space",
    ],
  },
  {
    group: "Safety and permission",
    items: [
      "Flight area free of crowds",
      "Wind speed below 8 m/s",
      "Flight permission obtained",
      "Return-to-home height set",
    ],
  },
];

const totalItems = checklist.reduce(
  (total, group) => total + group.items.length,
  0
);

function PreflightChecklist() {
  const [checked, setChecked] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("preflight") || "{}"
      );
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        "preflight",
        JSON.stringify(checked)
      );
    } catch {
      return;
    }
  }, [checked]);

  const count = Object.values(checked).filter(Boolean).length;

  const ready = count === totalItems;

  const toggle = (key) => {
    setChecked((current) => ({
      ...current,
      [key]: !current[key],
    }));
  };

  return (
    <section className="panel">
      <PanelHead
        title="Pre-flight checklist"
        text="Complete every item before take-off."
        right={
          <button
            className="small-btn"
            onClick={() => setChecked({})}
          >
            <RotateCcw size={13} />
            Reset
          </button>
        }
      />

      <div className={`takeoff-status ${ready ? "ready" : ""}`}>
        <ShieldCheck size={20} />

        <div>
          <strong>
            {ready
              ? "Cleared for take-off"
              : `${totalItems - count} checks remaining`}
          </strong>

          <div className="check-progress">
            <span
              style={{
                width: `${(count / totalItems) * 100}%`,
              }}
            />
          </div>
        </div>

        <span className="check-count">
          {count}/{totalItems}
        </span>
      </div>

      <div className="scroll check-groups">
        {checklist.map(({ group, items }) => (
          <div key={group} className="check-group">
            <h3 className="sub-title">{group}</h3>

            {items.map((item) => {
              const key = `${group}:${item}`;
              const isChecked = !!checked[key];

              return (
                <button
                  type="button"
                  key={key}
                  className={`check-item ${
                    isChecked ? "on" : ""
                  }`}
                  onClick={() => toggle(key)}
                  aria-pressed={isChecked}
                >
                  {isChecked ? (
                    <CheckCircle2 size={16} />
                  ) : (
                    <Circle size={16} />
                  )}

                  <span>{item}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}

export default function FlightLab() {
  const { data: map, live } = useApi(
    "/map/points",
    demo.mapData
  );

  const { data: profile } = useApi(
    "/profile/altitude",
    demo.altitudeProfile
  );

  const [tab, setTab] = useState("replay");

  const safeMap = map || demo.mapData;
  const safeProfile = profile || demo.altitudeProfile;

  const tabs = [
    ["replay", "Mission replay", Play],
    ["profile", "Altitude profile", Layers],
    ["checklist", "Pre-flight checklist", ClipboardCheck],
  ];

  return (
    <>
      <PageHeader
        title="Flight Lab"
        text="Replay flights, compare pollution by height and prepare the drone."
        live={live}
      >
        <div className="tabs">
          {tabs.map(([id, label, Icon]) => (
            <button
              type="button"
              key={id}
              className={tab === id ? "active" : ""}
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
            >
              <Icon size={14} />
              {label}
            </button>
          ))}
        </div>
      </PageHeader>

      <div className="fill">
        {tab === "replay" && (
          <MissionReplay
            map={safeMap}
            wind={safeProfile.wind}
          />
        )}

        {tab === "profile" && (
          <AltitudeProfile profile={safeProfile} />
        )}

        {tab === "checklist" && (
          <PreflightChecklist />
        )}
      </div>
    </>
  );
}
