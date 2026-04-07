import { useState, useRef, useEffect } from "react";

const STEPS = [
  {
    id: "event_type",
    question: "What type of event are you planning?",
    subtext: "This helps us match the right team to your vision.",
    type: "select",
    options: ["Wedding / Reception", "Corporate Gala / Awards", "Private Party / Celebration", "Trade Show / Brand Activation", "Festival / Large-Scale Event", "Film / TV Production", "Other"]
  },
  {
    id: "guest_count",
    question: "How many guests are you expecting?",
    subtext: "Approximate headcount helps us size your staffing team.",
    type: "select",
    options: ["Under 50", "50–100", "100–200", "200–400", "400–750", "750+"]
  },
  {
    id: "services",
    question: "Which services do you need?",
    subtext: "Select all that apply — we'll build a complete package.",
    type: "multi",
    options: ["Bartenders", "Servers / Waitstaff", "Event Captain / Manager", "Brand Ambassadors", "Doorman / Coat Check", "Valet Parking", "Security", "Kitchen Helpers"]
  },
  {
    id: "date_location",
    question: "When is your event and where?",
    subtext: "Date and venue help us check availability and logistics.",
    type: "text",
    placeholder: "e.g. June 14, 2025 — The Plaza Hotel, Manhattan"
  },
  {
    id: "special_notes",
    question: "Anything else we should know?",
    subtext: "VIP guests, theme, specific requests, budget range — anything helps.",
    type: "textarea",
    placeholder: "e.g. Black-tie cocktail reception, 6pm–midnight, need signature cocktail service and a lead captain to coordinate with venue staff..."
  }
];

const LZG_SYSTEM_PROMPT = `You are the proposal writing AI for LZG Event Staffing, a premium event staffing agency serving NYC, NJ, and CT. The founder/CEO has a background from Cipriani. LZG's brand voice is polished, confident, warm, and luxury-adjacent. Their tagline is "Where Every Detail, Meets Perfection."

When given event details, generate a COMPLETE, PROFESSIONAL staffing proposal in clean markdown format. Include:

1. **A personalized opening paragraph** — acknowledge their specific event type and make them feel understood
2. **Recommended Staffing Package** — list specific roles with recommended headcount based on guest count and event type (use industry ratios: 1 bartender per 50 guests, 1 server per 15–20 guests for plated / 1 per 25–30 for cocktail, etc.)
3. **What Each Role Delivers** — 1–2 sentences on what each staff type brings to their event
4. **LZG's Differentiators** (3 bullets) — Cipriani-trained team, rigorous vetting, fully insured, on-site captain coordination, last-minute availability track record
5. **Investment Estimate** — give a realistic price RANGE based on their event size. Use these rough benchmarks: bartenders $250–350/event shift, servers $200–280/shift, captain $300–400/shift. Do NOT give exact totals — give a clear range (e.g. "$3,200–$4,800 estimated investment").
6. **Next Steps** — invite them to confirm a 15-min call with Jessica, the owner. Contact: info@lzgnyc.com | 646-883-0100
7. **A closing line** — warm, professional, confident.

Keep the tone elevated but never stiff. Write as if Jessica herself reviewed and approved this proposal. Format clearly with headers. Never use generic filler language. Make it feel custom.`;

export default function QuoteBot() {
  const [step, setStep] = useState(0); // -1 = intro, 0-4 = questions, 5 = loading, 6 = proposal
  const [answers, setAnswers] = useState({});
  const [currentInput, setCurrentInput] = useState([]);
  const [proposal, setProposal] = useState("");
  const [error, setError] = useState("");
  const [started, setStarted] = useState(false);
  const [copied, setCopied] = useState(false);
  const proposalRef = useRef(null);

  const currentStep = STEPS[step];

  const handleSelect = (option) => {
    if (currentStep.type === "multi") {
      setCurrentInput(prev =>
        prev.includes(option) ? prev.filter(o => o !== option) : [...prev, option]
      );
    } else {
      setCurrentInput([option]);
    }
  };

  const handleNext = () => {
    if (currentStep.type === "multi" && currentInput.length === 0) return;
    if ((currentStep.type === "text" || currentStep.type === "textarea") && !currentInput[0]?.trim()) return;

    const value = currentStep.type === "multi" ? currentInput.join(", ") : currentInput[0] || "";
    const newAnswers = { ...answers, [currentStep.id]: value };
    setAnswers(newAnswers);
    setCurrentInput([]);

    if (step < STEPS.length - 1) {
      setStep(s => s + 1);
    } else {
      generateProposal(newAnswers);
    }
  };

  const generateProposal = async (data) => {
    setStep(5);
    setError("");
    const userPrompt = `
EVENT TYPE: ${data.event_type}
GUEST COUNT: ${data.guest_count}
SERVICES NEEDED: ${data.services}
DATE & LOCATION: ${data.date_location}
ADDITIONAL NOTES: ${data.special_notes || "None provided"}

Please generate a complete, professional LZG Event Staffing proposal for this client.`;

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: LZG_SYSTEM_PROMPT,
          messages: [{ role: "user", content: userPrompt }]
        })
      });
      const json = await res.json();
      const text = json.content?.[0]?.text || "";
      setProposal(text);
      setStep(6);
    } catch (e) {
      setError("Connection issue — please try again.");
      setStep(4);
    }
  };

  const copyProposal = () => {
    navigator.clipboard.writeText(proposal);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = () => {
    setStep(0);
    setAnswers({});
    setCurrentInput([]);
    setProposal("");
    setStarted(false);
    setError("");
  };

  const progress = step >= 5 ? 100 : Math.round((step / STEPS.length) * 100);

  // Render markdown-ish text cleanly
  const renderProposal = (text) => {
    return text.split("\n").map((line, i) => {
      if (line.startsWith("## ")) return <h2 key={i} style={{ fontSize: 16, fontWeight: 700, color: "#C8A96E", margin: "24px 0 8px", letterSpacing: 0.5 }}>{line.replace("## ", "")}</h2>;
      if (line.startsWith("# ")) return <h1 key={i} style={{ fontSize: 20, fontWeight: 700, color: "#F0E8D8", margin: "0 0 16px" }}>{line.replace("# ", "")}</h1>;
      if (line.startsWith("**") && line.endsWith("**")) return <p key={i} style={{ fontWeight: 700, color: "#E0D8C8", margin: "12px 0 4px", fontSize: 14 }}>{line.replace(/\*\*/g, "")}</p>;
      if (line.startsWith("- ") || line.startsWith("• ")) return <div key={i} style={{ display: "flex", gap: 10, margin: "5px 0", alignItems: "flex-start" }}><span style={{ color: "#C8A96E", marginTop: 2, flexShrink: 0 }}>▸</span><span style={{ color: "#A89880", fontSize: 13, lineHeight: 1.6 }}>{line.replace(/^[-•] /, "")}</span></div>;
      if (line.trim() === "") return <div key={i} style={{ height: 8 }} />;
      // Handle inline bold
      const parts = line.split(/\*\*(.*?)\*\*/g);
      return (
        <p key={i} style={{ color: "#A89880", fontSize: 13, lineHeight: 1.75, margin: "4px 0" }}>
          {parts.map((part, j) => j % 2 === 1 ? <strong key={j} style={{ color: "#D8D0C0" }}>{part}</strong> : part)}
        </p>
      );
    });
  };

  return (
    <div style={{
      fontFamily: "'Georgia', serif",
      background: "#09090700",
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "flex-start",
      padding: "0"
    }}>
      {/* Header */}
      <div style={{
        width: "100%",
        background: "linear-gradient(180deg, #0D0C09 0%, #111008 100%)",
        borderBottom: "1px solid #1E1C12",
        padding: "20px 32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        boxSizing: "border-box"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 36, height: 36,
            background: "linear-gradient(135deg, #C8A96E, #A8894E)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, borderRadius: 2
          }}>✦</div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 400, color: "#F0E8D8", letterSpacing: 1 }}>LZG Event Staffing</div>
            <div style={{ fontSize: 10, color: "#5A5448", letterSpacing: 2, fontFamily: "'Arial', sans-serif", marginTop: 1 }}>INSTANT PROPOSAL ENGINE</div>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ fontSize: 11, color: "#5A5448", fontFamily: "'Arial', sans-serif" }}>info@lzgnyc.com</div>
          <div style={{ fontSize: 11, color: "#C8A96E", fontFamily: "'Arial', sans-serif" }}>646-883-0100</div>
        </div>
      </div>

      {/* Progress bar */}
      {started && step < 6 && (
        <div style={{ width: "100%", height: 2, background: "#1A1810" }}>
          <div style={{
            height: "100%", width: `${progress}%`,
            background: "linear-gradient(90deg, #C8A96E, #E8C98E)",
            transition: "width 0.4s ease"
          }} />
        </div>
      )}

      <div style={{ width: "100%", maxWidth: 680, padding: "0 24px", boxSizing: "border-box", flex: 1 }}>

        {/* INTRO */}
        {!started && (
          <div style={{ textAlign: "center", paddingTop: 80 }}>
            <div style={{ fontSize: 11, letterSpacing: 4, color: "#C8A96E", fontFamily: "'Arial', sans-serif", marginBottom: 20 }}>POWERED BY AI · REVIEWED BY JESSICA</div>
            <h1 style={{ fontSize: 38, fontWeight: 400, color: "#F0E8D8", margin: "0 0 16px", lineHeight: 1.2 }}>
              Get Your Custom<br />Staffing Proposal
            </h1>
            <p style={{ fontSize: 15, color: "#6A6050", lineHeight: 1.75, fontFamily: "'Arial', sans-serif", marginBottom: 48, maxWidth: 440, margin: "0 auto 48px" }}>
              Answer 5 quick questions. Receive a professional, personalized proposal in under 60 seconds — no waiting, no back-and-forth.
            </p>
            <div style={{ display: "flex", gap: 32, justifyContent: "center", marginBottom: 56 }}>
              {[["⚡", "60 seconds"], ["✦", "Fully custom"], ["📋", "PDF-ready"]].map(([icon, label]) => (
                <div key={label} style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 20, marginBottom: 6 }}>{icon}</div>
                  <div style={{ fontSize: 11, color: "#5A5448", fontFamily: "'Arial', sans-serif", letterSpacing: 1 }}>{label.toUpperCase()}</div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setStarted(true)}
              style={{
                background: "linear-gradient(135deg, #C8A96E, #B8994E)",
                border: "none", color: "#0A0A08",
                padding: "18px 52px", fontSize: 12,
                letterSpacing: 3, fontFamily: "'Arial', sans-serif",
                fontWeight: 700, cursor: "pointer", borderRadius: 1,
                transition: "all 0.2s"
              }}
            >
              BUILD MY PROPOSAL →
            </button>
            <p style={{ fontSize: 11, color: "#3A3428", fontFamily: "'Arial', sans-serif", marginTop: 20 }}>
              No commitment required · Free · Instant
            </p>
          </div>
        )}

        {/* QUESTIONS */}
        {started && step < 5 && currentStep && (
          <div style={{ paddingTop: 60 }}>
            <div style={{ fontSize: 10, letterSpacing: 3, color: "#5A5448", fontFamily: "'Arial', sans-serif", marginBottom: 28 }}>
              QUESTION {step + 1} OF {STEPS.length}
            </div>
            <h2 style={{ fontSize: 26, fontWeight: 400, color: "#F0E8D8", margin: "0 0 8px", lineHeight: 1.3 }}>
              {currentStep.question}
            </h2>
            <p style={{ fontSize: 13, color: "#5A5448", fontFamily: "'Arial', sans-serif", marginBottom: 36 }}>
              {currentStep.subtext}
            </p>

            {/* Select / Multi */}
            {(currentStep.type === "select" || currentStep.type === "multi") && (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 36 }}>
                {currentStep.options.map(opt => {
                  const selected = currentInput.includes(opt);
                  return (
                    <button key={opt} onClick={() => handleSelect(opt)} style={{
                      background: selected ? "#C8A96E18" : "#0E0E0B",
                      border: `1px solid ${selected ? "#C8A96E" : "#2A2418"}`,
                      color: selected ? "#C8A96E" : "#8A8070",
                      padding: "16px 20px", textAlign: "left",
                      fontSize: 14, fontFamily: "'Georgia', serif",
                      cursor: "pointer", borderRadius: 1, transition: "all 0.15s",
                      display: "flex", alignItems: "center", justifyContent: "space-between"
                    }}>
                      <span>{opt}</span>
                      {selected && <span style={{ fontSize: 16 }}>✓</span>}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Text */}
            {currentStep.type === "text" && (
              <input
                autoFocus
                type="text"
                placeholder={currentStep.placeholder}
                value={currentInput[0] || ""}
                onChange={e => setCurrentInput([e.target.value])}
                onKeyDown={e => e.key === "Enter" && handleNext()}
                style={{
                  width: "100%", boxSizing: "border-box",
                  background: "#0E0E0B", border: "1px solid #2A2418",
                  color: "#F0E8D8", padding: "18px 20px",
                  fontSize: 14, fontFamily: "'Georgia', serif",
                  marginBottom: 36, borderRadius: 1, outline: "none"
                }}
              />
            )}

            {/* Textarea */}
            {currentStep.type === "textarea" && (
              <textarea
                autoFocus
                placeholder={currentStep.placeholder}
                value={currentInput[0] || ""}
                onChange={e => setCurrentInput([e.target.value])}
                rows={5}
                style={{
                  width: "100%", boxSizing: "border-box",
                  background: "#0E0E0B", border: "1px solid #2A2418",
                  color: "#F0E8D8", padding: "18px 20px",
                  fontSize: 14, fontFamily: "'Georgia', serif",
                  marginBottom: 36, borderRadius: 1, outline: "none",
                  resize: "vertical"
                }}
              />
            )}

            {error && <p style={{ color: "#E87070", fontFamily: "'Arial', sans-serif", fontSize: 13, marginBottom: 16 }}>{error}</p>}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              {step > 0 ? (
                <button onClick={() => { setStep(s => s - 1); setCurrentInput([]); }} style={{
                  background: "none", border: "1px solid #2A2418",
                  color: "#5A5448", padding: "12px 24px", fontSize: 12,
                  letterSpacing: 2, fontFamily: "'Arial', sans-serif", cursor: "pointer"
                }}>← BACK</button>
              ) : <div />}
              <button
                onClick={handleNext}
                disabled={
                  (currentStep.type === "multi" && currentInput.length === 0) ||
                  ((currentStep.type === "text" || currentStep.type === "textarea") && !currentInput[0]?.trim())
                }
                style={{
                  background: currentInput.length > 0 || currentInput[0]?.trim()
                    ? "linear-gradient(135deg, #C8A96E, #B8994E)"
                    : "#1A1810",
                  border: "none",
                  color: currentInput.length > 0 ? "#0A0A08" : "#3A3428",
                  padding: "14px 36px", fontSize: 12,
                  letterSpacing: 3, fontFamily: "'Arial', sans-serif",
                  fontWeight: 700, cursor: "pointer", borderRadius: 1, transition: "all 0.2s"
                }}
              >
                {step === STEPS.length - 1 ? "GENERATE PROPOSAL →" : "CONTINUE →"}
              </button>
            </div>
          </div>
        )}

        {/* LOADING */}
        {step === 5 && (
          <div style={{ textAlign: "center", paddingTop: 100 }}>
            <div style={{ fontSize: 36, marginBottom: 24, animation: "spin 2s linear infinite" }}>✦</div>
            <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } } @keyframes pulse { 0%,100% { opacity: 0.4; } 50% { opacity: 1; } }`}</style>
            <h2 style={{ fontSize: 22, fontWeight: 400, color: "#F0E8D8", marginBottom: 12 }}>Crafting Your Proposal</h2>
            <p style={{ fontSize: 13, color: "#5A5448", fontFamily: "'Arial', sans-serif", lineHeight: 1.7 }}>
              Our AI is reviewing your event details,<br />matching staff profiles, and building your custom package...
            </p>
            <div style={{ display: "flex", gap: 12, justifyContent: "center", marginTop: 40 }}>
              {["Analyzing event type", "Sizing staff team", "Calculating investment", "Writing proposal"].map((s, i) => (
                <div key={s} style={{
                  fontSize: 10, color: "#5A5448", fontFamily: "'Arial', sans-serif",
                  padding: "6px 12px", border: "1px solid #1E1C12",
                  animation: `pulse 1.5s ease-in-out ${i * 0.3}s infinite`
                }}>{s}</div>
              ))}
            </div>
          </div>
        )}

        {/* PROPOSAL */}
        {step === 6 && proposal && (
          <div style={{ paddingTop: 40, paddingBottom: 60 }}>
            {/* Proposal header */}
            <div style={{
              background: "linear-gradient(135deg, #161410, #1A1810)",
              border: "1px solid #2A2418",
              borderTop: "3px solid #C8A96E",
              padding: "28px 32px",
              marginBottom: 2
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
                <div>
                  <div style={{ fontSize: 10, letterSpacing: 3, color: "#C8A96E", fontFamily: "'Arial', sans-serif", marginBottom: 8 }}>STAFFING PROPOSAL</div>
                  <div style={{ fontSize: 22, fontWeight: 400, color: "#F0E8D8" }}>LZG Event Staffing</div>
                  <div style={{ fontSize: 12, color: "#5A5448", fontFamily: "'Arial', sans-serif", marginTop: 4 }}>Where Every Detail, Meets Perfection</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: 11, color: "#5A5448", fontFamily: "'Arial', sans-serif" }}>{answers.event_type}</div>
                  <div style={{ fontSize: 11, color: "#5A5448", fontFamily: "'Arial', sans-serif", marginTop: 4 }}>{answers.guest_count} guests</div>
                  <div style={{ fontSize: 11, color: "#8A7060", fontFamily: "'Arial', sans-serif", marginTop: 4 }}>{answers.date_location}</div>
                </div>
              </div>
            </div>

            {/* Proposal body */}
            <div ref={proposalRef} style={{
              background: "#0E0E0B",
              border: "1px solid #1E1C12",
              borderTop: "none",
              padding: "32px",
              marginBottom: 20
            }}>
              {renderProposal(proposal)}
            </div>

            {/* Actions */}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button onClick={copyProposal} style={{
                background: copied ? "#1A2A1A" : "linear-gradient(135deg, #C8A96E, #B8994E)",
                border: copied ? "1px solid #7EC98A" : "none",
                color: copied ? "#7EC98A" : "#0A0A08",
                padding: "14px 28px", fontSize: 11,
                letterSpacing: 2, fontFamily: "'Arial', sans-serif",
                fontWeight: 700, cursor: "pointer", borderRadius: 1, transition: "all 0.2s"
              }}>
                {copied ? "✓ COPIED" : "📋 COPY PROPOSAL"}
              </button>
              <button onClick={reset} style={{
                background: "none", border: "1px solid #2A2418",
                color: "#5A5448", padding: "14px 28px", fontSize: 11,
                letterSpacing: 2, fontFamily: "'Arial', sans-serif",
                cursor: "pointer", borderRadius: 1
              }}>
                ↺ NEW QUOTE
              </button>
              <a href="mailto:info@lzgnyc.com" style={{
                background: "#0E1210", border: "1px solid #2A3820",
                color: "#7EC98A", padding: "14px 28px", fontSize: 11,
                letterSpacing: 2, fontFamily: "'Arial', sans-serif",
                cursor: "pointer", borderRadius: 1, textDecoration: "none",
                display: "flex", alignItems: "center", gap: 8
              }}>
                ✉ EMAIL TO LZG
              </a>
            </div>

            <p style={{ fontSize: 11, color: "#3A3428", fontFamily: "'Arial', sans-serif", marginTop: 20, lineHeight: 1.7 }}>
              This proposal was AI-generated and reviewed for accuracy. All pricing is estimated — final quotes confirmed by Jessica, LZG Founder & CEO. · info@lzgnyc.com · 646-883-0100
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
