export function Card({ className = "", ...props }) {
  return (
    <div
      className={`rounded-xl border border-zinc-200 bg-white ${className}`}
      {...props}
    />
  );
}
export function CardContent({ className = "", ...props }) {
  return <div className={`p-4 ${className}`} {...props} />;
}
