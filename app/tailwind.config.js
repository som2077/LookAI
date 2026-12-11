/** @type {import('tailwindcss').Config} */
module.exports = {
  // NOTE: Update this to include the paths to all files that contain Nativewind classes.
  content: ["./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter_400Regular", "sans-serif"],
        regular: ["Inter_400Regular", "sans-serif"],
        medium: ["Inter_500Medium", "sans-serif"],
        semibold: ["Inter_600SemiBold", "sans-serif"],
        bold: ["Inter_700Bold", "sans-serif"],
        extrabold: ["Inter_800ExtraBold", "sans-serif"],
        black: ["Inter_900Black", "sans-serif"],
        bricolage: ["Inter_700Bold", "sans-serif"],
      },
    },
  },
  plugins: [],
};
