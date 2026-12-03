// Lightbox for the case-study pages.
// Tap or click any screen, image or video in the page to see it bigger.
// Close with a tap anywhere, the ✕ button, or Esc. Pinch-zoom works on phones.
(function () {
  // What can be enlarged: images and videos in the main content,
  // except small things (logos, tool icons) and anything inside a link or button.
  function zoomable(el) {
    if (el.closest('a, button, .cards-2, .outcomes, .tabs')) return false;
    // (decided by class, not size: images in hidden tabs measure 0px until shown)
    return !el.classList.contains('logo');
  }
  var items = Array.prototype.filter.call(document.querySelectorAll('main img, main video'), zoomable);
  items.forEach(function (el) { el.classList.add('zoomable'); });

  var lastFocus = null;

  function open(el) {
    lastFocus = document.activeElement;
    var box = document.createElement('div');
    box.className = 'lb';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Enlarged view');

    var media;
    if (el.tagName === 'VIDEO') {
      media = document.createElement('video');
      media.src = el.currentSrc || el.src;
      if (el.poster) media.poster = el.poster;
      media.muted = true; media.loop = true; media.autoplay = true;
      media.playsInline = true; media.controls = true;
      media.currentTime = el.currentTime || 0;
    } else {
      media = document.createElement('img');
      media.src = el.currentSrc || el.src;
      media.alt = el.alt || '';
      // Very wide images (the flows) show at full height and scroll sideways
      if (el.naturalWidth / el.naturalHeight > 2.2) box.classList.add('wide');
    }
    media.className = 'lb-media';

    var close = document.createElement('button');
    close.className = 'lb-close';
    close.type = 'button';
    close.setAttribute('aria-label', 'Close');
    close.innerHTML = '&times;';

    box.appendChild(media);
    box.appendChild(close);
    document.body.appendChild(box);
    document.documentElement.style.overflow = 'hidden';   // page stays put behind the viewer
    if (media.tagName === 'VIDEO') media.play().catch(function () {});
    close.focus();

    function shut() {
      box.classList.add('closing');
      document.removeEventListener('keydown', onKey);
      setTimeout(function () {
        box.remove();
        document.documentElement.style.overflow = '';
        if (lastFocus) lastFocus.focus({ preventScroll: true });
      }, 150);
    }
    function onKey(e) { if (e.key === 'Escape') shut(); }

    // Tapping the background, the image, or ✕ closes. Video controls and sideways scrolling don't.
    box.addEventListener('click', function (e) {
      if (e.target === media && media.tagName === 'VIDEO') return;
      if (box.classList.contains('wide') && e.target === media) return;
      shut();
    });
    document.addEventListener('keydown', onKey);
  }

  items.forEach(function (el) {
    el.addEventListener('click', function () { open(el); });
  });
})();
