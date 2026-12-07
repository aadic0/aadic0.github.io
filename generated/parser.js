export function parseCommand(raw) {
    const [base = '', ...args] = raw.trim().split(/\s+/);
    return { base, rest: args.join(' ') };
}
