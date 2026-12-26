import { useState } from "react";
import { Pill, Loader2, ShieldCheck, AlertTriangle } from "lucide-react";
import { API_BASE } from "@/lib/api";

type ResultState = null | "safe" | "danger" | "error";

const DDICheckerPanel = () => {
  const [drug1, setDrug1] = useState("");
  const [drug2, setDrug2] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResultState>(null);
  const [resultText, setResultText] = useState("");

  const handleCheck = async () => {
    if (!drug1.trim() || !drug2.trim()) return;
    setLoading(true);
    setResult(null);
    setResultText("");

    try {
      const res = await fetch(
        `${API_BASE}/check-interaction?drug1=${encodeURIComponent(drug1.trim())}&drug2=${encodeURIComponent(drug2.trim())}`
      );
      if (!res.ok) throw new Error("Request failed");
      const data = await res.json();

      const risk = (data.risk || data.status || "").toLowerCase();
      if (risk === "safe" || risk === "no interaction") {
        setResult("safe");
        setResultText(data.message || "No known interaction found.");
      } else if (risk === "danger" || risk === "interaction found") {
        setResult("danger");
        setResultText(data.message || "Potential interaction detected!");
      } else {
        setResult(risk.includes("safe") ? "safe" : "danger");
        setResultText(data.message || data.result || JSON.stringify(data));
      }
    } catch {
      setResult("error");
      setResultText("Could not check interaction. Please verify the drug names and try again.");
    } finally {
      setLoading(false);
    }
  };

  const panelClass =
    result === "safe"
      ? "result-safe"
      : result === "danger"
      ? "result-danger"
      : "";

  return (
    <div className="w-full max-w-2xl mx-auto animate-slide-up">
      <div
        className={`glass-panel-glow animate-float p-8 transition-all duration-700 border ${panelClass}`}
      >
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <Pill className="text-primary" size={28} />
            <h1 className="text-2xl font-bold text-foreground">Drug Interaction Checker</h1>
          </div>
          <p className="text-sm text-muted-foreground">Check whether two drugs interact.</p>
        </div>

        {/* Inputs */}
        <div className="space-y-4 mb-6">
          <input
            type="text"
            value={drug1}
            onChange={(e) => setDrug1(e.target.value)}
            placeholder="Drug 1 (e.g., Aspirin)"
            className="glass-input w-full text-base"
          />
          <input
            type="text"
            value={drug2}
            onChange={(e) => setDrug2(e.target.value)}
            placeholder="Drug 2 (e.g., Warfarin)"
            className="glass-input w-full text-base"
            onKeyDown={(e) => e.key === "Enter" && handleCheck()}
          />
        </div>

        {/* Button */}
        <button
          onClick={handleCheck}
          disabled={loading || !drug1.trim() || !drug2.trim()}
          className="glass-btn w-full text-base font-semibold py-4 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Checking…
            </>
          ) : (
            "Check Interaction"
          )}
        </button>

        {/* Result */}
        {result && result !== "error" && (
          <div className="mt-8 text-center animate-slide-up">
            {result === "safe" ? (
              <>
                <ShieldCheck size={56} className="mx-auto mb-3 text-safe" />
                <h2 className="text-3xl font-bold text-safe mb-2">SAFE</h2>
              </>
            ) : (
              <>
                <AlertTriangle size={56} className="mx-auto mb-3 text-danger" />
                <h2 className="text-3xl font-bold text-danger mb-2">DANGER</h2>
              </>
            )}
            <p className="text-sm text-muted-foreground">{resultText}</p>
          </div>
        )}

        {result === "error" && (
          <div className="mt-8 text-center animate-slide-up">
            <p className="text-sm text-destructive">{resultText}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default DDICheckerPanel;
