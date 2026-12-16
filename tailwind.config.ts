import type { Config } from 'tailwindcss'

const config: Config = {
  darkMode: ['class'],
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['var(--font-display)', 'Impact', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        // Theme-aware: the stops are CSS variables swapped per theme (see the
        // [data-theme] blocks in app/globals.css).
        'theme-sunrise':
          'linear-gradient(135deg, rgb(var(--c-sun)) 0%, rgb(var(--c-warm)) 45%, rgb(var(--c-accent)) 100%)',
        'theme-btn': 'linear-gradient(90deg, rgb(var(--c-accent)) 0%, rgb(var(--c-accent-2)) 100%)',
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))'
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)'
      },
      colors: {
        // Public-site theme tokens. Each one is an "R G B" triplet in a CSS
        // variable (--c-*) so opacity modifiers keep working
        // (`bg-theme-accent/20`). The values change with `data-theme`
        // (vice | doomsday | dune) — see app/globals.css.
        theme: {
          night: 'rgb(var(--c-night) / <alpha-value>)', // page background
          deep: 'rgb(var(--c-deep) / <alpha-value>)', // darkest silhouettes
          card: 'rgb(var(--c-card) / <alpha-value>)', // raised surface
          'card-deep': 'rgb(var(--c-card-deep) / <alpha-value>)',
          line: 'rgb(var(--c-line) / <alpha-value>)', // borders
          haze: 'rgb(var(--c-haze) / <alpha-value>)', // muted text
          'haze-dim': 'rgb(var(--c-haze-dim) / <alpha-value>)',
          cream: 'rgb(var(--c-cream) / <alpha-value>)', // soft light text
          accent: 'rgb(var(--c-accent) / <alpha-value>)', // primary brand colour
          'accent-hover': 'rgb(var(--c-accent-hover) / <alpha-value>)',
          'accent-soft': 'rgb(var(--c-accent-soft) / <alpha-value>)',
          'accent-2': 'rgb(var(--c-accent-2) / <alpha-value>)',
          'on-accent': 'rgb(var(--c-on-accent) / <alpha-value>)', // text on an accent fill
          warm: 'rgb(var(--c-warm) / <alpha-value>)',
          sun: 'rgb(var(--c-sun) / <alpha-value>)',
          cool: 'rgb(var(--c-cool) / <alpha-value>)',
          'cool-soft': 'rgb(var(--c-cool-soft) / <alpha-value>)',
        },
        // Legacy keys from the GTA VI pass: existing classes such as
        // `hover:border-brand-magenta` keep resolving, now theme-aware.
        brand: {
          cyan: 'rgb(var(--c-cool) / <alpha-value>)',
          indigo: 'rgb(var(--c-accent) / <alpha-value>)',
          'indigo-hover': 'rgb(var(--c-accent-hover) / <alpha-value>)',
          magenta: 'rgb(var(--c-accent) / <alpha-value>)',
          'magenta-hover': 'rgb(var(--c-accent-hover) / <alpha-value>)',
        },
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))'
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))'
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))'
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))'
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))'
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))'
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))'
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))'
        }
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
}
export default config
