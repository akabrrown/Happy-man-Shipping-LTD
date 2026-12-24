import * as React from "react";

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "rider";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#B3141F] text-white hover:bg-[#8E0E17] border border-transparent",
  secondary:
    "bg-[#0A2463] text-white hover:bg-[#061538] border border-transparent",
  outline:
    "bg-white text-[#0A2463] border border-[#D8DCE6] hover:bg-[#EEF2F8]",
  ghost:
    "bg-transparent text-[#0A2463] border border-transparent hover:bg-[#EEF2F8]",
  danger:
    "bg-[#B3141F] text-white hover:bg-[#8E0E17] border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-[36px] px-3 py-1.5 text-sm rounded-[6px]",
  md: "min-h-[44px] px-5 py-2.5 text-base rounded-[6px]",
  lg: "min-h-[50px] px-6 py-3 text-base rounded-[6px]",
  rider: "min-h-[56px] px-6 py-3.5 text-[20px] rounded-[6px] w-full",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", size = "md", loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        disabled={disabled || loading}
        className={`inline-flex items-center justify-center gap-2 font-semibold transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      >
        {loading ? (
          <span
            aria-hidden="true"
            className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          />
        ) : null}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
