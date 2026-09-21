type BadgeProps = {
  children: React.ReactNode;
  tone?: "cyan" | "green" | "amber" | "violet";
};

const tones = {
  cyan: "border-cyan/35 bg-cyan/10 text-cyan",
  green: "border-success/35 bg-success/10 text-success",
  amber: "border-amber/35 bg-amber/10 text-amber",
  violet: "border-violet/35 bg-violet/10 text-violet",
};

export function Badge({ children, tone = "cyan" }: BadgeProps) {
  return (
    <span className={`inline-flex rounded-md border px-3 py-1 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}
