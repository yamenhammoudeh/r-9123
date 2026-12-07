import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import { ArrowLeft, Camera, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon3D } from "@/components/fun/Icon3D";
import { toast } from "@/hooks/use-toast";
import { parseJoinCode } from "@/lib/swapDays";

/** Join a school swap day: scan the teacher's QR code or type the code. */
export default function JoinSwapDayPage() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [scanning, setScanning] = useState(false);
  const scanner = useRef<Html5Qrcode | null>(null);

  const stop = () => {
    const s = scanner.current;
    scanner.current = null;
    if (s) s.stop().catch(() => {});
    setScanning(false);
  };
  useEffect(() => stop, []);

  const go = (raw: string) => {
    const c = parseJoinCode(raw);
    if (!c) return toast({ title: "Det er ikke en byttedag-kode", variant: "destructive" });
    stop();
    navigate(`/byttedag/${c}`);
  };

  const scan = async () => {
    setScanning(true);
    await new Promise((r) => setTimeout(r, 50));
    try {
      const s = new Html5Qrcode("swapday-reader");
      scanner.current = s;
      await s.start({ facingMode: "environment" }, { fps: 10, qrbox: 230 }, (text) => go(text), () => {});
    } catch {
      setScanning(false);
      toast({ title: "Fikk ikke tilgang til kameraet", description: "Skriv inn koden i stedet" });
    }
  };

  return (
    <div className="min-h-screen bg-muted/40 pb-[calc(var(--app-nav-space,0px)+24px)]">
      <header className="sticky top-0 z-10 flex items-center gap-2 border-b bg-background/95 px-3 py-2 backdrop-blur">
        <button type="button" aria-label="Tilbake" onClick={() => navigate(-1)} className="grid h-11 w-11 place-items-center rounded-full active:bg-muted">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-lg font-extrabold">Bli med på byttedag</h1>
      </header>

      <div className="mx-auto max-w-xl space-y-4 px-4 pt-4">
        <section className="rounded-[16px] bg-card p-4 text-center shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
          <div className="flex items-end justify-center gap-1"><Icon3D name="camera" size={48} /><Icon3D name="sparkles" size={30} /></div>
          <h2 className="mt-2 text-lg font-extrabold">Skann QR-koden fra læreren</h2>
          <div id="swapday-reader" className={scanning ? "mx-auto mt-3 aspect-square w-full max-w-[300px] overflow-hidden rounded-[14px] bg-black" : "hidden"} />
          {scanning ? (
            <Button variant="outline" onClick={stop} className="mt-3 h-11 rounded-[12px] font-bold">Stopp kameraet</Button>
          ) : (
            <Button onClick={scan} className="mt-3 h-12 w-full rounded-[12px] text-base font-extrabold"><Camera className="mr-2 h-5 w-5" />Åpne kameraet</Button>
          )}
        </section>

        <form onSubmit={(e) => { e.preventDefault(); go(code); }} className="rounded-[16px] bg-card p-4 shadow-[0_1px_2px_rgba(16,24,48,0.06)]">
          <label htmlFor="sd-code" className="text-sm font-semibold">Eller skriv koden</label>
          <div className="mt-2 flex gap-2">
            <Input id="sd-code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="F.eks. K7M2QX" maxLength={10}
              autoCapitalize="characters" className="h-12 rounded-[12px] font-mono text-lg tracking-[0.15em]" />
            <Button type="submit" disabled={code.trim().length < 4} className="h-12 rounded-[12px] px-5 font-extrabold">
              {scanning ? <Loader2 className="h-5 w-5 animate-spin" /> : "Gå"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
