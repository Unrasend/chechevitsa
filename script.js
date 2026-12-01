const cards = [...document.querySelectorAll('.video-card')];
const filters = [...document.querySelectorAll('.filter')];
const search = document.querySelector('#video-search');
const dialog = document.querySelector('#player-dialog');
const player = document.querySelector('#player-video');
const heroVideo = document.querySelector('.hero-video');
let category = 'Все';

function renderCards() {
  const query = search.value.trim().toLocaleLowerCase('ru');
  let visible = 0;
  cards.forEach((card) => {
    const matches = (category === 'Все' || card.dataset.category === category) && card.dataset.title.toLocaleLowerCase('ru').includes(query);
    card.hidden = !matches;
    if (matches) visible += 1;
  });
  document.querySelector('#empty-state').hidden = visible > 0;
}

function selectCategory(value) {
  category = value;
  filters.forEach((filter) => filter.classList.toggle('active', filter.dataset.filter === value));
  renderCards();
}

filters.forEach((filter) => filter.addEventListener('click', () => selectCategory(filter.dataset.filter)));
document.querySelectorAll('[data-category-link]').forEach((link) => link.addEventListener('click', () => selectCategory(link.dataset.categoryLink)));
search.addEventListener('input', renderCards);
document.querySelector('.search-toggle').addEventListener('click', () => {
  document.querySelector('#videos').scrollIntoView({ behavior: 'smooth' });
  search.focus({ preventScroll: true });
});

function openPlayer(title, views) {
  document.querySelector('#player-title').textContent = title;
  document.querySelector('#player-views').textContent = views;
  heroVideo.pause();
  dialog.showModal();
  player.currentTime = 0;
  player.play().catch(() => {});
}

document.querySelector('#watch-hero').addEventListener('click', () => openPlayer('Смотреть чечевицу онлайн бесплатно 18+', '12,4 млн просмотров'));
cards.forEach((card) => card.addEventListener('click', () => openPlayer(card.dataset.title, card.dataset.views)));
document.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { player.pause(); heroVideo.play().catch(() => {}); });

const menuButton = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('.mobile-nav');
menuButton.addEventListener('click', () => {
  mobileNav.hidden = !mobileNav.hidden;
  menuButton.setAttribute('aria-expanded', String(!mobileNav.hidden));
});
mobileNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => {
  mobileNav.hidden = true;
  menuButton.setAttribute('aria-expanded', 'false');
}));
