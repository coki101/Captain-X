import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openCommunityDatabase } from './database.mjs';
import { communityApi } from './community.mjs';

test('independent browsers share the poll and feed without duplicate ballots or hearts', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'captain-test-'));
  const filename = path.join(dir, 'board.sqlite');
  let db = openCommunityDatabase(filename);
  async function call(route = 'community', cookie, body) {
    const headers = new Headers();
    if (cookie) headers.set('cookie', cookie);
    if (body) headers.set('content-type', 'application/json');
    const request = new Request('https://captain.test/api/' + route, {
      method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined,
    });
    const response = await communityApi(request, db);
    return { status: response.status, cookie: response.headers.get('set-cookie')?.split(';')[0], data: await response.json() };
  }
  try {
    const alice = (await call()).cookie;
    const bob = (await call()).cookie;
    assert.notEqual(alice, bob);
    for (const cookie of [alice, alice, bob]) await call('vote', cookie, { theory: 'insider' });
    assert.deepEqual((await call('community', bob)).data.votes, { insider: 2 });
    assert.deepEqual((await call('vote', alice, { theory: 'villain' })).data.votes, { insider: 1, villain: 1 });
    assert.equal((await call('vote', alice, { theory: 'other' })).status, 400);
    assert.equal((await call('vote', null, { theory: 'insider' })).status, 409);
    const body = { author: 'Fan_01', body: 'I think the mask belongs to a time traveler.' };
    const posted = await call('posts', alice, body);
    assert.equal(posted.status, 200);
    const id = posted.data.posts[0].id;
    assert.equal((await call('community', bob)).data.posts[0].body, body.body);
    assert.equal((await call('posts', alice, body)).status, 429);
    assert.equal((await call('posts', bob, { ...body, author: '<tag>' })).status, 400);
    for (const cookie of [alice, alice, bob]) await call('reaction', cookie, { id, liked: true });
    assert.equal((await call('community', bob)).data.reactions[id], 2);
    await call('reaction', bob, { id, liked: false });
    db.close();
    db = openCommunityDatabase(filename);
    const restored = (await call('community', alice)).data;
    assert.equal(restored.reactions[id], 1);
    assert.equal(restored.choice, 'villain');
    assert.equal(restored.posts[0].id, id);
  } finally {
    db.close();
    rmSync(dir, { recursive: true });
  }
});
