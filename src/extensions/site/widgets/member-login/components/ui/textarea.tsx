import * as React from "react";
import { cn } from "../../lib/utils";
import { inputVariants } from "./input";

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(inputVariants(), "min-h-24 resize-y", className)}
      {...props}
    />
  )
);
Textarea.displayName = "Textarea";
