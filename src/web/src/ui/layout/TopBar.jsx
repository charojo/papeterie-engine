import React from 'react';
import { Icon } from '../typography/Icon';
import { cn } from '../core/cn';

export const TopBar = ({ title, leftContent, rightContent, className }) => {
    return (
        <header className={cn(
            "glass sticky top-0 z-[500] flex h-11 items-center justify-between px-4 border-b border-border flex-shrink-0",
            className
        )}>
            <div className="flex items-center gap-4">
                <h3 className="m-0 flex items-center gap-2 text-base font-semibold">
                    <Icon name="app" size={20} className="text-primary" />
                    <span className="truncate max-w-[200px] md:max-w-md">{title || "Papeterie"}</span>
                </h3>
                {leftContent}
            </div>
            <div className="flex items-center gap-2">
                {rightContent}
            </div>
        </header>
    );
};
