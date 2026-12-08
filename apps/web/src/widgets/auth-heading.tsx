export function AuthHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-xl font-semibold text-foreground">{title}</h1>
      <p className="mt-1 text-base text-muted">{subtitle}</p>
    </div>
  );
}
