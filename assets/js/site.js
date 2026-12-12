/* saakyan.ai, gemeinsames Skript aller Seiten (Stand 17.11.2026)
   Menü, Formular (Formspark mit Botpoison), Einblendungen, Fotobewegung,
   Reichweitenmessung mit Matomo (eigener Webspace, ohne Cookies).
   Ohne JS bleibt alles sichtbar und das Formular sendet normal an Formspark. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js-ok'); /* schaltet die CSS-Sicherung für den Skriptausfall ab (site.css, „Sicherung“) */

  /* ---------- Menü ---------- */
  var menuBtn = document.querySelector('.kopf__menu');
  var nav = document.getElementById('hauptnav');
  if (menuBtn && nav) {
    var label = menuBtn.querySelector('.kopf__menu-text');
    function setMenu(open) {
      menuBtn.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      label.textContent = open ? label.dataset.close : label.dataset.open;
    }
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menuBtn.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        menuBtn.focus();
      }
    });
  }

  /* ---------- Formular: Formspark mit Botpoison (wie bisher in app.js) ---------- */
  var form = document.getElementById('anfrage');
  if (form) {
    var ENDPOINT = 'https://submit-form.com/pztxt6yRU';
    var BOTPOISON_KEY = 'pk_8c98483c-97ed-4f1f-841e-8a2f4dc26afe';
    var botpoison = null;
    var msgs = {
      leer: 'Bitte fülle dieses Feld aus.',
      mail: 'Bitte gib eine gültige E-Mail-Adresse ein.',
      senden: 'Wird gesendet …',
      okTitel: 'Danke für deine Nachricht.',
      okText: 'Ich freue mich auf unser Gespräch.',
      fehler: 'Die Nachricht konnte nicht gesendet werden. Bitte versuch es noch einmal oder schreib mir direkt an hello@saakyan.ai.'
    };
    /* Mit JS übernimmt das Skript die Prüfung; ohne JS prüft der Browser selbst (required, type=email). */
    form.noValidate = true;
    var fields = Array.prototype.slice.call(form.querySelectorAll('input[required], textarea[required]'));
    var status = form.querySelector('.coupon__status');
    var btn = form.querySelector('button[type="submit"]');
    var mailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    var sending = false;

    function errEl(f) { return document.getElementById(f.id + '-fehler'); }
    function check(f) {
      var v = f.value.trim();
      if (!v) return msgs.leer;
      if (f.type === 'email' && !mailRe.test(v)) return msgs.mail;
      return '';
    }
    function show(f, m) {
      var el = errEl(f);
      if (m) { el.textContent = m; el.hidden = false; f.setAttribute('aria-invalid', 'true'); }
      else { el.textContent = ''; el.hidden = true; f.removeAttribute('aria-invalid'); }
    }
    function setStatus(text, art) {
      status.textContent = text;
      status.classList.toggle('is-fehler', art === 'fehler');
      status.classList.toggle('is-ok', art === 'ok');
    }
    /* Prüfung erst beim Verlassen eines Felds; eine Fehlermeldung verschwindet beim ersten Tippen. */
    fields.forEach(function (f) {
      f.addEventListener('blur', function () { show(f, check(f)); });
      f.addEventListener('input', function () {
        if (f.getAttribute('aria-invalid') === 'true') show(f, '');
      });
    });

    function challenge() {
      var B = window.Botpoison;
      if (!B) return null;
      if (typeof B.challenge === 'function') return B.challenge({ publicKey: BOTPOISON_KEY });
      if (typeof B === 'function') {
        if (!botpoison) botpoison = new B({ publicKey: BOTPOISON_KEY });
        return botpoison.challenge();
      }
      return null;
    }

    function fertig() {
      sending = false;
      btn.removeAttribute('aria-busy');
    }
    function fehlgeschlagen() {
      fertig();
      setStatus(msgs.fehler, 'fehler');
    }
    function geschafft() {
      fertig();
      form.reset();
      setStatus('', '');
      /* Das Formular weicht dem Dank: gleiche Höhe wie vorher, Häkchen und Text mittig. */
      form.style.minHeight = form.offsetHeight + 'px';
      var dank = document.createElement('div');
      dank.className = 'coupon__dank';
      dank.setAttribute('role', 'status');
      dank.setAttribute('tabindex', '-1');
      dank.innerHTML = '<svg class="coupon__dank-zeichen" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
        '<circle cx="32" cy="32" r="32"/><path d="M19 33.5l9 9 17-19"/></svg>' +
        '<p class="coupon__dank-titel"></p><p class="coupon__dank-text"></p>';
      dank.querySelector('.coupon__dank-titel').textContent = msgs.okTitel;
      dank.querySelector('.coupon__dank-text').textContent = msgs.okText;
      form.classList.add('is-gesendet');
      form.appendChild(dank);
      dank.focus({ preventScroll: true });
      if (dank.scrollIntoView) dank.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
    }
    function senden(data) {
      fetch(ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
        .then(function (res) { if (res.ok) geschafft(); else fehlgeschlagen(); })
        .catch(fehlgeschlagen);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (sending) return;
      var first = null;
      fields.forEach(function (f) {
        var m = check(f);
        show(f, m);
        if (m && !first) first = f;
      });
      if (first) { setStatus('', ''); first.focus(); return; }
      sending = true;
      btn.setAttribute('aria-busy', 'true');
      setStatus(msgs.senden, '');
      var data = new FormData(form);
      var p = null;
      try { p = challenge(); } catch (err) { p = null; }
      if (p && typeof p.then === 'function') {
        p.then(function (solution) {
          if (solution && solution.solution) data.append('_botpoison', solution.solution);
          senden(data);
        }).catch(function () { senden(data); });
      } else {
        senden(data);
      }
    });
  }

  /* ---------- Aus dem Alltag: Rondell, geblättert wird über die Reiter oder per Wischen ---------- */
  document.querySelectorAll('[data-rondell]').forEach(function (r) {
    var band = r.querySelector('.alltag__band');
    var faelle = Array.prototype.slice.call(band.children);
    var links = Array.prototype.slice.call(r.querySelectorAll('.alltag__reiter a'));
    var aktiv = 0, sperre = 0;
    function links0(el) { return el.offsetLeft - faelle[0].offsetLeft; }
    function geheZu(i) {
      i = Math.max(0, Math.min(faelle.length - 1, i));
      sperre = Date.now() + 700;
      setzeAktiv(i);
      band.scrollTo({ left: links0(faelle[i]), behavior: reduce ? 'auto' : 'smooth' });
    }
    function setzeAktiv(i) {
      aktiv = i;
      links.forEach(function (a, n) { if (n === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      var aktuell = links[i];
      if (aktuell && aktuell.parentNode.scrollWidth > aktuell.parentNode.clientWidth) {
        aktuell.parentNode.scrollTo({ left: aktuell.offsetLeft - 16, behavior: reduce ? 'auto' : 'smooth' });
      }
    }
    var queued = false;
    band.addEventListener('scroll', function () {
      if (queued) return; queued = true;
      window.requestAnimationFrame(function () {
        queued = false;
        if (Date.now() < sperre) return;
        var x = band.scrollLeft, best = 0, d = Infinity;
        faelle.forEach(function (f, n) { var dn = Math.abs(links0(f) - x); if (dn < d) { d = dn; best = n; } });
        if (band.scrollLeft + band.clientWidth >= band.scrollWidth - 4) best = faelle.length - 1;
        if (best !== aktiv) setzeAktiv(best);
      });
    }, { passive: true });
    links.forEach(function (a, n) {
      a.addEventListener('click', function (e) { e.preventDefault(); geheZu(n); });
    });
    setzeAktiv(0);
  });

  /* ---------- Stimmen: Pfeile zum Weiterblättern (Wischen und Scrollen gehen auch ohne Skript) ---------- */
  document.querySelectorAll('[data-stimmen]').forEach(function (s) {
    var band = s.querySelector('.stimmen__band');
    var pfeile = s.querySelector('.stimmen__pfeile');
    if (!band || !pfeile) return;
    /* Lange Bewertungen einklappen, „Weiterlesen“ klappt sie auf */
    s.querySelectorAll('.stimme').forEach(function (k, n) {
      var text = k.querySelector('.stimme__text');
      if (!text) return;
      text.id = text.id || 'stimme-text-' + n;
      var knopf = document.createElement('button');
      knopf.type = 'button'; knopf.className = 'stimme__mehr';
      knopf.setAttribute('aria-controls', text.id); knopf.setAttribute('aria-expanded', 'false');
      knopf.textContent = 'Weiterlesen';
      text.insertAdjacentElement('afterend', knopf);
      text.classList.add('ist-zu');
      function pruefe() {
        if (knopf.getAttribute('aria-expanded') === 'true') return;
        text.classList.add('ist-zu');
        var zuLang = text.scrollHeight > text.clientHeight + 2;
        knopf.hidden = !zuLang;
        if (!zuLang) text.classList.remove('ist-zu');
      }
      knopf.addEventListener('click', function () {
        var auf = knopf.getAttribute('aria-expanded') !== 'true';
        knopf.setAttribute('aria-expanded', String(auf));
        text.classList.toggle('ist-zu', !auf);
        knopf.textContent = auf ? 'Weniger anzeigen' : 'Weiterlesen';
      });
      window.addEventListener('resize', pruefe);
      pruefe();
    });
    var knoepfe = pfeile.querySelectorAll('button');
    function schritt() { var k = band.querySelector('.stimme'); return k ? k.getBoundingClientRect().width + parseFloat(getComputedStyle(band).columnGap || 0) : band.clientWidth; }
    function stand() {
      var passt = band.scrollWidth <= band.clientWidth + 4;
      pfeile.hidden = passt;
      knoepfe[0].disabled = band.scrollLeft <= 4;
      knoepfe[1].disabled = band.scrollLeft + band.clientWidth >= band.scrollWidth - 4;
    }
    knoepfe.forEach(function (b) {
      b.addEventListener('click', function () {
        band.scrollBy({ left: Number(b.dataset.richtung) * schritt(), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    var q = false;
    band.addEventListener('scroll', function () { if (q) return; q = true; window.requestAnimationFrame(function () { q = false; stand(); }); }, { passive: true });
    window.addEventListener('resize', stand);
    stand();
  });

  /* ---------- Eingänge: Blätter, Reiter, Zeilen ---------- */
  if (!reduce && 'IntersectionObserver' in window) {
    document.querySelectorAll('[data-reveal]').forEach(function (block) {
      block.querySelectorAll('[data-reveal-item]').forEach(function (it, n) { it.style.setProperty('--n', n); });
    });
    document.querySelectorAll('.fragen').forEach(function (g) {
      g.querySelectorAll('[data-reveal-item]').forEach(function (it, n) { it.style.setProperty('--n', n % 4); });
    });
    /* Zuverlässig in jeder Breite: Schwelle 0 (auch sehr hohe Blöcke lösen aus),
       plus Sicherheitsnetz beim Scrollen und Größenwechsel für alles, was schon
       im oder oberhalb des Fensters liegt (z. B. nach Sprung über das Menü). */
    var pending = Array.prototype.slice.call(document.querySelectorAll('[data-reveal], .fragen [data-reveal-item], .blatt'));
    var isBlatt = function (el) { return el.classList.contains('blatt'); };
    /* Der Reiter ragt über die Oberkante seines Blatts: Blätter lösen aus, sobald der Reiter
       ins Fenster kommt, nicht erst die Blattkante (sonst bleibt er im ersten Bildschirm zu tief). */
    var reiterHoehe = function (el) { var r = el.querySelector('.reiter'); return r ? r.offsetHeight : 0; };
    function reveal(el) {
      el.classList.add(isBlatt(el) ? 'is-da' : 'is-in');
      io.unobserve(el); ioBlatt.unobserve(el);
      pending.splice(pending.indexOf(el), 1);
    }
    var onEntries = function (entries) { entries.forEach(function (e) { if (e.isIntersecting) reveal(e.target); }); };
    var io = new IntersectionObserver(onEntries, { rootMargin: '0px 0px -40px 0px', threshold: 0 });
    var ioBlatt = new IntersectionObserver(onEntries, { rootMargin: '0px 0px 80px 0px', threshold: 0 });
    pending.forEach(function (el) { (isBlatt(el) ? ioBlatt : io).observe(el); });
    var sweepQueued = false;
    function sweep() {
      sweepQueued = false;
      var vh = window.innerHeight;
      pending.slice().forEach(function (el) {
        if (el.getBoundingClientRect().top - (isBlatt(el) ? reiterHoehe(el) : 0) < vh) reveal(el);
      });
      if (!pending.length) {
        window.removeEventListener('scroll', queueSweep);
        window.removeEventListener('resize', queueSweep);
      }
    }
    function queueSweep() { if (!sweepQueued) { sweepQueued = true; window.requestAnimationFrame(sweep); } }
    window.addEventListener('scroll', queueSweep, { passive: true });
    window.addEventListener('resize', queueSweep);
    window.addEventListener('load', queueSweep);
    window.addEventListener('beforeprint', function () { pending.slice().forEach(reveal); });
    queueSweep();
  } else {
    document.querySelectorAll('[data-reveal], [data-reveal-item]').forEach(function (el) { el.classList.add('is-in'); });
    document.querySelectorAll('.blatt').forEach(function (el) { el.classList.add('is-da'); });
  }

})();

/* ---------- Reichweitenmessung: Matomo auf statistik.saakyan.ai ----------
   Ohne Cookies (zusätzlich in Matomo erzwungen), IP wird dort um 2 Bytes gekürzt,
   keine Geräteabfrage (Bildschirm, Plugins, Client Hints). Beschrieben in datenschutz.html § 8. */
var _paq = window._paq = window._paq || [];
_paq.push(['disableCookies']);
_paq.push(['disableBrowserFeatureDetection']);
_paq.push(['trackPageView']);
_paq.push(['enableLinkTracking']);
(function () {
  var u = 'https://statistik.saakyan.ai/';
  _paq.push(['setTrackerUrl', u + 'matomo.php']);
  _paq.push(['setSiteId', '1']);
  var g = document.createElement('script');
  g.async = true;
  g.src = u + 'matomo.js';
  document.head.appendChild(g);
})();
