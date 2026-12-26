
 // Problems and their solutions, used on the Pollution Solutions page.

// PM2.5 (24 hour) categories based on the US EPA AQI breakpoints (2024).
export const aqiLevels = [
  {
    id: "good", label: "Good", min: 0, max: 9, color: "#22c55e",
    summary: "Air quality is satisfactory and poses little or no risk.",
    public: ["Normal outdoor activity is safe.", "Good time to ventilate indoor spaces."],
    authority: ["Continue routine monitoring.", "Use this window to calibrate sensors against reference stations."],
    uav: ["Run baseline survey flights to build a clean-air reference dataset."],
  },
  {
    id: "moderate", label: "Moderate", min: 9.1, max: 35.4, color: "#a3e635",
    summary: "Acceptable, but unusually sensitive people may be affected.",
    public: ["Sensitive people should reduce long or heavy outdoor exertion."],
    authority: ["Watch traffic and construction hotspots for rising trends.", "Keep dust-control measures active on construction sites."],
    uav: ["Fly routine grid surveys and flag any point more than 20% above the area average."],
  },
  {
    id: "usg", label: "Unhealthy for Sensitive Groups", min: 35.5, max: 55.4, color: "#eab308",
    summary: "Children, elderly and people with heart or lung disease are at risk.",
    public: ["Children, elderly and asthma patients should limit outdoor activity.", "Keep windows closed near busy roads."],
    authority: ["Issue a public advisory for sensitive groups.", "Increase water spraying at construction and unpaved road sites.", "Inspect the top 3 hotspots found by UAV surveys."],
    uav: ["Switch to hotspot mode: hover-sample around the highest readings to locate the source.", "Increase sampling frequency to every 30 s."],
  },
  {
    id: "unhealthy", label: "Unhealthy", min: 55.5, max: 125.4, color: "#f97316",
    summary: "Everyone may begin to experience health effects.",
    public: ["Everyone should reduce outdoor exertion.", "Wear N95/KN95 masks outdoors.", "Use air purifiers indoors where possible."],
    authority: ["Restrict high-emission activities (open burning, uncovered construction).", "Enforce anti-idling and divert heavy traffic away from hotspots.", "Consider shifting school outdoor activities indoors."],
    uav: ["Map the plume extent with vertical profiles at 20 / 50 / 80 m.", "Share hotspot coordinates with the enforcement team in real time."],
  },
  {
    id: "very", label: "Very Unhealthy", min: 125.5, max: 225.4, color: "#ef4444",
    summary: "Health alert: the risk of health effects is increased for everyone.",
    public: ["Avoid all outdoor physical activity.", "Sensitive groups should stay indoors.", "Seek medical help for breathing difficulty."],
    authority: ["Declare a smog emergency and activate the response plan.", "Temporarily halt brick kilns, construction and open burning in the affected zone.", "Consider school closures or remote classes."],
    uav: ["Run continuous monitoring missions with battery rotation.", "Verify that shutdown orders are being followed at flagged sites."],
  },
  {
    id: "hazardous", label: "Hazardous", min: 225.5, max: 500, color: "#b91c1c",
    summary: "Emergency conditions: everyone is likely to be affected.",
    public: ["Stay indoors with windows and doors sealed.", "Follow official emergency instructions."],
    authority: ["Full emergency response: halt all major emission sources.", "Open clean-air shelters for vulnerable people."],
    uav: ["Prioritise source identification and evidence collection for enforcement."],
  },
];

export function getAqiLevel(pm25) {
  return aqiLevels.find((l) => pm25 <= l.max) ?? aqiLevels[aqiLevels.length - 1];
}

// Environmental pollution problems the UAV system helps detect.
export const pollutionProblems = [
  {
    id: "vehicles",
    title: "Vehicle Emissions at Traffic Hotspots",
    severity: "high",
    pollutants: ["PM2.5", "NO₂", "CO"],
    problem: "Congested roads and idling vehicles release fine particles and gases that build up along busy corridors and intersections.",
    causes: ["Peak-hour congestion and long signal waits", "Old, poorly maintained diesel vehicles", "Low-quality fuel"],
    detection: "UAV flies corridor transects at 20 to 50 m and compares readings with nearby residential areas to measure the traffic contribution.",
    solutions: [
      "Re-time traffic signals and divert heavy vehicles from hotspots at peak hours",
      "Enforce anti-idling zones near schools and hospitals",
      "Mandatory vehicle emission testing and fitness checks",
      "Promote public transport, carpooling and electric vehicles",
      "Plant green buffers (dense trees/shrubs) along major roads",
    ],
    impact: "Corridor PM2.5 can fall noticeably once idling and congestion are reduced.",
  },
  {
    id: "construction",
    title: "Construction and Road Dust",
    severity: "high",
    pollutants: ["PM10", "PM2.5"],
    problem: "Excavation, demolition, uncovered material piles and unpaved roads release coarse dust that spreads across neighbourhoods.",
    causes: ["Dry excavation and demolition", "Uncovered sand and cement stockpiles", "Trucks carrying mud onto roads"],
    detection: "High PM10 relative to PM2.5 (a high PM10/PM2.5 ratio) near a site indicates a dust source. UAV circles the site to find the downwind plume.",
    solutions: [
      "Water spraying / mist cannons on active work areas",
      "Cover stockpiles and loaded trucks",
      "Wheel-washing stations at site exits",
      "Wind-break screens around the site boundary",
      "Make dust-control plans a condition of construction permits",
    ],
    impact: "Simple wet suppression and covering are among the cheapest and fastest controls.",
  },
  {
    id: "industry",
    title: "Brick Kilns and Industrial Smoke",
    severity: "critical",
    pollutants: ["PM2.5", "SO₂", "Black carbon"],
    problem: "Traditional brick kilns and small industries burn low-grade fuel, producing dense smoke plumes that travel long distances.",
    causes: ["Old fixed-chimney kiln technology", "Burning tyres, rubber or low-grade coal", "No stack filters or scrubbers"],
    detection: "UAV samples upwind and downwind of the stack and maps the plume shape, giving evidence for inspections.",
    solutions: [
      "Convert kilns to cleaner zig-zag firing technology",
      "Install filters / scrubbers on industrial stacks",
      "Ban burning of tyres, plastic and waste fuels",
      "Use UAV plume surveys for regular compliance checks",
    ],
    impact: "Zig-zag kiln conversion is widely reported to cut fuel use and smoke significantly.",
  },
  {
    id: "crop",
    title: "Crop Residue Burning",
    severity: "critical",
    pollutants: ["PM2.5", "CO", "VOCs"],
    problem: "Seasonal burning of rice and wheat stubble produces regional smoke that drives winter smog episodes.",
    causes: ["Short window between harvest and next sowing", "Lack of residue-management machinery", "Low awareness of alternatives"],
    detection: "PM2.5 rises fast over a wide area when wind comes from farmland. UAV and satellite fire data help confirm where burning happens.",
    solutions: [
      "Provide subsidised happy seeders and residue-management machines",
      "Collect residue for biomass energy, fodder or compost",
      "Forecast-based early warnings before smog season",
      "Farmer awareness campaigns and incentives for no-burn practices",
    ],
    impact: "Reducing burning lowers the regional background that all local sources add on top of.",
  },
  {
    id: "waste",
    title: "Open Waste Burning",
    severity: "medium",
    pollutants: ["PM2.5", "Dioxins", "CO"],
    problem: "Garbage burned in open plots and dumps produces toxic smoke close to homes.",
    causes: ["Irregular waste collection", "Illegal dumping sites", "Burning to reduce waste volume"],
    detection: "Sharp, short PM2.5 spikes at low altitude. The UAV can find smoke sources that are hard to see from the ground.",
    solutions: [
      "Regular door-to-door waste collection",
      "Clear and fence illegal dumping sites",
      "Community reporting with photos and location",
      "Fines for open burning, enforced using UAV evidence",
    ],
    impact: "Removing local burning gives immediate relief to nearby residents.",
  },
  {
    id: "inversion",
    title: "Winter Smog and Temperature Inversion",
    severity: "high",
    pollutants: ["PM2.5", "PM10"],
    problem: "Cold, still winter air traps pollution near the ground, so normal emissions turn into multi-day smog episodes.",
    causes: ["Low wind speed", "Temperature inversion layer", "More heating and burning in winter"],
    detection: "Vertical profiling (20 / 50 / 80 / 120 m) shows pollution concentrated below the inversion layer.",
    solutions: [
      "Use the AI forecast to issue alerts 24 to 48 hours before an episode",
      "Restrict high-emission activities on forecast smog days",
      "Adjust school and office timings during severe episodes",
      "Public guidance on masks and indoor air purification",
    ],
    impact: "Early warning lets people and authorities act before levels peak.",
  },
];

// Technical challenges in the UAV monitoring system itself.
export const systemProblems = [
  {
    id: "drift",
    title: "Sensor Drift and Calibration Error",
    severity: "high",
    pollutants: ["Data quality"],
    problem: "Low-cost optical PM sensors drift over time and can over- or under-read compared to reference monitors.",
    causes: ["Ageing of the laser and photodiode", "Dust build-up in the sensor chamber", "Factory calibration not matched to local aerosol"],
    detection: "Readings slowly diverge from a reference station during co-location checks.",
    solutions: [
      "Co-locate the sensor with a reference monitor before and after missions",
      "Apply a linear correction (slope + offset) from the co-location data",
      "Clean the sensor inlet regularly and log the maintenance",
      "Replace sensors on a fixed schedule",
    ],
    impact: "Calibration is what makes low-cost readings trustworthy enough for decisions.",
  },
  {
    id: "humidity",
    title: "Humidity Inflating PM Readings",
    severity: "high",
    pollutants: ["Data quality"],
    problem: "At high relative humidity, particles absorb water and grow, so optical sensors over-report PM2.5.",
    causes: ["Hygroscopic growth of particles", "Fog or mist conditions"],
    detection: "PM values rise with humidity while reference readings stay the same. It is worst above 80 to 85% humidity.",
    solutions: [
      "Apply a humidity correction factor using the on-board RH sensor",
      "Flag or exclude readings above 85% RH",
      "Consider a small heated / dried sensor inlet",
    ],
    impact: "Prevents false high-pollution alerts on humid mornings.",
  },
  {
    id: "downwash",
    title: "Rotor Downwash Disturbing Samples",
    severity: "medium",
    pollutants: ["Data quality"],
    problem: "Propeller airflow pushes air down and around the drone, so the sensor may not sample undisturbed ambient air.",
    causes: ["Sensor mounted under or between rotors", "Sampling during fast forward flight"],
    detection: "Readings change with throttle or flight speed rather than location.",
    solutions: [
      "Mount the sensor on a boom above or away from the rotors",
      "Use an extended inlet tube to reach undisturbed air",
      "Hover-sample for a fixed time (e.g. 30 s) at each waypoint",
      "Validate against a ground sensor at take-off height",
    ],
    impact: "Gives location-true readings instead of drone-generated noise."
  },
  {
    id: "battery",
    title: "Limited Flight Time and Battery",
    severity: "medium",
    pollutants: ["Operations"],
    problem: "Small UAVs fly roughly 20 to 30 minutes per battery, limiting survey area and continuous monitoring.",
    causes: ["Battery capacity vs payload weight", "Wind and cold weather draining batteries faster"],
    detection: "Missions end before the planned grid is covered.",
    solutions: [
      "Optimise waypoint routes to cover hotspots first",
      "Use battery rotation with charged spares on site",
      "Automatic return-to-home at 25% battery",
      "Keep the sensor payload light",
    ],
    impact: "More useful data per flight and safer operations.",
  },
  {
    id: "telemetry",
    title: "Telemetry Loss and Data Gaps",
    severity: "medium",
    pollutants: ["Connectivity"],
    problem: "Weak radio or mobile signal can drop live data, leaving gaps in the dashboard and the forecasting dataset.",
    causes: ["Distance and obstacles", "Weak mobile network coverage", "Interference"],
    detection: "Missing timestamps or sudden jumps in the live data stream.",
    solutions: [
      "Log every reading to on-board storage (SD card) as a backup",
      "Store-and-forward: sync buffered data when the link returns",
      "Add a timestamp and GPS fix to every record",
      "Show a 'connection lost' alert on the dashboard",
    ],
    impact: "No data is lost even when the live link fails.",
  },
  {
    id: "mldata",
    title: "Noisy Data for AI Forecasting",
    severity: "medium",
    pollutants: ["AI model"],
    problem: "Outliers, missing values and too little history reduce forecast accuracy.",
    causes: ["Sensor spikes and dropouts", "Short data collection period", "Weather inputs not included"],
    detection: "High forecast error (e.g. RMSE / MAE) on validation data.",
    solutions: [
      "Filter outliers and validate value ranges before training",
      "Fill short gaps and drop long ones",
      "Add weather features: temperature, humidity, wind speed and direction",
      "Retrain the model regularly as new mission data arrives",
    ],
    impact: "Cleaner inputs give more reliable early warnings.",
  },
  {
    id: "airspace",
    title: "Airspace Rules and Flight Safety",
    severity: "high",
    pollutants: ["Compliance"],
    problem: "Drone flights are regulated. Restricted zones and height limits can block surveys of some hotspots.",
    causes: ["Restricted zones near airports and sensitive areas", "Permission requirements", "Safety risks over crowds"],
    detection: "Planned routes cross restricted zones or exceed altitude limits.",
    solutions: [
      "Obtain the required civil aviation and local permissions before flights",
      "Geofence restricted zones in mission planning",
      "Keep within legal altitude limits and visual line of sight",
      "Pre-flight checklist and a trained pilot for every mission",
    ],
    impact: "Keeps the project legal, safe and repeatable.",
  },
];

// Sample intervention tracking data.
export const interventions = [
  { site: "Main corridor junction", action: "Anti-idling signs and signal re-timing", owner: "Traffic police", status: "In progress", change: -12 },
  { site: "Construction site, Sector G", action: "Mist cannon and stockpile covers", owner: "Site contractor", status: "Implemented", change: -28 },
  { site: "Kiln cluster (outskirts)", action: "Zig-zag conversion inspection", owner: "Environment agency", status: "Proposed", change: null },
  { site: "Open dump, Sector I", action: "Site clearance and fencing", owner: "Municipal corp.", status: "In progress", change: -9 },
];


