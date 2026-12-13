// Thermoka Green Energy: motion layer (GSAP + ScrollTrigger).
// Everything here is decoration. Without GSAP, or with reduced motion,
// the page shows its final state.
(function () {
  if (!window.gsap) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  var gsap = window.gsap;
  if (window.ScrollTrigger) gsap.registerPlugin(window.ScrollTrigger);
  var ST = window.ScrollTrigger;

  // Hero render: rises in, then drifts with the scroll
  var card = document.querySelector('.render-card');
  if (card) {
    gsap.from(card, { opacity: 0, y: 40, rotateY: -10, rotateX: 4, duration: 1.1, ease: 'power3.out', delay: .15 });
    gsap.from('.hero-visual .clock-panel', { opacity: 0, y: 30, duration: .9, ease: 'power3.out', delay: .45 });
    if (ST) {
      gsap.to('.render-card img', { yPercent: -8, ease: 'none',
        scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
  }

  // Proof band: numbers rise in one after another
  if (ST && document.querySelector('.stats')) {
    gsap.from('.stat', { opacity: 0, y: 24, duration: .5, stagger: .08, ease: 'power2.out',
      scrollTrigger: { trigger: '.stats', start: 'top 85%' } });
  }

  // How it works: heat-to-cold line draws as you read down the steps
  var cycle = document.querySelector('.cycle');
  if (ST && cycle) {
    gsap.fromTo(cycle, { '--draw': 0 }, { '--draw': 1, ease: 'none',
      scrollTrigger: { trigger: cycle, start: 'top 80%', end: 'bottom 60%', scrub: .6 } });
    gsap.from('.cycle li', { opacity: 0, x: 18, duration: .5, stagger: .08, ease: 'power2.out',
      scrollTrigger: { trigger: cycle, start: 'top 80%' } });
    gsap.from('.how-visual', { opacity: 0, y: 30, rotateY: 8, duration: .9, ease: 'power3.out',
      scrollTrigger: { trigger: '.how', start: 'top 75%' } });
  }

  // 3D tilt that follows the pointer (mouse and trackpad only)
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    document.querySelectorAll('.tilt').forEach(function (el) {
      var depth = parseFloat(el.getAttribute('data-depth') || '1');
      gsap.set(el, { transformPerspective: 1000 });
      var rx = gsap.quickTo(el, 'rotationX', { duration: .5, ease: 'power3.out' });
      var ry = gsap.quickTo(el, 'rotationY', { duration: .5, ease: 'power3.out' });
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - .5;
        var y = (e.clientY - r.top) / r.height - .5;
        ry(x * 10 * depth); rx(-y * 8 * depth);
      });
      el.addEventListener('pointerleave', function () { rx(0); ry(0); });
    });
  }
})();
