import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getStageContent } from '../src/webview/getStageContent';
import { getWebviewContent } from '../src/webview/getWebviewContent';

const name = '</script><script>alert(1)</script><!--';
const state = JSON.stringify({ profiles: [{ name }] });
const assets = { script: 'https://cdn/page.js', style: 'https://cdn/page.css', source: 'https://cdn' };
const views: [string, () => string][] = [
  ['sidebar', () => getWebviewContent(state, { assets, version: '9.8.7', sidebar: true })],
  ['dashboard', () => getWebviewContent(state, { assets, version: '9.8.7' })],
  ['stage', () => getStageContent(state, assets)]
];

for (const [view, render] of views) {
  test(`${view}: only its own scripts may run, with a fresh nonce each time`, () => {
    const html = render();
    const policy = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html)?.[1] ?? '';
    const nonce = /script-src 'nonce-([^']+)'(?:;|$)/.exec(policy)?.[1];
    assert.ok(nonce);
    assert.match(policy, /default-src 'none'/);
    assert.deepEqual(html.match(/<script[^>]*>/g), [`<script nonce="${nonce}">`, `<script nonce="${nonce}" src="${assets.script}">`]);
    assert.ok(!render().includes(nonce));
  });

  test(`${view}: loads nothing from other sites`, () => {
    for (const url of render().match(/https?:\/\/[^"'\s;<)]+/g) ?? []) assert.ok(url.startsWith(assets.source), url);
  });

  test(`${view}: account data can't break out of the script`, () => {
    const html = render();
    assert.equal(html.match(/<\/script/g)?.length, 2);
    const json = /state: (.*) };<\/script>/.exec(html)![1];
    assert.equal(JSON.parse(json).profiles[0].name, name);
  });
}

test('the header shows the running version', () => {
  assert.match(views[1][1](), /v9\.8\.7/);
});
