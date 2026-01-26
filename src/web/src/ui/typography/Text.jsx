import * as React from "react"
import { cn } from "../../ui/core/cn"

const Text = ({ variant = "body", className, children, ...props }) => {
    const variants = {
        h1: "text-3xl font-bold tracking-tight",
        h2: "text-2xl font-semibold tracking-tight",
        h3: "text-xl font-semibold tracking-tight",
        body: "text-base text-text-main",
        sm: "text-sm text-text-main",
        xs: "text-xs text-text-muted",
        muted: "text-sm text-text-muted",
        danger: "text-sm text-danger",
    }

    return (
        <p className={cn(variants[variant], className)} {...props}>
            {children}
        </p>
    )
}

export { Text }
