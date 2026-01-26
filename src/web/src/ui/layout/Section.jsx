import * as React from "react"
import { cn } from "../../ui/core/cn"
import { Stack } from "./Stack"
import { Inline } from "./Inline"

const Section = ({ title, actions, children, className }) => {
    return (
        <section className={cn("space-y-4", className)}>
            {(title || actions) && (
                <div className="flex items-center justify-between">
                    {title && <h2 className="text-lg font-semibold tracking-tight">{title}</h2>}
                    {actions && (
                        <Inline gap={2} align="center">
                            {actions}
                        </Inline>
                    )}
                </div>
            )}
            <div className="space-y-4">
                {children}
            </div>
        </section>
    )
}

export { Section }
