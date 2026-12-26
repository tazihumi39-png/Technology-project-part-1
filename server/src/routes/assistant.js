
import { Router } from "express";
import data, { dataSource } from "../dataService.js";
import { requireLogin } from "../authMiddleware.js";
import { getPrediction } from "../mlModel.js";
import { GoogleGenAI } from "@google/genai";

const router = Router();

async function askGemini(message) {

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
  });

  const response = await ai.models.generateContent({

model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",

    contents: message,

    config: {
      systemInstruction: `
        You are ATMOS AI, an intelligent assistant
        for a UAV air pollution monitoring system.

        Answer general and project-related questions.
        Explain concepts clearly and accurately.
        Never invent live weather or sensor readings.
        You cannot control the UAV.
      `
    }

  });

  return response.text || "Unable to generate an answer.";
}

// ======================================
// FORMAT VALUES
// ======================================

function format(value, unit = "") {
  return Number.isFinite(value)
    ? `${value}${unit ? " " + unit : ""}`
    : "Not available";
}

// ======================================
// WEATHER DESCRIPTIONS
// ======================================

function weatherDescription(code) {
  const descriptions = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Freezing fog",
    51: "Light drizzle",
    53: "Drizzle",
    55: "Heavy drizzle",
    61: "Light rain",
    63: "Rain",
    65: "Heavy rain",
    71: "Light snow",
    73: "Snow",
    75: "Heavy snow",
    80: "Rain showers",
    81: "Rain showers",
    82: "Heavy rain showers",
    95: "Thunderstorm",
    96: "Thunderstorm with hail",
    99: "Thunderstorm with hail"
  };

  return descriptions[code] ?? "Unknown conditions";
}

// ======================================
// LIVE WEATHER FROM OPEN-METEO
// ======================================

async function getLiveWeather(location, question) {

  const latitude = Number(location?.latitude);
  const longitude = Number(location?.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180
  ) {
    throw new Error("Invalid GPS coordinates");
  }

  const params = new URLSearchParams({

    latitude: String(latitude),
    longitude: String(longitude),

    timezone: "auto",

    // Today + tomorrow + day after tomorrow
    forecast_days: "3",

    current:
      "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m",

    daily:
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"

  });

  const response = await fetch(
    `https://api.open-meteo.com/v1/forecast?${params}`,
    { signal: AbortSignal.timeout(10000) }
  );

  if (!response.ok) {
    throw new Error("Weather API unavailable");
  }

  const weather = await response.json();

  const current = weather.current;
  const daily = weather.daily;

  if (
    !current ||
    !daily?.time?.[0] ||
    !daily?.time?.[1] ||
    !daily?.time?.[2]
  ) {
    throw new Error("Incomplete weather data");
  }

  // ======================================
  // TODAY
  // ======================================

  const today =

    "TODAY'S WEATHER\n\n" +

    `Date: ${daily.time[0]}\n` +

    `Temperature: ${format(current.temperature_2m, "°C")}\n` +

    `Feels like: ${format(current.apparent_temperature, "°C")}\n` +

    `Humidity: ${format(current.relative_humidity_2m, "%")}\n` +

    `Wind speed: ${format(current.wind_speed_10m, "km/h")}\n` +

    `Conditions: ${weatherDescription(current.weather_code)}\n` +

    `Maximum: ${format(daily.temperature_2m_max[0], "°C")}\n` +

    `Minimum: ${format(daily.temperature_2m_min[0], "°C")}\n` +

    `Rain probability: ${format(daily.precipitation_probability_max[0], "%")}`;

  // ======================================
  // TOMORROW
  // ======================================

  const tomorrow =

    "TOMORROW'S WEATHER\n\n" +

    `Date: ${daily.time[1]}\n` +

    `Conditions: ${weatherDescription(daily.weather_code[1])}\n` +

    `Maximum: ${format(daily.temperature_2m_max[1], "°C")}\n` +

    `Minimum: ${format(daily.temperature_2m_min[1], "°C")}\n` +

    `Rain probability: ${format(daily.precipitation_probability_max[1], "%")}`;

  // ======================================
  // DAY AFTER TOMORROW
  // ======================================

  const dayAfterTomorrow =

    "DAY AFTER TOMORROW'S WEATHER\n\n" +

    `Date: ${daily.time[2]}\n` +

    `Conditions: ${weatherDescription(daily.weather_code[2])}\n` +

    `Maximum: ${format(daily.temperature_2m_max[2], "°C")}\n` +

    `Minimum: ${format(daily.temperature_2m_min[2], "°C")}\n` +

    `Rain probability: ${format(daily.precipitation_probability_max[2], "%")}`;

  // ======================================
  // UNDERSTAND WEATHER QUESTIONS
  // ======================================

  const asksDayAfterTomorrow =
    /\bday after tomorrow\b/.test(question);
const asksTomorrow =
  /\btomorrow\b|next day/.test(question) &&
  !asksDayAfterTomorrow;

const asksTomorrowAndDayAfter =
  /\btomorrow\b/.test(question) && asksDayAfterTomorrow;

  const asksTodayAndTomorrow =
    /today and tomorrow|today.*tomorrow/.test(question);

  const asksBoth =
    /compare|both days/.test(question);

  const asksForecast =
    /forecast|predict|prediction|next few days|next three days|3 days/.test(question);

  let answer;

  if (asksTomorrowAndDayAfter || asksBoth) {

    answer = tomorrow + "\n\n" + dayAfterTomorrow;

  } else if (asksTodayAndTomorrow) {

    answer = today + "\n\n" + tomorrow;

  } else if (asksForecast) {

    answer =
      today + "\n\n" +
      tomorrow + "\n\n" +
      dayAfterTomorrow;

  } else if (asksDayAfterTomorrow) {

    answer = dayAfterTomorrow;

  } else if (asksTomorrow) {

    answer = tomorrow;

  } else {

    answer = today;

  }

  return (

    answer +

    "\n\nSource: Open-Meteo (https://open-meteo.com/)." +

    "\nWeather is model-based forecast data, not direct UAV sensor measurements."

  );
}

// ======================================
// ATMOS ASSISTANT API
// ======================================

router.post("/", requireLogin, async (req, res) => {

  const { message, location } = req.body ?? {};

  if (
    typeof message !== "string" ||
    !message.trim() ||
    message.length > 1000
  ) {
    return res.status(400).json({
      success: false,
      error: "Please enter a valid question."
    });
  }

  try {

    const question = message.toLowerCase().trim();

    // ==================================
    // READ-ONLY UAV SAFETY
    // ==================================

    const controlQuestion =
      /\b(launch the drone|take off now|land the drone|fly the drone|control the drone|return to home now|execute flight command)\b/.test(question);

    if (controlQuestion) {

      return res.json({
        success: true,
        data: {
          answer:
            "I am a read-only assistant. I can display UAV telemetry, but cannot control the drone or make flight decisions.",
          source: dataSource
        }
      });

    }

    // ==================================
    // WEATHER QUESTIONS
    // ==================================

    const weatherQuestion =
      /\b(weather|temperature|humidity|temp|rain|rainfall|sunny|cloudy|forecast|wind)\b/.test(question);

    const sensorQuestion =
      /\b(sensor|sensors|uav|drone|project|pm2\.?5|pm10)\b/.test(question);

    if (weatherQuestion && !sensorQuestion) {

      const latitude = Number(location?.latitude);
      const longitude = Number(location?.longitude);

      if (
        location?.latitude == null ||
        location?.longitude == null ||
        !Number.isFinite(latitude) ||
        !Number.isFinite(longitude) ||
        Math.abs(latitude) > 90 ||
        Math.abs(longitude) > 180
      ) {

        return res.status(400).json({
          success: false,
          error: "Please allow browser GPS location access for weather."
        });

      }

      try {

        const answer = await getLiveWeather(
          location,
          question
        );

        return res.json({
          success: true,
          data: {
            answer,
            source: "open-meteo-gps"
          }
        });

      } catch (error) {

        console.error("Weather error:", error.message);

        return res.status(503).json({
          success: false,
          error: "Live weather service unavailable. Check your internet connection."
        });

      }

    }

    // ==================================
    // EXISTING PROJECT DATA
    // ==================================

    const all = await data.getAllData();

    const latest = all.latest ?? {};
    const uav = all.telemetry ?? {};

    const sourceNote = dataSource === "mock"
      ? "Source: Simulated project data — not live measurements."
      : `Source: ${dataSource} provider.`;

    let answer;

    // ==================================
    // POLLUTION FORECAST
    // ==================================

    if (/forecast|predict|prediction|tomorrow/.test(question)) {

      const prediction = getPrediction();

      if (/\btomorrow\b/.test(question)) {

        const nextDay = prediction?.daily?.find(
          day => day.day === "Tomorrow"
        );

        answer =
          `Prototype PM2.5 average: ${format(nextDay?.pm25, "µg/m³")}.\n` +
          "This is a simulated forecast, not a validated live prediction.";

      } else {

        answer =
          `Prototype PM2.5 forecast: ${format(prediction?.nextHour?.pm25, "µg/m³")}.\n` +
          "Based on the existing project prediction model.";

      }

    }

    // ==================================
    // ALERTS
    // ==================================

    else if (/alert|warning|attention|notification/.test(question)) {

      const alerts = Array.isArray(all.alerts)
        ? all.alerts.filter(a => !a.resolved)
        : [];

      answer = alerts.length

        ? alerts.slice(0, 5).map(a =>
            `• ${a.title ?? "Alert"}: ${a.text ?? ""}`
          ).join("\n")

        : "No unresolved project alerts are available.";

    }

    // ==================================
    // POLLUTION HOTSPOTS
    // ==================================

    else if (/hotspot|highest|maximum|most polluted|worst|location/.test(question)) {

      const points = Array.isArray(all.map?.points)
        ? all.map.points.filter(p => Number.isFinite(p.pm25))
        : [];

      const highest = points.slice().sort(
        (a, b) => b.pm25 - a.pm25
      )[0];

      answer = highest
        ? `Highest PM2.5: ${highest.name ?? "Unknown location"} — ${format(highest.pm25, "µg/m³")}.`
        : "No valid survey map readings are available.";

    }

    // ==================================
    // UAV TELEMETRY
    // ==================================

    else if (/uav|drone|battery|altitude|telemetry|signal|speed/.test(question)) {

      answer =

        "Available UAV telemetry:\n" +

        `• Battery: ${format(uav.battery, "%")}\n` +

        `• Altitude: ${format(uav.altitude, "m")}\n` +

        `• Speed: ${format(uav.speed, "m/s")}\n` +

        `• Signal: ${format(uav.signal, "%")}`;

    }

    // ==================================
    // PM2.5
    // ==================================

    else if (/pm\s*2\.?5/.test(question)) {

      answer =
        `PM2.5 concentration: ${format(latest.pm25, "µg/m³")}.\n` +
        "PM2.5 refers to fine airborne particles of 2.5 micrometers or smaller. This value is not itself an AQI score.";

    }

    // ==================================
    // PM10
    // ==================================

    else if (/pm\s*10/.test(question)) {

      answer =
        `PM10 concentration: ${format(latest.pm10, "µg/m³")}.`;

    }

    // ==================================
    // AIR QUALITY SUMMARY
    // ==================================

    else if (/air quality|pollution|sensor|reading|summary|summarize|status|environment/.test(question)) {

      answer =

        "Latest available air quality readings:\n" +

        `• PM2.5: ${format(latest.pm25, "µg/m³")}\n` +

        `• PM10: ${format(latest.pm10, "µg/m³")}\n` +

        `• Temperature: ${format(latest.temperature, "°C")}\n` +

        `• Humidity: ${format(latest.humidity, "%")}`;

    }

    // ==================================
    // GREETING
    // ==================================

    else if (/^(hi|hello|hey)[!?. ]*$/.test(question)) {

      answer =
        "Hello! I'm ATMOS AI. I can help with air quality, UAV telemetry, weather forecasts and environmental monitoring.";

    }

    // ==================================
    // OTHER QUESTIONS
    // ==================================

    else {

  try {

    const aiAnswer = await askGemini(message);

    return res.json({
      success: true,
      data: {
        answer: aiAnswer + "\n\nSource: Google Gemini AI.",
        source: "gemini"
      }
    });

  } catch (error) {

    console.error("Gemini error:", error.message);

    return res.status(503).json({
      success: false,
      error: "Gemini AI is unavailable. Please check the API key and internet connection."
    });

  }

}

    return res.json({
      success: true,
      data: {
        answer: answer + "\n\n" + sourceNote,
        source: dataSource
      }
    });

  } catch (error) {

    console.error("Local assistant error:", error);

    return res.status(500).json({
      success: false,
      error: "Project data is temporarily unavailable."
    });

  }

});

export default router;
