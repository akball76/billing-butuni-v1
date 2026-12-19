// Apply both theme selectors together so legacy screens and new components agree.
function applyAppTheme(theme) {
  const light = theme === 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('light-theme', light);
  document.body?.classList.toggle('light-theme', light);
  document.querySelectorAll('.theme-toggle-btn').forEach(button => {
    button.title = light ? 'Ganti ke mode gelap' : 'Ganti ke mode terang';
    button.setAttribute('aria-pressed', String(!light));
    const icon = button.querySelector('.theme-toggle-icon');
    if (icon) icon.className = 'bi theme-toggle-icon ' + (light ? 'bi-sun-fill' : 'bi-moon-stars-fill');
  });
}

function toggleAppTheme() {
  const theme = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  applyAppTheme(theme);
  try { localStorage.setItem('app-theme', theme); } catch { /* Session-only preference */ }
}

(() => {
  let theme = 'light';
  try { if (localStorage.getItem('app-theme') === 'dark') theme = 'dark'; } catch {}
  applyAppTheme(theme);
  document.addEventListener('DOMContentLoaded', () => applyAppTheme(document.documentElement.dataset.theme));
})();
