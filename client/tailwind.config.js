/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'sans-serif'],
      },
      colors: {
        primary: {
          DEFAULT: '#046bd2',
          hover: '#045cb4',
          light: '#ebefff',
          foreground: '#ffffff',
        },
        secondary: {
          DEFAULT: '#f0f4ff',
          foreground: '#0d1c2e',
        },
        surface: {
          DEFAULT: '#f8f9ff',
          dim: '#ccdbf3',
          bright: '#f8f9ff',
        },
        muted: {
          DEFAULT: '#f1f5f9',
          foreground: '#64748b',
        },
        accent: {
          DEFAULT: '#f0f4ff',
          foreground: '#0d1c2e',
        },
        destructive: {
          DEFAULT: '#ef4444',
          foreground: '#ffffff',
        },
        border: '#e2e8f0',
        input: '#e2e8f0',
        ring: '#046bd2',
        success: {
          DEFAULT: '#10b981',
          light: '#d1fae5',
          foreground: '#065f46',
        },
        warning: {
          DEFAULT: '#f59e0b',
          light: '#fef3c7',
          foreground: '#92400e',
        },
        info: {
          DEFAULT: '#3b82f6',
          light: '#dbeafe',
          foreground: '#1e40af',
        },
        orange: {
          DEFAULT: '#f97316',
          light: '#ffedd5',
          foreground: '#9a3412',
        },
      },
      borderRadius: {
        sm: '0.25rem',
        DEFAULT: '0.5rem',
        md: '0.75rem',
        lg: '1rem',
        xl: '1.5rem',
        full: '9999px',
      },
      boxShadow: {
        'card': '0px 1px 3px rgba(15, 23, 42, 0.05)',
        'card-hover': '0px 10px 15px -3px rgba(15, 23, 42, 0.1)',
        'modal': '0px 25px 50px -12px rgba(15, 23, 42, 0.25)',
      },
      spacing: {
        'unit': '4px',
        'xs': '4px',
        'sm': '8px',
        'md': '16px',
        'lg': '24px',
        'xl': '32px',
        'xxl': '48px',
      },
      fontSize: {
        'display-lg': ['3rem', { lineHeight: '3.75rem', fontWeight: '700', letterSpacing: '-0.02em' }],
        'headline-lg': ['2rem', { lineHeight: '2.5rem', fontWeight: '700', letterSpacing: '-0.01em' }],
        'headline-md': ['1.5rem', { lineHeight: '2rem', fontWeight: '600' }],
        'title-lg': ['1.25rem', { lineHeight: '1.75rem', fontWeight: '600' }],
        'body-lg': ['1.125rem', { lineHeight: '1.75rem', fontWeight: '400' }],
        'body-md': ['1rem', { lineHeight: '1.5rem', fontWeight: '400' }],
        'label-md': ['0.875rem', { lineHeight: '1.25rem', fontWeight: '500', letterSpacing: '0.01em' }],
        'label-sm': ['0.75rem', { lineHeight: '1rem', fontWeight: '600', letterSpacing: '0.05em' }],
      },
    },
  },
  plugins: [],
}
