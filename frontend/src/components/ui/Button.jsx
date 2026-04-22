import * as React from "react";
import { motion } from "framer-motion";
import { cn } from "../../lib/utils";

const MotionButton = motion.button;

const buttonVariants = {
  base: "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--c-focus)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--c-bg)] disabled:pointer-events-none disabled:opacity-40",
  variants: {
    default:
      "bg-[linear-gradient(135deg,var(--c-accent-3),var(--c-accent),var(--c-accent-2))] bg-[length:200%_200%] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_14px_32px_rgba(37,99,235,0.35)] hover:saturate-110 hover:brightness-105 hover:bg-[position:100%_50%] active:brightness-100",
    destructive: "bg-red-600 text-white hover:bg-red-500",
    outline:
      "border border-[var(--c-input-border)] bg-[var(--c-input-bg)] text-[var(--c-text)] hover:border-[var(--c-text)]",
    secondary: "border border-[var(--c-border)] bg-[var(--c-card-inner)] text-[var(--c-text)] hover:bg-[var(--c-nav-hover-bg)]",
    ghost: "text-[var(--c-text-muted)] hover:bg-[var(--c-nav-hover-bg)] hover:text-[var(--c-text)]",
    link: "border-0 bg-transparent text-[var(--c-accent)] underline-offset-4 hover:underline",
    glass:
      "border border-[var(--c-input-border)] bg-[color-mix(in_srgb,var(--c-card)_78%,transparent)] text-[var(--c-text)] backdrop-blur-sm hover:border-[var(--c-text)]",
  },
  sizes: {
    default: "h-9 px-4 py-2",
    sm: "h-8 rounded-md px-3 text-xs",
    lg: "h-10 rounded-lg px-5",
    icon: "h-9 w-9",
  },
};

const Button = React.forwardRef(({ className, variant = "default", size = "default", type = "button", ...props }, ref) => (
  <MotionButton
    ref={ref}
    type={type}
    whileHover={{ scale: props.disabled ? 1 : 1.01, y: props.disabled ? 0 : -0.5 }}
    whileTap={{ scale: props.disabled ? 1 : 0.97 }}
    transition={{ type: "spring", stiffness: 400, damping: 30 }}
    className={cn(buttonVariants.base, buttonVariants.variants[variant], buttonVariants.sizes[size], className)}
    {...props}
  />
));
Button.displayName = "Button";

export { Button };
