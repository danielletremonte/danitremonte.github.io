// Scroll reveal for the case-study pages.
// Each content block that starts BELOW the first screen fades + rises in
// when it scrolls into view. Blocks on the first screen are left alone
// (the page entrance in page-motion.css already animates them).
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // "Blocks": paragraphs, titles, figures, tab groups, panels… one level deep in each section.
  var blocks = document.querySelectorAll(
    'main .chapter > :not(.challenge), main .challenge > *, main .visuals > *, main > :not(.chapter):not(.visuals)'
  );
  var fold = window.innerHeight;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px' });

  var waiting = [];
  blocks.forEach(function (el) {
    if (el.getBoundingClientRect().top < fold) return; // already on screen
    el.classList.add('pm-reveal');
    io.observe(el);
    waiting.push(el);
  });

  // Safety net: videos and lazy images change height as they load, which can move
  // a block past the observer. On scroll, show anything that's already above the
  // bottom of the screen so nothing is ever left invisible.
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    setTimeout(function () {
      ticking = false;
      waiting = waiting.filter(function (el) {
        if (el.classList.contains('is-in')) return false;
        if (el.getBoundingClientRect().top < window.innerHeight) { el.classList.add('is-in'); io.unobserve(el); return false; }
        return true;
      });
    }, 100);
  }, { passive: true });
})();
