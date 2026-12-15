/* family-names.js: keeps the kids' names off public screens on Dad Arcade's family pages
   (Morning Drive, Secret Spot, Hollywood Studios Star Hunt).

   Public visitors see stand-ins ("Big Sis", "Little Bro") everywhere the names would appear,
   including the daily questions. On the family's own devices, open any family page once with
   ?family=on, or tap a page title 7 times quickly, and the real names show again on that device.
   ?family=off turns it back off. Load this in <head>, before the page's own scripts. */
(function () {
  var KEY = 'dadarcade.family';
  var NAMES = [['Claire', 'Big Sis'], ['Connor', 'Little Bro']];
  var on = false;
  try {
    var q = new URLSearchParams(location.search).get('family');
    if (q === 'on') localStorage.setItem(KEY, '1');
    if (q === 'off') localStorage.removeItem(KEY);
    if (q) {
      var u = new URL(location.href);
      u.searchParams.delete('family');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    }
    on = localStorage.getItem(KEY) === '1';
  } catch (e) {}
  window.DADARCADE_FAMILY = on;

  // Public mode swaps real names for stand-ins; family mode swaps any stand-in in the page back.
  var swaps = NAMES.map(function (n) {
    var from = on ? n[1] : n[0], to = on ? n[0] : n[1];
    return [new RegExp('\\b' + from + '\\b', 'g'), to];
  });
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  var ATTRS = ['aria-label', 'alt', 'title', 'placeholder'];
  function fix(s) { for (var i = 0; i < swaps.length; i++) s = s.replace(swaps[i][0], swaps[i][1]); return s; }
  function fixText(node) {
    var p = node.parentNode;
    if (p && SKIP[p.nodeName]) return;
    var v = node.data, w = fix(v);
    if (w !== v) node.data = w;
  }
  function fixAttrs(el) {
    if (!el.getAttribute || SKIP[el.nodeName]) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute(ATTRS[i]);
      if (a) { var b = fix(a); if (b !== a) el.setAttribute(ATTRS[i], b); }
    }
  }
  function walk(root) {
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    fixAttrs(root);
    var tw = document.createTreeWalker(root, 1 | 4, null), n;
    while ((n = tw.nextNode())) { if (n.nodeType === 3) fixText(n); else fixAttrs(n); }
  }
  new MutationObserver(function (list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'characterData') fixText(m.target);
      else if (m.type === 'attributes') fixAttrs(m.target);
      else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
    }
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  document.addEventListener('DOMContentLoaded', function () { walk(document.body); });

  // Seven quick taps on a page title turn family names on for this device (only on, so a
  // curious kid can't switch their names off by accident; use ?family=off for that).
  var taps = [];
  document.addEventListener('click', function (e) {
    if (on || !e.target || !e.target.closest || !e.target.closest('h1, .title, .names')) return;
    var now = Date.now();
    taps = taps.filter(function (t) { return now - t < 4000; });
    taps.push(now);
    if (taps.length >= 7) { try { localStorage.setItem(KEY, '1'); } catch (err) {} location.reload(); }
  }, true);
})();
