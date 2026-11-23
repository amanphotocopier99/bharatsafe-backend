function formatStoryDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Recently'
    : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function appendInlineStoryText(parent, text) {
  const tokenPattern = /\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+)\)|\*\*([^*]+)\*\*/gi;
  let position = 0;
  let match;
  while ((match = tokenPattern.exec(text))) {
    if (match.index > position) parent.append(document.createTextNode(text.slice(position, match.index)));
    if (match[1]) {
      const link = document.createElement('a');
      link.href = match[2];
      link.textContent = match[1];
      parent.append(link);
    } else {
      const strong = document.createElement('strong');
      strong.textContent = match[3];
      parent.append(strong);
    }
    position = tokenPattern.lastIndex;
  }
  if (position < text.length) parent.append(document.createTextNode(text.slice(position)));
}

function renderStoryContent(container, text) {
  let paragraphLines = [];
  const flushParagraph = () => {
    if (!paragraphLines.length) return;
    const paragraph = document.createElement('p');
    appendInlineStoryText(paragraph, paragraphLines.join(' '));
    container.append(paragraph);
    paragraphLines = [];
  };

  String(text || '').split(/\r?\n/).forEach((line) => {
    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      const element = document.createElement(heading[1].length === 1 ? 'h2' : heading[1].length === 2 ? 'h3' : 'h4');
      appendInlineStoryText(element, heading[2]);
      container.append(element);
    } else if (line.trim()) {
      paragraphLines.push(line.trim());
    } else {
      flushParagraph();
    }
  });
  flushParagraph();
}

(async () => {
  const article = document.querySelector('#story-article');
  const slug = window.location.pathname.split('/').filter(Boolean).pop();
  try {
    const response = await fetch(`/api/content/posts/${encodeURIComponent(slug)}`);
    const post = await response.json();
    if (!response.ok) throw new Error(post.error || 'Could not load this story.');

    document.title = `${post.title} — BharatSafe Journal`;
    document.querySelector('meta[name="description"]').content = post.excerpt;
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
  } catch (error) {
    console.error('Journal story load failed:', error);
    const message = document.createElement('p');
    message.className = 'story-error';
    message.textContent = error.message || 'This story is temporarily unavailable.';
    article.replaceChildren(message);
  }
})();
