const config = {
  plugins: {
    // base: scan this project for class names even when Vite is started from another folder (Tailwind defaults to cwd).
    '@tailwindcss/postcss': { base: import.meta.dirname },
  },
};

export default config;
