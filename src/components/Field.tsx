/** Поле форми з підписом, підказкою й помилкою. */
export function Field({
  label, name, error, hint, children, optional,
}: { label: string; name: string; error?: string; hint?: React.ReactNode; children: React.ReactNode; optional?: boolean }) {
  return (
    <div>
      <label htmlFor={name} className="font-bold">
        {label} {optional && <span className="font-normal text-graphite">(необов’язково)</span>}
      </label>
      <div className="mt-2">{children}</div>
      {hint && !error && <p id={`${name}-hint`} className="mt-1.5 text-sm text-graphite">{hint}</p>}
      {error && <p id={`${name}-error`} role="alert" className="mt-1.5 text-sm font-semibold text-[#B42318]">{error}</p>}
    </div>
  );
}

export const inputCls =
  "field block min-h-12 w-full rounded-xl border-2 border-ink bg-white px-4 text-base placeholder:text-graphite aria-[invalid=true]:border-[#B42318]";
