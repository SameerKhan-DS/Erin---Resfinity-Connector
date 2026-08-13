export default function Toggle({ checked, onChange, disabled }) {
  return (
    <label className={`inline-flex items-center ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}>
      <input
        type="checkbox"
        className="sr-only peer"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      {/* Thumb is an after: pseudo-element of this same div (a direct sibling of
          the input) rather than a nested child — peer-checked: only reliably
          reaches direct siblings, not a sibling's descendants. */}
      <div
        className="relative w-12 h-7 rounded-full bg-slate-200 transition-colors duration-200 ease-in-out
          peer-checked:bg-emerald-500 peer-focus-visible:ring-2 peer-focus-visible:ring-sky-300 peer-focus-visible:ring-offset-2
          after:content-[''] after:absolute after:top-1 after:left-1 after:h-5 after:w-5 after:rounded-full
          after:bg-white after:shadow-md after:shadow-slate-900/20 after:transition-transform after:duration-200
          after:ease-in-out peer-checked:after:translate-x-5"
      />
    </label>
  );
}
