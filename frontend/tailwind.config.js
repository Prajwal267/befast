/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // BEFAST brand teal (#0a9396), taken from the original site
        primary: {
          50: "#e6f7f7", 100: "#ccefef", 200: "#99dfdf", 300: "#66cfcf", 400: "#33bfbf",
          500: "#0a9396", 600: "#087578", 700: "#06585a", 800: "#043a3c", 900: "#021d1e",
        },
        secondary: {
          50: "#f0fdf9", 100: "#ccfbef", 200: "#99f6df", 300: "#5ceaca", 400: "#2dd4b7",
          500: "#14b8a6", 600: "#0d9488", 700: "#0f766e", 800: "#115e59", 900: "#134e4a",
        },
        healthcare: { light: "#e9f3f3", accent: "#0a9396", dark: "#1e293b", muted: "#64748b" },
        // aliases used by the booking app screens
        brand: {
          50: "#e6f7f7", 100: "#ccefef", 200: "#99dfdf", 500: "#0a9396", 600: "#087578",
          700: "#06585a", 800: "#043a3c", 900: "#021d1e",
        },
        ink: "#1e293b",
        paper: "#f8fafb",
        sun: "#f59e0b",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        heading: ["Poppins", "system-ui", "sans-serif"],
        display: ["Poppins", "system-ui", "sans-serif"],
      },
      boxShadow: {
        soft: "0 4px 20px rgba(10, 147, 150, 0.1)",
        card: "0 4px 25px rgba(0, 0, 0, 0.08)",
        "card-hover": "0 8px 40px rgba(10, 147, 150, 0.15)",
      },
    },
  },
  plugins: [],
};
