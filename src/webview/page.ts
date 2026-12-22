import { randomBytes } from 'crypto';

/** Where a page's bundled files are served from (see esbuild.config.js for what's in them). */
export interface PageAssets {
  script: string;
  style: string;
  /** Origin those files load from, for the security policy. */
  source: string;
}

export const createNonce = (): string => randomBytes(16).toString('base64');

/**
 * Only our own scripts (by nonce), styles and fonts load, and nothing may be fetched. Inline styles
 * stay allowed: the views set style attributes, and VS Code injects its theme that way.
 */
export function cspMeta(nonce: string, assets: PageAssets): string {
  const policy = [
    `default-src 'none'`,
    `script-src 'nonce-${nonce}'`,
    `style-src ${assets.source} 'unsafe-inline'`,
    `font-src ${assets.source}`,
    `base-uri 'none'`,
    `form-action 'none'`
  ].join('; ');
  return `<meta http-equiv="Content-Security-Policy" content="${policy}">`;
}

/** JSON that is safe inside a <script> tag: no value can close the tag or open a comment. */
const scriptSafeJson = (json: string): string => json.replace(/</g, '\\u003c');

/** Hands the page its first state, then loads its script. Goes last in <body>. */
export function bootScripts(nonce: string, assets: PageAssets, stateJson: string, standalone = false): string {
  return `<script nonce="${nonce}">window.KAFGIR = { standalone: ${standalone}, state: ${scriptSafeJson(stateJson)} };</script>
  <script nonce="${nonce}" src="${assets.script}"></script>`;
}
