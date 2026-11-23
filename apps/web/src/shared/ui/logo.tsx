export function Logo({ name }: { name: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-semibold text-foreground">
      <span
        aria-hidden
        className="size-5 rounded-full border-4 border-secondary border-r-primary"
      />
      {name}
    </span>
  );
}
