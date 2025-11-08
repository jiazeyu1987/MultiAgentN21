/** @type {import('tailwindcss').Config} */
module.exports = {
	darkMode: ['class'],
	content: [
		'./pages/**/*.{ts,tsx}',
		'./components/**/*.{ts,tsx}',
		'./app/**/*.{ts,tsx}',
		'./src/**/*.{ts,tsx}',
	],
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px',
			},
		},
		extend: {
			colors: {
				surface: {
					base: '#000000',
					'level-0': '#0a0a0a',
					'level-1': '#141414',
					'level-2': '#1e1e1e',
					'level-3': '#282828',
				},
				primary: {
					400: '#60a5fa',
					500: '#3b82f6',
					600: '#2563eb',
					DEFAULT: '#3b82f6',
				},
				secondary: {
					400: '#c084fc',
					500: '#a855f7',
					DEFAULT: '#a855f7',
				},
				semantic: {
					success: '#22c55e',
					warning: '#f59e0b',
					error: '#ef4444',
				},
				text: {
					primary: '#e4e4e7',
					secondary: '#a1a1aa',
					tertiary: '#71717a',
					disabled: '#52525b',
					'on-primary': '#ffffff',
				},
				border: {
					subtle: 'rgba(255, 255, 255, 0.1)',
					moderate: 'rgba(255, 255, 255, 0.15)',
					strong: 'rgba(255, 255, 255, 0.2)',
				},
			},
			fontFamily: {
				sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
				mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
			},
			fontSize: {
				hero: ['48px', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
				h1: ['32px', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
				h2: ['24px', { lineHeight: '1.3' }],
				h3: ['20px', { lineHeight: '1.4' }],
				'body-large': ['18px', { lineHeight: '1.6' }],
				body: ['16px', { lineHeight: '1.5' }],
				small: ['14px', { lineHeight: '1.5', letterSpacing: '0.01em' }],
				caption: ['12px', { lineHeight: '1.4', letterSpacing: '0.02em' }],
			},
			spacing: {
				1: '4px',
				2: '8px',
				3: '12px',
				4: '16px',
				5: '20px',
				6: '24px',
				8: '32px',
				10: '40px',
				12: '48px',
				16: '64px',
				20: '80px',
				24: '96px',
			},
			borderRadius: {
				sm: '8px',
				md: '12px',
				lg: '16px',
				xl: '20px',
				full: '9999px',
			},
			boxShadow: {
				'glow-button': '0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(59, 130, 246, 0.3)',
				'glow-card': '0 0 0 1px rgba(255, 255, 255, 0.1), 0 4px 12px rgba(0, 0, 0, 0.5)',
				'glow-success': '0 0 16px rgba(34, 197, 94, 0.4)',
				'glow-error': '0 0 16px rgba(239, 68, 68, 0.4)',
				'focus-ring': '0 0 0 4px rgba(59, 130, 246, 0.2)',
			},
			transitionDuration: {
				fast: '150ms',
				normal: '250ms',
				slow: '400ms',
			},
			keyframes: {
				'pulse-glow': {
					'0%, 100%': {
						transform: 'scale(1)',
						boxShadow: '0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(59, 130, 246, 0.3)',
					},
					'50%': {
						transform: 'scale(1.05)',
						boxShadow: '0 0 30px rgba(59, 130, 246, 0.7), 0 0 60px rgba(59, 130, 246, 0.5)',
					},
				},
				'typing-cursor': {
					'0%, 100%': { opacity: '1' },
					'50%': { opacity: '0' },
				},
				spin: {
					from: { transform: 'rotate(0deg)' },
					to: { transform: 'rotate(360deg)' },
				},
			},
			animation: {
				'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
				'typing-cursor': 'typing-cursor 1s infinite',
				spin: 'spin 1s linear infinite',
			},
		},
	},
	plugins: [require('tailwindcss-animate')],
}
