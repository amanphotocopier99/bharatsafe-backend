function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Recently'
    : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function renderPosts(posts) {
  const grid = document.querySelector('#post-grid');
  document.querySelector('#post-count').textContent = `${posts.length} ${posts.length === 1 ? 'story' : 'stories'}`;
  grid.replaceChildren();

  if (!posts.length) {
    const empty = document.createElement('div');
    empty.className = 'empty-posts';
    const heading = document.createElement('h2');
    heading.textContent = 'Stories are on their way.';
    const message = document.createElement('p');
    message.textContent = 'Check back soon for new stories.';
    empty.append(heading, message);
    grid.append(empty);
    return;
  }

  posts.forEach((post, index) => {
    const card = document.createElement('article');
    card.className = `post-card ${index === 0 ? 'featured-post' : ''}`;
    const storyUrl = `/blog/${encodeURIComponent(post.slug)}`;

    const artwork = document.createElement('a');
    artwork.className = `post-art post-art-${index % 3}`;
    artwork.href = storyUrl;
    artwork.setAttribute('aria-label', `Read ${post.title}`);
    if (post.cover) {
      const cover = document.createElement('img');
      cover.src = post.cover;
      cover.alt = '';
      cover.loading = 'lazy';
      artwork.append(cover);
    }
    const categoryBadge = document.createElement('strong');
    categoryBadge.textContent = post.category;
    artwork.append(categoryBadge);

    const meta = document.createElement('div');
    meta.className = 'post-meta';
    const category = document.createElement('span');
    category.textContent = post.category;
    const date = document.createElement('span');
    date.textContent = formatDate(post.date);
    meta.append(category, date);

    const title = document.createElement('h2');
    const titleLink = document.createElement('a');
    titleLink.href = storyUrl;
    titleLink.textContent = post.title;
    title.append(titleLink);
    const excerpt = document.createElement('p');
    excerpt.textContent = post.excerpt;

    const readLink = document.createElement('a');
    readLink.className = 'read-story-link';
    readLink.href = storyUrl;
    readLink.textContent = 'Read story ↗';

    card.append(artwork, meta, title, excerpt, readLink);
    grid.append(card);
  });
}

(async () => {
  const grid = document.querySelector('#post-grid');
  try {
    const response = await fetch('/api/content/posts');
    if (!response.ok) throw new Error('Could not load journal stories.');
    renderPosts(await response.json());
  } catch (error) {
    console.error('Journal load failed:', error);
    const message = document.createElement('p');
    message.className = 'empty-posts';
    message.textContent = 'Journal stories are temporarily unavailable. Please try again later.';
    grid.replaceChildren(message);
  }
})();
