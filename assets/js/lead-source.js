/* First-touch lead attribution for the GTM contact form.
   Records the first landing once, then never overwrites it.
   localStorage is primary; a first-party cookie is the fallback. */
(function () {
  if (window.OctaloopLeadSource) return;

  var FT_LS = 'octaloop_lead_first';
  var LT_LS = 'octaloop_lead_last';
  var FT_CK = 'octaloop_ft';
  var LT_CK = 'octaloop_lt';
  var MAX_AGE = 60 * 60 * 24 * 90;
  var UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

  function readCookie(name) {
    var parts = document.cookie ? document.cookie.split(';') : [];
    var prefix = name + '=';
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].replace(/^\s+/, '');
      if (part.indexOf(prefix) === 0) {
        try {
          return decodeURIComponent(part.slice(prefix.length));
        } catch (e) {
          return '';
        }
      }
    }
    return '';
  }

  function writeCookie(name, json) {
    var secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = name + '=' + encodeURIComponent(json) +
      '; Max-Age=' + MAX_AGE + '; Path=/; SameSite=Lax' + secure;
  }

  function readStore(lsKey, cookieName) {
    try {
      var raw = localStorage.getItem(lsKey);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    var fromCookie = readCookie(cookieName);
    if (!fromCookie) return null;
    try {
      var parsedCookie = JSON.parse(fromCookie);
      if (parsedCookie && typeof parsedCookie === 'object') {
        try { localStorage.setItem(lsKey, JSON.stringify(parsedCookie)); } catch (e2) {}
        return parsedCookie;
      }
    } catch (e3) {}
    return null;
  }

  function writeStore(lsKey, cookieName, obj) {
    var json = JSON.stringify(obj);
    try { localStorage.setItem(lsKey, json); } catch (e) {}
    writeCookie(cookieName, json);
  }

  function utmsFromLocation() {
    var params = new URLSearchParams(location.search);
    var out = { any: false };
    for (var i = 0; i < UTM_KEYS.length; i++) {
      var key = UTM_KEYS[i];
      var value = params.get(key) || '';
      out[key] = value;
      if (value) out.any = true;
    }
    return out;
  }

  function capture() {
    var first = readStore(FT_LS, FT_CK);
    if (!first) {
      var utm = utmsFromLocation();
      first = {
        utm_source: utm.utm_source,
        utm_medium: utm.utm_medium,
        utm_campaign: utm.utm_campaign,
        utm_term: utm.utm_term,
        utm_content: utm.utm_content,
        referrer: document.referrer ? document.referrer : 'direct',
        landing_page: location.href,
        first_seen: new Date().toISOString()
      };
    }
    writeStore(FT_LS, FT_CK, first);

    var current = utmsFromLocation();
    if (current.any) {
      writeStore(LT_LS, LT_CK, {
        utm_source: current.utm_source,
        utm_medium: current.utm_medium,
        utm_campaign: current.utm_campaign,
        utm_term: current.utm_term,
        utm_content: current.utm_content,
        page: location.href,
        seen: new Date().toISOString()
      });
    }
  }

  function fields() {
    var first = readStore(FT_LS, FT_CK) || {};
    var last = readStore(LT_LS, LT_CK) || {};
    return {
      utm_source: first.utm_source || '',
      utm_medium: first.utm_medium || '',
      utm_campaign: first.utm_campaign || '',
      utm_term: first.utm_term || '',
      utm_content: first.utm_content || '',
      referrer: first.referrer || 'direct',
      landing_page: first.landing_page || '',
      first_seen: first.first_seen || '',
      submit_page: location.href,
      last_utm_source: last.utm_source || '',
      last_utm_medium: last.utm_medium || '',
      last_utm_campaign: last.utm_campaign || '',
      last_utm_term: last.utm_term || '',
      last_utm_content: last.utm_content || ''
    };
  }

  function fill(form) {
    var values = fields();
    if (!form || !form.querySelector) return values;
    Object.keys(values).forEach(function (name) {
      var input = form.querySelector('input[name="' + name + '"]');
      if (input) input.value = values[name];
    });
    return values;
  }

  // GA4 generate_lead. Only the listed params are sent: no name, email, phone, or message.
  function trackGenerateLead(details) {
    if (typeof gtag !== 'function') return;
    var d = details || {};
    gtag('event', 'generate_lead', {
      form_id: 'gtmForm',
      service: d.service || '',
      budget: d.budget || '',
      lead_source: d.utm_source || '',
      lead_medium: d.utm_medium || '',
      lead_campaign: d.utm_campaign || '',
      landing_page: d.landing_page || '',
      referrer: d.referrer || 'direct'
    });
  }

  window.OctaloopLeadSource = {
    fields: fields,
    fill: fill,
    trackGenerateLead: trackGenerateLead
  };

  capture();

  function fillKnownForms() {
    var forms = document.querySelectorAll('form#gtmForm');
    for (var i = 0; i < forms.length; i++) fill(forms[i]);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fillKnownForms);
  } else {
    fillKnownForms();
  }
})();
