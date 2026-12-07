import { FS, resolvePathTokensFrom, type FsNode } from './filesystem.js';

export const shellCommands = ['help', 'ls', 'cd', 'vi', 'clear', 'open', 'pwd', 'test'] as const;

export function completionCandidates(raw: string, cwd: readonly FsNode[]): string[] {
    if (!/\s/.test(raw)) return shellCommands.filter(name => name.startsWith(raw));
    const match = raw.match(/^\s*(cd|vi|open)\s+(\S*)$/);
    if (!match) return [];
    const command = match[1]!;
    const path = match[2]!;
    const slash = path.lastIndexOf('/');
    const prefix = path.slice(0, slash + 1);
    const fragment = path.slice(slash + 1).toLowerCase();
    const absolute = prefix.startsWith('/') || prefix.startsWith('~/');
    const start = absolute || (command === 'cd' && !prefix.startsWith('.')) ? [FS] : cwd;
    const parent = resolvePathTokensFrom(start, prefix.replace(/^~?\//, '').split('/'));
    const directory = parent.stack.at(-1);
    if (!parent.ok || directory?.type !== 'dir') return [];
    return directory.children
        .filter(node => node.name.toLowerCase().startsWith(fragment) && (command !== 'cd' || node.type === 'dir'))
        .map(node => command + ' ' + prefix + node.name + (node.type === 'dir' && command !== 'cd' ? '/' : ''));
}
