// Decorative sample board for the landing page: static markup, two CSS-animated cursors.

function Cursor({ color, name, className }: { color: string; name: string; className: string }) {
  return (
    <div className={`absolute left-0 top-0 ${className}`}>
      <svg width="18" height="22" viewBox="0 0 18 22">
        <path
          d="M1.5 1.5 1.5 17.2 5.6 13.4 8.4 20 11.2 18.8 8.5 12.4 14.2 12.4Z"
          fill={color}
          stroke="#14201B"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="absolute left-4 top-4 rounded-md px-1.5 py-0.5 text-xs font-semibold text-ink"
        style={{ backgroundColor: color }}
      >
        {name}
      </span>
    </div>
  );
}

function Note({
  color,
  rotate,
  className,
  children,
}: {
  color: string;
  rotate: number;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`absolute w-[170px] rounded-[3px] px-4 pb-4 pt-7 shadow-[0_6px_0_rgba(10,25,18,.25)] note-text ${className}`}
      style={{ backgroundColor: color, transform: `rotate(${rotate}deg)` }}
    >
      <span className="absolute left-1/2 top-2 h-3 w-3 -translate-x-1/2 rounded-full bg-ink/90" />
      {children}
    </div>
  );
}

export function HeroBoard() {
  return (
    <div
      aria-hidden
      className="relative h-[420px] w-full overflow-hidden rounded-3xl border-2 border-ink bg-mat shadow-[8px_8px_0_#14201B]"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.3) 1px, transparent 1px), linear-gradient(to right, rgba(255,255,255,.1) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,.1) 1px, transparent 1px)",
        backgroundSize: "120px 120px, 120px 120px, 24px 24px, 24px 24px",
      }}
    >
      <Note color="#FFD84D" rotate={-3} className="left-6 top-8">
        Who owns the launch checklist?
      </Note>
      <Note color="#FF9EB5" rotate={2.5} className="right-8 top-14">
        Ship the beta Friday
      </Note>
      <Note color="#8ED7F5" rotate={-1.5} className="bottom-10 left-16">
        Ask design about onboarding
      </Note>
      <div className="absolute bottom-16 right-10 h-[110px] w-[180px] rounded-md border-2 border-ink bg-vellum shadow-[0_4px_0_rgba(10,25,18,.25)]" />
      <Cursor color="#FF6B4A" name="Maya" className="ghost-a" />
      <Cursor color="#C3A6FF" name="Dev" className="ghost-b" />
    </div>
  );
}
