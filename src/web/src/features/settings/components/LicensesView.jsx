import React, { useState, useMemo } from 'react';
import { Button } from '../../../ui/layout/Button';
import { Icon } from '../../../ui/typography/Icon';
import { StandardViewLayout } from '../../../components/StandardViewLayout';
import { useZoomableGrid } from '../../../hooks/useZoomableGrid';
import { ZoomControls } from '../../../components/ZoomControls';
import licenses from '../licenses.json';

export const LicensesView = ({ onBack }) => {
    const [searchQuery, setSearchQuery] = useState('');
    const scrollContainerRef = React.useRef(null);
    const { zoom, setZoom, gridStyle, minZoom, maxZoom } = useZoomableGrid({
        initialZoom: 300,
        containerRef: scrollContainerRef
    });

    // Process data once
    const allLicenses = useMemo(() => {
        return Object.entries(licenses).map(([nameVersion, info]) => {
            const atIndex = nameVersion.lastIndexOf('@');
            const name = nameVersion.substring(0, atIndex);
            const version = nameVersion.substring(atIndex + 1);
            return {
                id: nameVersion,
                name,
                version,
                ...info
            };
        }).sort((a, b) => a.name.localeCompare(b.name));
    }, []);

    // Filter based on search
    const filteredLicenses = useMemo(() => {
        if (!searchQuery) return allLicenses;
        const lowerQ = searchQuery.toLowerCase();
        return allLicenses.filter(pkg =>
            pkg.name.toLowerCase().includes(lowerQ) ||
            (pkg.primaryUse && pkg.primaryUse.toLowerCase().includes(lowerQ))
        );
    }, [allLicenses, searchQuery]);

    const headerActions = (
        <div className="flex items-center gap-4">
            <ZoomControls
                zoom={zoom}
                onChange={setZoom}
                min={minZoom}
                max={maxZoom}
            />
            <div className="relative w-64">
                <input
                    type="text"
                    placeholder="Search..."
                    className="input h-9 w-full text-sm"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                />
            </div>
        </div>
    );

    return (
        <StandardViewLayout
            title="Open Source Licenses"
            description="Papeterie Engine uses these awesome open source projects."
            icon="info"
            onClose={onBack}
            actions={headerActions}
            contentRef={scrollContainerRef}
        >
            <div className="space-y-4">
                {filteredLicenses.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-12 text-muted opacity-60">
                        <Icon name="search" size={32} className="mb-3" />
                        <p className="text-sm">No libraries found.</p>
                    </div>
                ) : (
                    <div className="grid gap-4" style={gridStyle}>
                        {filteredLicenses.map((pkg) => (
                            <LicenseItem key={pkg.id} pkg={pkg} />
                        ))}
                    </div>
                )}

                <div className="text-center pt-8 pb-4 text-xs text-muted opacity-50">
                    © {new Date().getFullYear()} Papeterie Engine. Distributed under open source terms.
                </div>
            </div>
        </StandardViewLayout>
    );
};

const LicenseItem = ({ pkg }) => {
    const [expanded, setExpanded] = useState(false);

    return (
        <div
            className={`
                rounded-lg border transition-all duration-200 cursor-pointer overflow-hidden
                ${expanded
                    ? 'bg-elevated border-primary/40 shadow-md transform scale-[1.01]'
                    : 'bg-elevated border-border shadow-sm hover:border-border-highlight'
                }
            `}
            onClick={() => setExpanded(!expanded)}
        >
            {/* Header Row - Matches KeymapView Item Style */}
            <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3">
                    <div className="flex flex-col">
                        <span className={`font-medium text-sm transition-colors ${expanded ? 'text-primary' : 'text-main'}`}>
                            {pkg.name}
                        </span>
                        <span className="text-xs text-muted truncate max-w-[300px]">
                            {pkg.primaryUse}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-[10px] font-mono text-muted bg-base px-1.5 py-0.5 rounded border border-border/50">
                        v{pkg.version}
                    </span>
                    <Icon
                        name="chevronDown"
                        size={14}
                        className={`text-muted transition-transform duration-200 ${expanded ? 'rotate-180 text-primary' : ''}`}
                    />
                </div>
            </div>

            {/* Expanded Content - Darker Background for separation */}
            {expanded && (
                <div className="bg-surface border-t border-border p-4 animate-in slide-in-from-top-1 shadow-inner">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">

                        {/* Column 1: Source & License */}
                        <div className="space-y-3">
                            <div>
                                <span className="text-[10px] uppercase tracking-wider text-muted font-bold block mb-1">Source</span>
                                <div className="flex items-center gap-2">
                                    {pkg.repository && (
                                        <a
                                            href={pkg.repository}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-2 text-primary hover:underline min-w-0"
                                            onClick={e => e.stopPropagation()}
                                        >
                                            <Icon name="scene" size={12} className="flex-shrink-0" />
                                            <span className="text-xs truncate">{pkg.repository}</span>
                                        </a>
                                    )}

                                </div>
                            </div>

                            <div>
                                <span className="text-[10px] uppercase tracking-wider text-muted font-bold block mb-1">License</span>
                                <span className="font-mono text-xs text-main">{pkg.licenses}</span>
                            </div>
                        </div>

                        {/* Column 2: Publisher & Links */}
                        <div className="space-y-3">
                            {pkg.publisher && (
                                <div>
                                    <span className="text-[10px] uppercase tracking-wider text-muted font-bold block mb-1">Publisher</span>
                                    <div className="flex items-center gap-2 text-main">
                                        <Icon name="user" size={12} className="opacity-50" />
                                        <span className="truncate">{pkg.publisher}</span>
                                    </div>
                                </div>
                            )}

                            {/* Repository link moved to Source field */}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
