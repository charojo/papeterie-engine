import React from 'react';
import { cn } from "../../ui/core/cn";
import { Icon } from "../typography/Icon";
import { Stack } from "../layout/Stack";
import { Text } from "../typography/Text";

const EmptyState = ({ icon, title, description, action, className }) => {
    return (
        <div className={cn("flex flex-col items-center justify-center p-8 text-center bg-surface-alt/50 rounded-lg border border-dashed border-border-muted", className)}>
            <Stack gap="md" align="center">
                {icon && (
                    <div className="p-3 bg-surface rounded-full border border-border">
                        <Icon name={icon} size={32} className="text-text-muted" />
                    </div>
                )}
                <Stack gap="xs" align="center">
                    {title && <Text variant="h3">{title}</Text>}
                    {description && <Text variant="muted" className="max-w-[16rem]">{description}</Text>}
                </Stack>
                {action && (
                    <div className="mt-2">
                        {action}
                    </div>
                )}
            </Stack>
        </div>
    );
};

export { EmptyState };
