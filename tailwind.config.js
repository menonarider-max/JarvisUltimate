/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Art Deco Color Palette
        gold: {
          50: '#fffef7',
          100: '#fffbeb',
          200: '#fef3c7',
          300: '#fde68a',
          400: '#f4e4bc',
          500: '#d4af37',
          600: '#b8941f',
          700: '#92661a',
          800: '#78531c',
          900: '#633a16',
        },
        navy: {
          50: '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#243447',
          600: '#1a2332',
          700: '#0f1419',
          800: '#0c1015',
          900: '#080a0e',
        },
        artdeco: {
          primary: '#d4af37',
          secondary: '#f4e4bc',
          dark: '#0f1419',
          darker: '#1a2332',
          accent: '#243447',
        }
      },
      fontFamily: {
        'display': ['Playfair Display', 'serif'],
        'sans': ['Montserrat', 'sans-serif'],
      },
      backgroundImage: {
        'art-deco-gradient': 'linear-gradient(135deg, #0f1419 0%, #1a2332 50%, #243447 100%)',
        'gold-gradient': 'linear-gradient(135deg, #d4af37 0%, #f4e4bc 50%, #d4af37 100%)',
        'art-deco-pattern': `
          radial-gradient(circle at 50% 50%, transparent 30%, rgba(212, 175, 55, 0.1) 31%, rgba(212, 175, 55, 0.1) 32%, transparent 33%),
          radial-gradient(circle at 50% 50%, transparent 45%, rgba(212, 175, 55, 0.08) 46%, rgba(212, 175, 55, 0.08) 47%, transparent 48%)
        `
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-in',
        'slide-in': 'slideIn 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'pulse-gold': 'pulseGold 3s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideIn: {
          '0%': { transform: 'translateY(-10px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0.95)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        pulseGold: {
          '0%, 100%': { transform: 'scale(1)' },
          '50%': { transform: 'scale(1.05)' },
        }
      }
    },
  },
  plugins: [],
}