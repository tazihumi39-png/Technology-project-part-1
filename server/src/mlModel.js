// PM2.5 forecasting model
// Algorithm: Random Forest regression (40 decision trees, final answer = average of all trees)
// Trained when the server starts, written without any ML library.
// Data: 30 days of hourly readings (mock data for now, real UAV data next semester)
// Output: PM2.5 for the next hour, compared with a simple baseline

const DAYS = 30;
const MODEL_VERSION = "RF-1.0";
const LOCATION = "Campus survey route (Main Gate, Parking Area, Mall Road, IT Department)";

// model settings
const TREES = 40;          // number of trees in the forest
const MAX_DEPTH = 8;       // how deep each tree can grow
const MIN_LEAF = 5;        // smallest number of rows in one leaf
const FEATURES_PER_SPLIT = 3; // each split looks at 3 random inputs

// model inputs (same order as in featuresOf)
const FEATURES = ["PM2.5 1 hour ago", "PM2.5 24 hours ago", "Time of day", "Day of week", "Temperature", "Humidity"];

// seeded random so we get the same result every run
function makeRandom(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = makeRandom(42);
const noise = (size) => (random() - 0.5) * 2 * size;

// Weather for any hour of the day
const temperatureAt = (hour) => 24 + 6 * Math.sin(((hour - 9) / 24) * 2 * Math.PI);
const humidityAt = (hour) => 60 - 12 * Math.sin(((hour - 9) / 24) * 2 * Math.PI);

// Step 1: make the dataset, one row per hour
// last row = current hour so forecast times match the real time
function buildDataset(startHour) {
  const rows = [];
  let pm25 = 40;
  for (let t = 0; t < DAYS * 24; t++) {
    const hour = (startHour + t) % 24;
    const temperature = temperatureAt(hour) + noise(1.5);
    const humidity = humidityAt(hour) + noise(4);
    const traffic = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 21) ? 18 : 0;
    const target = 30 + traffic - 0.8 * (temperature - 24) + 0.3 * (humidity - 60) + 12 * Math.sin((t / 24 / 7) * 2 * Math.PI);
    pm25 = Math.max(5, 0.6 * pm25 + 0.4 * target + noise(4));
    rows.push({ t, hour, temperature, humidity, pm25 });
  }
  return rows;
}

// gives the 6 input values for row i
function featuresOf(rows, i, hour, temperature, humidity) {
  const dayOfWeek = Math.floor(i / 24) % 7;
  return [rows[i - 1].pm25, rows[i - 24].pm25, hour, dayOfWeek, temperature, humidity];
}

const average = (list) => list.reduce((s, v) => s + v, 0) / list.length;

// sum of squared differences from the mean
function spreadOf(values) {
  const avg = average(values);
  return values.reduce((s, v) => s + (v - avg) ** 2, 0);
}

// picks some random inputs for each split
function randomFeatures(count, total) {
  const all = Array.from({ length: total }, (_, i) => i);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all.slice(0, count);
}

// Step 2a: build one decision tree
// importance keeps track of how useful each input was
function growTree(X, y, depth, importance) {
  const leaf = { value: average(y) };
  if (depth >= MAX_DEPTH || y.length < MIN_LEAF * 2) return leaf;

  const parentSpread = spreadOf(y);
  let best = null;

  for (const f of randomFeatures(FEATURES_PER_SPLIT, X[0].length)) {
    // try 10 split values for this input
    const values = X.map((row) => row[f]).sort((a, b) => a - b);
    for (let q = 1; q < 10; q++) {
      const cut = values[Math.floor((values.length * q) / 10)];
      const left = [];
      const right = [];
      X.forEach((row, r) => (row[f] <= cut ? left : right).push(y[r]));
      if (left.length < MIN_LEAF || right.length < MIN_LEAF) continue;
      const gain = parentSpread - spreadOf(left) - spreadOf(right);
      if (!best || gain > best.gain) best = { f, cut, gain };
    }
  }
  if (!best || best.gain <= 0) return leaf;

  importance[best.f] += best.gain;
  const leftX = [], leftY = [], rightX = [], rightY = [];
  X.forEach((row, r) => {
    if (row[best.f] <= best.cut) { leftX.push(row); leftY.push(y[r]); }
    else { rightX.push(row); rightY.push(y[r]); }
  });
  return {
    feature: best.f,
    cut: best.cut,
    left: growTree(leftX, leftY, depth + 1, importance),
    right: growTree(rightX, rightY, depth + 1, importance),
  };
}

function predictTree(node, x) {
  while (node.value === undefined) node = x[node.feature] <= node.cut ? node.left : node.right;
  return node.value;
}

// Step 2b: train all trees, each tree gets a random sample of rows (bootstrap)
function train(X, y) {
  const importance = new Array(X[0].length).fill(0);
  const trees = [];
  for (let t = 0; t < TREES; t++) {
    const sampleX = [];
    const sampleY = [];
    for (let k = 0; k < X.length; k++) {
      const r = Math.floor(random() * X.length);
      sampleX.push(X[r]);
      sampleY.push(y[r]);
    }
    trees.push(growTree(sampleX, sampleY, 0, importance));
  }
  return { trees, importance };
}

// average of all trees
const predictRow = (forest, x) => average(forest.trees.map((tree) => predictTree(tree, x)));

// Step 3: check error on test data
function scoresOf(preds, y) {
  const mean = average(y);
  let abs = 0, sq = 0, total = 0;
  preds.forEach((p, i) => {
    abs += Math.abs(p - y[i]);
    sq += (p - y[i]) ** 2;
    total += (y[i] - mean) ** 2;
  });
  return { r2: 1 - sq / total, mae: abs / y.length, rmse: Math.sqrt(sq / y.length) };
}

const label = (hour) => `${String(hour % 24).padStart(2, "0")}:00`;
const round1 = (n) => Math.round(n * 10) / 10;
const timeText = (date) => date.toLocaleString("en-GB", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

function runModel() {
  const now = new Date();
  const currentHour = now.getHours();
  const startHour = (((currentHour - (DAYS * 24 - 1)) % 24) + 24) % 24;
  const rows = buildDataset(startHour);

  const X = [];
  const y = [];
  for (let i = 24; i < rows.length; i++) {
    X.push(featuresOf(rows, i, rows[i].hour, rows[i].temperature, rows[i].humidity));
    y.push(rows[i].pm25);
  }

  // 80% for training, last 20% for testing
  const split = Math.floor(X.length * 0.8);
  const forest = train(X.slice(0, split), y.slice(0, split));
  const testX = X.slice(split);
  const testY = y.slice(split);
  const scores = scoresOf(testX.map((x) => predictRow(forest, x)), testY);

  // baseline = next hour is same as current hour
  const baseline = scoresOf(testX.map((x) => x[0]), testY);
  const improvement = ((baseline.rmse - scores.rmse) / baseline.rmse) * 100;

  // importance in percent
  const totalImportance = forest.importance.reduce((s, v) => s + v, 0) || 1;
  const importance = FEATURES
    .map((name, i) => ({ name, percent: Math.round((forest.importance[i] / totalImportance) * 100) }))
    .sort((a, b) => b.percent - a.percent);

  // last 6 hours, measured vs predicted
  const hourly = [];
  for (let i = rows.length - 6; i < rows.length; i++) {
    const p = predictRow(forest, featuresOf(rows, i, rows[i].hour, rows[i].temperature, rows[i].humidity));
    hourly.push({ label: label(rows[i].hour), actual: Math.round(rows[i].pm25), predicted: Math.round(p), range: null });
  }

  // next 5 days hour by hour
  const future = rows.map((r) => ({ ...r }));
  const ahead = [];
  for (let step = 1; step <= 120; step++) {
    const i = future.length;
    const hour = (rows[rows.length - 1].hour + step) % 24;
    const temperature = temperatureAt(hour);
    const humidity = humidityAt(hour);
    const p = Math.max(5, predictRow(forest, featuresOf(future, i, hour, temperature, humidity)));
    future.push({ hour, temperature, humidity, pm25: p });
    ahead.push({ hour, pm25: p, temperature });
  }

  ahead.slice(0, 24).forEach((a, k) => {
    const spread = scores.rmse * (1 + k / 12);
    hourly.push({ label: label(a.hour), actual: null, predicted: Math.round(a.pm25), range: [Math.round(a.pm25 - spread), Math.round(a.pm25 + spread)] });
  });

  const dayNames = ["Today", "Tomorrow", "Day 3", "Day 4", "Day 5"];
  const daily = dayNames.map((day, d) => {
    const part = ahead.slice(d * 24, d * 24 + 24);
    const avg = part.reduce((s, a) => s + a.pm25, 0) / part.length;
    const temp = Math.max(...part.map((a) => a.temperature));
    return { day, pm25: Math.round(avg), temp: Math.round(temp), icon: avg > 45 ? "wind" : "sun" };
  });

  // one hour ahead forecast
  const target = new Date(now);
  target.setHours(currentHour + 1, 0, 0, 0);
  const nextHour = {
    pm25: round1(ahead[0].pm25),
    generatedAt: timeText(now),
    targetTime: timeText(target),
    location: LOCATION,
    status: "Available",
  };

  return {
    model: {
      algorithm: "Random Forest regression",
      version: MODEL_VERSION,
      trees: TREES,
      status: "Trained",
      r2: Math.round(scores.r2 * 100) / 100,
      mae: round1(scores.mae),
      rmse: round1(scores.rmse),
      features: FEATURES,
      importance,
      trainingSamples: split,
      testSamples: X.length - split,
      lastTrained: timeText(now),
    },
    baseline: {
      name: "Persistence (next hour = current hour)",
      mae: round1(baseline.mae),
      rmse: round1(baseline.rmse),
      improvement: round1(improvement),
    },
    nextHour,
    hourly,
    daily,
  };
}

// train when server starts
const result = runModel();
console.log(`ML model trained: ${result.model.algorithm} ${result.model.version}, R2 = ${result.model.r2}, MAE = ${result.model.mae}, baseline MAE = ${result.baseline.mae}`);

export function getPrediction() {
  return result;
}