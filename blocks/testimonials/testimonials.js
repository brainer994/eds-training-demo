export default function decorate(block) {
  // Build the testimonials list
  const ul = document.createElement('ul');
  ul.className = 'testimonials-list';

  [...block.children].forEach((row) => {
    const [quoteCell, authorCell] = [...row.children];

    const li = document.createElement('li');
    li.className = 'testimonials-item';

    // Quote section
    const quoteWrapper = document.createElement('blockquote');
    quoteWrapper.className = 'testimonials-quote';

    // Opening quote icon
    const quoteIcon = document.createElement('span');
    quoteIcon.className = 'testimonials-quote-icon';
    quoteIcon.setAttribute('aria-hidden', 'true');
    quoteIcon.innerHTML = '&#8220;';
    quoteWrapper.append(quoteIcon);

    // Quote text (move children from cell)
    const quoteText = document.createElement('div');
    quoteText.className = 'testimonials-quote-text';
    while (quoteCell.firstElementChild) {
      quoteText.append(quoteCell.firstElementChild);
    }
    quoteWrapper.append(quoteText);

    // Author section
    const authorWrapper = document.createElement('footer');
    authorWrapper.className = 'testimonials-author';

    if (authorCell) {
      const authorContent = document.createElement('div');
      authorContent.className = 'testimonials-author-info';
      while (authorCell.firstElementChild) {
        authorContent.append(authorCell.firstElementChild);
      }
      authorWrapper.append(authorContent);
    }

    li.append(quoteWrapper, authorWrapper);
    ul.append(li);
  });

  block.replaceChildren(ul);

  // Add slide-in animation via IntersectionObserver
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('testimonials-item--visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 },
  );

  ul.querySelectorAll('.testimonials-item').forEach((item) => observer.observe(item));
}
