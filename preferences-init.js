// Set the stored appearance before the first paint.
(() => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('muqawalat-preferences-v1')) || {}; } catch {}
  const lang = saved.language === 'en' ? 'en' : 'ar';
  const theme = ['light', 'dark', 'system'].includes(saved.theme) ? saved.theme : 'light';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.dataset.themePreference = theme;
  document.documentElement.dataset.theme = theme === 'system' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : theme;
})();
