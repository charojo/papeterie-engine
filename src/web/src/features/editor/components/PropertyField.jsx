import React from 'react';

/**
 * PropertyGroup - Wraps a set of related properties with a title
 */
export function PropertyGroup({ title, children, className = '' }) {
    return (
        <div className={`property-group border-b border-border-muted pb-4 mb-4 last:border-0 ${className}`}>
            <h4 className="text-sm font-semibold text-text-muted mb-2 uppercase tracking-wide">{title}</h4>
            <div className="flex flex-col gap-3">
                {children}
            </div>
        </div>
    );
}

// PropertyField removed as it's replaced by FormRow
