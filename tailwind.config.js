/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./404.html",
    "./home/**/*.html",
    "./lineage/**/*.html",
    "./services/**/*.html",
    "./donate/**/*.html",
    "./media/**/*.html",
    "./contact/**/*.html",
    "./assets/js/**/*.js"
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Cinzel Decorative"', 'serif'],
        heading: ['"Rozha One"', 'serif'],
        accent: ['"Marcellus"', 'serif'],
        body: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        serif: ['"Marcellus"', 'Georgia', 'serif']
      },
      height: {
        '88': '22rem'
      },
      scale: {
        '102': '1.02'
      }
    }
  },
  plugins: []
};
