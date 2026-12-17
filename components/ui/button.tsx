import { Slot } from "radix-ui";
import { cva } from "class-variance-authority";
import { twMerge } from "tailwind-merge";
const variants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium",
  { variants: { variant: { default: "primary", outline: "outlineBtn" } } },
);
export function Button({
  asChild,
  variant = "default",
  className,
  ...props
}: React.ComponentProps<"button"> & {
  asChild?: boolean;
  variant?: "default" | "outline";
}) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp className={twMerge(variants({ variant }), className)} {...props} />
  );
}
