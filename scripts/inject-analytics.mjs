#!/usr/bin/env node
// Inject the Cloudflare Web Analytics beacon into the static HTML that Astro
// copies verbatim rather than renders.
//
// Three families of page make up karac.dev, and only one of them goes through
// Astro's `head` config in astro.config.mjs:
//
//   1. Astro/Starlight pages (`/`, `/guides/*`, `/demos`) — head config, done.
//   2. The Kāra Book (`/book/*`)  — rendered by mdBook from the compiler repo
//      into public/book/ during the deploy workflow. Astro never sees it as a
//      page, and its source lives in another repo entirely.
//   3. The demos (`/prism/`, `/veil/`) — hand-written static HTML in public/.
//
// This script covers families 2 and 3 by editing public/**/*.html in place,
// which the deploy workflow runs after the mdBook render and before the Astro
// build (public/ is copied into dist/ during that build). It edits tracked
// files in place, so it is meant for the throwaway CI checkout — run it
// locally only if you intend to `git checkout` afterwards.
//
// No token, no work: without CLOUDFLARE_ANALYTICS_TOKEN the script is a no-op,
// which is what keeps local and preview builds beacon-free.

import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const ROOT = new URL('../public/', import.meta.url).pathname;

// Pages to leave untracked, as paths relative to public/. Both demos state
// prominently that the image never leaves the device; the beacon is cookieless
// and page-level (it cannot see image data), but if you would rather keep those
// two pages free of any third-party request at all, add them here:
//   const EXCLUDE = ['prism/index.html', 'veil/index.html'];
const EXCLUDE = [];

const token = process.env.CLOUDFLARE_ANALYTICS_TOKEN;
if (!token) {
	console.log('inject-analytics: CLOUDFLARE_ANALYTICS_TOKEN unset — skipping.');
	process.exit(0);
}

const beacon =
	'<script defer src="https://static.cloudflareinsights.com/beacon.min.js" ' +
	`data-cf-beacon='${JSON.stringify({ token })}'></script>`;

/** Every .html file under public/, recursively. */
async function htmlFiles(dir) {
	const out = [];
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const path = join(dir, entry.name);
		if (entry.isDirectory()) out.push(...(await htmlFiles(path)));
		else if (entry.name.endsWith('.html')) out.push(path);
	}
	return out;
}

let injected = 0;
let skipped = 0;

for (const file of await htmlFiles(ROOT)) {
	const rel = relative(ROOT, file);
	if (EXCLUDE.includes(rel)) {
		console.log(`  excluded  ${rel}`);
		skipped++;
		continue;
	}

	const html = await readFile(file, 'utf8');

	// Idempotent: a re-run (or a page that already carries the snippet by hand)
	// must not stack a second beacon.
	if (html.includes('static.cloudflareinsights.com/beacon.min.js')) {
		console.log(`  already   ${rel}`);
		skipped++;
		continue;
	}

	// mdBook and the demos both emit a literal </head>; anything that does not
	// is not a page shape this script understands, so leave it alone and say so
	// rather than guessing at an insertion point.
	const close = html.search(/<\/head>/i);
	if (close === -1) {
		console.warn(`  NO </head> ${rel} — left unmodified`);
		skipped++;
		continue;
	}

	await writeFile(file, html.slice(0, close) + beacon + '\n' + html.slice(close));
	console.log(`  injected  ${rel}`);
	injected++;
}

console.log(`inject-analytics: ${injected} injected, ${skipped} skipped.`);
