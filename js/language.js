/* Offline-first language layer. No translation API or network translation calls. */
(() => {
  'use strict';
  const LANG_KEY = 'nursing-law-language';
  const ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  const SKIP = 'script,style,noscript,code,pre,textarea,.lang-switch,#lang-notice';
  const originals = new WeakMap();
  let dictionary = {};
  let current = 'vi';
  let observer;
  const $ = id => document.getElementById(id);

  function rememberText(node) {
    if (!originals.has(node)) originals.set(node, { text: node.nodeValue, attrs: null });
  }
  function rememberAttr(el, name) {
    let record = originals.get(el);
    if (!record) { record = { text: null, attrs: {} }; originals.set(el, record); }
    if (!record.attrs) record.attrs = {};
    if (!(name in record.attrs)) record.attrs[name] = el.getAttribute(name);
  }
  function translateText(node) {
    if (!node || node.nodeType !== Node.TEXT_NODE || !node.nodeValue.trim()) return;
    const parent = node.parentElement;
    if (parent?.closest(SKIP) || parent?.closest('[contenteditable="true"]')) return;
    rememberText(node);
    const original = originals.get(node).text;
    const lead = original.match(/^\s*/)?.[0] || '';
    const tail = original.match(/\s*$/)?.[0] || '';
    const core = original.slice(lead.length, original.length - tail.length);
    node.nodeValue = lead + (current === 'en' ? (dictionary[core] || core) : core) + tail;
  }
  function translateElement(el) {
    if (!el || el.nodeType !== Node.ELEMENT_NODE || el.closest?.(SKIP)) return;
    for (const name of ATTRS) {
      if (!el.hasAttribute(name)) continue;
      rememberAttr(el, name);
      const original = originals.get(el).attrs[name];
      const key = (original || '').trim();
      if (current === 'vi') el.setAttribute(name, original);
      else if (dictionary[key]) el.setAttribute(name, dictionary[key]);
    }
  }
  function scan(root) {
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(translateText);
    if (root.querySelectorAll) root.querySelectorAll('*').forEach(translateElement);
  }
  function setStatus() {
    const notice = $('lang-notice');
    if (!notice) return;
    if (current === 'en') {
      notice.textContent = 'Offline English interface enabled. Specialist content still needs a complete, reviewed translation pack.';
      notice.hidden = false;
    } else notice.hidden = true;
  }
  function updateButtons() {
    $('lang-vi')?.setAttribute('aria-pressed', String(current === 'vi'));
    $('lang-en')?.setAttribute('aria-pressed', String(current === 'en'));
    document.documentElement.lang = current;
    document.title = current === 'en' ? 'Nursing Law Learning Resource' : 'Học liệu pháp luật điều dưỡng';
  }
  async function setLanguage(next) {
    current = next === 'en' ? 'en' : 'vi';
    try { localStorage.setItem(LANG_KEY, current); } catch (_) {}
    if (current === 'en' && !Object.keys(dictionary).length) {
      try {
        const response = await fetch('data/en.json');
        if (!response.ok) throw new Error('Cannot load data/en.json');
        const pack = await response.json();
        dictionary = pack.translations || {};
      } catch (error) {
        current = 'vi';
        alert('Could not load the local English language file. Please open the site through a web server and check data/en.json.');
      }
    }
    updateButtons();
    scan(document.body);
    document.querySelectorAll('template').forEach(t => scan(t.content));
    setStatus();
  }
  $('lang-vi')?.addEventListener('click', () => setLanguage('vi'));
  $('lang-en')?.addEventListener('click', () => setLanguage('en'));
  observer = new MutationObserver(records => {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType === Node.TEXT_NODE) translateText(node);
      else if (node.nodeType === Node.ELEMENT_NODE) scan(node);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  try { current = localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'vi'; } catch (_) {}
  updateButtons();
  if (current === 'en') setLanguage('en');
})();
