/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink:          "#0f172a",
        "ink-sec":    "#64748b",
        border:       "#e2e8f0",
        surface:      "#f8fafc",
        accent:       "#4f46e5",
        "accent-h":   "#4338ca",
        // category tints  [bg, text]
        "cat-music-bg":      "#eef2ff",
        "cat-music-tx":      "#3730a3",
        "cat-conference-bg": "#ecfdf5",
        "cat-conference-tx": "#065f46",
        "cat-sports-bg":     "#fff7ed",
        "cat-sports-tx":     "#9a3412",
        "cat-comedy-bg":     "#fdf2f8",
        "cat-comedy-tx":     "#9d174d",
        "cat-theatre-bg":    "#f5f3ff",
        "cat-theatre-tx":    "#5b21b6",
        "cat-food-bg":       "#fefce8",
        "cat-food-tx":       "#854d0e",
        "cat-film-bg":       "#f0f9ff",
        "cat-film-tx":       "#075985",
      },
      fontWeight: {
        400: "400",
        500: "500",
        600: "600",
      },
      borderRadius: {
        card: "10px",
        btn:  "8px",
      },
      boxShadow: {
        card:       "0 1px 3px rgba(15,23,42,0.08)",
        "card-h":   "0 4px 12px rgba(15,23,42,0.10)",
      },
    },
  },
  plugins: [],
};
