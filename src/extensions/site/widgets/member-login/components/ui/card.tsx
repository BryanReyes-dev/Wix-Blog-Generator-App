import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

export const cardVariants = cva(
  "grid min-w-0 content-start gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)]",
  {
    variants: {
      padding: {
        default: "p-4 sm:p-5 lg:p-6",
        compact: "p-3 sm:p-4",
      },
    },
    defaultVariants: {
      padding: "default",
    },
  }
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, padding, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(cardVariants({ padding }), className)}
      {...props}
    />
  )
);
Card.displayName = "Card";
