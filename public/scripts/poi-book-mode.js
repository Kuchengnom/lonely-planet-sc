  // Mobile book mode (POI pages only): split the article into steps at each
  // h2 — one step per screen on ≤768px, with progress + Prev/Next + dots,
  // swipe and arrow keys, following the GrimHEX prototype's book pattern.
  // Step titles come from the actual h2 text, so free-form headings work.
  // Desktop and no-JS show the full walkthrough: the steps are only hidden
  // by CSS on mobile while body[data-book="on"].
  (function () {
    var main = document.querySelector('.poi-grid__main');
    if (!main) return;
    var headings = Array.prototype.slice.call(main.querySelectorAll('h2'));
    if (headings.length < 2) return;

    // Group top-level nodes into steps: intro first, then one step per h2.
    var steps = [];
    var step = { title: 'Overview', nodes: [] };
    steps.push(step);
    Array.prototype.slice.call(main.childNodes).forEach(function (node) {
      if (node.nodeType === 1 && node.tagName === 'H2') {
        step = { title: (node.textContent || '').trim(), nodes: [node], id: node.id || null };
        steps.push(step);
      } else {
        step.nodes.push(node);
      }
    });
    if (steps[0].nodes.length === 0) steps.shift();
    if (steps.length < 2) return;

    var current = 0;
    var mq = window.matchMedia('(max-width: 768px)');

    // Wrap each step's nodes in a .book-step div.
    var wrappers = steps.map(function (s) {
      var wrap = document.createElement('div');
      wrap.className = 'book-step';
      s.nodes.forEach(function (n) { wrap.appendChild(n); });
      return wrap;
    });
    wrappers.forEach(function (w) { main.appendChild(w); });

    // Progress header + nav (created by JS, styled in global.css).
    var progress = document.createElement('div');
    progress.className = 'book-progress';
    var progressTitle = document.createElement('span');
    progressTitle.className = 'book-progress__title';
    var progressCount = document.createElement('span');
    progressCount.className = 'book-progress__count';
    progress.appendChild(progressTitle);
    progress.appendChild(progressCount);
    main.insertBefore(progress, wrappers[0]);

    var nav = document.createElement('nav');
    nav.className = 'book-nav';
    nav.setAttribute('aria-label', 'Article steps');
    var prev = document.createElement('button');
    prev.type = 'button';
    prev.className = 'book-nav__prev';
    prev.setAttribute('aria-label', 'Previous step');
    prev.textContent = '←';
    var dots = document.createElement('div');
    dots.className = 'book-nav__dots';
    var next = document.createElement('button');
    next.type = 'button';
    next.className = 'book-nav__next';
    next.setAttribute('aria-label', 'Next step');
    next.textContent = '→';
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'book-nav__toggle';
    nav.appendChild(prev);
    nav.appendChild(dots);
    nav.appendChild(next);
    nav.appendChild(toggle);
    main.appendChild(nav);

    var dotBtns = steps.map(function (s, i) {
      var d = document.createElement('button');
      d.type = 'button';
      d.className = 'book-nav__dot';
      d.setAttribute('aria-label', 'Step ' + (i + 1) + ': ' + s.title);
      d.addEventListener('click', function () { goTo(i); });
      dots.appendChild(d);
      return d;
    });

    function render() {
      wrappers.forEach(function (w, i) {
        w.classList.toggle('book-step--active', i === current);
      });
      dotBtns.forEach(function (d, i) {
        d.setAttribute('aria-current', i === current ? 'true' : 'false');
      });
      prev.disabled = current === 0;
      next.disabled = current === steps.length - 1;
      progressTitle.textContent = steps[current].title;
      progressCount.textContent = 'Step ' + (current + 1) + ' of ' + steps.length;
      toggle.textContent = document.body.dataset.book === 'on' ? 'Show all' : 'Step by step';
    }

    function goTo(i) {
      current = Math.max(0, Math.min(steps.length - 1, i));
      render();
      if (document.body.dataset.book === 'on') {
        wrappers[current].scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    function setBook(on) {
      document.body.dataset.book = on ? 'on' : 'off';
      render();
    }

    prev.addEventListener('click', function () { goTo(current - 1); });
    next.addEventListener('click', function () { goTo(current + 1); });
    toggle.addEventListener('click', function () {
      setBook(document.body.dataset.book !== 'on');
    });

    // Swipe, like the GrimHEX prototype book mode.
    var startX = null;
    main.addEventListener('touchstart', function (e) {
      startX = e.changedTouches[0].clientX;
    }, { passive: true });
    main.addEventListener('touchend', function (e) {
      if (startX === null || document.body.dataset.book !== 'on') return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 48) goTo(current + (dx < 0 ? 1 : -1));
      startX = null;
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (document.body.dataset.book !== 'on') return;
      if (e.key === 'ArrowRight') goTo(current + 1);
      if (e.key === 'ArrowLeft') goTo(current - 1);
    });

    function applyViewport() {
      if (mq.matches) {
        // A deep link to a section opens that step on mobile.
        var hash = window.location.hash.slice(1);
        if (hash) {
          var idx = steps.findIndex(function (s) { return s.id === hash; });
          if (idx >= 0) current = idx;
        }
        setBook(true);
      } else {
        setBook(false);
      }
    }

    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', applyViewport);
    }
    applyViewport();
  })();
