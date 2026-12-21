import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { resolve } from 'node:path';
import { cpSync } from 'node:fs';

export default defineConfig({
    base: './',
    publicDir: false,
    plugins: [
        svelte(),
        {
            name: 'svelte-terminal-entry',
            transformIndexHtml: {
                order: 'pre',
                handler(html, ctx) {
                    if (!ctx.filename.endsWith('index.html')) return html;
                    return html.replace(/<body>[\s\S]*?<\/body>/, '<body><div id="terminal-root"></div><script type="module" src="./terminal-entry.js"></script></body>');
                }
            }
        },
        {
            name: 'copy-portfolio-content',
            closeBundle() {
                cpSync('posts', 'dist/posts', { recursive: true });
                cpSync('resume.pdf', 'dist/resume.pdf');
            }
        }
    ],
    build: {
        rollupOptions: {
            input: {
                terminal: resolve('index.html'),
                viewer: resolve('vi.html')
            }
        }
    }
});
