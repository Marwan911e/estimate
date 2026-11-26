// Apply the saved theme before the first paint, so dark mode does not flash white.
// Kept in its own file (not inline) so the Content-Security-Policy can stay strict (nginx.conf).
try {
  var saved = localStorage.getItem('estimate-theme')
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
} catch {
  // Storage is blocked (private window): keep the default light theme.
}
