import React from 'react';
import { Button } from '../../../ui/layout/Button';
import { Icon } from '../../../ui/typography/Icon';
import { Heading } from '../../../ui/typography/Heading';
import { Text } from '../../../ui/typography/Text';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../../../ui/navigation/Tabs';
import { Breadcrumbs } from '../../../ui/navigation/Breadcrumbs';
import { Alert } from '../../../ui/feedback/Alert';
import { EmptyState } from '../../../ui/feedback/EmptyState';
import { toast } from '../../../ui/feedback/Toast';
import { StandardViewLayout } from '../../../components/StandardViewLayout';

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
                                <Button variant="primary">Primary</Button>
                                <Button variant="secondary">Secondary</Button>
                                <Button variant="ghost">Ghost Button</Button>
                                <Button variant="danger">Danger Action</Button>
                            </div>
                        </div>

                        {/* Sizes */}
                        <div className="flex flex-col gap-4 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">Sizing modifiers</h3>
                            <div className="flex items-center flex-wrap gap-3">
                                <Button size="standard">Standard</Button>
                                <Button size="sm">Small (sm)</Button>
                                <Button size="xs">Extra Small (xs)</Button>
                            </div>
                        </div>

                        {/* States */}
                        <div className="flex flex-col gap-4 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">States & Loading</h3>
                            <div className="flex flex-wrap gap-3">
                                <Button loading>Loading State</Button>
                                <Button disabled>Disabled Button</Button>
                                <Button active variant="ghost">Active / Selected</Button>
                            </div>
                        </div>

                        {/* Icons & Tabs */}
                        <div className="flex flex-col gap-4 p-5 bg-surface rounded-lg border border-border">
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-2">Special Contexts</h3>
                            <div className="flex flex-wrap gap-3">
                                <Button icon="add">With Icon</Button>
                                <Button variant="icon" icon="settings" title="Icon Only" />
                                <Button isTab active>Active Tab</Button>
                                <Button isTab>Inactive Tab</Button>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Icons Section */}
                <section className="flex flex-col gap-6">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Iconography</h2>
                    <div className="p-5 bg-surface rounded-lg border border-border">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                            <div className="flex flex-col items-center gap-2 p-4 border border-muted/20 rounded">
                                <Icon name="scene" variant="roomy" />
                                <span className="text-xs font-mono">variant="roomy" (32px)</span>
                            </div>
                            <div className="flex flex-col items-center gap-2 p-4 border border-muted/20 rounded">
                                <Icon name="scene" variant="tight" />
                                <span className="text-xs font-mono">variant="tight" (16px)</span>
                            </div>
                            <div className="flex flex-col items-center gap-2 p-4 border border-muted/20 rounded">
                                <Icon name="generate" className="animate-spin" variant="roomy" />
                                <span className="text-xs font-mono">Animated Spinner</span>
                            </div>
                            <div className="flex flex-col items-center gap-2 p-4 border border-muted/20 rounded">
                                <Icon name="visible" color="var(--color-primary)" />
                                <span className="text-xs font-mono">Custom Color</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Forms Section */}
                <section className="flex flex-col gap-6 ">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Form System</h2>
                    <div className="p-8 bg-surface rounded-lg border border-border max-w-xl">
                        <form className="standard-form" onSubmit={e => e.preventDefault()}>
                            <div className="form-group">
                                <label className="form-label">Sprite Name</label>
                                <input className="input" placeholder="e.g. Hero_Idle" />
                                <span className="form-text">Unique identifier for the layer</span>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Behavior Description</label>
                                <textarea className="input h-24" placeholder="Describe the motion..." />
                            </div>

                            <div className="flex gap-3 justify-end mt-4">
                                <Button>Discard</Button>
                                <Button variant="primary" icon="save">Save Properties</Button>
                            </div>
                        </form>
                    </div>
                </section>

                {/* Colors Section */}
                <section className="flex flex-col gap-6 mb-20">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Theme Palette</h2>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        <div className="h-24 rounded-lg border border-border flex flex-col items-center justify-center bg-primary text-on-primary">
                            <span className="text-xs font-bold">Primary</span>
                        </div>
                        <div className="h-24 rounded-lg border border-border flex flex-col items-center justify-center bg-surface text-main">
                            <span className="text-xs font-bold">Surface</span>
                        </div>
                        <div className="h-24 rounded-lg border border-border flex flex-col items-center justify-center bg-elevated text-main">
                            <span className="text-xs font-bold">Elevated</span>
                        </div>
                        <div className="h-24 rounded-lg border border-border flex flex-col items-center justify-center bg-error text-white">
                            <span className="text-xs font-bold">Error</span>
                        </div>
                        <div className="h-24 rounded-lg border border-border flex flex-col items-center justify-center bg-selection-accent text-main">
                            <span className="text-xs font-bold">Selection</span>
                        </div>
                    </div>
                </section>

                {/* Typography Section */}
                <section className="flex flex-col gap-6">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Typography</h2>
                    <div className="p-5 bg-surface rounded-lg border border-border flex flex-col gap-4">
                        <Heading variant="h1">Heading 1</Heading>
                        <Heading variant="h2">Heading 2</Heading>
                        <Heading variant="h3">Heading 3</Heading>
                        <Text>Body text (base) - The quick brown fox jumps over the lazy dog.</Text>
                        <Text variant="sm">Small text (sm) - Suitable for less emphasized content.</Text>
                        <Text variant="muted">Muted text - For secondary information or metadata.</Text>
                    </div>
                </section>

                {/* Navigation Section */}
                <section className="flex flex-col gap-6">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Navigation</h2>
                    <div className="p-5 bg-surface rounded-lg border border-border flex flex-col gap-6">
                        <div>
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-3">Tabs</h3>
                            <Tabs defaultValue="account" className="w-[400px]">
                                <TabsList>
                                    <TabsTrigger value="account">Account</TabsTrigger>
                                    <TabsTrigger value="password">Password</TabsTrigger>
                                </TabsList>
                                <TabsContent value="account">Make changes to your account here.</TabsContent>
                                <TabsContent value="password">Change your password here.</TabsContent>
                            </Tabs>
                        </div>
                        <div>
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-3">Breadcrumbs</h3>
                            <Breadcrumbs items={[
                                { label: 'Home', href: '#' },
                                { label: 'Library', href: '#' },
                                { label: 'Scene 1', href: '#' }, // Last item is current
                            ]} />
                        </div>
                    </div>
                </section>

                {/* Feedback Section */}
                <section className="flex flex-col gap-6 mb-10">
                    <h2 className="text-lg font-semibold border-l-4 border-primary pl-4">Feedback</h2>
                    <div className="p-5 bg-surface rounded-lg border border-border flex flex-col gap-6">
                        <div>
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-3">Alerts</h3>
                            <div className="flex flex-col gap-3">
                                <Alert variant="info" title="Information">This is a standard info alert.</Alert>
                                <Alert variant="warning" title="Warning">Proceed with caution.</Alert>
                                <Alert variant="error" title="Error">Something went wrong.</Alert>
                                <Alert variant="success" title="Success">Operation completed successfully.</Alert>
                            </div>
                        </div>
                        <div>
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-3">Empty State</h3>
                            <EmptyState
                                icon="scene"
                                title="No Scenes Found"
                                description="Create a new scene to get started."
                                action={<Button size="sm" variant="primary">Create Scene</Button>}
                            />
                        </div>
                        <div>
                            <h3 className="text-sm uppercase tracking-wider text-subtle mb-3">Toasts</h3>
                            <div className="flex gap-3">
                                <Button size="sm" onClick={() => toast.success('Success event!')}>Trigger Success</Button>
                                <Button size="sm" variant="secondary" onClick={() => toast.error('Error event!')}>Trigger Error</Button>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </StandardViewLayout>
    );
};
