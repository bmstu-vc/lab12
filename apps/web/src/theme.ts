import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

const config = defineConfig({
  globalCss: {
    "html, body": {
      minHeight: "100%",
      bg: "#f4ece2",
      color: "#16120f",
    },
    body: {
      margin: 0,
      fontFamily: "'Avenir Next', 'Trebuchet MS', 'Segoe UI', sans-serif",
      backgroundImage: [
        "radial-gradient(circle at top left, rgba(196, 106, 61, 0.18), transparent 26%)",
        "radial-gradient(circle at 85% 15%, rgba(17, 99, 89, 0.16), transparent 22%)",
        "linear-gradient(180deg, #fbf7f0 0%, #f4ece2 45%, #efe3d4 100%)",
      ].join(", "),
      backgroundAttachment: "fixed",
    },
    "#root": {
      minHeight: "100vh",
    },
    "a": {
      color: "inherit",
      textDecoration: "none",
    },
    "::selection": {
      background: "rgba(196, 106, 61, 0.28)",
      color: "#16120f",
    },
  },
  theme: {
    tokens: {
      colors: {
        brand: {
          50: { value: "#fff6ef" },
          100: { value: "#fde5d6" },
          200: { value: "#f8c2a3" },
          300: { value: "#ef9568" },
          400: { value: "#de7346" },
          500: { value: "#c45f36" },
          600: { value: "#9f4727" },
          700: { value: "#7e351f" },
          800: { value: "#5d2618" },
          900: { value: "#39150f" },
        },
        pine: {
          50: { value: "#eefbf8" },
          100: { value: "#d2f1eb" },
          200: { value: "#9fe0d5" },
          300: { value: "#6ccbbd" },
          400: { value: "#35ad9f" },
          500: { value: "#1b8f82" },
          600: { value: "#116359" },
          700: { value: "#0d4b43" },
          800: { value: "#0a3731" },
          900: { value: "#082521" },
        },
      },
      shadows: {
        float: { value: "0 28px 80px rgba(52, 35, 18, 0.16)" },
        panel: { value: "0 18px 40px rgba(62, 37, 18, 0.11)" },
      },
      radii: {
        panel: { value: "28px" },
      },
    },
  },
});

export const system = createSystem(defaultConfig, config);
