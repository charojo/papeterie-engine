import * as React from "react"
import { cn } from "../../ui/core/cn"
import { Stack } from "./Stack"
import { Inline } from "./Inline"

const Page = ({ title, actions, children, className }) => {
    return (
        <div className={cn("flex flex-col min-h-screen w-full bg-bg-base text-text-main", className)}>
            <header className="border-b border-border bg-bg-surface-glass backdrop-blur-sm sticky top-0 z-10 px-6 py-4">
                <div className="max-w-7xl mx-auto flex items-center justify-between">
                    <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-text-main to-text-subtle bg-clip-text text-transparent">
                        {title}
                    </h1>
                    {actions && (
                        <Inline gap={2} align="center">
                            {actions}
                        </Inline>
                    )}
                </div>
            </header>
            <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-8">
                {children}
            </main>
        </div>
    )
}

export { Page }
