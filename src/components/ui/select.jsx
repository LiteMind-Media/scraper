import React, { useState } from "react";
export function Select({ value, onValueChange, children }) {
  const [open, setOpen] = useState(false);
  // Provide context props to children
  const enhancedChildren = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child;
    return React.cloneElement(child, { onValueChange, value, open, setOpen });
  });
  return <div className="relative space-y-2">{enhancedChildren}</div>;
}
export function SelectTrigger({ children, setOpen, value }) {
  return (
    <button
      type="button"
      className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm bg-white text-left dark:bg-zinc-800 dark:border-zinc-700 flex items-center justify-between"
      onClick={() => setOpen && setOpen((o) => !o)}
    >
      <span className="truncate">{children}</span>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="h-4 w-4 text-zinc-500"
      >
        <path
          fillRule="evenodd"
          d="M5.23 7.21a.75.75 0 011.06.02L10 10.94l3.71-3.71a.75.75 0 111.06 1.06l-4.24 4.24a.75.75 0 01-1.06 0L5.25 8.27a.75.75 0 01-.02-1.06z"
          clipRule="evenodd"
        />
      </svg>
    </button>
  );
}
export function SelectValue({ placeholder, value, formatValue }) {
  const label = typeof formatValue === "function" ? formatValue(value) : value;
  return (
    <span className="text-zinc-900 dark:text-white">
      {label ?? placeholder}
    </span>
  );
}
export function SelectContent({
  children,
  open,
  onValueChange,
  setOpen,
  value,
}) {
  if (!open) return null;
  const enhanced = React.Children.map(children, (child) => {
    if (!React.isValidElement(child)) return child;
    const selected = child.props?.value === value;
    return React.cloneElement(child, { onValueChange, setOpen, selected });
  });
  return (
    <div className="absolute z-50 mt-1 w-full rounded-md border bg-white p-1 shadow-lg dark:bg-zinc-800 dark:border-zinc-700">
      <div className="max-h-56 overflow-auto space-y-1">{enhanced}</div>
    </div>
  );
}
export function SelectItem({
  value,
  children,
  onClick,
  onValueChange,
  setOpen,
  selected,
}) {
  return (
    <button
      className={`block w-full text-left rounded-md px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-700 ${
        selected ? "bg-zinc-100 dark:bg-zinc-700" : ""
      }`}
      onClick={() => {
        if (typeof onClick === "function") onClick(value);
        if (typeof onValueChange === "function") onValueChange(value);
        if (setOpen) setOpen(false);
      }}
      type="button"
    >
      {children}
    </button>
  );
}
