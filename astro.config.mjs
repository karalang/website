// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';

// Analytics + search-console verification. Both tags are injected only when
// their value is present in the environment, so a build without them ships a
// clean page rather than a broken tag. They are set as repository *variables*
// (not secrets — both strings are public in the page source anyway) and passed
// to the build in .github/workflows/deploy.yml, which means a local
// `npm run dev` / `npm run build` ships neither: no beacon fires from a dev
// machine, and no verification tag leaks into a local preview.
//
// GOOGLE_SITE_VERIFICATION  — the token from Search Console's "HTML tag"
//     method: the content="..." value, not the whole tag.
// CLOUDFLARE_ANALYTICS_TOKEN — the token from the Cloudflare Web Analytics
//     snippet: the value inside data-cf-beacon='{"token": "..."}'.
//
// This covers Astro-rendered pages only. The demos (public/prism/,
// public/veil/) and the mdBook-rendered book (public/book/) are static files
// Astro copies verbatim, so no head config reaches them —
// scripts/inject-analytics.mjs handles that half at deploy time.
const googleSiteVerification = process.env.GOOGLE_SITE_VERIFICATION;
const cloudflareAnalyticsToken = process.env.CLOUDFLARE_ANALYTICS_TOKEN;

/** @type {Array<{ tag: 'meta' | 'script', attrs: Record<string, string | boolean> }>} */
const analyticsHead = [
	...(googleSiteVerification
		? [{
			tag: 'meta',
			attrs: { name: 'google-site-verification', content: googleSiteVerification },
		}]
		: []),
	...(cloudflareAnalyticsToken
		? [{
			tag: 'script',
			attrs: {
				defer: true,
				src: 'https://static.cloudflareinsights.com/beacon.min.js',
				'data-cf-beacon': JSON.stringify({ token: cloudflareAnalyticsToken }),
			},
		}]
		: []),
];

// https://astro.build/config
export default defineConfig({
	site: 'https://karac.dev',
	integrations: [
		starlight({
			title: 'Kāra',
			description:
				'Kāra is a compiled programming language with automatic parallelization, LLVM-backed native code, and WebAssembly support.',
			social: [
				{ icon: 'github', label: 'GitHub', href: 'https://github.com/karalang/kara' },
			],
			head: [
				// PNG fallbacks for the SVG favicon + social-card image.
				// Sources for the rendered PNGs live in brand/.
				{ tag: 'link', attrs: { rel: 'icon', href: '/favicon-32.png', sizes: '32x32', type: 'image/png' } },
				{ tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
				{ tag: 'meta', attrs: { property: 'og:image', content: 'https://karac.dev/og.png' } },
				{ tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
				{ tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
				{ tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
				{ tag: 'meta', attrs: { name: 'twitter:image', content: 'https://karac.dev/og.png' } },
				...analyticsHead,
			],
			editLink: {
				baseUrl: 'https://github.com/karalang/website/edit/main/',
			},
			sidebar: [
				{
					label: 'Guides',
					items: [
						{ label: 'Getting Started', slug: 'guides/getting-started' },
						{ label: 'FFI & Interop', slug: 'guides/ffi' },
					],
				},
				{
					label: 'Demos',
					items: [
						{ label: 'Overview', slug: 'demos' },
						{ label: 'Prism — image workbench', link: '/prism/' },
						{ label: 'Veil — image redactor', link: '/veil/' },
					],
				},
				{
					label: 'The Kāra Book',
					// Rendered by mdBook from the compiler repo (kara/docs/book)
					// into public/book/ at deploy time — see .github/workflows/deploy.yml.
					link: '/book/',
				},
			],
		}),
		// Starlight normally injects this itself; declaring it explicitly lets us
		// add the demo apps, which live as static files in public/ outside
		// Astro's routing and would otherwise be missing from the sitemap.
		sitemap({
			customPages: ['https://karac.dev/prism/', 'https://karac.dev/veil/'],
		}),
	],
});
