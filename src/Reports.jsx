import { useState } from "react";
import { Bell, Download, FileSpreadsheet, FileText, Plane, Wind } from "lucide-react";
import { getAqiLevel } from "./data/solutions.js";
import * as demo from "./data/demo.js";
import { useApi } from "./api.js";
import { buildReport, downloadCsv, downloadPdf, PROJECT_NAME } from "./reports.js";
import { PageHeader, PanelHead } from "./ui.jsx";
import "./reports.css";

const reportTypes = [
  ["air", "Air quality summary", "Readings, hotspots and advice for a time range", Wind],
  ["mission", "Mission report", "Details and results of one survey flight", Plane],
  ["alerts", "Alerts log", "All alerts with their level and status", Bell],
];

function Preview({ report }) {
  return (
    <div className="paper">
      <div className="paper-head">
        <h2>{report.title}</h2>
        <p>{report.subtitle} | {PROJECT_NAME}</p>
      </div>
      <p className="paper-meta">Created {report.created.toLocaleString()} | Source: {report.source}</p>

      {report.sections.map((s) => (
        <div key={s.title} className="paper-section">
          <h3>{s.title}</h3>
          {s.type === "info" && (
            <dl className="paper-info">
              {s.items.map(([k, v]) => (<div key={k}><dt>{k}</dt><dd>{v}</dd></div>))}
            </dl>
          )}
          {s.type === "chart" && (
            <div className="paper-chart">
              {s.bars.map((b, i) => {
                const max = Math.max(...s.bars.map((x) => x.value));
                return (
                  <div key={`${b.label}-${i}`} className="paper-bar" title={`${b.label}: ${b.value}`}>
                    <span style={{ height: `${(b.value / max) * 100}%`, background: getAqiLevel(b.value).color }} />
                  </div>
                );
              })}
            </div>
          )}
          {s.type === "table" && (
            <table className="paper-table">
              <thead><tr>{s.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead>
              <tbody>
                {s.rows.slice(0, 12).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}
              </tbody>
            </table>
          )}
          {s.type === "table" && s.rows.length > 12 && <p className="paper-more">{s.rows.length - 12} more rows in the download</p>}
          {s.type === "list" && <ul className="paper-list">{s.items.map((i) => <li key={i}>{i}</li>)}</ul>}
        </div>
      ))}
    </div>
  );
}

export default function Reports() {
  const [type, setType] = useState("air");
  const [range, setRange] = useState("7d");
  const [missionId, setMissionId] = useState("M-014");
  const [onlyOpen, setOnlyOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const readings = useApi(`/readings?range=${range}`, demo.makeSeries(range));
  const map = useApi("/map/points", demo.mapData);
  const missions = useApi("/missions", demo.missions);
  const alerts = useApi("/alerts", demo.alerts);

  const live = readings.live && map.live && missions.live && alerts.live;
  const report = buildReport(type, { range, missionId, onlyOpen }, {
    live,
    readings: readings.data,
    points: map.data.points,
    missions: missions.data,
    alerts: alerts.data,
  });

  const pdf = async () => {
    setBusy(true);
    try { await downloadPdf(report); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Reports" text="Create a report from the current data and download it as PDF or CSV." live={live} />

      <div className="fill grid-reports">
        <section className="panel">
          <PanelHead title="Report settings" />
          <div className="scroll">
            <div className="report-types">
              {reportTypes.map(([id, name, text, Icon]) => (
                <button key={id} className={`report-type ${type === id ? "active" : ""}`} onClick={() => setType(id)}>
                  <Icon size={18} />
                  <div><strong>{name}</strong><small>{text}</small></div>
                </button>
              ))}
            </div>

            <h3 className="sub-title">Options</h3>
            {type === "air" && (
              <label className="field">
                <span>Time range</span>
                <select value={range} onChange={(e) => setRange(e.target.value)}>
                  <option value="24h">Last 24 hours</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              </label>
            )}
            {type === "mission" && (
              <label className="field">
                <span>Mission</span>
                <select value={missionId} onChange={(e) => setMissionId(e.target.value)}>
                  {missions.data.map((m) => <option key={m.id} value={m.id}>{m.id}, {m.area} ({m.date})</option>)}
                </select>
              </label>
            )}
            {type === "alerts" && (
              <label className="check-line">
                <input type="checkbox" checked={onlyOpen} onChange={(e) => setOnlyOpen(e.target.checked)} />
                Only open alerts
              </label>
            )}

            <div className="download-row">
              <button className="primary-btn" onClick={pdf} disabled={busy}>
                <FileText size={16} /> {busy ? "Creating PDF..." : "Download PDF"}
              </button>
              <button className="secondary-btn" onClick={() => downloadCsv(report)}>
                <FileSpreadsheet size={16} /> Download CSV
              </button>
            </div>
            <p className="empty small"><Download size={12} /> CSV files open in Excel.</p>
          </div>
        </section>

        <section className="panel">
          <PanelHead title="Preview" text={`${report.title}, ${report.subtitle}`} />
          <div className="scroll preview-area">
            <Preview report={report} />
          </div>
        </section>
      </div>
    </>
  );
}