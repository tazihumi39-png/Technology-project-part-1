// Builds the content of a report, then saves it as PDF or CSV.
// The same content is used for the preview on the Reports page.
import { getAqiLevel } from "./data/solutions.js";

export const PROJECT_NAME = "ATMOS AI, UAV Air Quality Monitoring";

const rangeNames = { "24h": "Last 24 hours", "7d": "Last 7 days", "30d": "Last 30 days" };

function average(list, key) {
  return list.length ? Math.round(list.reduce((s, r) => s + r[key], 0) / list.length) : 0;
}

// Each report is a title plus a list of sections.
// Section types: info (label/value pairs), chart (bars), table, list (bullet points)
export function buildReport(type, options, data) {
  const created = new Date();
  const base = { created, source: data.live ? "Server data" : "Demo data" };

  if (type === "air") {
    const rows = data.readings;
    const avg = average(rows, "pm25");
    const level = getAqiLevel(avg);
    const peak = rows.reduce((a, b) => (b.pm25 > a.pm25 ? b : a), rows[0]);
    const hotspots = [...data.points].sort((a, b) => b.pm25 - a.pm25);
    return {
      ...base,
      file: `air-quality-report-${options.range}`,
      title: "Air Quality Report",
      subtitle: rangeNames[options.range],
      sections: [
        {
          type: "info", title: "Summary", items: [
            ["Average PM2.5", `${avg} µg/m³`],
            ["Air quality", level.label],
            ["Highest PM2.5", `${peak.pm25} µg/m³ (${peak.label})`],
            ["Average PM10", `${average(rows, "pm10")} µg/m³`],
            ["Periods above 35 µg/m³", `${rows.filter((r) => r.pm25 > 35.4).length} of ${rows.length}`],
            ["Average temperature", `${average(rows, "temp")} °C`],
          ],
        },
        { type: "chart", title: "PM2.5 over time (µg/m³)", bars: rows.map((r) => ({ label: r.label, value: r.pm25 })) },
        {
          type: "table", title: "Readings",
          columns: ["Time", "PM2.5", "PM10", "Temp (°C)", "Humidity (%)", "Air quality"],
          rows: rows.map((r) => [r.label, r.pm25, r.pm10, r.temp, r.humidity, getAqiLevel(r.pm25).label]),
        },
        {
          type: "table", title: "Sampling points",
          columns: ["Point", "Location", "PM2.5", "Air quality"],
          rows: hotspots.map((p) => [p.id, p.name, p.pm25, getAqiLevel(p.pm25).label]),
        },
        { type: "list", title: "Advice for the public", items: level.public },
        { type: "list", title: "Advice for authorities", items: level.authority },
      ],
    };
  }

  if (type === "mission") {
    const m = data.missions.find((x) => x.id === options.missionId) ?? data.missions[0];
    const flown = m.avg != null;
    const level = flown ? getAqiLevel(m.avg) : null;
    return {
      ...base,
      file: `mission-report-${m.id}`,
      title: "Mission Report",
      subtitle: `${m.id}, ${m.area}`,
      sections: [
        {
          type: "info", title: "Mission details", items: [
            ["Mission ID", m.id], ["Date", m.date], ["Area", m.area], ["Flight pattern", m.pattern],
            ["Duration", `${m.duration} min`], ["Sampling points", m.points], ["Status", m.status],
          ],
        },
        {
          type: "info", title: "Results", items: flown ? [
            ["Average PM2.5", `${m.avg} µg/m³`], ["Highest PM2.5", `${m.max} µg/m³`], ["Air quality", level.label],
          ] : [["Results", "This mission has not been flown yet."]],
        },
        {
          type: "table", title: "Points in the survey area",
          columns: ["Point", "Location", "PM2.5", "Air quality"],
          rows: data.points.map((p) => [p.id, p.name, p.pm25, getAqiLevel(p.pm25).label]),
        },
        ...(flown ? [
          { type: "list", title: "Recommended actions", items: [...level.authority, ...level.uav] },
        ] : []),
      ],
    };
  }

  // Alerts log
  const list = options.onlyOpen ? data.alerts.filter((a) => !a.resolved) : data.alerts;
  const count = (lv) => list.filter((a) => a.level === lv).length;
  return {
    ...base,
    file: "alerts-log",
    title: "Alerts Log",
    subtitle: options.onlyOpen ? "Open alerts only" : "All alerts",
    sections: [
      {
        type: "info", title: "Summary", items: [
          ["Total alerts", list.length], ["Critical", count("critical")],
          ["Warnings", count("warning")], ["Information", count("info")],
          ["Resolved", list.filter((a) => a.resolved).length],
        ],
      },
      {
        type: "table", title: "Alerts",
        columns: ["Level", "Alert", "Details", "Time", "Source", "Status"],
        rows: list.map((a) => [a.level, a.title, a.text, a.time, a.source, a.resolved ? "Resolved" : "Open"]),
      },
    ],
  };
}

function saveBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// CSV: every section becomes a block of rows
export function downloadCsv(report) {
  const cell = (v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [[report.title, report.subtitle].map(cell).join(","), `Created,${cell(report.created.toLocaleString())}`, ""];
  for (const s of report.sections) {
    lines.push(cell(s.title));
    if (s.type === "info") s.items.forEach(([k, v]) => lines.push([k, v].map(cell).join(",")));
    if (s.type === "table") {
      lines.push(s.columns.map(cell).join(","));
      s.rows.forEach((r) => lines.push(r.map(cell).join(",")));
    }
    if (s.type === "chart") s.bars.forEach((b) => lines.push([b.label, b.value].map(cell).join(",")));
    if (s.type === "list") s.items.forEach((i) => lines.push(cell(i)));
    lines.push("");
  }
  // The BOM at the start lets Excel show µ and ° correctly
  saveBlob(new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" }), `${report.file}.csv`);
}

const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

// The built-in PDF font has no µ or ³, so units are written as ug/m3
const pdfText = (v) => String(v ?? "").replace(/µ/g, "u").replace(/³/g, "3");

// PDF: uses jsPDF, loaded only when the button is clicked
export async function downloadPdf(input) {
  const report = {
    ...input,
    title: pdfText(input.title),
    subtitle: pdfText(input.subtitle),
    sections: input.sections.map((s) => ({
      ...s,
      title: pdfText(s.title),
      items: s.items?.map((it) => (Array.isArray(it) ? it.map(pdfText) : pdfText(it))),
      columns: s.columns?.map(pdfText),
      rows: s.rows?.map((r) => r.map(pdfText)),
    })),
  };
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 16;
  let y = 0;

  // Header band
  doc.setFillColor(15, 27, 44);
  doc.rect(0, 0, W, 30, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(report.title, M, 14);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(170, 190, 210);
  doc.text(`${report.subtitle}   |   ${PROJECT_NAME}`, M, 22);
  doc.setTextColor(90, 100, 115);
  doc.setFontSize(9);
  doc.text(`Created ${report.created.toLocaleString()}   |   Source: ${report.source}`, M, 37);
  y = 44;

  const ensureSpace = (h) => {
    if (y + h > H - 16) { doc.addPage(); y = 18; }
  };
  const sectionTitle = (t) => {
    ensureSpace(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(20, 30, 45);
    doc.text(t, M, y);
    doc.setDrawColor(56, 189, 248);
    doc.setLineWidth(0.6);
    doc.line(M, y + 2, M + 14, y + 2);
    y += 7;
  };

  for (const s of report.sections) {
    sectionTitle(s.title);

    if (s.type === "info") {
      autoTable(doc, {
        startY: y, margin: { left: M, right: M }, theme: "plain",
        body: s.items.map(([k, v]) => [k, String(v)]),
        styles: { fontSize: 10, cellPadding: 1.8, textColor: [40, 50, 65] },
        columnStyles: { 0: { textColor: [110, 120, 135], cellWidth: 60 }, 1: { fontStyle: "bold" } },
      });
      y = doc.lastAutoTable.finalY + 8;
    }

    if (s.type === "table") {
      autoTable(doc, {
        startY: y, margin: { left: M, right: M },
        head: [s.columns], body: s.rows.map((r) => r.map(String)),
        styles: { fontSize: 9, cellPadding: 2, textColor: [40, 50, 65] },
        headStyles: { fillColor: [15, 27, 44], textColor: 255 },
        alternateRowStyles: { fillColor: [243, 246, 250] },
      });
      y = doc.lastAutoTable.finalY + 8;
    }

    if (s.type === "chart") {
      const chartH = 46;
      ensureSpace(chartH + 12);
      const max = Math.max(...s.bars.map((b) => b.value)) * 1.15;
      const plotW = W - M * 2;
      const gap = 1.5;
      const bw = plotW / s.bars.length - gap;
      doc.setDrawColor(220, 226, 234);
      doc.setLineWidth(0.2);
      doc.line(M, y + chartH, M + plotW, y + chartH);
      s.bars.forEach((b, i) => {
        const h = (b.value / max) * chartH;
        const x = M + i * (bw + gap);
        doc.setFillColor(...hexToRgb(getAqiLevel(b.value).color));
        doc.rect(x, y + chartH - h, bw, h, "F");
        if (s.bars.length <= 12) {
          doc.setFontSize(7);
          doc.setTextColor(90, 100, 115);
          doc.text(String(b.value), x + bw / 2, y + chartH - h - 1.5, { align: "center" });
        }
        if (s.bars.length <= 12 || i % Math.ceil(s.bars.length / 12) === 0) {
          doc.setFontSize(7);
          doc.setTextColor(110, 120, 135);
          doc.text(b.label, x + bw / 2, y + chartH + 4, { align: "center" });
        }
      });
      y += chartH + 12;
    }

    if (s.type === "list") {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(40, 50, 65);
      for (const item of s.items) {
        const lines = doc.splitTextToSize(item, W - M * 2 - 6);
        ensureSpace(lines.length * 5 + 2);
        doc.setFillColor(56, 189, 248);
        doc.circle(M + 1.2, y - 1.2, 0.9, "F");
        doc.text(lines, M + 5, y);
        y += lines.length * 5 + 1.5;
      }
      y += 5;
    }
  }

  // Page numbers
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(140, 150, 165);
    doc.text(PROJECT_NAME, M, H - 8);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 8, { align: "right" });
  }

  doc.save(`${report.file}.pdf`);
}