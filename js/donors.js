(function () {
  'use strict';

  function tr(key, fallback) {
    try {
      if (window.i18n && typeof window.i18n.t === 'function') {
        var result = window.i18n.t(key);
        if (result && result !== key) return result;
      }
    } catch (e) { /* fall through */ }
    return fallback;
  }

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var PINCODE_RE = /^\d{6}$/;
  var PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
  var PHONE_ALLOWED_RE = /^[+\d][\d\s-]*$/;
  var DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  var CONCERN_MODES = ['with_concern', 'from_bank', 'without_concern'];
  var MAX_NAME = 120;
  var MAX_STREET = 200;
  var MAX_CITY_STATE = 100;
  var MAX_REMARKS = 500;
  var MAX_AMOUNT = 100000000;

  var form, formStatus, formWrap, successWrap, dateInput, panInput;
  var submitting = false;

  function todayIso() {
    return new Date().toISOString().slice(0, 10);
  }

  function validCalendarDate(s) {
    if (!DATE_RE.test(s)) return false;
    var parts = s.split('-').map(Number);
    var dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    return dt.getUTCFullYear() === parts[0]
      && dt.getUTCMonth() === parts[1] - 1
      && dt.getUTCDate() === parts[2];
  }

  function fieldErrorEl(group) {
    if (!group) return null;
    var el = group.querySelector('.field-error');
    if (!el) {
      el = document.createElement('span');
      el.className = 'field-error';
      group.appendChild(el);
    }
    return el;
  }

  function setError(group, message) {
    var errorEl = fieldErrorEl(group);
    if (message) {
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('visible');
      }
      if (group) {
        group.classList.add('has-error');
        group.classList.remove('valid');
      }
      return false;
    }
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.remove('visible');
    }
    if (group) {
      group.classList.remove('has-error');
      group.classList.add('valid');
    }
    return true;
  }

  function clearAllErrors() {
    var groups = form.querySelectorAll('.input-group');
    for (var i = 0; i < groups.length; i++) {
      setError(groups[i], '');
    }
    setFormStatus('');
  }

  function setFormStatus(message, isError) {
    if (!formStatus) return;
    formStatus.textContent = message || '';
    formStatus.classList.toggle('error', !!isError && !!message);
  }

  function groupOf(input) {
    return input ? input.closest('.input-group') : null;
  }

  function readVal(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }

  function validateField(id) {
    var input = document.getElementById(id);
    if (!input) return true;
    var group = groupOf(input);
    var value = String(input.value || '').trim();
    var msg = '';

    switch (id) {
      case 'donorTrust':
        if (!value) msg = tr('donors.errTrust', 'Please choose a trust.');
        break;
      case 'donorName':
        if (!value) msg = tr('donors.errName', 'Donor name is required.');
        else if (value.length > MAX_NAME) msg = tr('donors.errNameMax', 'Name must be at most ' + MAX_NAME + ' characters.');
        break;
      case 'donorPhone':
        if (value) {
          if (!PHONE_ALLOWED_RE.test(value)) {
            msg = tr('donors.errPhone', 'Phone may contain only digits, spaces, dashes and an optional leading +.');
          } else {
            var digits = value.replace(/\D/g, '');
            if (digits.length < 7 || digits.length > 15) {
              msg = tr('donors.errPhoneLen', 'Phone must be between 7 and 15 digits.');
            }
          }
        }
        break;
      case 'donorEmail':
        if (value && (value.length > 254 || !EMAIL_RE.test(value))) {
          msg = tr('donors.errEmail', 'Please enter a valid email address.');
        }
        break;
      case 'donorStreet':
        if (value.length > MAX_STREET) msg = tr('donors.errStreetMax', 'Street address must be at most ' + MAX_STREET + ' characters.');
        break;
      case 'donorCity':
      case 'donorState':
        if (value.length > MAX_CITY_STATE) msg = tr('donors.errCityMax', 'Must be at most ' + MAX_CITY_STATE + ' characters.');
        break;
      case 'donorPincode':
        if (value && !PINCODE_RE.test(value)) {
          msg = tr('donors.errPincode', 'PIN code must be 6 digits.');
        }
        break;
      case 'donorPan':
        if (value && !PAN_RE.test(value)) {
          msg = tr('donors.errPan', 'PAN must look like ABCDE1234F.');
        }
        break;
      case 'donorConcern':
        if (!value || CONCERN_MODES.indexOf(value) === -1) {
          msg = tr('donors.errConcern', 'Please choose a concern mode.');
        }
        break;
      case 'donorAmount': {
        if (!value) {
          msg = tr('donors.errAmount', 'Amount is required.');
        } else {
          var n = Number(value);
          if (!isFinite(n)) msg = tr('donors.errAmountNum', 'Amount must be a number.');
          else if (n <= 0) msg = tr('donors.errAmountPos', 'Amount must be greater than 0.');
          else if (n > MAX_AMOUNT) msg = tr('donors.errAmountMax', 'Amount must be at most ' + MAX_AMOUNT + '.');
        }
        break;
      }
      case 'donorDate':
        if (!value) msg = tr('donors.errDate', 'Donation date is required.');
        else if (!validCalendarDate(value)) msg = tr('donors.errDateFormat', 'Please enter a valid date.');
        else if (value > todayIso()) msg = tr('donors.errDateFuture', 'Donation date cannot be in the future.');
        break;
      case 'donorRemarks':
        if (value.length > MAX_REMARKS) msg = tr('donors.errRemarksMax', 'Remarks must be at most ' + MAX_REMARKS + ' characters.');
        break;
    }

    return setError(group, msg);
  }

  var VALIDATE_IDS = [
    'donorTrust', 'donorName', 'donorPhone', 'donorEmail',
    'donorStreet', 'donorCity', 'donorState', 'donorPincode',
    'donorPan', 'donorConcern', 'donorAmount', 'donorDate', 'donorRemarks'
  ];

  function validateAll() {
    var firstBad = null;
    for (var i = 0; i < VALIDATE_IDS.length; i++) {
      var id = VALIDATE_IDS[i];
      var ok = validateField(id);
      if (!ok && !firstBad) firstBad = document.getElementById(id);
    }
    return firstBad;
  }

  function buildPayload() {
    var payload = {
      trust: readVal('donorTrust'),
      donor_name: readVal('donorName'),
      amount: Number(readVal('donorAmount')),
      donation_date: readVal('donorDate'),
      concern_mode: readVal('donorConcern'),
      receipt_80g: !!document.getElementById('donor80g') && document.getElementById('donor80g').checked
    };

    var optional = [
      ['phone', 'donorPhone'],
      ['email', 'donorEmail'],
      ['address_street', 'donorStreet'],
      ['address_city', 'donorCity'],
      ['address_state', 'donorState'],
      ['address_pincode', 'donorPincode'],
      ['pan', 'donorPan'],
      ['remarks', 'donorRemarks']
    ];
    for (var i = 0; i < optional.length; i++) {
      var value = readVal(optional[i][1]);
      if (value) payload[optional[i][0]] = optional[i][0] === 'pan' ? value.toUpperCase() : value;
    }
    return payload;
  }

  function describeServerErrors(data) {
    if (data && Array.isArray(data.errors) && data.errors.length) return data.errors.join(' ');
    if (data && typeof data.error === 'string' && data.error) return data.error;
    return tr('donors.errServer', 'Something went wrong. Please try again.');
  }

  async function submitEntry(event) {
    event.preventDefault();
    if (submitting) return;

    clearAllErrors();
    var firstBad = validateAll();
    if (firstBad) {
      setFormStatus(tr('donors.errFixFields', 'Please fix the highlighted fields.'), true);
      firstBad.focus();
      return;
    }

    submitting = true;
    var submitBtn = document.getElementById('donorSubmit');
    if (submitBtn) submitBtn.disabled = true;
    setFormStatus(tr('donors.saving', 'Saving your entry…'), false);

    try {
      var res = await fetch('/api/donors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload())
      });

      if (res.status === 201) {
        formWrap.classList.add('hidden');
        successWrap.classList.remove('hidden');
        successWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      var data = null;
      try { data = await res.json(); } catch (e) { /* non-JSON body */ }

      if (res.status === 429) {
        setFormStatus(tr('donors.errRateLimit', 'Too many entries from this device. Please wait a minute and try again.'), true);
      } else if (res.status === 403) {
        setFormStatus(tr('donors.errOrigin', 'Request blocked. Please reload the page and try again.'), true);
      } else {
        setFormStatus(describeServerErrors(data), true);
      }
    } catch (e) {
      setFormStatus(tr('donors.errNetwork', 'Network error — please check your connection and try again.'), true);
    } finally {
      submitting = false;
      if (submitBtn) submitBtn.disabled = false;
    }
  }

  function resetForm() {
    form.reset();
    clearAllErrors();
    if (dateInput) {
      var today = todayIso();
      dateInput.value = today;
      dateInput.max = today;
    }
    if (panInput) panInput.value = '';
    successWrap.classList.add('hidden');
    formWrap.classList.remove('hidden');
    var nameInput = document.getElementById('donorName');
    if (nameInput) nameInput.focus();
  }

  function init() {
    form = document.getElementById('donorForm');
    if (!form) return;
    formStatus = document.getElementById('formStatus');
    formWrap = document.getElementById('donorFormWrap');
    successWrap = document.getElementById('successWrap');
    dateInput = document.getElementById('donorDate');
    panInput = document.getElementById('donorPan');

    var today = todayIso();
    if (dateInput) {
      dateInput.max = today;
      if (!dateInput.value) dateInput.value = today;
    }

    if (panInput) {
      panInput.addEventListener('input', function () {
        var pos = panInput.selectionStart;
        panInput.value = panInput.value.toUpperCase();
        if (pos !== null) panInput.setSelectionRange(pos, pos);
      });
    }

    VALIDATE_IDS.forEach(function (id) {
      var input = document.getElementById(id);
      if (!input) return;
      input.addEventListener('blur', function () {
        if (input.value.trim() || groupOf(input).classList.contains('has-error')) validateField(id);
      });
      input.addEventListener('input', function () {
        var group = groupOf(input);
        if (group && group.classList.contains('has-error')) validateField(id);
      });
    });

    form.addEventListener('submit', submitEntry);

    var anotherBtn = document.getElementById('anotherBtn');
    if (anotherBtn) anotherBtn.addEventListener('click', resetForm);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
