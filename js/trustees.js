(function () {
  'use strict';

  var root = document.querySelector('[data-directory]');
  if (!root) return;

  var cards = Array.prototype.slice.call(root.querySelectorAll('.trustee-card'));
  var sections = Array.prototype.slice.call(root.querySelectorAll('.trust-block'));
  var empties = Array.prototype.slice.call(root.querySelectorAll('[data-empty]'));
  var search = document.getElementById('trusteeSearch');
  var status = document.getElementById('trusteeStatus');
  var countEl = document.getElementById('trusteeCount');
  var clearBtn = document.getElementById('clearFilters');
  var allBtn = document.getElementById('toggleAllTrustees');
  var toolbar = document.getElementById('dirToolbar');
  var trustBtns = Array.prototype.slice.call(root.querySelectorAll('[data-trust-filter]'));
  var wingBtns = Array.prototype.slice.call(root.querySelectorAll('[data-wing-filter]'));

  var state = { q: '', trust: 'all', wing: 'all' };

  var index = cards.map(function (card) {
    var toggle = card.querySelector('[data-toggle]');
    var nameEl = card.querySelector('.card-name');
    var roleEl = card.querySelector('.card-role');
    var duties = Array.prototype.slice.call(card.querySelectorAll('.duty-list li')).map(function (li) {
      return li.textContent;
    });
    return {
      card: card,
      toggle: toggle,
      trust: card.getAttribute('data-trust') || '',
      wings: (card.getAttribute('data-wings') || '').split(/\s+/).filter(Boolean),
      haystack: [nameEl ? nameEl.textContent : '', roleEl ? roleEl.textContent : ''].concat(duties).join(' ').toLowerCase()
    };
  });

  function matches(item) {
    if (state.trust !== 'all' && item.trust !== state.trust) return false;
    if (state.wing !== 'all' && item.wings.indexOf(state.wing) === -1) return false;
    if (state.q) {
      var terms = state.q.split(/\s+/).filter(Boolean);
      for (var i = 0; i < terms.length; i++) {
        if (item.haystack.indexOf(terms[i]) === -1) return false;
      }
    }
    return true;
  }

  function setOpen(card, open) {
    var toggle = card.querySelector('[data-toggle]');
    var panel = card.querySelector('.card-panel');
    if (!toggle || !panel) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
    card.classList.toggle('is-open', open);
  }

  function isOpen(card) {
    var toggle = card.querySelector('[data-toggle]');
    return !!toggle && toggle.getAttribute('aria-expanded') === 'true';
  }

  function apply() {
    var shown = 0;
    var perTrust = { a: 0, b: 0 };

    index.forEach(function (item) {
      var visible = matches(item);
      item.card.hidden = !visible;
      item.card.classList.toggle('is-match', visible && (state.q !== '' || state.wing !== 'all'));
      if (visible) {
        shown++;
        if (item.trust === 'a' || item.trust === 'b') perTrust[item.trust]++;
      }
    });

    sections.forEach(function (section) {
      var trust = section.getAttribute('data-trust-section');
      var n = perTrust[trust] || 0;
      var heading = section.querySelector('.board-count');
      if (heading) heading.textContent = String(n);
      section.hidden = n === 0;
      var empty = section.querySelector('[data-empty]');
      if (empty) empty.hidden = n !== 0;
    });

    var filtering = state.q !== '' || state.trust !== 'all' || state.wing !== 'all';
    if (countEl) countEl.textContent = String(shown);
    if (clearBtn) clearBtn.hidden = !filtering;
    root.classList.toggle('is-filtering', filtering);
    if (toolbar) toolbar.classList.toggle('has-active', filtering);

    syncButtons(trustBtns, 'trust', state.trust);
    syncButtons(wingBtns, 'wing', state.wing);

    if (allBtn) {
      var anyClosed = cards.some(function (c) { return !c.hidden && !isOpen(c); });
      allBtn.setAttribute('aria-expanded', anyClosed ? 'false' : 'true');
      var labelKey = anyClosed ? 'trusteesUi.expandAll' : 'trusteesUi.collapseAll';
      allBtn.setAttribute('data-i18n', labelKey);
      var label = translate(labelKey, anyClosed ? 'Expand all' : 'Collapse all');
      allBtn.textContent = label;
    }
  }

  function syncButtons(buttons, kind, value) {
    buttons.forEach(function (btn) {
      var attr = kind === 'trust' ? 'data-trust-filter' : 'data-wing-filter';
      btn.setAttribute('aria-pressed', btn.getAttribute(attr) === value ? 'true' : 'false');
    });
  }

  function translate(key, fallback) {
    try {
      if (window.i18n && typeof window.i18n.t === 'function') {
        var value = window.i18n.t(key);
        if (value && value !== key) return value;
      }
    } catch (e) { /* ignore */ }
    return fallback;
  }

  function focusMatches() {
    var first = index.find(function (item) { return !item.card.hidden; });
    if (!first) return;
    first.card.classList.add('is-flash');
    setTimeout(function () { first.card.classList.remove('is-flash'); }, 900);
    if (first.toggle) first.toggle.focus({ preventScroll: true });
  }

  function applyWingFilter(wing) {
    state.wing = wing;
    state.q = '';
    if (search) search.value = '';
    if (wing !== 'all') {
      index.forEach(function (item) {
        if (matches(item)) setOpen(item.card, true);
      });
    }
    apply();
    var firstSection = sections.find(function (s) { return !s.hidden; });
    if (firstSection) firstSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  root.addEventListener('click', function (event) {
    var toggle = event.target.closest('[data-toggle]');
    if (toggle) {
      var card = toggle.closest('.trustee-card');
      if (card) setOpen(card, !isOpen(card));
      return;
    }
    var trustBtn = event.target.closest('[data-trust-filter]');
    if (trustBtn) {
      state.trust = trustBtn.getAttribute('data-trust-filter');
      apply();
      return;
    }
    var wingBtn = event.target.closest('[data-wing-filter]');
    if (wingBtn) {
      var wing = wingBtn.getAttribute('data-wing-filter');
      if (wingBtn.classList.contains('wing-row')) {
        applyWingFilter(wing);
      } else {
        state.wing = wing;
        apply();
      }
    }
  });

  if (search) {
    search.addEventListener('input', function () {
      state.q = search.value.trim().toLowerCase();
      apply();
    });
    search.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        focusMatches();
      }
      if (event.key === 'Escape' && search.value) {
        search.value = '';
        state.q = '';
        apply();
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      state.q = '';
      state.trust = 'all';
      state.wing = 'all';
      if (search) search.value = '';
      apply();
      if (search) search.focus();
    });
  }

  if (allBtn) {
    allBtn.addEventListener('click', function () {
      var visible = cards.filter(function (c) { return !c.hidden; });
      var anyClosed = visible.some(function (c) { return !isOpen(c); });
      visible.forEach(function (c) { setOpen(c, anyClosed); });
      apply();
    });
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && (event.target === document.body || event.target === document.documentElement)) {
      var open = cards.filter(isOpen);
      if (open.length && state.q === '' && state.trust === 'all' && state.wing === 'all') {
        open.forEach(function (c) { setOpen(c, false); });
        apply();
      }
    }
  });

  function handleHash() {
    var hash = window.location.hash;
    if (!hash) return;
    var target = document.getElementById(hash.slice(1));
    if (!target) return;
    var section = target.closest ? target.closest('[data-trust-section]') : null;
    if (section) {
      state.trust = section.getAttribute('data-trust-section');
      apply();
    }
    var card = target.classList && target.classList.contains('trustee-card') ? target : null;
    if (card) {
      setOpen(card, true);
      apply();
    }
  }

  window.addEventListener('hashchange', handleHash);

  index.forEach(function (item) { setOpen(item.card, false); });
  apply();
  handleHash();
})();
