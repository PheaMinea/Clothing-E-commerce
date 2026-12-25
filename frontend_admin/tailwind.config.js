/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./src/**/*.{js,jsx,ts,tsx}', './public/index.html'],
  theme: {
    extend: {
      colors: {
        discount: '#9B2C2C',
        success: '#15803D',
        warning: '#B45309',
        error: '#DC2626',
        // Keep legacy utility classes aligned with the shared muted-brown accent.
        indigo: {
          50: '#F8F6F2',
          100: '#F0ECE5',
          200: '#E5DED4',
          300: '#D3C5B5',
          400: '#B7A48F',
          500: '#8B735B',
          600: '#78634F',
          700: '#655240',
          800: '#504134',
          900: '#3B3027',
          950: '#29211B',
        },
        purple: {
          50: '#F8F6F2',
          100: '#F0ECE5',
          200: '#E5DED4',
          300: '#D3C5B5',
          400: '#B7A48F',
          500: '#8B735B',
          600: '#78634F',
          700: '#655240',
          800: '#504134',
          900: '#3B3027',
          950: '#29211B',
        },
        slate: {
          50: '#F5F6F8',
          100: '#F1F3F6',
          200: '#E5E7EB',
          300: '#94A3B8',
          400: '#64748B',
          500: '#64748B',
          600: '#475569',
          700: '#334155',
          800: '#1E293B',
          900: '#172033',
          950: '#111827',
        },
        ember: {
          DEFAULT: '#8B735B',
          soft: '#B7A48F',
          deep: '#655240',
        },
        saffron: {
          DEFAULT: '#E89A24',
          soft: '#FCC95B',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Khmer', 'Khmer OS Content', 'Segoe UI', 'sans-serif'],
        display: ['Inter', 'Noto Sans Khmer', 'Khmer OS Content', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 24px 70px -30px rgba(0, 0, 0, 0.85)',
        ember: '0 14px 32px -14px rgba(235, 93, 54, 0.55)',
        gold: '0 14px 32px -16px rgba(232, 154, 36, 0.45)',
      },
      backgroundImage: {
        'grain': 'radial-gradient(rgba(255,255,255,0.055) 1px, transparent 1px)',
      },
    },
  },
  plugins: [],
};
