import { useState } from 'react';
import { toast } from 'sonner';
import { API_BASE } from '../../../config';

// UI Primitives
import { Page } from '../../../ui/layout/Page';
import { Card } from '../../../ui/layout/Card';
import { Stack } from '../../../ui/layout/Stack';
import { Inline } from '../../../ui/layout/Inline';
import { Button } from '../../../ui/layout/Button';
import { Input } from '../../../ui/forms/Input';
import { FormRow } from '../../../ui/forms/FormRow';
import { Icon } from '../../../ui/typography/Icon';
import { Text } from '../../../ui/typography/Text';

export function LoginView({ onLogin }) {
    const [isRegistering, setIsRegistering] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [username, setUsername] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);

        const endpoint = isRegistering ? '/auth/register' : '/auth/login';
        const body = isRegistering
            ? { username, email, password }
            : { email, password };

        try {
            const res = await fetch(`${API_BASE}${endpoint}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.detail || 'Authentication failed');
            }

            if (isRegistering) {
                toast.success('Registration successful! Please login.');
                setIsRegistering(false);
            } else {
                toast.success('Welcome back!');
                onLogin(data);
            }
        } catch (err) {
            toast.error(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex items-center justify-center min-h-screen bg-bg-base p-6">
            <Card className="flex min-h-[500px] w-full max-w-4xl overflow-hidden p-0 border-border/50 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Left Side: Local Theater (Quick Entry) */}
                <div className="relative w-1/2 p-10 flex flex-col items-center justify-center bg-primary-muted overflow-hidden">
                    <div className="absolute inset-0 bg-radial-gradient from-primary/20 to-transparent blur-3xl opacity-50 pointer-events-none" />

                    <Stack gap={6} align="center" className="relative z-10 text-center">
                        <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center border border-white/20 shadow-lg mb-2">
                            <Icon name="scenes" size={32} className="text-white" />
                        </div>

                        <Stack gap={2}>
                            <h2 className="text-xl font-bold tracking-tight text-text-main">Local Theater</h2>
                            <Text variant="muted">
                                The professional workspace.
                                <br />
                                <span className="opacity-70 text-xs">Work offline with local assets.</span>
                            </Text>
                        </Stack>

                        <Button
                            variant="primary"
                            className="w-full max-w-[280px]"
                            size="lg"
                            onClick={() => onLogin({ user: { username: 'Guest' }, access_token: 'default', type: 'local' })}
                        >
                            Enter Local Theater
                        </Button>
                    </Stack>
                </div>

                <div className="w-[1px] bg-border/20 self-stretch" />

                {/* Right Side: Cloud Theater (Login/Register) */}
                <div className="w-1/2 p-10 flex flex-col justify-center bg-bg-surface-glass">
                    <Stack gap={8} align="center">
                        <Stack gap={2} align="center" className="text-center">
                            <h2 className="text-2xl font-bold tracking-tight">
                                {isRegistering ? 'New Playwright' : 'Cloud Theater'}
                            </h2>
                            <Text variant="muted" className="opacity-60">
                                {isRegistering ? 'Sync across your devices.' : 'Login to access project assets.'}
                            </Text>
                        </Stack>

                        <form onSubmit={handleSubmit} className="w-full max-w-[320px]">
                            <Stack gap={4}>
                                {isRegistering && (
                                    <FormRow label="Username" required>
                                        <Input
                                            placeholder="The Playwright"
                                            value={username}
                                            onChange={e => setUsername(e.target.value)}
                                            required
                                        />
                                    </FormRow>
                                )}

                                <FormRow label="Email Address" required>
                                    <Input
                                        type="email"
                                        placeholder="curtain@call.com"
                                        value={email}
                                        onChange={e => setEmail(e.target.value)}
                                        required
                                    />
                                </FormRow>

                                <FormRow
                                    label={
                                        <Inline justify="between" className="w-full">
                                            <span>Password</span>
                                            {!isRegistering && (
                                                <Button variant="ghost" size="xs" type="button" className="text-primary/60 hover:text-primary">
                                                    Forgot?
                                                </Button>
                                            )}
                                        </Inline>
                                    }
                                    required
                                >
                                    <Input
                                        type="password"
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        required
                                    />
                                </FormRow>

                                <Button
                                    type="submit"
                                    variant="secondary"
                                    className="w-full mt-2"
                                    loading={loading}
                                    icon="login"
                                >
                                    {isRegistering ? 'Create Account' : 'Sign In'}
                                </Button>
                            </Stack>
                        </form>

                        <Inline gap={1} align="center" justify="center">
                            <Text variant="xs" className="opacity-50">
                                {isRegistering ? 'Cast member?' : "New here?"}
                            </Text>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="text-primary font-medium p-0 h-auto"
                                onClick={() => setIsRegistering(!isRegistering)}
                            >
                                {isRegistering ? 'Sign In' : 'Sign Up'}
                            </Button>
                        </Inline>
                    </Stack>
                </div>
            </Card>
        </div>
    );
}

