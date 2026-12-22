// fetch() wrapper. With VITE_API_URL set, requests go to the Express backend.
// Without it (the archived static build), the same three routes are served
// from localStorage so the app can still be tried end to end in one browser.

export const LIVE = Boolean(import.meta.env.VITE_API_URL);
const KEY = 'followtrain-demo-trains';

const load = () => JSON.parse(localStorage.getItem(KEY) || '{}');
const save = (trains) => localStorage.setItem(KEY, JSON.stringify(trains));
const reply = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const newId = () => Math.random().toString(36).slice(2, 10);

function demoFetch(url, options = {}) {
  const path = new URL(url, window.location.href).pathname.replace(/^.*\/api/, '');
  const body = options.body ? JSON.parse(options.body) : {};
  const trains = load();
  let m;

  if (path === '/trains' && options.method === 'POST') {
    const now = new Date().toISOString();
    const train = {
      id: newId(),
      name: body.name,
      platform: body.platform,
      participants: [{ username: body.hostUsername, joinedAt: now }],
      createdAt: now,
    };
    trains[train.id] = train;
    save(trains);
    return reply(201, train);
  }
  if ((m = path.match(/^\/trains\/([^/]+)\/join$/))) {
    const train = trains[m[1]];
    if (!train) return reply(404, { error: 'Train not found' });
    if (train.participants.some((p) => p.username === body.username)) {
      return reply(400, { error: 'Already joined' });
    }
    train.participants.push({ username: body.username, joinedAt: new Date().toISOString() });
    save(trains);
    return reply(200, train);
  }
  if ((m = path.match(/^\/trains\/([^/]+)$/))) {
    const train = trains[m[1]];
    return train ? reply(200, train) : reply(404, { error: 'Train not found' });
  }
  return reply(404, { error: 'Not found' });
}

export const fetch = (url, options) =>
  LIVE ? window.fetch(url, options) : Promise.resolve(demoFetch(url, options));
