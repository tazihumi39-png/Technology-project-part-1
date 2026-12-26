// Mission History page
// Shows past missions, search, CSV export and mission controls (start, pause, stop).
// Only admin can use the controls.
import { useState } from "react";
import "./pages.css";
import { CheckCircle2, Clock, MapPin, Pause, Play, Plane, Square } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { getAqiLevel } from "./data/solutions.js";
import * as demo from "./data/demo.js";
import { useApi } from "./api.js";
import { InfoGrid, PageHeader, PanelHead, Stat } from "./ui.jsx";
import { chartAxis, chartGrid, chartTooltip } from "./chartStyle.js";

// buttons for each mission status: [button text, status after click]
const actions = {
  Planned: [["Start", "Running"]],
  Running: [["Pause", "Paused"], ["Stop", "Stopped"]],
  Paused: [["Resume", "Running"], ["Stop", "Stopped"]],
};
const actionIcons = { Start: Play, Resume: Play, Pause: Pause, Stop: Square };

export default function MissionHistory({ user }) {
  const { data, live } = useApi("/missions", demo.missions);
  const [changes, setChanges] = useState({});
  const [openId, setOpenId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [message, setMessage] = useState(null);

  const isAdmin = user?.role === "admin";
  const missions = data.map((m) => (changes[m.id] ? { ...m, status: changes[m.id] } : m));
  const shown = missions.filter((m) =>
    (statusFilter === "All" || m.status === statusFilter) &&
    `${m.id} ${m.area} ${m.pattern} ${m.date}`.toLowerCase().includes(search.toLowerCase()));

  const exportCsv = () => {
    const rows = [["ID", "Date", "Area", "Pattern", "Duration (min)", "Points", "Avg PM2.5", "Max PM2.5", "Status"],
      ...shown.map((m) => [m.id, m.date, m.area, m.pattern, m.duration, m.points, m.avg, m.max, m.status])];
    const csv = rows.map((r) => r.map((v) => `"${v ?? ""}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    link.download = "mission-logs.csv";
    link.click();
  };

  // for now the status only changes on the website
  // next semester this will send the command to the UAV
  const changeStatus = (mission, newStatus, buttonText) => {
    setChanges((c) => ({ ...c, [mission.id]: newStatus }));
    setMessage({ ok: true, text: `${buttonText} command given. Mission ${mission.id} is now ${newStatus}.` });
  };

  const sel = missions.find((m) => m.id === openId) ?? missions[0];
  const done = missions.filter((m) => m.status === "Completed").length;
  const totalMin = missions.reduce((s, m) => s + m.duration, 0);
  const totalPts = missions.reduce((s, m) => s + m.points, 0);
  const chartData = [...missions].reverse().filter((m) => m.avg).map((m) => ({ id: m.id, avg: m.avg, max: m.max }));
  const buttons = sel ? actions[sel.status] ?? [] : [];

  return (
    <>
      <PageHeader title="Mission History" text="Past survey flights, their results, and mission control." live={live} />

      <div className="stats-grid">
        <Stat label="Total missions" value={missions.length} icon={Plane} note={`${done} completed`} />
        <Stat label="Flight time" value={totalMin} unit="min" icon={Clock} note="All missions" />
        <Stat label="Samples collected" value={totalPts} icon={MapPin} note="Sampling points" />
        <Stat label="Success rate" value={Math.round((done / missions.length) * 100)} unit="%" icon={CheckCircle2} note="Completed missions" />
      </div>

      <div className="fill grid-history">
        <section className="panel area-a">
          <PanelHead title="All missions" text="Click a row to see details and controls" />
          <div className="search-row">
            <input placeholder="Search by ID, area, pattern or date" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option>All</option><option>Planned</option><option>Running</option><option>Paused</option>
              <option>Stopped</option><option>Completed</option><option>Partial</option><option>Aborted</option>
            </select>
            <button className="small-btn" onClick={exportCsv}>Export CSV</button>
          </div>
          <div className="scroll table-wrap">
            <table className="data-table clickable nowrap">
              <thead>
                <tr><th>ID</th><th>Date</th><th>Area</th><th>Time</th><th>PM2.5</th><th>Status</th></tr>
              </thead>
              <tbody>
                {shown.map((m) => (
                  <tr key={m.id} onClick={() => { setOpenId(m.id); setMessage(null); }} className={sel?.id === m.id ? "row-sel" : ""}>
                    <td><strong>{m.id}</strong></td>
                    <td>{m.date}</td>
                    <td>{m.area}</td>
                    <td>{m.duration} min</td>
                    <td style={{ color: !m.avg ? "var(--text-3)" : getAqiLevel(m.avg).color, fontWeight: 700 }}>{m.avg || "N/A"}</td>
                    <td><span className={`status status-${m.status.toLowerCase()}`}>{m.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel area-b">
          <PanelHead title="PM2.5 per mission" text="Average and maximum" />
          <div className="chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid {...chartGrid} vertical={false} />
                <XAxis dataKey="id" {...chartAxis} />
                <YAxis {...chartAxis} width={32} />
                <Tooltip {...chartTooltip} cursor={{ fill: "rgba(255,255,255,.03)" }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="avg" name="Average" fill="#38bdf8" radius={[4, 4, 0, 0]} barSize={12} />
                <Bar dataKey="max" name="Maximum" fill="#fb923c" radius={[4, 4, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {sel && (
          <section className="panel area-c">
            <PanelHead title={`Mission ${sel.id}`} text={`${sel.area}, ${sel.date}`} />
            <div className="scroll">
              <InfoGrid items={[
                ["Pattern", sel.pattern], ["Duration", `${sel.duration} min`],
                ["Points", sel.points], ["Status", sel.status],
                ["Average PM2.5", !sel.avg ? "Not flown yet" : `${sel.avg} µg/m³`],
                ["Air quality", !sel.avg ? "N/A" : getAqiLevel(sel.avg).label],
              ]} />

              <h3 className="sub-title">Mission control</h3>
              {buttons.length === 0 && <p className="empty small">No controls. This mission is {sel.status.toLowerCase()}.</p>}
              {buttons.length > 0 && !isAdmin && <p className="empty small">Only admins can start, pause or stop missions.</p>}
              {buttons.length > 0 && (
                <div className="search-row">
                  {buttons.map(([text, newStatus]) => {
                    const Icon = actionIcons[text];
                    return (
                      <button key={text} className="small-btn" disabled={!isAdmin}
                        onClick={() => changeStatus(sel, newStatus, text)}>
                        <Icon size={14} /> {text}
                      </button>
                    );
                  })}
                </div>
              )}
              {message && <p className={`save-msg ${message.ok ? "ok" : "bad"}`}>{message.text}</p>}
            </div>
          </section>
        )}
      </div>
    </>
  );
}