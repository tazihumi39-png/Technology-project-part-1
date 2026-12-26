
import { useMemo, useState } from "react";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LabelList
} from "recharts";

import { PanelHead } from "./ui.jsx";

const SAMPLE_READINGS = [
  { time: "9 AM", pm25: 28, pm10: 45 },
  { time: "10 AM", pm25: 35, pm10: 53 },
  { time: "11 AM", pm25: 32, pm10: 49 },
  { time: "12 PM", pm25: 48, pm10: 72 },
  { time: "1 PM", pm25: 42, pm10: 65 },
  { time: "2 PM", pm25: 55, pm10: 82 },
  { time: "3 PM", pm25: 45, pm10: 70 }
];

const RANGE_HOURS = {
  "1H": 1,
  "6H": 6,
  "24H": 24,
  "7D": 168
};

const RANGE_COUNTS = {
  "1H": 2,
  "6H": 6,
  "24H": 24,
  "7D": 168
};

function PollutionTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="pollution-tooltip">
      <strong>{label}</strong>

      {payload.map((item) => (
        <div
          className="pollution-tooltip-row"
          key={item.dataKey}
        >
          <span
            className="pollution-tooltip-dot"
            style={{ background: item.color }}
          />

          <span>{item.name}</span>

          <strong>
            {item.value ?? "N/A"} µg/m³
          </strong>
        </div>
      ))}
    </div>
  );
}

export default function PollutionTrendChart({
  data,
  isLive = false
}) {
  const [range, setRange] = useState("24H");

  const hasProvidedData = Array.isArray(data);

  const sourceData = hasProvidedData
    ? data
    : SAMPLE_READINGS;

  const chartData = useMemo(() => {
    return sourceData
      .map((point, index) => {
        const timestampValue =
          point.timestamp ??
          point.recordedAt ??
          point.timeStamp;

        const timestamp =
          timestampValue == null
            ? NaN
            : new Date(timestampValue).getTime();

        const time =
          point.time ||
          (Number.isFinite(timestamp)
            ? new Date(timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit"
              })
            : `Sample ${index + 1}`);

        return {
          time,
          timestamp,
          pm25:
            point.pm25 == null
              ? null
              : Number(point.pm25),
          pm10:
            point.pm10 == null
              ? null
              : Number(point.pm10)
        };
      })
      .filter(
        (point) =>
          Number.isFinite(point.pm25) ||
          Number.isFinite(point.pm10)
      );
  }, [sourceData]);

  const filteredData = useMemo(() => {
    const hasTimestamps = chartData.some(
      (point) => Number.isFinite(point.timestamp)
    );

    if (hasTimestamps) {
      const cutoff =
        Date.now() - RANGE_HOURS[range] * 60 * 60 * 1000;

      return chartData.filter(
        (point) =>
          Number.isFinite(point.timestamp) &&
          point.timestamp >= cutoff
      );
    }

    return chartData.slice(-RANGE_COUNTS[range]);
  }, [chartData, range]);

  const sourceLabel = isLive
    ? "Live drone data"
    : hasProvidedData
      ? "Recorded data"
      : "Sample data";

  return (
    <section className="panel pollution-chart-panel">

      <PanelHead
        title="Pollution readings"
        text="PM2.5 and PM10 measurements collected during UAV monitoring"
        right={
          <div className="pollution-chart-tools">

            <div className="pollution-range-buttons">
              {["1H", "6H", "24H", "7D"].map((item) => (
                <button
                  key={item}
                  type="button"
                  className={
                    range === item
                      ? "pollution-range-button active"
                      : "pollution-range-button"
                  }
                  onClick={() => setRange(item)}
                  aria-pressed={range === item}
                >
                  {item}
                </button>
              ))}
            </div>

            <span className="pollution-chart-source">
              {sourceLabel}
            </span>

          </div>
        }
      />

      {filteredData.length > 0 ? (

        <div className="pollution-chart-canvas">

          <ResponsiveContainer width="100%" height="100%">

            <LineChart
              data={filteredData}
              margin={{
                top: 20,
                right: 18,
                left: 0,
                bottom: 8
              }}
            >

              <CartesianGrid
                stroke="rgba(148,163,184,0.14)"
                strokeDasharray="3 3"
                vertical={false}
              />

              <XAxis
                dataKey="time"
                tick={{ fill: "#7487a0", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                minTickGap={20}
              />

              <YAxis
                width={42}
                tick={{ fill: "#7487a0", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                domain={[0, "auto"]}
              />

              <Tooltip
                content={<PollutionTooltip />}
                cursor={{
                  stroke: "rgba(148,163,184,0.4)",
                  strokeDasharray: "4 4"
                }}
              />

              <Legend
                verticalAlign="bottom"
                height={30}
                wrapperStyle={{ fontSize: "11px" }}
              />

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
                {filteredData.length <= 12 && (
                  <LabelList
                    dataKey="pm25"
                    position="top"
                    fill="#7dd3fc"
                    fontSize={9}
                  />
                )}
              </Line>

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
                {filteredData.length <= 12 && (
                  <LabelList
                    dataKey="pm10"
                    position="bottom"
                    fill="#fdba74"
                    fontSize={9}
                  />
                )}
              </Line>

            </LineChart>

          </ResponsiveContainer>

        </div>

      ) : (

        <div className="pollution-chart-empty">
          No readings available for this time range.
        </div>

      )}

      <div className="pollution-chart-footer">
        <span>
          Unit: µg/m³
        </span>

        <span>
          {filteredData.length} readings displayed
        </span>
      </div>

    </section>
  );
}
