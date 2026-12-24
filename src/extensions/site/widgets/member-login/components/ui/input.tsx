import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

export const inputVariants = cva(
  "block w-full min-w-0 rounded-xl border border-[var(--border-strong)] bg-[var(--surface-raised)] px-3 py-3 text-base leading-6 text-[var(--text)] placeholder:text-[var(--text-soft)] focus:border-[var(--accent-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--focus)] disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      density: {
        default: "py-3",
        compact: "min-h-10 py-2",
      },
    },
    defaultVariants: {
      density: "default",
    },
  }
);

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>,
    VariantProps<typeof inputVariants> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, density, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(inputVariants({ density }), className)}
      {...props}
    />
  )
);
Input.displayName = "Input";
