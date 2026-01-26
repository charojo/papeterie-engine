import React from 'react';
import { cn } from "../../ui/core/cn";
import { Text } from "./Text";

const Heading = ({ variant = "h1", className, children, ...props }) => {
    // Map basic Heading variants to Text variants
    // The design guide specifies:
    // Headings: text-xl, text-2xl, text-3xl

    // We can just reuse Text since it already has h1, h2, h3 mapped.
    // This wrapper facilitates semantic usage <Heading variant="h1">

    return (
        <Text variant={variant} className={cn("font-bold text-text-main", className)} {...props}>
            {children}
        </Text>
    );
};

export { Heading };
