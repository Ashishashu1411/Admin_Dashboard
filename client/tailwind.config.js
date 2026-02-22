export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#0f172a",
        accent: "#0ea5e9"
      },
      boxShadow: {
        glass: "0 8px 32px rgba(15, 23, 42, 0.22)"
      },
      borderRadius: {
        xl2: "1.25rem"
      }
    }
  },
  plugins: []
};
