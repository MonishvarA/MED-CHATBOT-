import { useState, useRef, useCallback } from "react";
import { Loader2, Upload, AlertTriangle, Bone } from "lucide-react";
import { API_BASE } from "@/lib/api";

interface Detection {
  class: string;
  confidence: number;
}

interface XrayResult {
  status: string;
  annotated_image_b64: string;
  detections: Detection[];
  report: string;
}

const CLASS_COLORS: Record<string, string> = {
  fracture: "bg-destructive/80 text-destructive-foreground",
  metal: "bg-muted text-muted-foreground",
  periostealreaction: "bg-blue-600/80 text-blue-100",
  softtissue: "bg-emerald-600/80 text-emerald-100",
  boneanomaly: "bg-orange-500/80 text-orange-100",
  pronatorsign: "bg-yellow-500/80 text-yellow-100",
};

const XrayDiagnosisPanel = () => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<XrayResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((f: File) => {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResult(null);
    setError(null);
  }, []);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      const f = e.dataTransfer.files[0];
      if (f) handleFile(f);
    },
    [handleFile]
  );

  const handleAnalyse = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`${API_BASE}/xray-diagnose`, {
        method: "POST",
        body: fd,
      });
      if (!res.ok) throw new Error("Request failed");
      const data: XrayResult = await res.json();
      if (data.status === "error") {
        setError((data as any).message || "Analysis failed.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Could not analyse X-ray. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const renderReport = (report: string) => {
    const sections = report.split(/(?=## )/).filter(Boolean);
    return sections.map((section, i) => {
      const lines = section.split("\n");
      const header = lines[0]?.replace(/^##\s*/, "");
      const body = lines.slice(1).join("\n").trim();
      return (
        <div key={i} className="mb-4">
          <h3 className="text-sm font-bold text-amber-400 mb-1">{header}</h3>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{body}</p>
        </div>
      );
    });
  };

  return (
    <div className="w-full max-w-5xl mx-auto animate-slide-up">
      <div className="glass-panel-glow p-8 border">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-2">
            <Bone className="text-primary" size={28} />
            <h1 className="text-2xl font-bold text-foreground">Wrist X-ray Diagnosis</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Upload a wrist X-ray to detect injuries and get a clinical report.
          </p>
        </div>

        {/* Two columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          {/* LEFT: Upload + Image */}
          <div className="space-y-4">
            {!preview && !result?.annotated_image_b64 ? (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDrop}
                onClick={() => inputRef.current?.click()}
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-primary/40 bg-muted/10 h-64 cursor-pointer transition-all hover:border-primary/70 hover:bg-muted/20"
              >
                <Upload className="text-primary mb-3" size={36} />
                <p className="text-sm text-foreground font-medium">
                  Drop wrist X-ray here or click to upload
                </p>
                <p className="text-xs text-muted-foreground mt-1">Supports JPG, PNG</p>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
              </div>
            ) : (
              <div className="rounded-2xl overflow-hidden border border-border/40 bg-muted/10">
                <img
                  src={
                    result?.annotated_image_b64
                      ? `data:image/png;base64,${result.annotated_image_b64}`
                      : preview!
                  }
                  alt="X-ray"
                  className="w-full h-auto object-contain max-h-80"
                />
              </div>
            )}

            {/* Detection badges */}
            {result && result.detections.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {result.detections.map((d, i) => (
                  <span
                    key={i}
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                      CLASS_COLORS[d.class.toLowerCase()] || "bg-muted text-muted-foreground"
                    }`}
                  >
                    {d.class} {Math.round(d.confidence * 100)}%
                  </span>
                ))}
              </div>
            )}

            {/* Re-upload link when image shown */}
            {(preview || result) && (
              <button
                onClick={() => {
                  setFile(null);
                  setPreview(null);
                  setResult(null);
                  setError(null);
                }}
                className="text-xs text-primary hover:underline cursor-pointer"
              >
                Upload a different image
              </button>
            )}
          </div>

          {/* RIGHT: Clinical Report */}
          <div className="rounded-2xl border border-border/40 bg-muted/10 p-5 max-h-96 overflow-y-auto">
            <h2 className="text-base font-bold text-primary mb-4">Clinical Diagnosis Report</h2>
            {result?.report ? (
              renderReport(result.report)
            ) : (
              <p className="text-sm text-muted-foreground italic">
                Upload an X-ray and click "Analyse X-ray" to generate a report.
              </p>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-4 rounded-xl border border-destructive/40 bg-destructive/10 p-4 flex items-center gap-3 animate-slide-up">
            <AlertTriangle className="text-destructive" size={20} />
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Button */}
        <button
          onClick={handleAnalyse}
          disabled={loading || !file}
          className="glass-btn w-full text-base font-semibold py-4 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Analysing X-ray…
            </>
          ) : (
            "Analyse X-ray"
          )}
        </button>
      </div>
    </div>
  );
};

export default XrayDiagnosisPanel;
