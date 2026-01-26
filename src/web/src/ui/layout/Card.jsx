import * as React from "react"
import { cn } from "../core/cn"

const Card = React.forwardRef(({ className, ...props }, ref) => (
    <div
        ref={ref}
        className={cn(
            "rounded-xl border border-bg-accent bg-bg-surface p-6 shadow-sm",
            className
        )}
        {...props}
    />
))
Card.displayName = "Card"

export { Card }
