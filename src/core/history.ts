export class CommandHistory {
    private entries: string[] = [];
    private index = 0;
    private draft = '';

    restore(values: readonly unknown[]): void {
        this.entries = values.filter(value => typeof value === 'string').slice(-100);
        this.index = this.entries.length;
        this.draft = '';
    }

    snapshot(): string[] { return [...this.entries]; }

    record(command: string): void {
        if (command) {
            this.entries = [...this.entries, command].slice(-100);
            this.index = this.entries.length;
        }
        this.draft = '';
    }

    previous(current: string): string {
        if (!this.entries.length) return current;
        if (this.index === this.entries.length) this.draft = current;
        this.index = Math.max(0, this.index - 1);
        return this.entries[this.index] ?? current;
    }

    next(current: string): string {
        if (!this.entries.length) return current;
        this.index = Math.min(this.entries.length, this.index + 1);
        return this.index === this.entries.length ? this.draft : (this.entries[this.index] ?? current);
    }
}
