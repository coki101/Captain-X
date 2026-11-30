import { revealAt, eventUrl, theories, milestones, prompts } from './content.js';
import { tokenAddress } from './config.js';

const find = (selector) => document.querySelector(selector);
const icon = (name) => `<svg aria-hidden="true"><use href="/assets/icons.svg#${name}"/></svg>`;
const escape = (value) => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const format = new Intl.NumberFormat('en-US');
const panel = find('#panel');
const cards = find('#cards');
const feed = find('#feed');
let community = { votes: {}, choice: null, posts: [], reactions: {}, likes: [] };
let ready = false;
let busy = false;
let noticeTimeout;

function notify(text) {
  clearTimeout(noticeTimeout);
  find('#notice').textContent = text;
  noticeTimeout = setTimeout(() => { find('#notice').textContent = ''; }, 4200);
}

// Display the entire configured mint, with a selectable fallback if copying fails.
function initTokenAddress() {
  const field = find('#token-address');
  const copy = find('#copy-token-address');
  if (!field || !copy) return;
  const address = typeof tokenAddress === 'string' ? tokenAddress.trim() : '';
  if (!address) return;
  // A Solana public key must be base58 and decode to exactly 32 bytes.
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let valid = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(address);
  if (valid) {
    let value = 0n;
    for (const char of address) value = value * 58n + BigInt(alphabet.indexOf(char));
    const leadingZeros = /^1*/.exec(address)[0].length;
    const bytes = value === 0n ? 0 : Math.ceil(value.toString(16).length / 2);
    valid = leadingZeros + bytes === 32;
  }
  if (!valid) {
    field.textContent = 'Contract address unavailable';
    return;
  }
  field.textContent = address;
  copy.disabled = false;
  copy.addEventListener('click', async () => {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(address);
      notify('Contract address copied.');
    } catch {
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(field);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      notify('Select and copy the contract address.');
    }
  });
}

function tick() {
  const remaining = Math.max(0, Math.floor((Date.parse(revealAt) - Date.now()) / 1000));
  const values = [Math.floor(remaining / 86400), Math.floor(remaining / 3600) % 24, Math.floor(remaining / 60) % 60, remaining % 60];
  ['days', 'hours', 'minutes', 'seconds'].forEach((id, i) => {
    document.getElementById(id).textContent = String(values[i]).padStart(2, '0');
  });
  if (!remaining) find('.clock-label').textContent = 'The reveal has arrived';
}

function renderCards() {
  const total = Object.values(community.votes).reduce((sum, count) => sum + count, 0);
  const featured = community.choice ?? theories.reduce((best, item) =>
    (community.votes[item.id] || 0) > (community.votes[best.id] || 0) ? item : best, theories[0]).id;
  cards.innerHTML = theories.map(({ id, title, summary }) => {
    const votes = community.votes[id] || 0;
    const picked = community.choice === id;
    return `<button class="card ${id} ${featured === id ? 'featured' : ''}" data-vote="${id}" aria-label="Vote for ${title}" aria-pressed="${picked}">
      <span class="card-content"><svg class="theory-icon" aria-hidden="true"><use href="/assets/icons.svg#${id}"/></svg><span><strong class="card-title">${title}</strong><span class="card-summary">${summary}</span></span></span>
      <span class="vote-row"><span class="vote-label"><i class="radio"></i>${picked ? 'Voted' : 'Vote'}</span><span class="count"><b>${ready ? (total ? Math.round(votes / total * 100) : 0) + '%' : '—'}</b> <small>${ready ? '(' + format.format(votes) + (votes === 1 ? ' vote)' : ' votes)') : ''}</small></span></span>
    </button>`;
  }).join('');
}

function age(timestamp) {
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (!minutes) return 'just now';
  if (minutes < 60) return minutes + 'm ago';
  if (minutes < 1440) return Math.floor(minutes / 60) + 'h ago';
  return Math.floor(minutes / 1440) + 'd ago';
}

function renderFeed() {
  feed.innerHTML = [...community.posts, ...prompts].map(post => {
    const liked = community.likes.includes(post.id);
    return `<li class="post"><span class="avatar ${post.avatar === 'sun' ? 'sun' : post.avatar === 'ice' ? 'ice' : 'rift'}" aria-hidden="true"></span>
      <div class="post-text"><div class="byline">@${escape(post.author)} <small> · ${post.created ? age(post.created) : 'Fan concept'}</small></div><p>“${escape(post.body)}”</p></div>
      <button class="like" data-like="${escape(post.id)}" aria-label="Like theory by ${escape(post.author)}" aria-pressed="${liked}">${icon('heart')}${ready ? format.format(community.reactions[post.id] || 0) : '—'}</button></li>`;
  }).join('');
}

function renderTimeline() {
  find('#milestones').innerHTML = milestones.map((m, i) => `<li><button class="mile ${m.style}" data-mile="${i}" aria-label="Explore ${m.name}, ${m.label}">
    <span class="node-wrap"><span class="node">${m.style === 'done' ? icon('check') : m.style === 'end' ? '<img src="/assets/mark.svg" alt="">' : ''}</span></span>
    <time datetime="${m.date}">${m.label}</time><span>${m.style === 'end' ? '<strong>' + m.name + '</strong>' : m.name}<br>${m.sub}</span></button></li>`).join('');
}

async function request(path = 'community', payload) {
  const options = payload ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {};
  const response = await fetch('/api/' + path, { ...options, cache: 'no-store', signal: AbortSignal.timeout(12000) });
  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(problem.error || 'The community board is unavailable. Please try again.');
  }
  return response.json();
}

function update(state) {
  community = state;
  ready = true;
  const target = document.activeElement?.closest('[data-vote], [data-like]');
  renderCards();
  renderFeed();
  if (target?.dataset.vote) find(`[data-vote="${target.dataset.vote}"]`)?.focus({ preventScroll: true });
  if (target?.dataset.like) find(`[data-like="${target.dataset.like}"]`)?.focus({ preventScroll: true });
}

async function change(path, payload, after) {
  if (busy) return;
  busy = true;
  try {
    await initialLoad;
    if (!ready) update(await request());
    update(await request(path, payload));
    after?.();
  } catch (error) {
    const message = error.message === 'Failed to fetch' ? 'Connection lost. Please try again.' : error.message;
    if (panel.open && find('.dialog-feedback')) find('.dialog-feedback').textContent = message;
    else notify(message);
  } finally { busy = false; }
}

function openPanel(html) {
  find('#panel-body').innerHTML = html;
  panel.showModal();
}

const projectUrl = () => new URL('/', window.location.href).href;
function xIntent(text) {
  const link = new URL('https://twitter.com/intent/tweet');
  link.search = new URLSearchParams({ text, hashtags: 'WhoIsCaptainX' });
  return link.href;
}

function compose() {
  openPanel(`<h2 id="dialog-title">Share your theory</h2><form id="composer">
    <label>Your handle<input name="author" placeholder="IslandDetective" maxlength="20" autocomplete="nickname" pattern="[A-Za-z0-9_]{2,20}" title="Use 2–20 letters, numbers or underscores" required></label>
    <label>Who is behind the mask?<textarea name="body" rows="4" minlength="4" maxlength="240" placeholder="I think Captain X is…" required></textarea></label>
    <small class="form-note">Publish to the community board or share your theory on X.</small>
    <div class="actions"><button class="button gold" type="submit">Post theory</button><a class="button dark" id="share-x" href="${xIntent('Who is behind the mask?')}" target="_blank" rel="noopener noreferrer">Share on X</a></div>
    <div class="dialog-feedback" role="status"></div></form>`);
  const form = find('#composer');
  form.elements.body.addEventListener('input', () => { find('#share-x').href = xIntent(form.elements.body.value.trim() || 'Who is behind the mask?'); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    change('posts', { author: form.elements.author.value.trim(), body: form.elements.body.value.trim() }, () => {
      panel.close(); find('#community').scrollIntoView({ block: 'nearest' }); feed.scrollTop = 0; notify('Your theory is on the board.');
    });
  });
}

function shareProject() {
  openPanel(`<h2 id="dialog-title">Share this project</h2><p>Invite someone to cast a vote before the mask comes off.</p>
    <label>Project link<input id="project-link" readonly></label>
    <div class="actions"><button class="button gold" id="copy-link">Copy link</button><a class="button dark" href="${xIntent('Who is Captain X? ' + projectUrl())}" target="_blank" rel="noopener noreferrer">Share on X</a></div><div class="dialog-feedback" role="status"></div>`);
  const field = find('#project-link');
  field.value = projectUrl();
  find('#copy-link').onclick = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(field.value);
      else { field.select(); if (!document.execCommand('copy')) throw new Error(); }
      find('.dialog-feedback').textContent = 'Project link copied.';
    } catch { field.select(); find('.dialog-feedback').textContent = 'Select and copy the project link above.'; }
  };
}

function setMenu(open) {
  find('#navigation').classList.toggle('open', open);
  find('.menu-toggle').setAttribute('aria-expanded', String(open));
  find('.menu-toggle').setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}
function selectNav() {
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === (location.hash || '#home')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}
document.addEventListener('click', event => {
  const control = event.target.closest('button, a');
  if (!control?.closest('.header')) setMenu(false);
  if (!control) return;
  const { action, vote, like, mile } = control.dataset;
  if (control.matches('.menu-toggle')) return setMenu(!find('#navigation').classList.contains('open'));
  if (control.closest('nav')) setMenu(false);
  if (control.matches('.close')) return panel.close();
  if (action === 'compose') return compose();
  if (action === 'share') return shareProject();
  if (action === 'mystery') return openPanel(`<h2 id="dialog-title">The mystery</h2><img class="dialog-image" src="/assets/unknown.webp" alt="A masked figure watches the golden X appear over the island"><p>A gold X hangs over the island. Behind a black hood, someone is waiting to take the stage. Is this a familiar face, a new threat, or a visitor from another time?</p><p>Four fan theories. One mask. Follow the clues and choose the story you believe.</p><div class="actions"><a class="button gold" href="#theories" id="see-votes">Explore the theories</a></div>`);
  if (control.id === 'see-votes') panel.close();
  if (mile !== undefined) {
    const m = milestones[Number(mile)];
    return openPanel(`<h2 id="dialog-title">${m.name}</h2><p><strong>${m.label.toUpperCase()}</strong> · ${m.style === 'end' ? 'Official event' : 'Fan concept timeline'}</p><p>${m.detail}</p>${m.style === 'end' ? '<div class="actions"><a class="button gold" target="_blank" rel="noopener noreferrer" href="' + eventUrl + '">Official event details</a></div>' : ''}`);
  }
  if (vote) {
    if (ready && community.choice === vote) return notify('This is your vote. Choose another theory to change it.');
    return change('vote', { theory: vote }, () => notify('Your vote is in.'));
  }
  if (like) return change('reaction', { id: like, liked: !community.likes.includes(like) });
});
panel.addEventListener('click', event => { if (event.target === panel) panel.close(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && find('#navigation').classList.contains('open')) { setMenu(false); find('.menu-toggle').focus(); }
});
window.addEventListener('hashchange', selectNav);
initTokenAddress(); renderCards(); renderTimeline(); renderFeed(); selectNav(); tick(); setInterval(tick, 1000);
const initialLoad = request().then(update).catch(() => notify('The community board is offline. Tap a theory to reconnect.'));
// Refresh idle boards. A late background response must never replace a newer vote or post.
let refreshInFlight = false;
async function refreshBoard() {
  if (document.hidden || busy || refreshInFlight) return;
  await initialLoad;
  if (busy) return;
  const previous = community;
  refreshInFlight = true;
  try {
    const latest = await request();
    if (previous === community && !busy) update(latest);
  } catch { /* Keep the last confirmed board until connectivity returns. */ }
  finally { refreshInFlight = false; }
}
document.addEventListener('visibilitychange', refreshBoard);
setInterval(refreshBoard, 30000);
