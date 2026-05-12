/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0f172a",
        ocean: "#0f4c81",
        surf: "#1f8ed8",
        mist: "#eff6ff",
        sand: "#fff8eb",
        slateblue: "#31506f",
      },
      boxShadow: {
        panel: "0 24px 80px rgba(15, 23, 42, 0.14)",
      },
      backgroundImage: {
        mesh:
          "radial-gradient(circle at top left, rgba(31, 142, 216, 0.22), transparent 30%), radial-gradient(circle at 85% 10%, rgba(249, 168, 37, 0.18), transparent 24%), radial-gradient(circle at bottom right, rgba(15, 76, 129, 0.18), transparent 36%)",
      },
      fontFamily: {
        display: ["Space Grotesk", "sans-serif"],
        body: ["Plus Jakarta Sans", "sans-serif"],
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(16px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        rise: "rise 0.55s ease-out both",
      },
    },
  },
  plugins: [],
};
