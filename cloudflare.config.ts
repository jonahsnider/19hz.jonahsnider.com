import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
	worker: {
		name: '19hz-jonahsnider-com',
		compatibilityDate: '2026-09-14',
		compatibilityFlags: ['nodejs_compat'],
		entrypoint: '@astrojs/cloudflare/entrypoints/server',
		observability: {
			enabled: true,
		},
		domains: ['19hz.jonahsnider.com'],
		env: {
			ASSETS: bindings.assets(),
		},
	},
});
