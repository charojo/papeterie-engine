/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                // Backgrounds
                'bg-base': 'var(--color-bg-base)',
                'bg-surface': 'var(--color-bg-surface)',
                'bg-elevated': 'var(--color-bg-elevated)',
                'bg-accent': 'var(--color-bg-accent)',
                'bg-glass': 'var(--color-bg-surface-glass)',

                // Text
                'text-main': 'var(--color-text-main)',
                'text-muted': 'var(--color-text-muted)',
                'text-subtle': 'var(--color-text-subtle)',
                'text-on-primary': 'var(--color-text-on-primary)',

                // Brand
                primary: {
                    DEFAULT: 'var(--color-primary)',
                    glow: 'var(--color-primary-glow)',
                    subtle: 'var(--color-primary-subtle)',
                    muted: 'var(--color-primary-muted)',
                },

                // Semantic
                danger: {
                    DEFAULT: 'var(--color-danger)',
                    muted: 'var(--color-danger-muted)',
                },
                selection: {
                    accent: 'var(--color-selection-accent)',
                    glow: 'var(--color-selection-glow)',
                },

                // Borders
                border: {
                    DEFAULT: 'var(--color-border)',
                    muted: 'var(--color-border-muted)',
                    glass: 'var(--border-glass)',
                },
                divider: 'var(--color-divider)',
            },
            fontFamily: {
                sans: ['Inter', 'system-ui', 'sans-serif'],
            },
            boxShadow: {
                'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37), inset 0 0 0 1px rgba(255, 255, 255, 0.05)',
                'primary': 'var(--shadow-primary)',
            }
        },
    },
    plugins: [],
}
