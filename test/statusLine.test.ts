import { cleanup, file, put, reset } from './sandbox';
import * as assert from 'node:assert/strict';
import * as fs from 'fs';
import { after, beforeEach, test } from 'node:test';
import * as claudeStatusLine from '../src/services/auth/claudeStatusLine';

const read = (...p: string[]) => fs.readFileSync(file(...p), 'utf8');
const claudeSettings = () => JSON.parse(read('.claude', 'settings.json'));

beforeEach(reset);
after(cleanup);

test("an existing Claude status line keeps running, and comes back when ours is removed", async () => {
  const mine = { type: 'command', command: 'echo mine' };
  put(file('.claude', 'settings.json'), JSON.stringify({ model: 'x', statusLine: mine }));
  assert.equal(claudeStatusLine.isInstalled(), false);
  await claudeStatusLine.install();
  assert.equal(claudeStatusLine.isInstalled(), true);
  assert.equal(claudeSettings().model, 'x');
  assert.match(claudeSettings().statusLine.command, /\.kafgir\/claude-statusline\.sh/);
  assert.match(read('.kafgir', 'claude-statusline.sh'), /echo mine/);
  // Installing again must not mistake our own script for the user's.
  await claudeStatusLine.install();
  assert.match(read('.kafgir', 'claude-statusline.sh'), /echo mine/);
  await claudeStatusLine.uninstall();
  assert.deepEqual(claudeSettings(), { model: 'x', statusLine: mine });
});

test("uninstalling leaves someone else's status line alone", async () => {
  put(file('.claude', 'settings.json'), '{"statusLine":{"type":"command","command":"echo theirs"}}');
  await claudeStatusLine.uninstall();
  assert.equal(claudeSettings().statusLine.command, 'echo theirs');
});
