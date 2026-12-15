import type { FsNode } from './filesystem.js';
import { resolveCd, resolveFilePath, extractFirstUrl } from './command-paths.js';
import { parseCommand } from './parser.js';

export type CommandEffect =
    | { kind: 'prompt' | 'help' | 'list' | 'pwd' | 'clear' | 'test' }
    | { kind: 'cd'; cwd: FsNode[]; hash: string }
    | { kind: 'navigate'; href: string }
    | { kind: 'open'; url: string; announce: boolean }
    | { kind: 'error'; message: string }
    | { kind: 'unknown'; command: string };

export function dispatchCommand(raw: string, cwd: readonly FsNode[]): CommandEffect {
    const { base, rest } = parseCommand(raw);
    switch (base) {
        case '': return { kind: 'prompt' };
        case 'help': return { kind: 'help' };
        case 'ls': return { kind: 'list' };
        case 'pwd': return { kind: 'pwd' };
        case 'clear': return { kind: 'clear' };
        case 'test': return { kind: 'test' };
        case 'cd': {
            const next = resolveCd(cwd, rest);
            if (!next) return { kind: 'error', message: 'cd: no such directory: ' + rest };
            return { kind: 'cd', cwd: next, hash: rest ? '#' + encodeURIComponent(next.slice(1).map(n => n.name).join('/')) : '' };
        }
        case 'vi': {
            if (!rest) return { kind: 'error', message: 'vi: file name required' };
            const resolved = resolveFilePath(cwd, rest);
            const node = resolved.ok ? resolved.stack.at(-1) : null;
            if (!node) return { kind: 'error', message: 'vi: ' + rest + ': No such file' };
            if (node.type === 'dir') return { kind: 'error', message: 'vi: ' + rest + ': Is a directory' };
            const abs = resolved.stack.slice(1).map(n => n.name).join('/');
            const from = cwd.slice(1).map(n => n.name).join('/');
            return { kind: 'navigate', href: 'vi.html?p=' + encodeURIComponent(abs) + '&from=' + encodeURIComponent(from) };
        }
        case 'open': {
            if (!rest) return { kind: 'error', message: 'open: path or url required' };
            if (/^https?:\/\//i.test(rest)) return { kind: 'open', url: rest, announce: false };
            const resolved = resolveFilePath(cwd, rest);
            const node = resolved.ok ? resolved.stack.at(-1) : null;
            if (node?.type !== 'file') return { kind: 'error', message: 'open: not a file or URL' };
            const url = node.url || node.href || extractFirstUrl(node.content);
            return url ? { kind: 'open', url, announce: true } : { kind: 'error', message: 'open: no URL in file' };
        }
        default: return { kind: 'unknown', command: base };
    }
}
