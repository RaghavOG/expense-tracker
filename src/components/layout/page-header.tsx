type PageHeaderProps = {
  title: string;
  description?: string;
  badge?: string;
};

/** Mobile page title — serif display per DESIGN.md */
export function PageHeader({ title, description, badge }: PageHeaderProps) {
  return (
    <header className="mb-5 space-y-1">
      {badge && (
        <span className="inline-block rounded-full bg-card px-3 py-1 text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          {badge}
        </span>
      )}
      <h1 className="font-display text-[1.75rem] leading-[1.15] tracking-tight text-foreground">
        {title}
      </h1>
      {description && (
        <p className="text-sm leading-relaxed text-muted-foreground max-w-[32ch]">{description}</p>
      )}
    </header>
  );
}
