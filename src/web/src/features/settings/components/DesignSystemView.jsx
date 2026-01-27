import React from 'react';
import { Button } from '../../../ui/layout/Button';
import { Icon } from '../../../ui/typography/Icon';
import { Heading } from '../../../ui/typography/Heading';
import { Text } from '../../../ui/typography/Text';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../ui/navigation/Tabs';
import { Breadcrumbs } from '../../../ui/navigation/Breadcrumbs';
import { Alert } from '../../../ui/feedback/Alert';
import { EmptyState } from '../../../ui/feedback/EmptyState';
import { StandardViewLayout } from '../../../components/StandardViewLayout';

/**
 * Enhanced wrapper for design system tokens that shows technical details on hover
 */
const TokenInfo = ({ title, variable, value, children, position = 'top' }) => {
    const positionClasses = {
        top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
        bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
        left: 'right-full top-1/2 -translate-y-1/2 mr-2',
        right: 'left-full top-1/2 -translate-y-1/2 ml-2'
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(variable);
        // Simple visual feedback could be added here if needed
    };

    return (
        <div className="group relative">
            {children}
            <div className={`absolute ${positionClasses[position]} w-max p-2.5 bg-surface border border-border rounded-md shadow-xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all pointer-events-none group-hover:pointer-events-auto z-50`}>
                <div className="flex flex-col gap-1 text-[11px] font-mono whitespace-nowrap">
                    <div className="flex items-center justify-between gap-4 mb-0.5">
                        <span className="text-primary font-bold uppercase tracking-widest text-[9px]">{title}</span>
                        {value && (
                            <div className="flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full border border-border" style={{ backgroundColor: value.startsWith('#') || value.startsWith('rgba') ? value : 'transparent' }} />
                                <span className="text-subtle">{value}</span>
                            </div>
                        )}
                    </div>
                    <button
                        onClick={copyToClipboard}
                        className="text-left text-main bg-elevated/50 px-1.5 py-0.5 rounded border border-border/50 hover:bg-primary-subtle hover:border-primary/50 transition-colors cursor-pointer"
                        title="Click to copy variable"
                    >
                        {variable}
                    </button>
                </div>
            </div>
        </div>
    );
};

export const DesignSystemView = ({ onBack }) => {
    return (
        <StandardViewLayout
            title="Papeterie Design System"
            description="Universal visual standards and component gallery"
            icon="app"
            onClose={onBack}
        >
            <div className="flex flex-col gap-10">
                {/* Buttons Section */}
                <section className="flex flex-col gap-6">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Buttons</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* Variants */}
                        <div className="flex flex-col gap-4 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">Variants</h3>
                            <div className="flex flex-wrap gap-3">
                                <TokenInfo title="Primary Button" variable='variant="primary"'>
                                    <Button variant="primary">Primary</Button>
                                </TokenInfo>
                                <TokenInfo title="Secondary Button" variable='variant="secondary"'>
                                    <Button variant="secondary">Secondary</Button>
                                </TokenInfo>
                                <TokenInfo title="Ghost Button" variable='variant="ghost"'>
                                    <Button variant="ghost">Ghost Button</Button>
                                </TokenInfo>
                                <TokenInfo title="Danger Button" variable='variant="danger"'>
                                    <Button variant="danger">Danger Action</Button>
                                </TokenInfo>
                            </div>
                        </div>

                        {/* Sizes */}
                        <div className="flex flex-col gap-4 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">Sizing modifiers</h3>
                            <div className="flex items-center flex-wrap gap-3">
                                <TokenInfo title="Standard Size" variable='size="standard"'>
                                    <Button size="standard">Standard</Button>
                                </TokenInfo>
                                <TokenInfo title="Small Size" variable='size="sm"'>
                                    <Button size="sm">Small (sm)</Button>
                                </TokenInfo>
                                <TokenInfo title="Extra Small" variable='size="xs"'>
                                    <Button size="xs">Extra Small (xs)</Button>
                                </TokenInfo>
                            </div>
                        </div>

                        {/* States */}
                        <div className="flex flex-col gap-4 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">States & Loading</h3>
                            <div className="flex flex-wrap gap-3">
                                <TokenInfo title="Loading State" variable="loading={true}">
                                    <Button loading>Loading State</Button>
                                </TokenInfo>
                                <TokenInfo title="Disabled State" variable="disabled={true}">
                                    <Button disabled>Disabled Button</Button>
                                </TokenInfo>
                                <TokenInfo title="Active State" variable="active={true}">
                                    <Button active variant="ghost">Active / Selected</Button>
                                </TokenInfo>
                            </div>
                        </div>

                        {/* Icons & Tabs */}
                        <div className="flex flex-col gap-4 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">Special Contexts</h3>
                            <div className="flex flex-wrap gap-3">
                                <TokenInfo title="With Icon" variable='icon="add"'>
                                    <Button icon="add">With Icon</Button>
                                </TokenInfo>
                                <TokenInfo title="Icon Only" variable='variant="icon" icon="settings"'>
                                    <Button variant="icon" icon="settings" title="Icon Only" />
                                </TokenInfo>
                                <TokenInfo title="Navigation Tab" variable="isTab active">
                                    <Button isTab active>Active Tab</Button>
                                </TokenInfo>
                                <TokenInfo title="Inactive Tab" variable="isTab">
                                    <Button isTab>Inactive Tab</Button>
                                </TokenInfo>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Icons Section */}
                <section className="flex flex-col gap-6">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Iconography</h2>
                    <div className="p-5 bg-surface rounded-lg border border-border">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <TokenInfo title="Roomy Icon" variable='variant="roomy"' value="32px">
                                <div className="flex flex-col items-center gap-2 p-4 border border-muted/20 rounded hover:bg-elevated/20 transition-colors">
                                    <Icon name="scene" variant="roomy" />
                                    <span className="text-xs font-mono">roomy</span>
                                </div>
                            </TokenInfo>
                            <TokenInfo title="Tight Icon" variable='variant="tight"' value="16px">
                                <div className="flex flex-col items-center gap-2 p-4 border border-muted/20 rounded hover:bg-elevated/20 transition-colors">
                                    <Icon name="scene" variant="tight" />
                                    <span className="text-xs font-mono">tight</span>
                                </div>
                            </TokenInfo>
                            <TokenInfo title="Animation" variable='className="animate-spin"'>
                                <div className="flex flex-col items-center gap-2 p-4 border border-muted/20 rounded hover:bg-elevated/20 transition-colors">
                                    <Icon name="generate" className="animate-spin" variant="roomy" />
                                    <span className="text-xs font-mono">Animated</span>
                                </div>
                            </TokenInfo>
                            <TokenInfo title="Themed Color" variable='color="var(--color-primary)"'>
                                <div className="flex flex-col items-center gap-2 p-4 border border-muted/20 rounded hover:bg-elevated/20 transition-colors">
                                    <Icon name="visible" color="var(--color-primary)" />
                                    <span className="text-xs font-mono">Color Token</span>
                                </div>
                            </TokenInfo>
                        </div>
                    </div>
                </section>

                {/* Core Tokens Section */}
                <section className="flex flex-col gap-6">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Core Tokens</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                        <TokenInfo title="Primary" variable="var(--color-primary)">
                            <div className="h-12 rounded bg-primary border border-border flex items-center justify-center">
                                <span className="text-[10px] font-bold text-on-primary">PRIMARY</span>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Selection" variable="var(--color-selection-accent)">
                            <div className="h-12 rounded bg-selection-accent border border-border flex items-center justify-center">
                                <span className="text-[10px] font-bold text-black">SELECT</span>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Error" variable="var(--color-danger)">
                            <div className="h-12 rounded bg-error border border-border flex items-center justify-center">
                                <span className="text-[10px] font-bold text-white">ERROR</span>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Base BG" variable="var(--color-bg-base)">
                            <div className="h-12 rounded bg-base border border-border flex items-center justify-center">
                                <span className="text-[10px] font-bold">BASE</span>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Surface BG" variable="var(--color-bg-surface)">
                            <div className="h-12 rounded bg-surface border border-border flex items-center justify-center">
                                <span className="text-[10px] font-bold">SURFACE</span>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Elevated BG" variable="var(--color-bg-elevated)">
                            <div className="h-12 rounded bg-elevated border border-border flex items-center justify-center">
                                <span className="text-[10px] font-bold">ELEVATED</span>
                            </div>
                        </TokenInfo>
                    </div>
                </section>

                {/* Contrast Matrix Section */}
                <section className="flex flex-col gap-6">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Contrast Matrix</h2>
                        <span className="text-xs text-subtle">Check readability across background tokens</span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full border-collapse border border-border bg-surface rounded-lg overflow-hidden">
                            <thead>
                                <tr className="bg-elevated/50">
                                    <th className="p-3 text-left text-xs font-mono border-b border-border">BG \ Text</th>
                                    {['Main', 'Muted', 'Subtle', 'Primary'].map(t => (
                                        <th key={t} className="p-3 text-left text-xs font-mono border-b border-border">{t}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {[
                                    { label: 'Base', class: 'bg-base' },
                                    { label: 'Surface', class: 'bg-surface' },
                                    { label: 'Elevated', class: 'bg-elevated' },
                                    { label: 'Glass', class: 'bg-surface/70 backdrop-blur-md' }
                                ].map(bg => (
                                    <tr key={bg.label}>
                                        <td className="p-3 text-xs font-bold border-b border-r border-border bg-elevated/20">{bg.label}</td>
                                        <td className={`p-4 border-b border-border ${bg.class}`}>
                                            <span className="text-main">Readable Content</span>
                                        </td>
                                        <td className={`p-4 border-b border-border ${bg.class}`}>
                                            <span className="text-muted">Secondary Metadata</span>
                                        </td>
                                        <td className={`p-4 border-b border-border ${bg.class}`}>
                                            <span className="text-subtle">Subtle Details</span>
                                        </td>
                                        <td className={`p-4 border-b border-border ${bg.class}`}>
                                            <span className="text-primary font-semibold">Primary Accent</span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                {/* Selection & States Section */}
                <section className="flex flex-col gap-6">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Selection & Interactive States</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Selected Card */}
                        <div className="flex flex-col gap-3 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">Interactive Cards</h3>
                            <div className="flex gap-4">
                                <div className="card-interactive selected p-4 flex-1 flex flex-col gap-2">
                                    <span className="text-xs font-bold text-primary">SELECTED</span>
                                    <Heading variant="h3">Active Card</Heading>
                                    <Text variant="sm">Uses --color-selection-accent and shadow-glow.</Text>
                                </div>
                                <div className="card-interactive p-4 flex-1 flex flex-col gap-2">
                                    <span className="text-xs font-bold text-subtle">DEFAULT</span>
                                    <Heading variant="h3">Normal Card</Heading>
                                    <Text variant="sm">Standard border and background.</Text>
                                </div>
                            </div>
                        </div>

                        {/* List Selection */}
                        <div className="flex flex-col gap-3 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">List Selection</h3>
                            <div className="flex flex-col border border-border rounded overflow-hidden">
                                <div className="p-3 bg-primary-subtle border-l-4 border-primary flex justify-between items-center">
                                    <span className="text-sm font-medium">Selected Item (Subtle)</span>
                                    <Icon name="visible" variant="tight" color="var(--color-primary)" />
                                </div>
                                <div className="p-3 hover:bg-elevated/50 transition-colors border-t border-border/50">
                                    <span className="text-sm">Hovered Item</span>
                                </div>
                                <div className="p-3 border-t border-border/50">
                                    <span className="text-sm text-muted">Normal Item</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Typography Section */}
                <section className="flex flex-col gap-6">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Typography Scaling</h2>
                    <div className="p-5 bg-surface rounded-lg border border-border flex flex-col gap-2">
                        <TokenInfo title="Hero Header" variable="variant='h1'" value="2rem (32px) | main" position="right">
                            <div className="p-2 -m-2 rounded hover:bg-elevated/30 transition-colors w-fit">
                                <Heading variant="h1">Heading 1</Heading>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Section Title" variable="variant='h2'" value="1.5rem (24px) | main" position="right">
                            <div className="p-2 -m-2 rounded hover:bg-elevated/30 transition-colors w-fit">
                                <Heading variant="h2">Heading 2</Heading>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Subsection" variable="variant='h3'" value="1.125rem (18px) | main" position="right">
                            <div className="p-2 -m-2 rounded hover:bg-elevated/30 transition-colors w-fit">
                                <Heading variant="h3">Heading 3</Heading>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Main Content" variable="variant='base'" value="1rem (16px) | main" position="right">
                            <div className="p-2 -m-2 rounded hover:bg-elevated/30 transition-colors">
                                <Text>Body text (base) - The quick brown fox jumps over the lazy dog.</Text>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Small Detail" variable="variant='sm'" value="0.875rem (14px) | muted" position="right">
                            <div className="p-2 -m-2 rounded hover:bg-elevated/30 transition-colors">
                                <Text variant="sm">Small text (sm) - Suitable for less emphasized content.</Text>
                            </div>
                        </TokenInfo>
                        <TokenInfo title="Metadata" variable="variant='muted'" value="Opacity 0.6 | subtle" position="right">
                            <div className="p-2 -m-2 rounded hover:bg-elevated/30 transition-colors">
                                <Text variant="muted">Muted text - For secondary information or metadata.</Text>
                            </div>
                        </TokenInfo>
                    </div>
                </section>

                {/* Form System */}
                <section className="flex flex-col gap-6 ">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Form System</h2>
                    <div className="p-8 bg-surface rounded-lg border border-border max-w-xl">
                        <form className="standard-form" onSubmit={e => e.preventDefault()}>
                            <div className="form-group">
                                <TokenInfo title="Input Label" variable="className='form-label'" position="right">
                                    <label className="form-label">Sprite Name</label>
                                </TokenInfo>
                                <TokenInfo title="Text Input" variable="className='input'" position="bottom">
                                    <input className="input" placeholder="e.g. Hero_Idle" />
                                </TokenInfo>
                                <TokenInfo title="Helper Text" variable="className='form-text'" position="right">
                                    <span className="form-text">Unique identifier for the layer</span>
                                </TokenInfo>
                            </div>

                            <div className="flex gap-3 justify-end mt-4">
                                <Button>Discard</Button>
                                <Button variant="primary" icon="save">Save Properties</Button>
                            </div>
                        </form>
                    </div>
                </section>

                <div className="h-20" /> {/* Spacer */}
            </div>
        </StandardViewLayout>
    );
};
