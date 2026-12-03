document.documentElement.classList.remove('no-js');
const toggle = document.querySelector('.nav-toggle');
const navigation = document.querySelector('.nav-links');
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  navigation.classList.toggle('is-open', open);
});
navigation?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  toggle?.setAttribute('aria-expanded', 'false');
  toggle?.setAttribute('aria-label', 'Open navigation');
  navigation.classList.remove('is-open');
}));
if ('IntersectionObserver' in window) {
  const sections = document.querySelectorAll('main > section[id]');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      document.querySelectorAll('.nav-links a').forEach(link => {
        const active = link.hash === `#${entry.target.id}`;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-90px 0px -65% 0px', threshold: 0 });
  sections.forEach(section => observer.observe(section));
}

// Shorten author lists using their rendered height, keeping the author's
// contribution labels together with their name and the source order intact.
(() => {
  const authorLists = Array.from(document.querySelectorAll('.paper-authors'), element => {
    const entries = Array.from(element.children)
      .filter(entry => entry.matches('.author-entry'))
      .map(entry => entry.cloneNode(true));
    return {
      element,
      entries,
      selfIndex: entries.findIndex(entry => entry.matches('.self-author')),
      fullNodes: Array.from(element.childNodes, node => node.cloneNode(true)),
      fullText: element.textContent.trim().replace(/\s+/g, ' ')
    };
  }).filter(record => record.entries.length && record.selfIndex !== -1);

  const restoreAuthors = record => {
    record.element.replaceChildren(...record.fullNodes.map(node => node.cloneNode(true)));
    record.element.removeAttribute('title');
  };

  const showAuthors = (record, indices) => {
    const fragment = document.createDocumentFragment();
    let previousIndex = -1;
    indices.forEach((index, position) => {
      if (position) fragment.append(document.createTextNode(', '));
      if (index > previousIndex + 1) fragment.append(document.createTextNode('…, '));
      fragment.append(record.entries[index].cloneNode(true));
      previousIndex = index;
    });
    if (previousIndex < record.entries.length - 1) {
      fragment.append(document.createTextNode(', et al.'));
    }
    record.element.replaceChildren(fragment);
  };

  const fitAuthors = record => {
    restoreAuthors(record);
    if (!record.element.getBoundingClientRect().width) return;
    const lineHeight = Number.parseFloat(getComputedStyle(record.element).lineHeight);
    if (!Number.isFinite(lineHeight)) return;
    const fits = () => record.element.getBoundingClientRect().height <= lineHeight * 3 + 1;
    if (fits()) return;

    const indices = record.entries.map((_, index) => index);
    // Prefer the first author and the homepage owner; remove other authors
    // from the end so that the largest possible leading group remains.
    for (let index = indices.length - 1; index >= 0; index -= 1) {
      if (index === 0 || index === record.selfIndex) continue;
      indices.splice(indices.indexOf(index), 1);
      showAuthors(record, indices);
      if (fits()) {
        record.element.title = record.fullText;
        return;
      }
    }
    if (record.selfIndex !== 0) {
      indices.splice(indices.indexOf(0), 1);
      showAuthors(record, indices);
    }
    record.element.title = record.fullText;
  };

  let pendingFrame = null;
  let printing = false;
  const scheduleAuthors = () => {
    if (printing || pendingFrame !== null) return;
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = null;
      if (!printing) authorLists.forEach(fitAuthors);
    });
  };

  window.addEventListener('resize', scheduleAuthors);
  if (document.fonts) document.fonts.ready.then(scheduleAuthors);
  window.addEventListener('beforeprint', () => {
    printing = true;
    if (pendingFrame !== null) cancelAnimationFrame(pendingFrame);
    pendingFrame = null;
    authorLists.forEach(restoreAuthors);
  });
  window.addEventListener('afterprint', () => {
    printing = false;
    scheduleAuthors();
  });
  scheduleAuthors();
})();
