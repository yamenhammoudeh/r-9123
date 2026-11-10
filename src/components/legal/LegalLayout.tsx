import { ReactNode } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export const LegalLayout = ({ title, updated, children }: { title: string; updated: string; children: ReactNode }) => {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 bg-background/90 backdrop-blur border-b border-border px-4 h-14 flex items-center gap-3">
        <button onClick={() => navigate(-1)} aria-label="Tilbake" className="p-2 -ml-2 rounded-full hover:bg-muted">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-semibold">{title}</h1>
      </header>
      <article className="max-w-2xl mx-auto px-5 py-6 text-sm leading-relaxed text-foreground space-y-4 [&_h2]:text-base [&_h2]:font-bold [&_h2]:mt-6 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-primary [&_a]:underline">
        <p className="text-xs text-muted-foreground">Sist oppdatert: {updated}</p>
        {children}
        <p className="pt-6 text-xs text-muted-foreground">
          Se også <Link to="/personvern">Personvernerklæring</Link> og <Link to="/vilkar">Brukervilkår</Link>.
        </p>
      </article>
    </div>
  );
};
