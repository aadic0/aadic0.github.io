import { FS, resolvePathTokensFrom } from './filesystem.js';
import type { FsNode } from './filesystem.js';

// Preserve the legacy cd rule: alphabetic first components start at root.
export function resolveCd(cwd: readonly FsNode[], arg: string): FsNode[] | null {
    if (!arg) return [FS];
    const parts = arg.split('/').filter(Boolean);
    const start = cwd.length === 1 || /^[A-Za-z]/.test(parts[0] ?? '') ? [FS] : cwd;
    const result = resolvePathTokensFrom(start, parts);
    return result.ok && result.stack.at(-1)?.type === 'dir' ? result.stack : null;
}

// Unlike cd, vi and open resolve relative paths from the current directory.
export function resolveFilePath(cwd: readonly FsNode[], arg: string) {
    let path = arg.trim();
    let start = cwd;
    if (path.startsWith('~/') || path.startsWith('/')) {
        start = [FS];
        path = path.replace(/^~?\//, '');
    }
    return resolvePathTokensFrom(start, path.split('/').filter(Boolean));
}

export function extractFirstUrl(text?: string): string | null {
    return /https?:\/\/[^\s)"'>]+/.exec(text || '')?.[0] ?? null;
}
