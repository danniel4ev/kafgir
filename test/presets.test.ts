import { cleanup, file, jwt, put, reset } from './sandbox';
import assert from 'node:assert/strict';
import * as fs from 'fs';
import { after, afterEach, beforeEach, test } from 'node:test';
import { AccountManager } from '../src/services/AccountManager';

let manager: AccountManager;
beforeEach(async () => {
  reset();
  manager = new AccountManager();
  for (const email of ['home@x.com', 'work@x.com']) {
    put(file('.codex/auth.json'), JSON.stringify({ tokens: { id_token: jwt({ email }), access_token: 'a', refresh_token: email } }));
    await manager.syncAll();
  }
});
afterEach(() => manager.dispose());
after(cleanup);

const id = (email: string) => manager.getProfiles().find((p) => p.email === email)!.id;
const presets = () => manager.getPresets().map((p) => [p.name, p.profileIds]);

test('presets: none are made up, and changes survive a restart', async () => {
  assert.deepEqual(presets(), []);
  const made = await manager.savePreset({ name: ' Home ', profileIds: { openai: id('home@x.com') } });
  assert.deepEqual(presets(), [['Home', { openai: id('home@x.com') }]]);
  await manager.savePreset({ ...made!, name: 'Office', profileIds: { openai: id('work@x.com') } });

  const restarted = new AccountManager();
  assert.deepEqual(restarted.getPresets(), [{ id: made!.id, name: 'Office', profileIds: { openai: id('work@x.com') } }]);
  restarted.dispose();

  await manager.deletePreset(made!.id);
  assert.deepEqual(presets(), []);
});

test('presets: only saved accounts of the right tool count', async () => {
  assert.equal(await manager.savePreset({ name: 'x', profileIds: { claude: id('home@x.com'), gemini: 'gone' } }), undefined);
  assert.deepEqual(presets(), []);
});

test('presets: switching uses the edited accounts, and removing an account updates them', async () => {
  const made = await manager.savePreset({ name: 'Home', profileIds: { openai: id('home@x.com') } });
  const res = await manager.switchPreset(made!.id);
  assert.ok(res.success, res.message);
  assert.match(fs.readFileSync(file('.codex/auth.json'), 'utf8'), /"home@x\.com"/);

  await manager.savePreset({ ...made!, profileIds: { openai: id('work@x.com') } });
  await manager.deleteProfile(id('work@x.com'));
  assert.deepEqual(presets(), []);
});
