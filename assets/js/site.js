/* Air Bourne Air A/C & Heat: version 2.0 preview script.
   No network calls. Forms on this preview are simulated and send nothing. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  root.classList.add('js');

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }

  /* ---------- Main menu ---------- */
  var header = doc.querySelector('.site-header');
  var navToggle = doc.querySelector('.nav-toggle');
  var subs = doc.querySelectorAll('.has-sub');

  function setNav(open) {
    if (!header || !navToggle) { return; }
    header.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function closeSubs(except) {
    each(subs, function (li) {
      if (li === except) { return; }
      li.classList.remove('open');
      var b = li.querySelector('.sub-toggle');
      if (b) { b.setAttribute('aria-expanded', 'false'); }
    });
  }

  if (navToggle) {
    navToggle.addEventListener('click', function () {
      setNav(navToggle.getAttribute('aria-expanded') !== 'true');
    });
  }

  each(subs, function (li) {
    var b = li.querySelector('.sub-toggle');
    if (!b) { return; }
    b.addEventListener('click', function () {
      var open = !li.classList.contains('open');
      closeSubs(li);
      li.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  doc.addEventListener('click', function (e) {
    var t = e.target;
    if (t && t.closest && !t.closest('.has-sub')) { closeSubs(null); }
  });

  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') { return; }
    closeSubs(null);
    if (header && header.classList.contains('nav-open')) {
      setNav(false);
      if (navToggle) { navToggle.focus(); }
    }
  });

  /* ---------- Simulated forms: nothing is sent ---------- */
  each(doc.querySelectorAll('form[data-sim]'), function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var status = form.querySelector('.form-status');
      var groups = form.querySelectorAll('[data-require-one]');
      var missing = null;
      each(groups, function (g) {
        if (!missing && !g.querySelector('input:checked')) { missing = g; }
      });
      if (typeof form.checkValidity === 'function' && !form.checkValidity()) {
        if (typeof form.reportValidity === 'function') { form.reportValidity(); }
        return;
      }
      if (missing) {
        if (status) { status.textContent = 'Please choose at least one option above.'; }
        var first = missing.querySelector('input');
        if (first) { first.focus(); }
        return;
      }
      if (status) {
        status.textContent = form.getAttribute('data-sim-message') ||
          'Preview only: this form is simulated, so nothing was sent.';
        status.setAttribute('tabindex', '-1');
        status.focus();
      }
    });
  });

  /* ---------- Sideways scrollers (reviews, testimonials) ---------- */
  each(doc.querySelectorAll('[data-scroll]'), function (btn) {
    btn.addEventListener('click', function () {
      var target = doc.getElementById(btn.getAttribute('data-target'));
      if (!target) { return; }
      var first = target.firstElementChild;
      var step = first ? first.getBoundingClientRect().width + 16 : 320;
      var dir = btn.getAttribute('data-scroll') === 'prev' ? -1 : 1;
      if (typeof target.scrollBy === 'function') {
        target.scrollBy({ left: dir * step, behavior: 'smooth' });
      } else {
        target.scrollLeft += dir * step;
      }
    });
  });

  /* ---------- Site search (runs in the browser over this preview's pages) ---------- */
  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function searchPages(index, query) {
    var terms = String(query || '').toLowerCase().split(/\s+/).filter(function (t) { return t.length > 0; });
    if (!terms.length) { return []; }
    var out = [];
    index.forEach(function (page) {
      var title = page.t.toLowerCase();
      var text = page.x.toLowerCase();
      var score = 0;
      var ok = terms.every(function (term) {
        var inTitle = title.indexOf(term) !== -1;
        var pos = text.indexOf(term);
        if (!inTitle && pos === -1) { return false; }
        if (inTitle) { score += 10; }
        var n = 0;
        while (pos !== -1 && n < 50) { n += 1; pos = text.indexOf(term, pos + term.length); }
        score += n;
        return true;
      });
      if (ok) { out.push({ page: page, score: score }); }
    });
    out.sort(function (a, b) { return b.score - a.score || a.page.t.localeCompare(b.page.t); });
    return out;
  }

  function snippet(text, terms) {
    var lower = text.toLowerCase();
    var at = -1;
    terms.forEach(function (term) {
      var p = lower.indexOf(term);
      if (p !== -1 && (at === -1 || p < at)) { at = p; }
    });
    var start = Math.max(0, (at === -1 ? 0 : at) - 80);
    var end = Math.min(text.length, start + 220);
    var cut = (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
    var html = escapeHtml(cut);
    terms.forEach(function (term) {
      var safe = escapeHtml(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      html = html.replace(new RegExp('(' + safe + ')', 'gi'), '<mark>$1</mark>');
    });
    return html;
  }

  var resultsBox = doc.getElementById('search-results');
  if (resultsBox) {
    var q = '';
    try { q = new URLSearchParams(window.location.search).get('s') || ''; } catch (err) { q = ''; }
    each(doc.querySelectorAll('input[name="s"]'), function (input) { input.value = q; });
    var summary = doc.getElementById('search-summary');
    var index = window.ABA_SEARCH_INDEX || [];
    var base = root.getAttribute('data-root') || '';
    if (!q.trim()) {
      if (summary) { summary.textContent = 'Type a word or two above to search this preview.'; }
    } else {
      var found = searchPages(index, q);
      var terms = q.toLowerCase().split(/\s+/).filter(function (t) { return t.length > 0; });
      if (summary) {
        summary.textContent = found.length
          ? found.length + (found.length === 1 ? ' result for “' : ' results for “') + q + '”'
          : 'No results for “' + q + '”. Try a different word.';
      }
      var html = '';
      found.forEach(function (hit) {
        html += '<li><h3><a href="' + escapeHtml(base + hit.page.u) + '">' + escapeHtml(hit.page.t) +
          '</a></h3><p>' + snippet(hit.page.x, terms) + '</p></li>';
      });
      resultsBox.innerHTML = html;
    }
  }

  /* Exposed for the package's script tests (no effect on the page). */
  window.ABA_TEST = { searchPages: searchPages, snippet: snippet, escapeHtml: escapeHtml };
}());
