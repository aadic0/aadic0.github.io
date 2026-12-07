export function parseCommand(raw: string): { base: string; rest: string } {
    const [base = '', ...args] = raw.trim().split(/\s+/);
    return { base, rest: args.join(' ') };
}
