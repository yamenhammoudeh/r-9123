import { useEffect, useRef, useState } from "react";
import { X, Image as ImageIcon, Sun, Hand, Sparkles } from "lucide-react";

const TIPS = [
  { icon: Sparkles, text: "Legg leken inni den grønne rammen 🧸" },
  { icon: Sun, text: "Finn et lyst sted – nær et vindu er best ☀️" },
  { icon: Hand, text: "Hold telefonen helt stille… 📸" },
];

type Props = { open: boolean; onClose: () => void; onCapture: (f: File) => void; onPickFile: () => void };

export const GuidedCamera = ({ open, onClose, onCapture, onPickFile }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [tip, setTip] = useState(0);
  const [flash, setFlash] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(false);
    navigator.mediaDevices?.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1920 } }, audio: false })
      .then(s => { streamRef.current = s; if (videoRef.current) { videoRef.current.srcObject = s; videoRef.current.play().catch(() => {}); } })
      .catch(() => setError(true));
    const t = setInterval(() => setTip(x => (x + 1) % TIPS.length), 2800);
    return () => { clearInterval(t); streamRef.current?.getTracks().forEach(tr => tr.stop()); streamRef.current = null; };
  }, [open]);

  if (!open) return null;

  const shoot = () => {
    const v = videoRef.current; if (!v || !v.videoWidth) return;
    setFlash(true); setTimeout(() => setFlash(false), 250);
    const size = Math.min(v.videoWidth, v.videoHeight);
    const c = document.createElement("canvas"); c.width = size; c.height = size;
    c.getContext("2d")!.drawImage(v, (v.videoWidth - size) / 2, (v.videoHeight - size) / 2, size, size, 0, 0, size, size);
    c.toBlob(b => { if (b) { onCapture(new File([b], `leke-${Date.now()}.jpg`, { type: "image/jpeg" })); onClose(); } }, "image/jpeg", 0.92);
  };

  const T = TIPS[tip];
  return (
    <div className="fixed inset-0 z-[100] bg-foreground flex flex-col">
      <div className="flex items-center justify-between p-4">
        <button onClick={onClose} aria-label="Lukk" className="w-11 h-11 rounded-full bg-background/15 text-background flex items-center justify-center"><X className="w-6 h-6" /></button>
        <span className="text-background font-bold">Ta bilde av leken</span>
        <span className="w-11" />
      </div>

      <div className="relative flex-1 overflow-hidden">
        {error ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-6 text-center text-background">
            <p className="text-lg font-bold">Vi får ikke tilgang til kameraet 📷</p>
            <p className="text-sm opacity-80">Gi nettleseren lov til å bruke kameraet, eller velg et bilde du allerede har.</p>
            <button onClick={() => { onClose(); onPickFile(); }} className="rounded-2xl bg-primary text-primary-foreground px-6 py-4 font-bold">Velg bilde eller bruk telefonens kamera</button>
          </div>
        ) : <video ref={videoRef} playsInline muted className="absolute inset-0 w-full h-full object-cover" />}

        {!error && <>
          {/* frame */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="relative w-[78%] aspect-square rounded-3xl shadow-[0_0_0_9999px_hsl(0_0%_0%/0.45)]">
              <div className="absolute inset-0 rounded-3xl border-4 border-success animate-pulse" />
              {["top-0 left-0 border-t-[6px] border-l-[6px] rounded-tl-3xl", "top-0 right-0 border-t-[6px] border-r-[6px] rounded-tr-3xl", "bottom-0 left-0 border-b-[6px] border-l-[6px] rounded-bl-3xl", "bottom-0 right-0 border-b-[6px] border-r-[6px] rounded-br-3xl"].map(c => (
                <span key={c} className={`absolute w-12 h-12 border-success ${c}`} />
              ))}
              <span className="absolute inset-x-4 h-0.5 bg-success/80 shadow-[0_0_12px_hsl(var(--success))] animate-ai-scan" />
              <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-success text-success-foreground text-xs font-bold px-3 py-1 shadow-lg">Leken her 👇</span>
            </div>
          </div>
          <div key={tip} className="absolute bottom-4 inset-x-4 flex items-center gap-3 rounded-2xl bg-background/95 px-4 py-3 shadow-xl animate-fade-in">
            <span className="w-10 h-10 rounded-full bg-success/15 flex items-center justify-center shrink-0"><T.icon className="w-5 h-5 text-success" /></span>
            <span className="text-sm font-semibold text-foreground">{T.text}</span>
          </div>
        </>}
        {flash && <div className="absolute inset-0 bg-background" />}
      </div>

      <div className="flex items-center justify-around py-6">
        <button onClick={() => { onClose(); onPickFile(); }} aria-label="Velg fra galleri" className="w-12 h-12 rounded-full bg-background/15 text-background flex items-center justify-center"><ImageIcon className="w-6 h-6" /></button>
        <button onClick={shoot} disabled={error} aria-label="Ta bilde" className="w-20 h-20 rounded-full border-4 border-background flex items-center justify-center active:scale-90 transition-transform disabled:opacity-40">
          <span className="w-16 h-16 rounded-full bg-success" />
        </button>
        <span className="w-12" />
      </div>
    </div>
  );
};
