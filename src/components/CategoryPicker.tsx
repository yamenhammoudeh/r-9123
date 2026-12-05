import { Icon3D, categoryIcon } from "@/components/fun/Icon3D";
import { Check } from "lucide-react";
const imgs = import.meta.glob("@/assets/categories/*.jpg", { eager: true, import: "default" }) as Record<string, string>;
const slug = (n: string) => n.toLowerCase().replace("ø", "o").replace("æ", "ae").replace("å", "a").replace(/[^a-z]/g, "");
const imgFor = (name: string) => Object.entries(imgs).find(([k]) => k.endsWith(`/${slug(name)}.jpg`))?.[1];

type Props = { categories: { id: string; name: string; emoji?: string }[]; selected: string[]; onChange: (s: string[]) => void };

export const CategoryPicker = ({ categories, selected, onChange }: Props) => {
  const toggle = (n: string) => onChange(selected.includes(n) ? selected.filter(x => x !== n) : [...selected, n]);
  return (
    <div className="grid grid-cols-3 gap-2.5">
      {categories.map((c, i) => {
        const idx = selected.indexOf(c.name);
        const on = idx >= 0;
        const src = imgFor(c.name);
        return (
          <button key={c.id} type="button" onClick={() => toggle(c.name)}
            style={{ animationDelay: `${i * 40}ms` }}
            className={`group relative aspect-[4/5] overflow-hidden rounded-2xl text-left animate-fade-in transition-all duration-300 active:scale-95 ${on ? "ring-[3px] ring-primary shadow-xl scale-[1.03]" : "ring-1 ring-border hover:shadow-lg"}`}>
            {src ? <img src={src} alt={c.name} loading="lazy" className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 ${on ? "scale-110" : "group-hover:scale-105"}`} />
              : <div className="absolute inset-0 flex items-center justify-center bg-muted"><Icon3D name={categoryIcon(c.name, c.emoji)} size={56} /></div>}
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-foreground/75 to-transparent" />
            <span className="absolute bottom-2 left-2.5 right-2 text-sm font-bold text-background drop-shadow">{c.name}</span>
            {on && <span className="absolute top-2 right-2 flex items-center justify-center w-7 h-7 rounded-full bg-primary text-primary-foreground shadow-lg animate-scale-in">
              {idx === 0 ? <Check className="w-4 h-4" strokeWidth={3} /> : <span className="text-xs font-bold">{idx + 1}</span>}
            </span>}
          </button>
        );
      })}
    </div>
  );
};
