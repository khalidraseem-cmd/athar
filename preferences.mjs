import {translateText} from './translations.mjs';

const root = document.documentElement;
const storageKey = 'muqawalat-preferences-v1';
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const originals = new WeakMap();
const attributeOriginals = new WeakMap();
const attributes = ['aria-label', 'placeholder', 'title'];
const ignored = 'script,style,textarea,[translate="no"],[data-user-text]';
let observer;
let language = root.lang === 'en' ? 'en' : 'ar';
let theme = root.dataset.themePreference || 'light';
export const currentLanguage = () => language;
export const t = text => translateText(text, language);
const isDark = () => root.dataset.theme === 'dark';
const moon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5Z"/></svg>';
const sun = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>';

function observe() {
  observer?.observe(root, {subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes});
}

// Only the view is localized. Canonical option values and input drafts are untouched.
// Remember the source text so switching back is lossless, including open dialogs.
export function localize(scope = document) {
  observer?.disconnect();
  const elements = scope.querySelectorAll ? [...scope.querySelectorAll('*')] : [];
  if(scope.nodeType === 1) elements.unshift(scope);
  for(const element of elements) {
    if(element.closest(ignored)) continue;
    if(element.tagName === 'OPTION' && !element.hasAttribute('value')) element.setAttribute('value', element.textContent);
    let record = attributeOriginals.get(element);
    if(!record) { record = {}; attributeOriginals.set(element, record); }
    for(const attribute of attributes) {
      if(!element.hasAttribute(attribute)) continue;
      const current = element.getAttribute(attribute);
      if(!record[attribute] || current !== record[attribute].rendered) record[attribute] = {source: current};
      const next = t(record[attribute].source);
      record[attribute].rendered = next;
      if(current !== next) element.setAttribute(attribute, next);
    }
  }
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  let node;
  while((node = walker.nextNode())) {
    if(!node.parentElement || node.parentElement.closest(ignored)) continue;
    let record = originals.get(node);
    if(!record || node.nodeValue !== record.rendered) record = {source: node.nodeValue};
    const next = t(record.source);
    record.rendered = next;
    originals.set(node, record);
    if(node.nodeValue !== next) node.nodeValue = next;
  }
  observe();
}

function refreshControls() {
  for(const button of document.querySelectorAll('[data-preference="language"]')) {
    button.textContent = language === 'ar' ? 'EN' : 'عربي';
    button.lang = language === 'ar' ? 'en' : 'ar';
    button.setAttribute('aria-label', language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    button.title = language === 'ar' ? 'Switch to English' : 'التبديل إلى العربية';
  }
  for(const button of document.querySelectorAll('[data-preference="theme"]')) {
    button.innerHTML = isDark() ? sun : moon;
    button.setAttribute('aria-label', t(isDark() ? 'تفعيل الوضع الفاتح' : 'تفعيل الوضع الداكن'));
    button.title = button.getAttribute('aria-label');
    button.setAttribute('aria-pressed', String(isDark()));
  }
  for(const select of document.querySelectorAll('[data-preference-select="language"]')) select.value = language;
  for(const select of document.querySelectorAll('[data-preference-select="theme"]')) select.value = theme;
}

function applyPreferences(persist = true) {
  root.lang = language;
  root.dir = language === 'ar' ? 'rtl' : 'ltr';
  root.dataset.themePreference = theme;
  root.dataset.theme = theme === 'system' ? (systemTheme.matches ? 'dark' : 'light') : theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark() ? '#101c24' : '#142d35');
  document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content', language === 'en' ? 'Nasaq' : 'نسق');
  document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.setAttribute('content', isDark() ? 'black-translucent' : 'default');
  refreshControls();
  localize();
  if(persist) {
    try { localStorage.setItem(storageKey, JSON.stringify({language, theme})); }
    catch {
      let status = document.querySelector('#preference-status');
      if(!status) { status = document.createElement('p'); status.id = 'preference-status'; status.className = 'preference-status'; status.setAttribute('role','status'); document.body.append(status); }
      status.textContent = t('تعذّر حفظ التفضيلات. ستُستخدم حتى إغلاق الصفحة.');
    }
  }
}

export function mountPreferences() {
  document.querySelectorAll('.appearance-controls,.appearance-settings').forEach(node=>node.remove());
  const controls = document.createElement('div');
  controls.className = 'appearance-controls'; controls.setAttribute('translate','no');
  controls.innerHTML = '<button type="button" class="round-btn language-switch" data-preference="language"></button><button type="button" class="round-btn" data-preference="theme"></button>';
  document.querySelector('.top-actions')?.prepend(controls);
  if(document.querySelector('.settings-grid')) {
    const card = document.createElement('section'); card.className = 'panel appearance-settings';
    card.innerHTML = '<div class="panel-head"><h2>اللغة والمظهر</h2></div><div class="panel-body"><div class="form-grid"><label class="field">اللغة<select data-preference-select="language"><option value="ar" lang="ar" translate="no">العربية</option><option value="en" lang="en" translate="no">English</option></select></label><label class="field">المظهر<select data-preference-select="theme"><option value="light">فاتح</option><option value="dark">داكن</option><option value="system">حسب الجهاز</option></select></label></div><p class="small muted" style="margin-top:16px">تُحفظ اختيارات اللغة والمظهر على هذا الجهاز تلقائيًا.</p></div>';
    document.querySelector('.settings-grid').before(card);
  }
  applyPreferences(false);
}

document.addEventListener('click', event => {
  const preference = event.target.closest('[data-preference]')?.dataset.preference;
  if(!preference) return;
  if(preference === 'language') language = language === 'ar' ? 'en' : 'ar';
  if(preference === 'theme') theme = isDark() ? 'light' : 'dark';
  applyPreferences();
});
document.addEventListener('change', event => {
  const preference = event.target.dataset.preferenceSelect;
  if(preference === 'language' && ['ar','en'].includes(event.target.value)) language = event.target.value;
  else if(preference === 'theme' && ['light','dark','system'].includes(event.target.value)) theme = event.target.value;
  else return;
  applyPreferences();
});
systemTheme.addEventListener('change', () => { if(theme === 'system') applyPreferences(false); });
window.addEventListener('storage', event => {
  if(event.key !== storageKey) return;
  try { const next=JSON.parse(event.newValue)||{}; language=next.language==='en'?'en':'ar'; theme=['light','dark','system'].includes(next.theme)?next.theme:'light'; applyPreferences(false); } catch {}
});
observer = new MutationObserver(() => localize());
observe();
