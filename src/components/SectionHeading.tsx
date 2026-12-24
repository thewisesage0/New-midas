interface Props {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  /** Use "h1" for the page's main heading. */
  as?: "h1" | "h2";
}

export function SectionHeading({ eyebrow, title, subtitle, align = "left", as: Heading = "h2" }: Props) {
  return (
    <div className={`max-w-3xl ${align === "center" ? "mx-auto text-center" : ""}`}>
      {eyebrow && (
        <div className={`flex items-center gap-3 ${align === "center" ? "justify-center" : ""}`}>
          <span className="h-px w-10 bg-brand" />
          <p className="font-tech text-[11px] uppercase tracking-[0.14em] text-brand">{eyebrow}</p>
        </div>
      )}
      <Heading className="mt-5 font-display text-5xl md:text-7xl text-ink leading-[0.9]">
        {title}
      </Heading>
      {subtitle && (
        <p className="mt-6 font-sans text-base md:text-lg text-subtle max-w-2xl leading-relaxed">
          {subtitle}
        </p>
      )}
    </div>
  );
}
