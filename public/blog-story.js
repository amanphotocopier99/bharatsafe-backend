function formatStoryDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Recently'
    : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function appendInlineStoryText(parent, text) {
  const tokenPattern = /!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)|\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+)\)|\*\*([^*]+)\*\*|\+\+([^+]+)\+\+|~~([^~]+)~~|\*([^*]+)\*/gi;
  let position = 0;
  let match;
  while ((match = tokenPattern.exec(text))) {
    if (match.index > position) parent.append(document.createTextNode(text.slice(position, match.index)));
    if (match[1] !== undefined) {
      const image = document.createElement('img');
      image.src = match[2];
      image.alt = match[1];
      image.loading = 'lazy';
      parent.append(image);
    } else if (match[3]) {
      const link = document.createElement('a');
      link.href = match[4];
      link.textContent = match[3];
      parent.append(link);
    } else if (match[5]) {
      const strong = document.createElement('strong');
      strong.textContent = match[5];
      parent.append(strong);
    } else if (match[6]) {
      const underline = document.createElement('u');
      underline.textContent = match[6];
      parent.append(underline);
    } else if (match[7]) {
      const strike = document.createElement('s');
      strike.textContent = match[7];
      parent.append(strike);
    } else if (match[8]) {
      const emphasis = document.createElement('em');
      emphasis.textContent = match[8];
      parent.append(emphasis);
    }
    position = tokenPattern.lastIndex;
  }
  if (position < text.length) parent.append(document.createTextNode(text.slice(position)));
}

function renderStoryContent(container, text) {
  let paragraphLines = [];
  let alignment = '';
  const flushParagraph = () => {
    if (!paragraphLines.length) return;
    const paragraph = document.createElement('p');
    if (alignment) paragraph.className = `story-align-${alignment}`;
    appendInlineStoryText(paragraph, paragraphLines.join(' '));
    container.append(paragraph);
    paragraphLines = [];
  };

  const lines = String(text || '').split(/\r?\n/);
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const alignmentMarker = line.match(/^:::(left|center|right|justify)$/);
    if (alignmentMarker) {
      flushParagraph();
      alignment = alignmentMarker[1];
      continue;
    }
    if (line.trim() === ':::') {
      flushParagraph();
      alignment = '';
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      const element = document.createElement(heading[1].length === 1 ? 'h2' : heading[1].length === 2 ? 'h3' : 'h4');
      if (alignment) element.className = `story-align-${alignment}`;
      appendInlineStoryText(element, heading[2]);
      container.append(element);
    } else if (/^(-\s+|\d+\.\s+)/.test(line)) {
      flushParagraph();
      const ordered = /^\d+\.\s+/.test(line);
      const list = document.createElement(ordered ? 'ol' : 'ul');
      if (alignment) list.className = `story-align-${alignment}`;
      while (index < lines.length && (ordered ? /^\d+\.\s+/ : /^-\s+/).test(lines[index])) {
        const item = document.createElement('li');
        appendInlineStoryText(item, lines[index].replace(ordered ? /^\d+\.\s+/ : /^-\s+/, ''));
        list.append(item);
        index += 1;
      }
      index -= 1;
      container.append(list);
    } else if (/^>\s?/.test(line)) {
      flushParagraph();
      const quote = document.createElement('blockquote');
      if (alignment) quote.className = `story-align-${alignment}`;
      const paragraph = document.createElement('p');
      appendInlineStoryText(paragraph, line.replace(/^>\s?/, ''));
      quote.append(paragraph);
      container.append(quote);
    } else if (line.trim()) {
      paragraphLines.push(line.trim());
    } else {
      flushParagraph();
    }
  }
  flushParagraph();
}

(async () => {
  const article = document.querySelector('#story-article');
  const slug = window.location.pathname.split('/').filter(Boolean).pop();
  try {
    const response = await fetch(`/api/content/posts/${encodeURIComponent(slug)}`);
    const post = await response.json();
    if (!response.ok) throw new Error(post.error || 'Could not load this story.');

    const pageTitle = post.seoTitle || post.title;
    const pageDescription = post.seoDescription || post.excerpt;
    document.title = `${pageTitle} — BharatSafe Journal`;
    document.querySelector('meta[name="description"]').content = pageDescription;
    document.querySelector('meta[name="keywords"]').content = post.seoFocusKeyword || '';
    article.replaceChildren();

    if (post.cover) {
      const cover = document.createElement('img');
      cover.className = 'story-cover';
      cover.src = post.cover;
      cover.alt = `${post.title} cover`;
      article.append(cover);
    }

    const meta = document.createElement('div');
    meta.className = 'story-meta';
    const category = document.createElement('span');
    category.textContent = post.category;
    const date = document.createElement('time');
    date.dateTime = post.date;
    date.textContent = formatStoryDate(post.date);
    meta.append(category, date);

    const title = document.createElement('h1');
    title.textContent = post.title;
    const excerpt = document.createElement('p');
    excerpt.className = 'story-excerpt';
    excerpt.textContent = post.excerpt;
    const content = document.createElement('div');
    content.className = 'story-content';
    renderStoryContent(content, post.content);
    article.append(meta, title, excerpt, content);

    if (post.faqs && post.faqs.length) {
      const faqSection = document.createElement('section');
      faqSection.className = 'story-faqs';
      const faqHeading = document.createElement('h2');
      faqHeading.textContent = 'Frequently asked questions';
      faqSection.append(faqHeading);
      post.faqs.forEach((faq) => {
        const details = document.createElement('details');
        const question = document.createElement('summary');
        question.textContent = faq.question;
        const answer = document.createElement('p');
        answer.textContent = faq.answer;
        details.append(question, answer);
        faqSection.append(details);
      });
      article.append(faqSection);
    }
  } catch (error) {
    console.error('Journal story load failed:', error);
    const message = document.createElement('p');
    message.className = 'story-error';
    message.textContent = error.message || 'This story is temporarily unavailable.';
    article.replaceChildren(message);
  }
})();
