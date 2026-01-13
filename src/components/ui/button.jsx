export function Button({ variant = "default", className = "", ...props }) {
  const base =
    "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 h-9 px-4 py-2";
  const variants = {
    default:
      "bg-brand-700 text-white hover:bg-brand-600 focus-visible:ring-brand-400 dark:bg-brand-600 dark:hover:bg-brand-500 dark:focus-visible:ring-brand-300",
    outline:
      "border border-brand-200 text-brand-700 bg-transparent hover:bg-brand-50 dark:border-brand-800 dark:text-brand-200 dark:hover:bg-brand-900 focus-visible:ring-brand-300",
    ghost:
      "bg-transparent text-brand-700 hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-brand-900 focus-visible:ring-brand-300",
    link: "text-brand-700 underline-offset-4 hover:underline dark:text-brand-300",
    success:
      "bg-emerald-600 text-white hover:bg-emerald-500 focus-visible:ring-emerald-300 dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:focus-visible:ring-emerald-200",
    destructive:
      "bg-red-600 text-white hover:bg-red-500 focus-visible:ring-red-300 dark:bg-red-500 dark:hover:bg-red-400 dark:focus-visible:ring-red-200",
  };
  const cls = `${base} ${variants[variant] || variants.default} ${className}`;
  return <button className={cls} {...props} />;
}
