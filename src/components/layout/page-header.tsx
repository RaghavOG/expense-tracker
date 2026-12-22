type PageHeaderProps = {
  title: string;
  description?: string;
  badge?: string;
};

/** Mobile page title */
export function PageHeader({ title, description, badge }: PageHeaderProps) {
  return (
    <header className="space-y-1">
      {badge && (
        <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-primary">
          {badge}
        </span>
      )}
      <h1 className="text-2xl font-extrabold lg:text-3xl leading-tight tracking-tight text-foreground">{title}</h1>
      {description && (
        <p className="text-sm text-muted-foreground max-w-[60ch]">{description}</p>
      )}
    </header>
  );
}
