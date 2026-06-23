/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Design system tokens (README → Design System)
        primary: '#1B4965', // navy — trust, teks utama
        secondary: '#62B6CB', // sky — playful, narasi/audio
        accent: '#F4A261', // orange — energi, reward, CTA
        success: '#2A9D8F', // teal — benar, tangga
        danger: '#E76F51', // coral — ular/salah
        surface: '#F8F9FA', // light background
        'surface-dark': '#1A1A2E', // gameplay background
        muted: '#6C757D',
      },
      fontFamily: {
        heading: ['Nunito', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        card: '16px',
        btn: '24px',
      },
      spacing: {
        // base spacing 16px is Tailwind's `4`; expose touch target helper
        'touch': '48px',
      },
      minHeight: {
        'btn': '72px',
      },
    },
  },
  plugins: [],
};
