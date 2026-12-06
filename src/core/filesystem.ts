export interface Directory {
    name: string;
    type: 'dir';
    children: FsNode[];
}

export interface FileEntry {
    name: string;
    type: 'file';
    href?: string;
    url?: string;
    content?: string;
}

export type FsNode = Directory | FileEntry;
export type PathResult = { ok: true; stack: FsNode[] } | { ok: false; stack: FsNode[]; missing: string };

export const FS: Directory = {
    name: '/', type: 'dir', children: [
        { name: 'Home', type: 'dir', children: [
            { name: 'welcome.txt', type: 'file', href: 'posts/welcome.txt' }
        ] },
        { name: 'About', type: 'dir', children: [
            { name: 'about.txt', type: 'file', href: 'posts/about.txt' },
            { name: 'skills.txt', type: 'file', href: 'posts/skills.txt' },
            { name: 'experience.md', type: 'file', href: 'posts/experience.md' }
        ] },
        { name: 'Projects', type: 'dir', children: [
            { name: 'VectorQuery.md', type: 'file', href: 'posts/vector-query.md', url: 'https://github.com/aadic0/vector-query' },
            { name: 'SQL_performance.md', type: 'file', href: 'posts/sql-performance.md' },
            { name: 'AR_gesture_recognition.md', type: 'file', href: 'posts/ar-gesture-recognition.md' }
        ] },
        { name: 'Blog', type: 'dir', children: [
            { name: 'hello-terminal.md', type: 'file', href: 'posts/hello-terminal.md' },
            { name: 'perf-notes.md', type: 'file', href: 'posts/perf-notes.md' }
        ] },
        { name: 'Resume.pdf', type: 'file', href: 'resume.pdf', content: 'Open resume link: ./resume.pdf' },
        { name: 'Contact', type: 'dir', children: [
            { name: 'email.txt', type: 'file', content: 'Email: aadichauhan321@gmail.com' },
            { name: 'Github.txt', type: 'file', content: 'GitHub: https://github.com/aadic0' },
            { name: 'Linkedin.txt', type: 'file', content: 'LinkedIn: https://www.linkedin.com/in/aadi-chauhan/' }
        ] }
    ]
};

export function findChild(dir: FsNode, name: string): FsNode | undefined {
    return dir.type === 'dir' ? dir.children.find(child => child.name.toLowerCase() === name.toLowerCase()) : undefined;
}

export function resolvePathTokensFrom(startStack: readonly FsNode[], tokens: readonly string[]): PathResult {
    const stack = [...startStack];
    for (const token of tokens) {
        if (!token || token === '.') continue;
        const current = stack.at(-1);
        if (current?.type !== 'dir') return { ok: false, stack, missing: token };
        if (token === '..') {
            if (stack.length > 1) stack.pop();
            continue;
        }
        const child = findChild(current, token);
        if (!child) return { ok: false, stack, missing: token };
        stack.push(child);
    }
    return { ok: true, stack };
}

export function isBinaryByExt(name: string): boolean { return /\.(pdf|png|jpe?g|gif|webp|zip)$/i.test(name); }
