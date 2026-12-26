
import { useEffect, useRef, useState } from "react";
import { Sparkles, Send, X } from "lucide-react";
import { request } from "./api.js";
import "./assistant.css";

// ======================================
// QUICK SUGGESTIONS
// ======================================

const suggestions = [
  "Today's weather",
  "Tomorrow's weather",
  "Weather day after tomorrow",
  "Explain PM2.5",
  "Show UAV status",
  "Summarize pollution alerts",
  "Predict tomorrow's PM2.5",
  "Explain artificial intelligence"
];

// ======================================
// DEFAULT WEATHER LOCATION
// ======================================

const DEFAULT_LOCATION = {
  latitude: 33.5651,
  longitude: 73.0169
};

const DEFAULT_CITY = "Rawalpindi";

// ======================================
// GET LIVE GPS LOCATION
// ======================================

function getLiveGPSLocation() {

  return new Promise((resolve, reject) => {

    if (!navigator.geolocation) {
      reject(new Error("GPS is not supported."));
      return;
    }

    navigator.geolocation.getCurrentPosition(

      (position) => {

        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        });

      },

      (error) => reject(error),

      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }

    );

  });

}

// ======================================
// ATMOS AI ASSISTANT
// ======================================

export default function Assistant() {

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState(null);

  const endRef = useRef(null);
  const pendingRef = useRef(false);

  // ======================================
  // AUTOMATIC CHAT SCROLL
  // ======================================

  useEffect(() => {

    if (open) {

      endRef.current?.scrollIntoView({
        block: "end",
        behavior: "smooth"
      });

    }

  }, [messages, loading, open]);

  // ======================================
  // SEND MESSAGE
  // ======================================

  async function send(value) {

    const question = value.trim();

    if (!question || pendingRef.current) return;

    pendingRef.current = true;

    setLoading(true);
    setError("");
    setInput("");

    setMessages(prev => [
      ...prev,
      {
        role: "user",
        content: question
      }
    ]);

    try {

      // Identify weather questions

      const weatherQuestion =
        /\b(weather|temperature|humidity|temp|rain|rainfall|sunny|cloudy|forecast|wind)\b/i.test(question);

      // Identify project sensor questions

      const sensorQuestion =
        /\b(sensor|sensors|uav|drone|project|pm2\.?5|pm10|aqi|pollution|air quality)\b/i.test(question);

      const isWeatherQuestion =
        weatherQuestion && !sensorQuestion;

      let location = null;
      let usedFallback = false;

      // ======================================
      // GET LOCATION FOR WEATHER
      // ======================================

      if (isWeatherQuestion) {

        try {

          location = await getLiveGPSLocation();

        } catch {

          location = { ...DEFAULT_LOCATION };

          usedFallback = true;

        }

      }

      // ======================================
      // SEND REQUEST TO BACKEND
      // ======================================

      const result = await request("/assistant", {

        method: "POST",

        body: {

          message: question,

          location: location,

          history: messages.slice(-6).map(m => ({
            role: m.role,
            content: m.content
          }))

        },

        signal: AbortSignal.timeout(60000)

      });

      setSource(result.source);

      let answer = result.answer;

      // ======================================
      // DISPLAY WEATHER LOCATION
      // ======================================

      if (result.source === "open-meteo-gps") {

        if (usedFallback) {

          answer +=
            `\n\nLocation: ${DEFAULT_CITY}. ` +
            "Default location used because device GPS is unavailable.";

        } else {

          answer +=
            "\n\nLocation: Your current device location.";

        }

      }

      // ======================================
      // DISPLAY ASSISTANT RESPONSE
      // ======================================

      setMessages(prev => [

        ...prev,

        {
          role: "assistant",
          content: answer,
          source: result.source
        }

      ]);

    } catch (err) {

      setError(
        err.message || "Unable to reach ATMOS AI. Please try again."
      );

      setInput(question);

    } finally {

      pendingRef.current = false;
      setLoading(false);

    }

  }

  // ======================================
  // FLOATING ASSISTANT BUTTON
  // ======================================

  if (!open) {

    return (

      <button
        className="atmos-chat-launch"
        onClick={() => setOpen(true)}
      >

        <Sparkles size={19} />

        AI Assistant

      </button>

    );

  }

  // ======================================
  // MAIN CHAT PANEL
  // ======================================

  return (

    <aside
      className="atmos-chat-panel"
      aria-label="ATMOS AI Assistant"
    >

      {/* ASSISTANT HEADER */}

      <header className="atmos-chat-header">

        <Sparkles size={22} />

        <div>

          <strong>ATMOS AI Assistant</strong>

          <small>
            Powered by Google Gemini AI
            {source === "mock" && " · Simulated data"}
          </small>

        </div>

        <button
          onClick={() => setOpen(false)}
          aria-label="Close AI assistant"
        >

          <X size={20} />

        </button>

      </header>

      {/* CHAT CONVERSATION */}

      <div
        className="atmos-chat-body"
        role="log"
        aria-live="polite"
      >

        {/* WELCOME MESSAGE */}

        <div className="atmos-chat-message assistant">

          {"Hello! I'm ATMOS AI, powered by Google Gemini.\n\n"}

          {"I can help you with:\n"}

          {"• General knowledge and educational questions\n"}

          {"• Science, technology and engineering\n"}

          {"• Weather forecasts and rain probability\n"}

          {"• Air quality, PM2.5 and PM10\n"}

          {"• UAV telemetry and pollution alerts\n"}

          {"• Prototype air pollution predictions\n\n"}

          {"Ask me anything!"}

        </div>

        {/* CHAT HISTORY */}

        {messages.map((m, i) => (

          <div
            className={`atmos-chat-message ${m.role}`}
            key={i}
            style={{ whiteSpace: "pre-wrap" }}
          >

            {m.content}

          </div>

        ))}

        {/* LOADING INDICATOR */}

        {loading && (

          <div className="atmos-chat-message assistant">

            ATMOS AI is analyzing your question…

          </div>

        )}

        {/* ERROR MESSAGE */}

        {error && (

          <p
            className="atmos-chat-error"
            role="alert"
          >

            {error}

          </p>

        )}

        <div ref={endRef} />

      </div>

      {/* QUICK SUGGESTIONS */}

      <div className="atmos-chat-suggestions">

        {suggestions.map(question => (

          <button
            key={question}
            disabled={loading}
            onClick={() => send(question)}
          >

            {question}

          </button>

        ))}

      </div>

      {/* MESSAGE INPUT */}

      <form
        className="atmos-chat-form"
        onSubmit={e => {

          e.preventDefault();

          send(input);

        }}
      >

        <input

          value={input}

          onChange={e => setInput(e.target.value)}

          maxLength={1000}

          placeholder="Ask ATMOS AI anything..."

          aria-label="Question"

        />

        <button

          type="submit"

          disabled={loading || !input.trim()}

          aria-label="Send"

        >

          <Send size={19} />

        </button>

      </form>

    </aside>

  );

}


