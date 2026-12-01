import type { Config } from 'tailwindcss';
import { colors } from './src/theme/tokens';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        crypt: colors.crypt,
        tomb: colors.tomb,
        slab: colors.slab,
        bone: colors.bone,
        ash: colors.ash,
        emerald: { DEFAULT: colors.emerald, deep: colors.emeraldDeep },
        amber: { DEFAULT: colors.amber },
        blood: colors.blood,
        ink: colors.inkOnAccent,
      },
      fontFamily: {
        gothic: ['"Georgia"', '"Times New Roman"', 'serif'],
        code: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      keyframes: {
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-4px)' },
          '75%': { transform: 'translateX(4px)' },
        },
        banish: {
          '0%': { opacity: '1', transform: 'translateY(0) scale(1)' },
          '100%': { opacity: '0', transform: 'translateY(-48px) scale(1.4)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        shake: 'shake 0.4s ease-in-out',
        banish: 'banish 0.9s ease-out forwards',
        float: 'float 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
