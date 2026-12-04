/* Sitewide CTA clicks for GA4. Sends only cta_name, cta_text, cta_url,
   page_path and page_type. No names, emails, or other personal data. */
(function () {
  var NAMES = { snapshot: 1, book_call: 1, pricing: 1 };

  function closestAnchor(node) {
    while (node && node !== document) {
      if (node.tagName && node.tagName.toLowerCase() === 'a') return node;
      node = node.parentNode;
    }
    return null;
  }

  function flat(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
  }

  function norm(text) {
    return flat(text).toLowerCase();
  }

  function stripSlash(path) {
    if (path.length > 1 && path.charAt(path.length - 1) === '/') return path.slice(0, -1);
    return path;
  }

  function sameSite(hostname) {
    var host = (hostname || '').replace(/^www\./, '');
    var here = (location.hostname || '').replace(/^www\./, '');
    return host === here || host === 'octaloop.com';
  }

  function linkPath(href) {
    if (!href || href.indexOf('javascript:') === 0 || href.charAt(0) === '#') return '';
    try {
      var url = new URL(href, location.origin);
      if (!sameSite(url.hostname)) return '';
      return stripSlash(url.pathname || '/');
    } catch (e) {
      return '';
    }
  }

  function pageType(pathname) {
    var path = stripSlash(pathname || '/');
    if (path === '' || path === '/') return 'home';
    if (path === '/blog' || path.indexOf('/blog/') === 0) return 'blog';
    if (path === '/pricing' || path.indexOf('/pricing/') === 0) return 'pricing';
    return 'page';
  }

  function isSnapshotText(text) {
    return text === 'get your snapshot' ||
      text === 'get your free snapshot' ||
      text === 'get a free snapshot' ||
      text === 'get a free ai-visibility snapshot' ||
      text === 'get a free ai visibility snapshot';
  }

  function classify(el) {
    var attr = (el.getAttribute('data-cta') || '').trim();
    if (NAMES[attr]) return attr;
    var text = norm(el.textContent);
    var path = linkPath(el.getAttribute('href') || '');
    if (text === 'book a call') return 'book_call';
    if (isSnapshotText(text)) return 'snapshot';
    if (path === '/pricing') return 'pricing';
    if (text === 'pricing' && path) return 'pricing';
    return '';
  }

  function track(el) {
    var name = classify(el);
    if (!name) return;
    var href = el.href || el.getAttribute('href') || '';
    var path = location.pathname || '/';
    var payload = {
      cta_name: name,
      cta_text: flat(el.textContent).slice(0, 120),
      cta_url: href,
      page_path: path,
      page_type: pageType(path)
    };
    window.dataLayer = window.dataLayer || [];
    if (typeof window.gtag !== 'function') {
      window.gtag = function () { window.dataLayer.push(arguments); };
    }
    try {
      window.gtag('event', 'cta_click', payload);
    } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    var el = closestAnchor(e.target);
    if (!el) return;
    track(el);
  }, true);
})();
