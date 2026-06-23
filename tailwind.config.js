/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Renders real SF Pro on macOS/iOS, Inter elsewhere.
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"SF Pro Display"',
          'Inter',
          'system-ui',
          'sans-serif',
        ],
        mono: ['"SF Mono"', 'ui-monospace', '"JetBrains Mono"', 'monospace'],
      },
      colors: {
        // Apple system palette
        ink: {
          DEFAULT: '#1c1c1e',
          secondary: '#3c3c43',
          tertiary: '#8e8e93',
        },
        surface: {
          DEFAULT: '#ffffff',
          grouped: '#f2f2f7',
          raised: '#ffffff',
        },
        separator: 'rgba(60,60,67,0.18)',
        sys: {
          blue: '#007aff',
          green: '#34c759',
          red: '#ff3b30',
          orange: '#ff9500',
          yellow: '#ffcc00',
          teal: '#5ac8fa',
          indigo: '#5856d6',
          purple: '#af52de',
          gray: '#8e8e93',
        },
      },
      borderRadius: {
        sheet: '20px',
        card: '16px',
      },
      boxShadow: {
        card: '0 4px 20px rgba(0,0,0,0.08), 0 1px 3px rgba(0,0,0,0.06)',
        sheet: '0 -8px 40px rgba(0,0,0,0.12)',
        pill: '0 2px 10px rgba(0,0,0,0.10)',
        pin: '0 6px 16px rgba(0,0,0,0.25)',
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.6' },
          '50%': { transform: 'scale(1.6)', opacity: '0' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        breathe: 'breathe 2.2s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
