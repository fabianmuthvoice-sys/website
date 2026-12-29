/* fm-runtime.js
 * Ersetzt die Funktionen, die auf der OnePage-Seite der OnePage-Unterbau übernommen hat:
 * Videos, Aufklapper (FAQ), Scroll-Buttons, Checkbox und Formularversand (Web3Forms).
 */
(function () {
  'use strict';

  var WEB3FORMS_KEY = 'f447035e-8daf-46ed-a3db-79d9e8634593';

  /* Button-Aktionen aus den OnePage-Daten: Atom-ID -> Ziel-Abschnitt */
  var SCROLL_ACTIONS = {
    'f358272f-b4fa-45ca-887e-8d70f7fc166b': '29526ecb-795b-4405-a3f6-24b0bd81a598',
    '940fecfd-c550-4796-8e50-904be1c64fa5': '4_JNfFDOVa1Tn9HvXxzjH'
  };

  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- Videos ---------- */
  function youtubeId(url) {
    var m = String(url || '').match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{11})/);
    return m ? m[1] : null;
  }
  function makeIframe(id, autoplay) {
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?rel=0' + (autoplay ? '&autoplay=1' : '');
    f.title = 'YouTube-Video';
    f.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture');
    f.setAttribute('allowfullscreen', '');
    f.setAttribute('loading', 'lazy');
    f.setAttribute('frameborder', '0');
    return f;
  }
  function initVideos() {
    $all('.con-kit-atom-video[data-video-url]').forEach(function (box) {
      var id = youtubeId(box.getAttribute('data-video-url'));
      if (!id) return;
      var type = box.getAttribute('data-video-embed-type');
      if (type === 'embedded') {
        /* Datenschutz: YouTube erst nach Klick laden (Zwei-Klick-Lösung) */
        var player = box.querySelector('.con-kit-component-video-player');
        if (!player || player.querySelector('iframe, .fm-yt')) return;
        var card = box.closest('.con-kit-component-grid-list-item, [data-atom]');
        var heading = card && card.parentElement ? card.parentElement.querySelector('[data-atom="header"]') : null;
        var label = heading ? heading.textContent.trim() : '';
        var pv = document.createElement('button');
        pv.type = 'button';
        pv.className = 'fm-yt';
        pv.setAttribute('aria-label', 'Video' + (label ? ' „' + label + '“' : '') + ' abspielen (lädt YouTube)');
        pv.innerHTML = '<span class="fm-yt__play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></span>' +
          (label ? '<span class="fm-yt__title">' + label.replace(/[<>&]/g, '') + '</span>' : '') +
          '<span class="fm-yt__hint">Mit Klick wird das Video von YouTube geladen. Dabei werden Daten an YouTube übertragen.</span>';
        var thumb = new Image();
        thumb.onload = function () { pv.style.backgroundImage = 'url(' + thumb.src + ')'; pv.classList.add('fm-yt--thumb'); };
        thumb.src = 'thumb-' + id + '.jpg';
        pv.addEventListener('click', function () {
          var wrap = document.createElement('div');
          wrap.appendChild(makeIframe(id, true));
          player.innerHTML = '';
          player.appendChild(wrap);
        });
        player.appendChild(pv);
      } else {
        /* Vorschaubild mit Play-Button: erst bei Klick laden */
        var comp = box.querySelector('.con-kit-component-video');
        if (!comp) return;
        var start = function (e) {
          if (e) e.preventDefault();
          if (comp.querySelector('iframe')) return;
          var player = document.createElement('div');
          player.className = 'con-kit-component-video-player';
          var wrap = document.createElement('div');
          wrap.appendChild(makeIframe(id, true));
          player.appendChild(wrap);
          var preview = comp.querySelector('.con-kit-component-video-preview');
          if (preview) preview.style.visibility = 'hidden';
          comp.insertBefore(player, comp.firstChild);
        };
        comp.style.cursor = 'pointer';
        comp.addEventListener('click', start);
        $all('button', comp).forEach(function (b) { b.setAttribute('aria-label', 'Video abspielen'); });
      }
    });
  }

  /* ---------- Aufklapper (FAQ) ---------- */
  function initAccordions() {
    $all('.con-kit-component-list-item-accordion').forEach(function (item) {
      var head = item.querySelector('.con-kit-component-list-item-accordion__head');
      var body = item.querySelector('.con-kit-component-list-item-accordion__body');
      if (!head || !body) return;
      head.setAttribute('role', 'button');
      head.setAttribute('tabindex', '0');
      head.setAttribute('aria-expanded', 'false');
      /* Der Pfeil ist nur Zierde: nicht separat ansteuerbar */
      $all('a, button', head).forEach(function (el) { el.setAttribute('tabindex', '-1'); el.setAttribute('aria-hidden', 'true'); });
      body.style.overflow = 'hidden';
      body.style.transition = 'height .3s ease, opacity .3s ease';
      var toggle = function () {
        var open = !item.classList.contains('con-kit-component-list-item-accordion--open');
        if (open) {
          item.classList.add('con-kit-component-list-item-accordion--open');
          body.style.height = body.scrollHeight + 'px';
          body.setAttribute('aria-hidden', 'false');
          setTimeout(function () { if (item.classList.contains('con-kit-component-list-item-accordion--open')) body.style.height = 'auto'; }, 320);
        } else {
          body.style.height = body.scrollHeight + 'px';
          body.offsetHeight; /* reflow */
          body.style.height = '0px';
          item.classList.remove('con-kit-component-list-item-accordion--open');
          body.setAttribute('aria-hidden', 'true');
        }
        head.setAttribute('aria-expanded', String(open));
      };
      head.addEventListener('click', toggle);
      head.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });
  }

  /* ---------- Scroll-Buttons ---------- */
  function initScrollButtons() {
    Object.keys(SCROLL_ACTIONS).forEach(function (atomId) {
      var atom = document.querySelector('[data-id="' + atomId + '"]');
      if (!atom) return;
      var btn = atom.querySelector('button, a');
      if (!btn) return;
      btn.addEventListener('click', function (e) {
        var target = document.querySelector('[data-id="' + SCROLL_ACTIONS[atomId] + '"]');
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  /* ---------- Formulare ---------- */
  function fieldLabel(el) {
    var lab = el.closest('label');
    var t = lab && lab.querySelector('.con-kit-component-label-input__text');
    return t ? t.textContent.replace(/\*/g, '').trim() : '';
  }
  function showMessage(form, text, ok) {
    var box = form.querySelector('.fm-form-msg');
    if (!box) {
      box = document.createElement('div');
      box.className = 'fm-form-msg';
      box.setAttribute('role', 'status');
      form.appendChild(box);
    }
    box.textContent = text;
    box.classList.toggle('fm-form-msg--error', !ok);
  }
  function initForms() {
    $all('form').forEach(function (form) {
      var checkbox = form.querySelector('.con-kit-component-checkbox__hidden-checkbox');
      var cbLabel = form.querySelector('.con-kit-component-checkbox');
      if (checkbox && cbLabel) {
        checkbox.addEventListener('change', function () {
          cbLabel.classList.toggle('con-kit-component-checkbox--active', checkbox.checked);
        });
      }
      /* unsichtbares Fangfeld gegen Spam-Bots */
      var hp = document.createElement('input');
      hp.type = 'checkbox'; hp.name = 'botcheck'; hp.tabIndex = -1;
      hp.setAttribute('aria-hidden', 'true'); hp.style.display = 'none';
      form.appendChild(hp);

      var submitBtn = form.querySelector('button');
      if (submitBtn) submitBtn.type = 'submit';

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!form.reportValidity()) return;
        if (checkbox && !checkbox.checked) {
          showMessage(form, 'Bitte bestätige noch die Datenschutzbedingungen.', false);
          return;
        }
        if (hp.checked) return;
        var data = {
          access_key: WEB3FORMS_KEY,
          subject: (document.body.getAttribute('data-fm-page') === 'hoerbuch' ? 'Hörprobe-Anfrage' : 'Demo-Anfrage') + ' über fabianmuth-sprecher.de',
          from_name: 'Website fabianmuth-sprecher.de',
          seite: location.href
        };
        $all('input, textarea', form).forEach(function (el) {
          if (el === hp || el.type === 'checkbox' || el.type === 'file') return;
          if (el.type === 'email') { data.email = el.value; return; }
          if (el.tagName === 'TEXTAREA') { data.message = el.value; return; }
          var label = fieldLabel(el);
          if (/^name$/i.test(label)) { data.name = el.value; return; }
          data[label || el.type] = el.value;
        });
        if (submitBtn) submitBtn.disabled = true;
        showMessage(form, 'Wird gesendet …', true);
        fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(data)
        }).then(function (r) { return r.json(); }).then(function (res) {
          if (res && res.success) {
            form.reset();
            $all('.con-kit-component-label-input--filled', form).forEach(function (l) { l.classList.remove('con-kit-component-label-input--filled'); });
            if (cbLabel) cbLabel.classList.remove('con-kit-component-checkbox--active');
            showMessage(form, 'Danke! Deine Anfrage ist angekommen. Ich melde mich in Kürze bei dir.', true);
          } else {
            showMessage(form, 'Das hat leider nicht geklappt. Bitte schreib mir direkt an kontakt@fabianmuth-sprecher.de.', false);
          }
        }).catch(function () {
          showMessage(form, 'Das hat leider nicht geklappt. Bitte schreib mir direkt an kontakt@fabianmuth-sprecher.de.', false);
        }).then(function () { if (submitBtn) submitBtn.disabled = false; });
      });
    });
  }

  /* ---------- Mobiles Menü (Burger) ----------
   * OnePage liefert Handys eine eigene Fassung mit Burger-Menü aus.
   * Hier wird es nachgebaut: unter 768px ersetzt der Burger die Button-Gruppe.
   */
  function initMobileMenu() {
    var header = document.querySelector('.con-kit-molecule-header-v2');
    if (!header) return;
    var atom = header.querySelector('[data-atom="link-group"]');
    var group = atom && atom.querySelector('.con-kit-component-link-group');
    var logoAtom = header.querySelector('[data-atom="logo"]');
    if (!atom || !group) return;
    atom.classList.add('fm-mnav-atom');
    if (logoAtom) logoAtom.classList.add('fm-mnav-logo');

    var bar = document.createElement('div');
    bar.className = 'con-kit-molecule-header-v2-mobile-view__burger fm-mnav-bar';
    var burger = document.createElement('button');
    burger.type = 'button';
    burger.className = 'fm-mnav-burger';
    burger.setAttribute('aria-label', 'Menü öffnen');
    burger.setAttribute('aria-expanded', 'false');
    burger.innerHTML = '<span></span><span></span>';
    bar.appendChild(burger);
    atom.appendChild(bar);

    /* Panel mit Logo, Schließen-Knopf und Kopien der Buttons */
    var overlay = document.createElement('div');
    overlay.className = 'fm-mnav-overlay';
    var panel = document.createElement('div');
    panel.className = 'fm-mnav-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Menü');
    var top = document.createElement('div');
    top.className = 'fm-mnav-top';
    var logoLink = header.querySelector('.con-kit-component-logo');
    if (logoLink) {
      var logoClone = logoLink.cloneNode(true);
      logoClone.classList.add('fm-mnav-logo-clone');
      top.appendChild(logoClone);
    }
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'fm-mnav-close';
    close.setAttribute('aria-label', 'Menü schließen');
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
    top.appendChild(close);
    panel.appendChild(top);
    var list = document.createElement('div');
    list.className = 'fm-mnav-links';
    $all('a.con-kit-component-button, a', group).forEach(function (a) {
      if (a.closest('.fm-toggle')) return;
      var c = a.cloneNode(true);
      c.classList.add('fm-mnav-link');
      list.appendChild(c);
    });
    panel.appendChild(list);
    document.body.appendChild(overlay);
    document.body.appendChild(panel);

    function headerBg() {
      var hv = headerVarBg(header);
      if (hv) return hv;
      var e = header;
      while (e && e !== document.documentElement) {
        var c = getComputedStyle(e).backgroundColor;
        if (c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)) return c;
        e = e.parentElement;
      }
      return '';
    }
    function setOpen(open) {
      if (open) {
        var bg = headerBg();
        if (bg) {
          panel.style.backgroundColor = bg;
          var m = bg.match(/\d+(\.\d+)?/g) || [];
          var lum = (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]) / 255;
          close.style.color = lum > 0.6 ? '#1f2a32' : '#ffffff';
        }
        document.dispatchEvent(new Event('fm:refresh-logos'));
      }
      document.documentElement.classList.toggle('fm-mnav-open', open);
      burger.setAttribute('aria-expanded', String(open));
      if (open) close.focus(); else burger.focus();
    }
    burger.addEventListener('click', function () { setOpen(true); });
    close.addEventListener('click', function () { setOpen(false); });
    overlay.addEventListener('click', function () { setOpen(false); });
    list.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.documentElement.classList.contains('fm-mnav-open')) setOpen(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth >= 768 && document.documentElement.classList.contains('fm-mnav-open')) setOpen(false);
    });
  }

  /* ---------- Schwebende Feldbeschriftungen ----------
   * OnePage setzt --focus/--filled per React; hier per Hand, damit die
   * Beschriftung beim Tippen nach oben rutscht statt im Text zu stehen.
   */
  function initFloatingLabels() {
    $all('label.con-kit-component-label-input').forEach(function (label) {
      var field = label.querySelector('input, textarea');
      if (!field) return;
      function sync() {
        label.classList.toggle('con-kit-component-label-input--filled', field.value.trim() !== '');
      }
      field.addEventListener('focus', function () { label.classList.add('con-kit-component-label-input--focus'); });
      field.addEventListener('blur', function () { label.classList.remove('con-kit-component-label-input--focus'); sync(); });
      field.addEventListener('input', sync);
      field.addEventListener('change', sync);
      sync();
      setTimeout(sync, 500); /* Autofill des Browsers */
    });
  }

  /* ---------- Abstand unter dem Kopf (Handy) ----------
   * Der Kopf liegt als Ebene über dem ersten Abschnitt. Dessen Abstand nach
   * oben ist für die Desktop-Kopfzeile bemessen; auf dem Handy ist der Kopf
   * höher und würde Inhalte verdecken. Daher den Abstand nachmessen.
   */
  function initHeaderOffset() {
    var header = document.querySelector('.con-kit-molecule-header-v2');
    var layer = header && header.closest('section');
    if (!layer) return;
    var next = layer.nextElementSibling;
    while (next && next.tagName !== 'SECTION') next = next.nextElementSibling;
    var frame = next && next.querySelector('.con-kit-frame');
    if (!frame) return;
    var orig = frame.style.paddingTop;
    /* Übergang aus, sonst wird mitten in der Animation gemessen */
    frame.style.setProperty('transition', 'none', 'important');
    function fit() {
      frame.style.paddingTop = orig;
      var bx = header.closest('.con-kit-container');
      if (bx && bx.dataset.fmClear) { bx.style.removeProperty('background-color'); bx.style.removeProperty('box-shadow'); delete bx.dataset.fmClear; }
      if (window.innerWidth >= 768) return;
      var box = header.closest('.con-kit-container') || header;
      var bottom = box.getBoundingClientRect().bottom;
      var content = frame.firstElementChild || frame;
      var top = content.getBoundingClientRect().top;
      var gap = 16;
      /* Beginnt der Abschnitt mit Text (Startseite), reicht Abstand zu den sichtbaren
         Kopf-Elementen. Bei Bild/Video (Hörbuchseite) bleibt der volle Kopfbereich maßgeblich. */
      var firstAtom = $all('[data-atom]', frame).filter(function (a) { return a.getBoundingClientRect().height > 0; })[0];
      var kind = firstAtom ? firstAtom.getAttribute('data-atom') : '';
      if (kind && kind !== 'video' && kind !== 'image') {
        var vis = $all('.fm-mnav-bar, .fm-mnav-bar > *', header).map(function (e) { return e.getBoundingClientRect().bottom; });
        if (vis.length) {
          bottom = Math.max.apply(null, vis); gap = 28;
          /* Fläche des Kopfbereichs darf den Text dann nicht überdecken */
          box.style.setProperty('background-color', 'transparent', 'important');
          box.style.setProperty('box-shadow', 'none', 'important');
          box.dataset.fmClear = '1';
        }
      }
      if (top < bottom + gap) {
        var cur = parseFloat(getComputedStyle(frame).paddingTop) || 0;
        frame.style.paddingTop = Math.ceil(cur + (bottom + gap - top)) + 'px';
      }
    }
    fit();
    window.addEventListener('load', fit);
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(fit, 120); });
  }

  /* ---------- Feinschliff: Logo, Einblenden, mitlaufende Kopfzeile ---------- */
  /* Farbe des Kopfbereichs: im Dunkelmodus die Fläche selbst, sonst die Angabe am Logo (--color-bg) */
  function headerVarBg(header) {
    if (!header) return '';
    if (document.documentElement.classList.contains('fm-dark')) {
      var bx = header.closest('.con-kit-container');
      var c = '';
      if (bx) {
        /* ggf. durchsichtig geschaltete Fläche kurz zurücksetzen, um ihre echte Farbe zu lesen */
        var cleared = bx.dataset.fmClear;
        if (cleared) bx.style.removeProperty('background-color');
        c = getComputedStyle(bx).backgroundColor;
        if (cleared) bx.style.setProperty('background-color', 'transparent', 'important');
      }
      if (c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c)) return c;
      return '';   /* im Dunkelmodus gilt die Angabe am Logo nicht: Aufrufer ermittelt die Fläche selbst */
    }
    var a = header.querySelector('.con-kit-component-logo');
    var v = a ? (a.style.getPropertyValue('--color-bg') || getComputedStyle(a).getPropertyValue('--color-bg')).trim() : '';
    return v ? 'rgb(' + v + ')' : '';
  }
  function solid(c) { return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c); }
  /* Hintergrundfarbe hinter einem Element: kleinste farbige Fläche, die seine Mitte abdeckt
     (OnePage malt Abschnittsfarben oft auf eigene Ebenen statt auf Vorfahren). */
  function bgOf(el) {
    var r = el.getBoundingClientRect();
    var x = r.left + r.width / 2, y = r.top + r.height / 2;
    var scope = el.closest('section, .fm-sticky-bar, .fm-mnav-panel') || document.body;
    /* Kopfbereich ist eine Ebene ohne Höhe über dem ersten Abschnitt: dort nachsehen */
    if (scope.tagName === 'SECTION' && scope.getBoundingClientRect().height < 5) {
      var nx = scope.nextElementSibling;
      while (nx && nx.tagName !== 'SECTION') nx = nx.nextElementSibling;
      if (nx) scope = nx;
    }
    var best = null, bestArea = Infinity;
    var nodes = [scope].concat(Array.prototype.slice.call(scope.querySelectorAll('*')));
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (el.contains(n)) continue;
      var c = getComputedStyle(n).backgroundColor;
      if (!solid(c)) continue;
      var q = n.getBoundingClientRect();
      if (x < q.left || x > q.right || y < q.top || y > q.bottom) continue;
      var a = q.width * q.height;
      if (a > 0 && a < bestArea) { bestArea = a; best = c; }
    }
    if (best) return best;
    var e = el;
    while (e && e !== document.documentElement) {
      var cc = getComputedStyle(e).backgroundColor;
      if (solid(cc)) return cc;
      e = e.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor || 'rgb(255,255,255)';
  }
  function lum(c) {
    var m = String(c).match(/\d+(\.\d+)?/g) || [255, 255, 255];
    return (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]) / 255;
  }
  function onThemeChange(fn) {
    var last = document.documentElement.className;
    new MutationObserver(function () {
      var now = document.documentElement.className;
      if ((/fm-dark/.test(now)) !== (/fm-dark/.test(last))) { last = now; setTimeout(fn, 30); }
      last = now;
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  }

  /* Logo: auf dunklem Grund die helle Variante */
  function initLogos() {
    function apply() {
      $all('.con-kit-component-logo img').forEach(function (img) {
        if (!img.dataset.fmDarkSrc) img.dataset.fmDarkSrc = img.getAttribute('src');
        var anchor = img.closest('.con-kit-component-logo');
        var inPanel = img.closest('.fm-mnav-panel');
        var dark;
        if (document.documentElement.classList.contains('fm-dark')) {
          dark = true;
        } else if (inPanel) {
          dark = lum(getComputedStyle(inPanel).backgroundColor) < 0.35;
        } else {
          /* OnePage gibt die Hintergrundfarbe des Abschnitts am Logo mit (--color-bg: r,g,b) */
          var v = anchor ? (anchor.style.getPropertyValue('--color-bg') || getComputedStyle(anchor).getPropertyValue('--color-bg')) : '';
          dark = v && v.trim() ? lum('rgb(' + v.trim() + ')') < 0.35 : lum(bgOf(anchor || img)) < 0.35;
        }
        var want = dark ? 'logo-light.png' : img.dataset.fmDarkSrc;
        if (img.getAttribute('src') !== want) {
          img.setAttribute('src', want);
          img.removeAttribute('srcset'); img.removeAttribute('data-srcset');
        }
        img.classList.toggle('fm-logo-light', dark);
      });
      $all('.fm-icon-wrap--check').forEach(function (ic) {
        var l = lum(bgOf(ic));
        ic.style.setProperty('color', l < 0.3 ? '#d9667f' : (l < 0.72 ? '#ffffff' : '#8a2342'), 'important');
      });
    }
    apply();
    window.addEventListener('load', apply);
    onThemeChange(apply);
    document.addEventListener('fm:refresh-logos', apply);
  }

  /* Abschnitte blenden beim Scrollen sanft ein */
  function initReveal() {
    if (!('IntersectionObserver' in window)) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var header = document.querySelector('.con-kit-molecule-header-v2');
    var layer = header && header.closest('section');
    var items = $all('section [data-molecule]').filter(function (m) {
      if (layer && layer.contains(m)) return false;
      if (m.parentElement && m.parentElement.closest('[data-molecule]')) return false;
      var r = m.getBoundingClientRect();
      /* Sehr lange Texte (Datenschutz) und die Fußzeile nie ausblenden */
      if (r.height > window.innerHeight * 1.5 || m.closest('.con-kit-section--last')) return false;
      return r.top > window.innerHeight * 0.92;
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('fm-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0 });
    items.forEach(function (m) { m.classList.add('fm-reveal'); io.observe(m); });
  }

  /* Kopfzeile läuft nach dem ersten Bildschirm schmal mit */
  function initStickyBar() {
    var header = document.querySelector('.con-kit-molecule-header-v2');
    if (!header) return;
    var bar = document.createElement('div');
    bar.className = 'fm-sticky-bar';
    bar.setAttribute('aria-hidden', 'true');
    var inner = document.createElement('div');
    inner.className = 'fm-sticky-inner';
    var logo = header.querySelector('.con-kit-component-logo');
    var slogo = null;
    if (logo) {
      /* eigenes, zugeschnittenes Logo (das Original hat viel leeren Rand und wird sonst angeschnitten) */
      var la = document.createElement('a');
      la.className = 'fm-sticky-logo';
      la.href = logo.getAttribute('href') || './';
      la.setAttribute('aria-label', 'Startseite');
      la.setAttribute('tabindex', '-1');
      slogo = document.createElement('img');
      slogo.alt = 'Fabian Muth';
      slogo.src = 'logo-trim-dark.png';
      la.appendChild(slogo);
      inner.appendChild(la);
    }
    var links = document.createElement('div');
    links.className = 'fm-sticky-links';
    var group = header.querySelector('.con-kit-component-link-group');
    if (group) {
      $all('a.con-kit-component-button', group).forEach(function (a) {
        var c = a.cloneNode(true); c.setAttribute('tabindex', '-1'); links.appendChild(c);
      });
    }
    var tg = document.createElement('button');
    tg.type = 'button'; tg.className = 'fm-sticky-toggle'; tg.setAttribute('tabindex', '-1');
    tg.setAttribute('aria-label', 'Hell / Dunkel umschalten');
    tg.dataset.fmDone = '1';
    tg.addEventListener('click', function () { var t = document.querySelector('.fm-toggle:not(.fm-sticky-toggle)'); if (t) t.click(); });
    links.insertBefore(tg, links.firstChild);
    var bg = document.createElement('button');
    bg.type = 'button'; bg.className = 'fm-mnav-burger fm-sticky-burger'; bg.setAttribute('tabindex', '-1');
    bg.setAttribute('aria-label', 'Menü öffnen');
    bg.innerHTML = '<span></span><span></span>';
    bg.addEventListener('click', function () { var b = document.querySelector('.fm-mnav-bar .fm-mnav-burger'); if (b) b.click(); });
    links.appendChild(bg);
    inner.appendChild(links);
    bar.appendChild(inner);
    document.body.appendChild(bar);

    function syncToggle() {
      var t = document.querySelector('.fm-toggle:not(.fm-sticky-toggle)');
      if (!t) return;
      tg.innerHTML = t.innerHTML;
      /* Optik des echten Schalters übernehmen, erst wenn es ihn gibt */
      tg.className = t.className.replace(/\bfm-toggle--(mobile|float)\b/g, '') + ' fm-sticky-toggle';
    }
    function paint() {
      var c = headerVarBg(header) || bgOf(header);
      var m = String(c).match(/\d+(\.\d+)?/g) || [27, 37, 45];
      bar.style.backgroundColor = 'rgba(' + m[0] + ',' + m[1] + ',' + m[2] + ',.97)';
      /* im Dunkelmodus immer das helle Logo, unabhängig von der noch laufenden Farbüberblendung */
      if (slogo) slogo.src = document.documentElement.classList.contains('fm-dark') || lum(c) < 0.35 ? 'logo-trim-light.png' : 'logo-trim-dark.png';
      syncToggle();
      document.dispatchEvent(new Event('fm:refresh-logos'));
    }
    paint();
    /* nach der Farbüberblendung erneut lesen, sonst bliebe die Leiste auf einem Zwischenton */
    onThemeChange(function () { paint(); setTimeout(paint, 350); setTimeout(paint, 900); });
    window.addEventListener('load', paint);

    var shown = false;
    function onScroll() {
      var limit = (header.closest('.con-kit-container') || header).getBoundingClientRect().bottom + window.scrollY + 260;
      var want = window.scrollY > limit;
      if (want !== shown) {
        shown = want;
        if (want) syncToggle();
        bar.classList.toggle('fm-show', want);
        bar.setAttribute('aria-hidden', String(!want));
        $all('a, button', bar).forEach(function (el) { el.setAttribute('tabindex', want ? '0' : '-1'); });
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Fußbereich: Fläche hinter dem Inhalt in derselben Farbe (sonst Streifen am Rand auf dem Handy) */
  function initFooterBleed() {
    var secs = $all('section');
    var sec = secs[secs.length - 1];
    if (!sec) return;
    var cont = sec.querySelector('.con-kit-container');
    var back = sec.querySelector('.con-kit-organism-background');
    if (!cont || !back) return;
    /* Farben fest an den Modus koppeln, nicht messen: Während der Überblendung wäre der Messwert falsch. */
    var light = getComputedStyle(cont).getPropertyValue('--color-bg').trim();
    if (!light) return;
    back.style.setProperty('--fm-foot', light);
    back.classList.add('fm-footbg');
    cont.style.setProperty('box-shadow', 'none', 'important');
  }

  /* Copyright-Jahr im Fußbereich: läuft ab 2028 automatisch mit, nie kleiner als im HTML */
  function initYear() {
    var secs = $all('section');
    var sec = secs[secs.length - 1];
    if (!sec) return;
    var now = new Date().getFullYear();
    var w = document.createTreeWalker(sec, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var m = /©\s*(20\d\d)/.exec(n.nodeValue);
      if (m && now > +m[1]) n.nodeValue = n.nodeValue.replace(m[1], String(now));
    }
  }

  function init() {
    initYear();
    initMobileMenu();
    initHeaderOffset();
    initStickyBar();
    initLogos();
    initReveal();
    initFooterBleed();
    initFloatingLabels();
    initVideos();
    initAccordions();
    initScrollButtons();
    initForms();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
