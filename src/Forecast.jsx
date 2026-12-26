
import { useEffect, useRef, useState } from "react";
import "./pages.css";

import {
  Activity,
  AlertTriangle,
  Clock,
  CloudSun,
  Droplets,
  Gauge,
  Target,
  Thermometer,
  Wind,
  X,
} from "lucide-react";

import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { getAqiLevel } from "./data/solutions.js";
import * as demo from "./data/demo.js";
import { useApi } from "./api.js";
import { InfoGrid, PageHeader, PanelHead, Stat } from "./ui.jsx";
import { chartAxis, chartGrid, chartTooltip } from "./chartStyle.js";

const weatherIcons = {
  sun: CloudSun,
  wind: Wind,
  rain: Droplets,
};

const shortLabel = (label = "") =>
  label.replace("Unhealthy for Sensitive Groups", "Sensitive groups");

const offline = {
  ...demo.forecast,
  model: {
    ...demo.forecast.model,
    algorithm: "Random Forest regression",
    version: "Not loaded",
    status: "Server offline",
    importance: [],
  },
  baseline: null,
  nextHour: null,
};

export default function Forecast() {
  const { data, live } = useApi("/predict", offline);

  const {
    hourly = [],
    daily = [],
    model = offline.model,
    baseline = null,
    nextHour = null,
  } = data || offline;

  const [selectedDay, setSelectedDay] = useState(null);
  const dayChartRef = useRef(null);

  const peak = hourly.length
    ? hourly.reduce((a, b) =>
        b.predicted > a.predicted ? b : a
      )
    : null;

  const nextLevel = nextHour
    ? getAqiLevel(nextHour.pm25)
    : null;

  const selectedLevel = selectedDay
    ? getAqiLevel(Number(selectedDay.pm25))
    : null;

  const dailyChartData = daily.map((item) => ({
    ...item,
    pm25: Number(item.pm25),
    temp: Number(item.temp),
  }));

  const SelectedWeatherIcon = selectedDay
    ? weatherIcons[selectedDay.icon] || CloudSun
    : CloudSun;

  useEffect(() => {
    if (!selectedDay) return;

    const frame = requestAnimationFrame(() => {
      dayChartRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [selectedDay]);

  const compare = baseline
    ? [
        {
          name: "MAE",
          model: model.mae,
          baseline: baseline.mae,
        },
        {
          name: "RMSE",
          model: model.rmse,
          baseline: baseline.rmse,
        },
      ]
    : [];

  return (
    <>
      <PageHeader
        title="Forecast"
        text="One-hour PM2.5 prediction from our Random Forest model. The prediction is made on the server."
        live={live}
      />

      {!nextHour && (
        <div className="stale-warning">
          Forecast not available. Start the backend server to load the model.
        </div>
      )}

      <div className="stats-grid">
        <Stat
          label="PM2.5 next hour"
          value={nextHour ? nextHour.pm25 : "N/A"}
          unit={nextHour ? "µg/m³" : undefined}
          icon={Target}
          note={
            nextHour
              ? `${nextLevel.label}, for ${nextHour.targetTime}`
              : "Forecast not available"
          }
        />

        <Stat
          label="Expected peak (24 h)"
          value={peak ? peak.predicted : "N/A"}
          unit={peak ? "µg/m³" : undefined}
          icon={AlertTriangle}
          note={peak ? `Around ${peak.label}` : "No data"}
        />

        <Stat
          label="Mean absolute error"
          value={model.mae ?? "N/A"}
          unit="µg/m³"
          icon={Activity}
          note={
            baseline
              ? `Baseline: ${baseline.mae} µg/m³`
              : "On test data"
          }
        />

        <Stat
          label="Better than baseline"
          value={baseline ? baseline.improvement : "N/A"}
          unit={baseline ? "%" : undefined}
          icon={Gauge}
          note="Lower RMSE than persistence"
        />
      </div>

      <div className="fill grid-forecast">

        <section className="panel area-a">
          <PanelHead
            title="Next 24 hours"
            text="Measured and predicted PM2.5 readings."
          />

          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={hourly}>
                <CartesianGrid {...chartGrid} vertical={false} />
                <XAxis dataKey="label" {...chartAxis} interval={2} />
                <YAxis {...chartAxis} width={32} />
                <Tooltip {...chartTooltip} />
                <Legend wrapperStyle={{ fontSize: 12 }} />

                <Area
                  dataKey="range"
                  name="Prediction range"
                  stroke="none"
                  fill="#a78bfa"
                  fillOpacity={0.15}
                  isAnimationActive={true}
                  animationDuration={900}
                />

                <Line
                  type="monotone"
                  dataKey="predicted"
                  name="Predicted"
                  stroke="#a78bfa"
                  strokeWidth={2.5}
                  strokeDasharray="6 4"
                  dot={false}
                  isAnimationActive={true}
                  animationDuration={1000}
                />

                <Line
                  type="monotone"
                  dataKey="actual"
                  name="Measured"
                  stroke="#38bdf8"
                  strokeWidth={3}
                  dot={{ r: 3 }}
                  connectNulls={false}
                  isAnimationActive={true}
                  animationDuration={1100}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel area-b">
          <PanelHead
            title="Model vs baseline"
            text={
              baseline
                ? `Baseline: ${baseline.name}. Lower is better.`
                : "Needs the server"
            }
          />

          {baseline ? (
            <div className="chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={compare}>
                  <CartesianGrid {...chartGrid} vertical={false} />
                  <XAxis dataKey="name" {...chartAxis} />
                  <YAxis {...chartAxis} width={32} />
                  <Tooltip
                    {...chartTooltip}
                    cursor={{ fill: "rgba(255,255,255,.03)" }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />

                  <Bar
                    dataKey="model"
                    name="Random Forest"
                    fill="#a78bfa"
                    radius={[4, 4, 0, 0]}
                    barSize={22}
                    isAnimationActive={true}
                    animationDuration={900}
                  />

                  <Bar
                    dataKey="baseline"
                    name="Baseline"
                    fill="#64748b"
                    radius={[4, 4, 0, 0]}
                    barSize={22}
                    isAnimationActive={true}
                    animationDuration={1000}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="empty small">
              Start the backend to compare the model with the baseline.
            </p>
          )}
        </section>

        <section className="panel area-c">
          <PanelHead
            title="Model details"
            right={<Clock size={16} />}
          />

          <div className="scroll">
            <h3 className="sub-title" style={{ marginTop: 0 }}>
              5 day outlook
            </h3>

            <div className="day-grid" style={{ marginBottom: 12 }}>
              {daily.map(({ day, pm25, temp, icon }) => {
                const lv = getAqiLevel(pm25);
                const Icon = weatherIcons[icon] || CloudSun;
                const isSelected = selectedDay?.day === day;

                return (
                  <button
                    type="button"
                    className="day-card day-card-button"
                    key={day}
                    style={{
                      "--c": lv.color,
                      borderColor: isSelected ? "#38bdf8" : undefined,
                      boxShadow: isSelected
                        ? "0 0 0 1px rgba(56,189,248,.3)"
                        : undefined,
                    }}
                    onClick={() =>
                      setSelectedDay({ day, pm25, temp, icon })
                    }
                    aria-label={`View ${day} forecast graph`}
                  >
                    <span className="day-name">{day}</span>
                    <Icon size={20} />
                    <strong>{pm25}</strong>
                    <span className="day-level">
                      {shortLabel(lv.label)}
                    </span>
                    <span className="day-temp">
                      <Thermometer size={11} />
                      {temp}°C
                    </span>
                    <span className="day-open-hint">
                      View graph
                    </span>
                  </button>
                );
              })}
            </div>

            <InfoGrid
              items={[
                ["Algorithm", model.algorithm],
                ["Model version", model.version ?? "N/A"],
                ["Status", model.status],
                ["Forecast status", nextHour ? nextHour.status : "Not available"],
                ["Generated at", nextHour ? nextHour.generatedAt : "N/A"],
                ["Forecast for", nextHour ? nextHour.targetTime : "N/A"],
                ["Location", nextHour ? nextHour.location : "N/A"],
                ["Number of trees", model.trees ?? "N/A"],
                [
                  "Training data",
                  model.trainingSamples
                    ? `${model.trainingSamples} hours`
                    : "Not trained",
                ],
                [
                  "Test data",
                  model.testSamples
                    ? `${model.testSamples} hours (unseen)`
                    : "Not trained",
                ],
                ["Accuracy (R²)", model.r2 ?? "N/A"],
                [
                  "Error (RMSE)",
                  model.rmse ? `${model.rmse} µg/m³` : "N/A",
                ],
              ]}
            />

            {model.importance?.length > 0 && (
              <>
                <h3 className="sub-title">Which inputs matter most</h3>
                <InfoGrid
                  items={model.importance.map((f) => [
                    f.name,
                    `${f.percent}%`,
                  ])}
                />
              </>
            )}
          </div>
        </section>
      </div>

      {selectedDay && (
        <section
          ref={dayChartRef}
          id="forecast-selected-day"
          className="panel forecast-selected-day"
          style={{
            scrollMarginTop: "24px",
            marginTop: "20px",
          }}
        >
          <PanelHead
            title={`${selectedDay.day} Detailed Forecast`}
            text="Selected day's air quality and weather prediction."
            right={
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                aria-label="Close selected forecast"
                style={{
                  background: "transparent",
                  border: "1px solid var(--border)",
                  color: "var(--text)",
                  padding: "7px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  display: "flex",
                }}
              >
                <X size={17} />
              </button>
            }
          />

          <div className="forecast-selected-summary">
            <div className="forecast-selected-card">
              <span>Selected day</span>
              <strong>{selectedDay.day}</strong>
            </div>

            <div className="forecast-selected-card">
              <span>Temperature</span>
              <strong>{selectedDay.temp}°C</strong>
              <SelectedWeatherIcon size={19} />
            </div>

            <div className="forecast-selected-card">
              <span>PM2.5 prediction</span>
              <strong>{selectedDay.pm25} µg/m³</strong>
            </div>

            <div className="forecast-selected-card">
              <span>Air quality</span>
              <strong style={{ color: selectedLevel.color }}>
                {selectedLevel.label}
              </strong>
            </div>
          </div>

          <h3 className="sub-title">
            5 Day PM2.5 and Temperature Forecast
          </h3>

          <div className="chart forecast-five-day-chart">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={dailyChartData}
                margin={{ top: 15, right: 15, left: 5, bottom: 5 }}
              >
                <CartesianGrid {...chartGrid} vertical={false} />

                <XAxis dataKey="day" {...chartAxis} />

                <YAxis
                  yAxisId="pm25"
                  {...chartAxis}
                  width={40}
                />

                <YAxis
                  yAxisId="temp"
                  orientation="right"
                  {...chartAxis}
                  width={40}
                />

                <Tooltip {...chartTooltip} />
                <Legend wrapperStyle={{ fontSize: 12 }} />

                <Bar
                  yAxisId="pm25"
                  dataKey="pm25"
                  name="PM2.5 (µg/m³)"
                  radius={[5, 5, 0, 0]}
                  barSize={35}
                  isAnimationActive={true}
                  animationDuration={1000}
                >
                  {dailyChartData.map((item) => (
                    <Cell
                      key={item.day}
                      fill={
                        item.day === selectedDay.day
                          ? "#38bdf8"
                          : "#64748b"
                      }
                    />
                  ))}
                </Bar>

                <Line
                  yAxisId="temp"
                  type="monotone"
                  dataKey="temp"
                  name="Temperature (°C)"
                  stroke="#fbbf24"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  activeDot={{ r: 7 }}
                  isAnimationActive={true}
                  animationDuration={1200}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="forecast-day-section">
            <h3>What this air quality means</h3>
            <p>
              {selectedLevel.summary ||
                "Review the predicted air quality category and follow local air-quality guidance."}
            </p>
          </div>

          <div className="forecast-day-section">
            <h3>Recommended health guidance</h3>
            <ul>
              {(Array.isArray(selectedLevel.public)
                ? selectedLevel.public
                : ["Monitor local air quality before outdoor activities."]
              ).map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <p className="forecast-data-note">
            This graph uses the daily PM2.5 and temperature values supplied
            by the forecast data source. Other weather measurements are
            not assumed or generated.
          </p>
        </section>
      )}
    </>
  );
}


