import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // CASTLY brand palette
        teal: {
          50: '#f0fdfa',
          100: '#ccfbf1',
          200: '#99f6e4',
          300: '#5eead4',
          400: '#2dd4bf',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
          800: '#115e59',
          900: '#134e4a',
          950: '#042f2e',
        },
        navy: {
          50: '#f0f4ff',
          100: '#e0eaff',
          200: '#c7d9fe',
          300: '#a5bbfc',
          400: '#818cf8',
          500: '#1e3a5f',
          600: '#162d4a',
          700: '#0f2238',
          800: '#091829',
          900: '#050f1a',
          950: '#020810',
        },
        amber: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
        castly: {
          primary: '#0d9488',    // deep teal
          secondary: '#1e3a5f',  // navy
          accent: '#f59e0b',     // amber gold
          surface: '#0f2238',
          muted: '#64748b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Playfair Display', 'serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      backgroundImage: {
        'gradient-water': 'linear-gradient(135deg, #042f2e 0%, #0f2238 50%, #1e3a5f 100%)',
        'gradient-dawn': 'linear-gradient(180deg, #f59e0b 0%, #0d9488 50%, #0f2238 100%)',
        'gradient-card': 'linear-gradient(135deg, rgba(13,148,136,0.1) 0%, rgba(30,58,95,0.2) 100%)',
      },
      animation: {
        'ripple': 'ripple 2s ease-in-out infinite',
        'fade-in': 'fadeIn 0.3s ease-in-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'score-pulse': 'scorePulse 2s ease-in-out infinite',
      },
      keyframes: {
        ripple: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.5' },
          '50%': { transform: 'scale(1.5)', opacity: '0' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scorePulse: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(13,148,136,0.4)' },
          '50%': { boxShadow: '0 0 0 10px rgba(13,148,136,0)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}

export default config
