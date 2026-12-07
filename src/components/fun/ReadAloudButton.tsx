import { Fragment, useEffect, useState } from "react";
import { Check, ChevronDown, Music, SkipForward, Volume1, Volume2, VolumeX } from "lucide-react";
import {
  VOICE_OPTIONS, getVoice, isReadAloudOn, onReadAloudChange, say, setReadAloud, setVoice, speechSupported, stopSpeaking,
} from "@/lib/speech";
import { PLAYLISTS, getMusic, nextSong, onMusicChange, setMusicOn, setMusicVolume, setPlaylist } from "@/lib/bgMusic";
import { Icon3D, type Icon3DName } from "@/components/fun/Icon3D";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

const PLAYLIST_LOOK: Record<string, { icon: Icon3DName; bg: string }> = {
  spilledase: { icon: "glowstar", bg: "bg-[hsl(var(--sky-soft))]" },
  arkade: { icon: "gamepad", bg: "bg-[hsl(var(--peach-soft))]" },
  lekeplass: { icon: "music", bg: "bg-[hsl(var(--sun-soft))]" },
};

/** Little bars that dance while music plays. */
function Equalizer({ on }: { on: boolean }) {
  return (
    <span aria-hidden="true" className="flex h-4 items-end gap-[3px]">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={cn("w-[3px] rounded-full bg-primary", on ? "animate-[eq_0.9s_ease-in-out_infinite]" : "h-1")}
          style={on ? { animationDelay: `${i * 0.15}s`, height: "100%" } : undefined}
        />
      ))}
    </span>
  );
}

/** Speaker button: music on/off with playlists, and Bamse's read-aloud voice. */
export function ReadAloudButton({ text, className }: { text?: string; className?: string }) {
  const [on, setOn] = useState(isReadAloudOn());
  const [voice, setVoiceState] = useState(getVoice());
  const [music, setMusic] = useState(getMusic());
  const [showVoices, setShowVoices] = useState(false);
  useEffect(() => onReadAloudChange(() => { setOn(isReadAloudOn()); setVoiceState(getVoice()); }), []);
  useEffect(() => onMusicChange(() => setMusic(getMusic())), []);
  if (!speechSupported()) return null;

  const sample = text || "Hei! Jeg er Bamse, og jeg leser høyt for deg.";
  const voiceLabel = VOICE_OPTIONS.find((o) => o.id === voice)?.label || "Bamse";
  const anySound = on || music.on;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={anySound ? "Lyd er på. Trykk for å endre" : "Lyd er av. Trykk for å endre"}
          className={cn("relative grid h-11 w-11 place-items-center rounded-full", className)}
        >
          {anySound ? <Volume2 className="h-6 w-6" /> : <VolumeX className="h-6 w-6 opacity-60" />}
          {music.playing && (
            <span className="absolute right-0.5 top-0.5 grid h-4 w-4 place-items-center rounded-full bg-primary text-primary-foreground">
              <Music className="h-2.5 w-2.5" strokeWidth={3} />
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} collisionPadding={12} className="w-[300px] rounded-[16px] p-0">
        <div className="max-h-[min(75vh,560px)] overflow-y-auto">
          {/* Music */}
          <section className="p-3">
            <label className="flex cursor-pointer items-center justify-between gap-3 px-1">
              <span>
                <span className="block text-sm font-bold">Musikk</span>
                <span className="block text-xs text-muted-foreground">Barnesanger, lavt i bakgrunnen</span>
              </span>
              <Switch checked={music.on} onCheckedChange={(v) => setMusicOn(v)} aria-label="Musikk" />
            </label>

            <div className={cn("mt-3 grid grid-cols-3 gap-2 transition-opacity", !music.on && "opacity-50")}>
              {PLAYLISTS.map((p) => {
                const active = music.playlist === p.id;
                const look = PLAYLIST_LOOK[p.id];
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => { setPlaylist(p.id); if (!music.on) setMusicOn(true); }}
                    aria-pressed={active}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-[12px] px-1 pb-2 pt-2.5 transition-shadow",
                      look.bg,
                      active ? "ring-[2.5px] ring-primary" : "ring-1 ring-black/[0.05]",
                    )}
                  >
                    <Icon3D name={look.icon} size={34} className={cn(active && music.playing && "animate-[bob_1.6s_ease-in-out_infinite]")} />
                    <span className="text-[12px] font-bold leading-tight">{p.title}</span>
                  </button>
                );
              })}
            </div>

            {music.on && (
              <div className="mt-3 space-y-2.5 rounded-[12px] bg-muted/60 p-2.5">
                <div className="flex items-center gap-2.5">
                  <Equalizer on={music.playing} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold">{music.song.title}</span>
                    <span className="block truncate text-[11px] text-muted-foreground">{music.playlistInfo.hint}</span>
                  </span>
                  <button type="button" onClick={nextSong} aria-label="Neste sang" className="grid h-9 w-9 place-items-center rounded-[10px] bg-background ring-1 ring-border active:scale-95">
                    <SkipForward className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex items-center gap-2 px-0.5">
                  <Volume1 className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <Slider value={[Math.round(music.volume * 100)]} min={5} max={100} step={5}
                    onValueChange={([v]) => setMusicVolume(v / 100)} aria-label="Musikkvolum" />
                </div>
              </div>
            )}
          </section>

          <div className="h-px bg-border" />

          {/* Read aloud */}
          <section className="p-3">
            <label className="flex cursor-pointer items-center justify-between gap-3 px-1">
              <span>
                <span className="block text-sm font-bold">Bamse leser høyt</span>
                <span className="block text-xs text-muted-foreground">Leser instruksjonene for deg</span>
              </span>
              <Switch
                checked={on}
                onCheckedChange={(v) => {
                  setReadAloud(v);
                  if (v) say(sample, { force: true });
                  else stopSpeaking();
                }}
                aria-label="Bamse leser høyt"
              />
            </label>
            <button
              type="button"
              disabled={!on}
              onClick={() => setShowVoices((s) => !s)}
              aria-expanded={showVoices}
              className="mt-2 flex w-full items-center justify-between rounded-[10px] px-1 py-1.5 text-left text-[13px] disabled:opacity-40"
            >
              <span className="text-muted-foreground">Stemme</span>
              <span className="flex items-center gap-1 font-semibold">
                {voiceLabel} <ChevronDown className={cn("h-4 w-4 transition-transform", showVoices && "rotate-180")} />
              </span>
            </button>
            {showVoices && on && (
              <div className="mt-1 grid gap-0.5">
                {VOICE_OPTIONS.map((o, i) => {
                  const head = i === 0 || VOICE_OPTIONS[i - 1].group !== o.group
                    ? <p className="px-2 pb-1 pt-2 text-xs text-muted-foreground">{o.group === "Dame" ? "Damestemmer" : o.group === "Mann" ? "Mannsstemmer" : "Annet"}</p>
                    : null;
                  const active = voice === o.id;
                  return (
                    <Fragment key={o.id}>
                      {head}
                      <button
                        type="button"
                        onClick={() => { setVoice(o.id); say(sample, { force: true }); }}
                        className={cn("flex items-center gap-3 rounded-[10px] px-2 py-1.5 text-left transition-colors", active ? "bg-primary/10" : "hover:bg-muted")}
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold">{o.label}</span>
                          <span className="block text-xs text-muted-foreground">{o.hint}</span>
                        </span>
                        {active && <Check className="h-4 w-4 text-primary" strokeWidth={3} />}
                      </button>
                    </Fragment>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </PopoverContent>
    </Popover>
  );
}
