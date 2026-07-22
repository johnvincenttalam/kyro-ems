import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        "2xl": "1440px",
      },
    },
    extend: {
      fontFamily: {
        // One face, two roles. Geist is drawn for interfaces at 13–14px, so it
        // carries both body and headings — `display` stays as a separate token
        // only so a future brand face can be swapped in for headings alone.
        sans: [
          "Geist",
          "Inter",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        display: [
          "Geist",
          "Inter",
          "system-ui",
          "-apple-system",
          "sans-serif",
        ],
        mono: [
          "Geist Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        // The active module's identity hue, composed from the --accent-h /
        // --accent-s that AppLayout publishes and the per-theme lightness in
        // index.css. Spelling it as a real colour means `bg-hue`, `text-hue`,
        // `border-hue/25` — and, crucially, opacity modifiers — instead of the
        // unreadable `bg-[hsl(var(--accent-h)_var(--accent-s)_var(--accent-l)/0.12)]`
        // that was spreading through the codebase.
        //
        // `hue` is for marks (chart bars, rails, glyphs); `hue-ink` is for TEXT
        // on a page/card surface, which needs a darker value to clear AA.
        hue: {
          DEFAULT:
            "hsl(var(--accent-h) var(--accent-s) var(--accent-l) / <alpha-value>)",
          ink: "hsl(var(--accent-h) var(--accent-s) var(--accent-ink-l) / <alpha-value>)",
        },
        // Semantic status colors. `DEFAULT` is the solid (dots, bars, filled
        // chips); `muted` is the tint; `ink` is TEXT on that tint — see the
        // note in index.css for why text needs its own value.
        present: {
          DEFAULT: "hsl(var(--present))",
          foreground: "hsl(var(--present-foreground))",
          muted: "hsl(var(--present-muted))",
          ink: "hsl(var(--present-ink))",
        },
        absent: {
          DEFAULT: "hsl(var(--absent))",
          foreground: "hsl(var(--absent-foreground))",
          muted: "hsl(var(--absent-muted))",
          ink: "hsl(var(--absent-ink))",
        },
        late: {
          DEFAULT: "hsl(var(--late))",
          foreground: "hsl(var(--late-foreground))",
          muted: "hsl(var(--late-muted))",
          ink: "hsl(var(--late-ink))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        // Elevation is carried by the border and the surface step, not by a
        // shadow — a shadow is invisible on a true-black page anyway. `soft` is
        // a whisper that keeps a white card from looking pasted onto #fafafa;
        // `elevated` is reserved for things that genuinely float (popovers,
        // dialogs, the mobile drawer).
        soft: "0 1px 2px 0 rgb(0 0 0 / 0.04)",
        elevated: "0 8px 30px 0 rgb(0 0 0 / 0.12)",
        ring: "0 0 0 3px hsl(var(--ring) / 0.25)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(2px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "indeterminate-progress": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(400%)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 200ms ease-out",
        shimmer: "shimmer 1.6s linear infinite",
        "indeterminate-progress": "indeterminate-progress 1.4s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
};

export default config;
