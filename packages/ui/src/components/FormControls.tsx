import * as React from "react";

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[8px] border border-[#D8DCE6] bg-white p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  required,
  hint,
}: {
  htmlFor: string;
  children: React.ReactNode;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="mb-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-[#0E1A33]">
        {children}
        {required ? <span className="ml-1 text-[#B3141F]" aria-hidden="true">*</span> : null}
      </label>
      {hint ? <p className="text-xs text-[#56627A] mt-0.5">{hint}</p> : null}
    </div>
  );
}

export const TextInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { error?: string }
>(({ className = "", error, id, "aria-describedby": ariaDescribedBy, ...props }, ref) => {
  const errorId = error && id ? `${id}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <input
        ref={ref}
        id={id}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`w-full min-h-[44px] rounded-[6px] border px-3.5 py-2 text-base text-[#0E1A33] bg-white placeholder:text-[#56627A]/70 focus:border-[#0A2463] ${
          error ? "border-[#A32D2D]" : "border-[#D8DCE6]"
        } ${className}`}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-sm text-[#A32D2D]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
TextInput.displayName = "TextInput";

export const SelectInput = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { error?: string }
>(({ className = "", error, id, "aria-describedby": ariaDescribedBy, children, ...props }, ref) => {
  const errorId = error && id ? `${id}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <select
        ref={ref}
        id={id}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`w-full min-h-[44px] rounded-[6px] border px-3.5 py-2 text-base text-[#0E1A33] bg-white focus:border-[#0A2463] ${
          error ? "border-[#A32D2D]" : "border-[#D8DCE6]"
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-sm text-[#A32D2D]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
SelectInput.displayName = "SelectInput";

export const TextareaInput = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: string }
>(({ className = "", error, id, "aria-describedby": ariaDescribedBy, ...props }, ref) => {
  const errorId = error && id ? `${id}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div>
      <textarea
        ref={ref}
        id={id}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-[6px] border px-3.5 py-2.5 text-base text-[#0E1A33] bg-white placeholder:text-[#56627A]/70 focus:border-[#0A2463] ${
          error ? "border-[#A32D2D]" : "border-[#D8DCE6]"
        } ${className}`}
        {...props}
      />
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-sm text-[#A32D2D]">
          {error}
        </p>
      ) : null}
    </div>
  );
});
TextareaInput.displayName = "TextareaInput";
