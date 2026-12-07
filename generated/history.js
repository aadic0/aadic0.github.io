export class CommandHistory {
    entries = [];
    index = 0;
    draft = '';
    restore(values) {
        this.entries = values.filter(value => typeof value === 'string').slice(-100);
        this.index = this.entries.length;
        this.draft = '';
    }
    snapshot() { return [...this.entries]; }
    record(command) {
        if (command) {
            this.entries = [...this.entries, command].slice(-100);
            this.index = this.entries.length;
        }
        this.draft = '';
    }
    previous(current) {
        if (!this.entries.length)
            return current;
        if (this.index === this.entries.length)
            this.draft = current;
        this.index = Math.max(0, this.index - 1);
        return this.entries[this.index] ?? current;
    }
    next(current) {
        if (!this.entries.length)
            return current;
        this.index = Math.min(this.entries.length, this.index + 1);
        return this.index === this.entries.length ? this.draft : (this.entries[this.index] ?? current);
    }
}
