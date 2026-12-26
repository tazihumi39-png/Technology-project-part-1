
import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronRight, X } from "lucide-react";
import { getAqiLevel } from "./data/solutions.js";

const statGuidance = {
  "PM2.5": {
    description: "PM2.5 measures fine airborne particles with a diameter of 2.5 micrometres or smaller. These particles can travel deep into the lungs.",
    interpretation: "Use the AQI category to understand the current health concern. Compare the reading with recent measurements before deciding whether pollution is rising or falling.",
    actions: ["Compare the reading with the applicable AQI category.", "Check nearby sampling points for a possible hotspot.", "Review the data source and sensor quality before issuing an alert."]
  },
  "PM10": {
    description: "PM10 measures airborne particles with a diameter of 10 micrometres or smaller. It includes PM2.5 and larger coarse particles such as road and construction dust.",
    interpretation: "A higher PM10 reading relative to PM2.5 can indicate a stronger coarse-dust contribution. Confirm the pattern using nearby readings and site conditions.",
    actions: ["Check construction, road dust and uncovered material sources.", "Compare PM10 with PM2.5 at the same location and time.", "Verify that both sensors are reporting valid readings."]
  },
  Temperature: {
    description: "Temperature is the measured air temperature at the monitoring location and time.",
    interpretation: "Temperature provides weather context for interpreting air-quality changes. It should be considered alongside wind, humidity and particulate readings.",
    actions: ["Compare the reading with the recent temperature trend.", "Review humidity and wind conditions at the same time.", "Do not treat temperature alone as an air-quality measurement."]
  },
  Humidity: {
    description: "Relative humidity describes how much water vapour is in the air compared with the maximum amount the air can hold at that temperature.",
    interpretation: "High humidity can affect some optical particulate sensors because moisture can make particles appear larger and increase reported PM readings.",
    actions: ["Review humidity alongside PM2.5 and PM10 readings.", "Check sensor correction or data-quality flags.", "Verify unusually high readings against a reference monitor when available."]
  },
  Altitude: {
    description: "Altitude is the UAV's height above its take-off reference point as reported by telemetry.",
    interpretation: "Compare the current altitude with the planned survey height and the permitted operating area.",
    actions: ["Check the planned altitude for the active mission.", "Review the flight profile and any altitude limits.", "Confirm that the altitude sensor is reporting consistently."]
  },
  "Ground speed": {
    description: "Ground speed is the UAV's speed relative to the ground during the survey.",
    interpretation: "Speed affects how long the sensor samples each area. Very fast movement can reduce the time available to collect stable readings.",
    actions: ["Compare the speed with the mission plan.", "Check whether the sampling interval provides enough readings per location.", "Review wind conditions if the speed changes unexpectedly."]
  },
  Battery: {
    description: "Battery shows the remaining UAV battery charge reported by telemetry.",
    interpretation: "The project uses 30% as a low-battery warning point. Follow the mission's return-to-home and battery reserve procedures.",
    actions: ["Check remaining flight time and the planned return route.", "Do not continue a mission if the required battery reserve cannot be maintained.", "Review battery condition and charge before the next flight."]
  },
  Signal: {
    description: "Signal represents the quality of the telemetry connection between the UAV and its ground station.",
    interpretation: "A weakening link can interrupt live monitoring and commands. The actual operating limit depends on the radio and flight system configuration.",
    actions: ["Check for interference or obstructions.", "Keep the UAV within the approved operating range.", "Confirm that the mission has a safe lost-link procedure."]
  },
  "Average PM2.5": {
    description: "This is the arithmetic mean of PM2.5 readings in the selected analytics period.",
    interpretation: "The average describes typical conditions across the selected period. It can hide short pollution spikes, so compare it with the peak reading.",
    actions: ["Check the selected date range.", "Compare the average with the peak value.", "Review the time series for sustained increases."]
  },
  "Peak PM2.5": {
    description: "This is the highest PM2.5 value recorded in the selected analytics period.",
    interpretation: "A peak can indicate a short pollution event or hotspot. Check its timestamp and location before identifying a cause.",
    actions: ["Find the time and location of the peak.", "Compare nearby PM10 and weather readings.", "Check whether the peak is a valid measurement or a sensor outlier."]
  },
  "Average PM10": {
    description: "This is the arithmetic mean of PM10 readings in the selected analytics period.",
    interpretation: "Use this average to review the broader particulate burden, including coarse dust. Compare it with the PM2.5 average.",
    actions: ["Check the selected date range.", "Compare PM10 and PM2.5 averages.", "Review road dust and construction activity in the monitored area."]
  },
  "Above 35 µg/m³": {
    description: "This count shows how many readings in the selected period were above 35 µg/m³ PM2.5.",
    interpretation: "A larger count means more of the selected samples were above the project's moderate-level reference threshold.",
    actions: ["Check the total number of samples in the selected period.", "Review when the threshold was exceeded.", "Identify locations with repeated exceedances."]
  },
  Critical: {
    description: "This is the number of active critical alerts in the alert feed.",
    interpretation: "Critical alerts require prompt review. Open each alert to verify its source, timestamp and reported condition.",
    actions: ["Review each active critical alert.", "Verify the sensor or event that triggered it.", "Record the response and resolve the alert only after it is addressed."]
  },
  Warnings: {
    description: "This is the number of active warning-level alerts in the alert feed.",
    interpretation: "Warnings indicate conditions that need review but are not currently classified as critical.",
    actions: ["Review the warning description and source.", "Check whether the condition is getting worse.", "Escalate it if the evidence meets the critical-alert criteria."]
  },
  Information: {
    description: "This is the number of active informational alerts in the alert feed.",
    interpretation: "Informational alerts provide operational or environmental context and may not require immediate action.",
    actions: ["Review the event details.", "Check whether the information affects the current mission.", "Keep relevant operational notes with the alert."]
  },
  Resolved: {
    description: "This is the number of alerts currently marked as resolved.",
    interpretation: "Resolved means the alert has been marked as handled in the application. It does not independently verify that the underlying issue has been fixed.",
    actions: ["Review the recorded resolution.", "Reopen the alert if the condition returns.", "Keep the resolution status aligned with the actual response."]
  },
  "PM2.5 next hour": {
    description: "This is the model's predicted PM2.5 concentration for the next forecast hour.",
    interpretation: "The prediction is an estimate, not a measured reading. Use the forecast status, target time and model error when interpreting it.",
    actions: ["Check the target time and forecast status.", "Compare the prediction with the latest measured reading.", "Review the model error and uncertainty range."]
  },
  "Expected peak (24 h)": {
    description: "This is the highest predicted PM2.5 value across the next 24-hour forecast period.",
    interpretation: "The expected peak indicates when the model predicts the worst conditions in the forecast window. It is not a guarantee that the peak will occur.",
    actions: ["Check the forecast time associated with the peak.", "Review the prediction range and current weather.", "Use updated measurements to reassess the forecast."]
  },
  "Mean absolute error": {
    description: "Mean absolute error is the average absolute difference between model predictions and measured values in the evaluation data.",
    interpretation: "Lower MAE generally indicates predictions closer to the measured values. Interpret it using the same units and test period.",
    actions: ["Check the evaluation period and sample count.", "Compare MAE with the baseline model.", "Review model performance as new measured data becomes available."]
  },
  "Better than baseline": {
    description: "This percentage describes the model's improvement over the selected baseline using the project's forecast comparison metric.",
    interpretation: "A positive improvement indicates the model performed better than the baseline for the comparison period. Check the baseline name and metric used.",
    actions: ["Check which baseline model was used.", "Compare the model and baseline error values.", "Confirm that both models were evaluated on the same test data."]
  },
  "Total missions": {
    description: "This is the total number of mission records returned by the mission history source.",
    interpretation: "The total may include planned, running, paused, completed, stopped or aborted missions.",
    actions: ["Review mission status distribution.", "Check for duplicate or incomplete mission records.", "Open a mission row to inspect its details."]
  },
  "Flight time": {
    description: "This is the combined duration of the missions included in the mission history data.",
    interpretation: "The total is based on the recorded duration values and may include missions that did not complete successfully.",
    actions: ["Review individual mission durations.", "Check the status of each mission.", "Compare planned and actual flight time where available."]
  },
  "Samples collected": {
    description: "This is the total number of sampling points recorded across the missions in the mission history data.",
    interpretation: "A higher count means more sampling points were recorded, but it does not by itself confirm that every sample is valid.",
    actions: ["Review the number of points for each mission.", "Check data completeness and timestamps.", "Verify sample quality before using the readings in analysis."]
  },
  "Success rate": {
    description: "This is the percentage of mission records marked as completed compared with the total mission count.",
    interpretation: "The calculation uses mission status. It is not a measure of sensor accuracy or air-quality improvement.",
    actions: ["Review completed and incomplete missions.", "Check failure reasons for missions that did not complete.", "Compare success rates over consistent reporting periods."]
  },
  "Pollution problems": {
    description: "This is the number of pollution-source categories documented in the Pollution Solutions data.",
    interpretation: "Each category describes a pollution source, its causes, UAV detection approach and recommended controls.",
    actions: ["Open a category to review its causes and detection method.", "Compare the recommended controls with local conditions.", "Use measured evidence before assigning a source to a hotspot."]
  },
  "System challenges": {
    description: "This is the number of UAV and monitoring-system challenges documented in the project data.",
    interpretation: "These challenges cover data quality, sensors, connectivity, flight operations and compliance.",
    actions: ["Review the issue and its detection method.", "Check whether the issue affects current measurements.", "Apply and record the relevant mitigation."]
  },
  "Solutions listed": {
    description: "This is the total number of recommended solutions across the pollution and system problem categories.",
    interpretation: "The total counts individual recommendations. It does not mean that the solutions have already been implemented.",
    actions: ["Open a problem category to review its recommendations.", "Check responsibility, cost and feasibility before implementation.", "Track implementation and verify the result with follow-up measurements."]
  },
  "Critical sources": {
    description: "This is the number of problem categories classified as critical in the Pollution Solutions data.",
    interpretation: "Critical describes the project's severity classification for a source category, not a live alert count.",
    actions: ["Review each critical source category.", "Confirm whether the source is present in the monitored area.", "Use field evidence before taking enforcement action."]
  }
};

function getGuidance(label, value) {
  const base = statGuidance[label] || {
    description: `This card displays the ${label.toLowerCase()} value from the current page data.`,
    interpretation: "Use the value together with its source, time range and related measurements. A single value may not describe the full operating condition.",
    actions: [
      "Check the data source and reporting period.",
      "Compare this value with related measurements.",
      "Open the relevant page section for the underlying records."
    ]
  };

  const numericValue = Number(value);
  const hasNumber =
    value !== null &&
    value !== undefined &&
    value !== "" &&
    Number.isFinite(numericValue);

  const isPm25 = label.includes("PM2.5");

  if (isPm25 && hasNumber) {
    const level = getAqiLevel(numericValue);

    if (label === "PM2.5 next hour") {
      return {
        ...base,
        interpretation: `The forecast falls in the ${level.label} category. ${level.summary}`
      };
    }

    return {
      ...base,
      interpretation: `${level.label}: ${level.summary}`,
      actions: level.public
    };
  }

  if (label === "Expected peak (24 h)" && hasNumber) {
    const level = getAqiLevel(numericValue);

    return {
      ...base,
      interpretation: `The predicted peak falls in the ${level.label} category. ${level.summary}`
    };
  }

  if (label === "Battery" && hasNumber && numericValue < 30) {
    return {
      ...base,
      interpretation: "The reading is below the project's 30% low-battery warning point. Review the return-to-home plan and do not continue if the required reserve cannot be maintained."
    };
  }

  return base;
}

export function PageHeader({ title, text, live, children }) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {text && <p>{text}</p>}
      </div>

      <div className="page-actions">
        {children}

        {live !== undefined && (
          <span className={`source-badge ${live ? "live" : ""}`}>
            {live ? "Live data" : "Demo data"}
          </span>
        )}
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  unit,
  icon: Icon,
  note,
  tone,
  detailTitle,
  detail,
  details
}) {
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const triggerRef = useRef(null);
  const closeRef = useRef(null);
  const guidance = getGuidance(label, value);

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

  const modal = open
    ? createPortal(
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
                  Metric details
                </span>

                <h2 id={titleId}>
                  {detailTitle || label}
                </h2>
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
                  <span>Displayed value</span>

                  <strong>
                    {value ?? "N/A"}
                    {unit && <small> {unit}</small>}
                  </strong>
                </div>

                {note && (
                  <div className="stat-modal-value-card">
                    <span>Current status</span>
                    <strong className="stat-modal-note">
                      {note}
                    </strong>
                  </div>
                )}
              </div>

              {details?.length > 0 && (
                <div className="stat-modal-details-grid">
                  <InfoGrid items={details} />
                </div>
              )}

              {detail ? (
                <div className="stat-modal-custom-detail">
                  {detail}
                </div>
              ) : (
                <>
                  <section className="stat-modal-section">
                    <h3>What this metric means</h3>
                    <p>{guidance.description}</p>
                  </section>

                  <section className="stat-modal-section">
                    <h3>How to interpret it</h3>
                    <p>{guidance.interpretation}</p>
                  </section>

                  <section className="stat-modal-section">
                    <h3>Recommended checks</h3>

                    <ul>
                      {guidance.actions.map((action) => (
                        <li key={action}>{action}</li>
                      ))}
                    </ul>
                  </section>
                </>
              )}
            </div>
          </section>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`stat-card stat-card-button ${tone ? `tone-${tone}` : ""}`}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`View details for ${label}`}
        title={`View details for ${label}`}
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
          View details <ChevronRight size={12} />
        </span>
      </button>

      {modal}
    </>
  );
}

export function PanelHead({ title, text, right }) {
  return (
    <div className="panel-heading">
      <div>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
      </div>

      {right}
    </div>
  );
}

export function InfoGrid({ items }) {
  return (
    <div className="info-grid">
      {items.map(([label, value]) => (
        <div className="info-box" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}




    
