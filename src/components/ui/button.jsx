export function Button({ variant = "default", className = "", ...props }) {
  const base =
    "inline-flex items-center rounded-md px-3 py-2 text-sm font-medium";
  const styles =
    variant === "outline"
      ? "border border-zinc-300 bg-white hover:bg-zinc-50"
      : "bg-zinc-900 text-white hover:bg-zinc-800";
  return <button className={`${base} ${styles} ${className}`} {...props} />;
}
