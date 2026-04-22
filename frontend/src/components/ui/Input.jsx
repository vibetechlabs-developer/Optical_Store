import * as React from "react"
import { cn } from "../../lib/utils"

const Input = React.forwardRef(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-lg border border-[var(--c-input-border)] bg-[var(--c-input-bg)] px-3 py-2 text-sm text-[var(--c-input-text)] ring-offset-[var(--c-bg)] file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[var(--c-text-muted)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--c-focus)] focus-visible:border-[var(--c-focus)] disabled:cursor-not-allowed disabled:opacity-50 transition-all duration-200 ease-out",
        className
      )}
      ref={ref}
      {...props}
    />
  )
})
Input.displayName = "Input"

export { Input }
