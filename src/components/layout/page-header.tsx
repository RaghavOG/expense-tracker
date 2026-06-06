type PageHeaderProps = {
  title: string;
  description?: string;
  badge?: string;
};

/** Mobile page title */
export function PageHeader({ title, description, badge }: PageHeaderProps) {
  return (
    <header className="mb-5 space-y-1">
      {badge && (
        <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-primary">
          {badge}
        </span>
      )}
      <h1 className="text-2xl font-bold leading-tight tracking-tight text-foreground">{title}</h1>
      {description && (
        <p className="text-sm text-muted-foreground max-w-[36ch]">{description}</p>
      )}
    </header>
  );
}
