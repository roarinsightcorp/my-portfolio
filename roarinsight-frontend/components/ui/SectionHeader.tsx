type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
};

export function SectionHeader({ eyebrow, title, description }: SectionHeaderProps) {
  return (
    <div className="mx-auto mb-10 max-w-3xl text-center">
      {eyebrow ? (
        <p className="mb-3 font-display text-xs font-semibold uppercase tracking-[0.22em] text-cyan">
          {eyebrow}
        </p>
      ) : null}
      <h2 className="text-3xl font-bold text-white md:text-4xl">{title}</h2>
      {description ? <p className="mt-4 text-base leading-7 text-steel">{description}</p> : null}
    </div>
  );
}
