
import { useMemo, useState } from "react";
import {
  AlertTriangle, BatteryMedium, Brain, Building2, CheckCircle2, ChevronDown, ClipboardList, Cpu,
  Droplets, Factory, Fan, FileCheck2, Flame, Gauge, Lightbulb, Plane, Radar, Search,
  ShieldCheck, Sprout, Truck, Users, Wifi, Wind,
} from "lucide-react";
import { aqiLevels, getAqiLevel, interventions, pollutionProblems, systemProblems } from "./data/solutions.js";
import { PageHeader, PanelHead, Stat } from "./ui.jsx";

const problemIcons = {
  vehicles: Truck, construction: Building2, industry: Factory, crop: Sprout,
  waste: Flame, inversion: Wind, drift: Gauge, humidity: Droplets,
  downwash: Fan, battery: BatteryMedium, telemetry: Wifi, mldata: Brain,
  airspace: FileCheck2,
};

const severityOrder = { critical: 0, high: 1, medium: 2 };
const SCALE_MAX = 250;

function ResponseAdvisor({ initial }) {
  const [pm25, setPm25] = useState(initial);
  const level = getAqiLevel(pm25);

  const gradientStops = aqiLevels.map((item) => {
    const position = (Math.min(item.min, SCALE_MAX) / SCALE_MAX) * 100;
    return `${item.color} ${position}%`;
  });

  const aqiGradient = `linear-gradient(90deg, ${gradientStops.join(", ")}, ${aqiLevels[aqiLevels.length - 1].color} 100%)`;

  return (
    <section className="panel advisor" style={{ "--level": level.color }}>
      <PanelHead title="Response advisor" text="Move the slider to see what to do at each PM2.5 level" />

      <div className="advisor-top">
        <div className="advisor-reading">
          <span className="advisor-value">{pm25}</span>
          <small>µg/m³</small>
        </div>
        <div className="advisor-level">
          <span className="level-pill">{level.label}</span>
          <p>{level.summary}</p>
        </div>
      </div>

      <div className="aqi-scale">
        <div className="aqi-track">
          <div
            className="aqi-bar"
            style={{ background: aqiGradient }}
            aria-hidden="true"
          />
          <input
            type="range"
            min="0"
            max={SCALE_MAX}
            value={pm25}
            onChange={(e) => setPm25(Number(e.target.value))}
            aria-label="PM2.5 value"
          />
        </div>

        <div className="aqi-ticks">
          {[0, 9, 35, 55, 125, 225].map((t) => (
            <span key={t} style={{ left: `${(t / SCALE_MAX) * 100}%` }}>
              {t}
            </span>
          ))}
          <span style={{ left: "100%" }}>{SCALE_MAX}+</span>
        </div>
      </div>

      <div className="scroll advisor-lists">
        <ActionList icon={Users} title="Public" items={level.public} />
        <ActionList icon={ShieldCheck} title="Authorities" items={level.authority} />
        <ActionList icon={Plane} title="UAV mission" items={level.uav} />
      </div>
    </section>
  );
}

function ActionList({ icon: Icon, title, items }) {
  return (
    <div className="action-list">
      <div className="action-title">
        <Icon size={15} /> {title}
      </div>
      <ul>
        {items.map((it) => (
          <li key={it}>
            <CheckCircle2 size={13} />
            <span>{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ProblemCard({ item, open, onToggle }) {
  const Icon = problemIcons[item.id] ?? AlertTriangle;

  return (
    <article className={`problem-card sev-${item.severity} ${open ? "open" : ""}`}>
      <button className="problem-head" onClick={onToggle} aria-expanded={open}>
        <div className="problem-icon">
          <Icon size={18} />
        </div>
        <div className="problem-head-text">
          <div className="problem-meta">
            <span className={`sev-badge sev-${item.severity}`}>
              {item.severity}
            </span>
            {item.pollutants.map((p) => (
              <span className="tag" key={p}>{p}</span>
            ))}
          </div>
          <h3>{item.title}</h3>
          <p>{item.problem}</p>
        </div>
        <ChevronDown className="chevron" size={18} />
      </button>

      {open && (
        <div className="problem-body">
          <div className="pb-col">
            <h4>
              <AlertTriangle size={13} /> Causes
            </h4>
            <ul className="dot-list">
              {item.causes.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <h4>
              <Radar size={13} /> How the UAV detects it
            </h4>
            <p>{item.detection}</p>
          </div>

          <div className="pb-col solution-col">
            <h4>
              <Lightbulb size={13} /> Solutions
            </h4>
            <ol className="step-list">
              {item.solutions.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
            <div className="impact">
              <CheckCircle2 size={14} />
              <span>{item.impact}</span>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

function InterventionTable() {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Hotspot</th>
            <th>Action</th>
            <th>Responsible</th>
            <th>Status</th>
            <th>PM2.5 change</th>
          </tr>
        </thead>
        <tbody>
          {interventions.map((r) => (
            <tr key={r.site}>
              <td><strong>{r.site}</strong></td>
              <td>{r.action}</td>
              <td>{r.owner}</td>
              <td>
                <span className={`status status-${r.status.replace(/\s/g, "").toLowerCase()}`}>
                  {r.status}
                </span>
              </td>
              <td className={r.change == null ? "muted" : "good"}>
                {r.change == null ? "N/A" : `${r.change}%`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="empty small">
        Sample tracking data for hotspots found by UAV surveys.
      </p>
    </div>
  );
}

export default function Solutions({ currentPm25 = 42 }) {
  const [tab, setTab] = useState("pollution");
  const [severity, setSeverity] = useState("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState("vehicles");

  const source = tab === "system" ? systemProblems : pollutionProblems;

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return source
      .filter((p) => severity === "all" || p.severity === severity)
      .filter((p) => !q || [p.title, p.problem, ...p.solutions, ...p.pollutants].join(" ").toLowerCase().includes(q))
      .sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }, [source, severity, query]);

  const all = [...pollutionProblems, ...systemProblems];
  const totalSolutions = all.reduce((n, p) => n + p.solutions.length, 0);
  const critical = all.filter((p) => p.severity === "critical").length;

  const tabs = [
    ["pollution", "Pollution problems", Factory],
    ["system", "UAV and system", Cpu],
    ["interventions", "Interventions", ClipboardList],
  ];

  return (
    <>
      <PageHeader
        title="Pollution Solutions"
        text="Pollution sources, system problems and what can be done about them."
      />

      <div className="stats-grid">
        <Stat label="Pollution problems" value={pollutionProblems.length} icon={Factory} />
        <Stat label="System challenges" value={systemProblems.length} icon={Cpu} />
        <Stat label="Solutions listed" value={totalSolutions} icon={Lightbulb} />
        <Stat label="Critical sources" value={critical} icon={AlertTriangle} tone="danger" />
      </div>

      <div className="fill grid-solutions">
        <ResponseAdvisor initial={currentPm25} />

        <section className="panel">
          <div className="toolbar">
            <div className="tabs" role="tablist">
              {tabs.map(([id, label, Icon]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  className={tab === id ? "active" : ""}
                  onClick={() => {
                    setTab(id);
                    setOpenId(null);
                  }}
                >
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>
          </div>

          {tab !== "interventions" && (
            <div className="filters">
              <label className="search">
                <Search size={14} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search problems or solutions"
                />
              </label>
              <div className="chips">
                {["all", "critical", "high", "medium"].map((s) => (
                  <button
                    key={s}
                    className={`chip ${severity === s ? "active" : ""} chip-${s}`}
                    onClick={() => setSeverity(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="scroll problem-list">
            {tab === "interventions" ? (
              <InterventionTable />
            ) : (
              <>
                {list.length === 0 && (
                  <p className="empty">
                    No matching problems. Try another search or filter.
                  </p>
                )}
                {list.map((item) => (
                  <ProblemCard
                    key={item.id}
                    item={item}
                    open={openId === item.id}
                    onToggle={() =>
                      setOpenId(openId === item.id ? null : item.id)
                    }
                  />
                ))}
              </>
            )}
          </div>
        </section>
      </div>
    </>
  );
}

