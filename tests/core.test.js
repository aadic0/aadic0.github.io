import assert from 'node:assert/strict';
import test from 'node:test';
import { FS, findChild, resolvePathTokensFrom, isBinaryByExt } from '../generated/filesystem.js';
import { escapeHtml, mdToHtml, viCommand } from '../fs.js';

test('root and case-insensitive nested paths', () => {
    assert.equal(findChild(FS, 'home').name, 'Home');
    const result = resolvePathTokensFrom([FS], ['projects', 'vectorquery.md']);
    assert.equal(result.ok, true);
    assert.equal(result.stack.at(-1).name, 'VectorQuery.md');
});

test('relative traversal, root boundary and immutable input stack', () => {
    const start = [FS, findChild(FS, 'Home')];
    const result = resolvePathTokensFrom(start, ['..', '..', '.', '', 'About']);
    assert.deepEqual(result.stack.map(node => node.name), ['/', 'About']);
    assert.equal(start.length, 2);
});

test('missing paths and file traversal are rejected', () => {
    assert.equal(resolvePathTokensFrom([FS], ['missing']).missing, 'missing');
    assert.equal(resolvePathTokensFrom([FS], ['Resume.pdf', '..']).ok, false);
    assert.equal(resolvePathTokensFrom([], ['Home']).ok, false);
});

test('binary detection, escaping and modal command decisions', () => {
    assert.equal(isBinaryByExt('Resume.PDF'), true);
    assert.equal(isBinaryByExt('welcome.txt'), false);
    assert.equal(escapeHtml('<img>'), '&lt;img&gt;');
    assert.match(mdToHtml('# Hello'), /<h1>Hello<\/h1>/);
    assert.equal(viCommand('q', true, false), 'warn');
    assert.equal(viCommand('q!', true, false), 'quit');
    assert.equal(viCommand('wq', false, true), 'readonly');
});

import { completionCandidates } from '../generated/completion.js';

test('completion preserves command and path semantics', () => {
    const home = [FS, findChild(FS, 'Home')];
    assert.deepEqual(completionCandidates('p', home), ['pwd']);
    assert.deepEqual(completionCandidates('vi wel', home), ['vi welcome.txt']);
    assert.deepEqual(completionCandidates('cd Pro', home), ['cd Projects']);
    assert.deepEqual(completionCandidates('vi ~/Projects/vec', home), ['vi ~/Projects/VectorQuery.md']);
    assert.deepEqual(completionCandidates('vi ../About/exp', home), ['vi ../About/experience.md']);
    assert.deepEqual(completionCandidates('vi Resume.pdf/', [FS]), []);
    assert.deepEqual(completionCandidates('cd Resume', [FS]), []);
    assert.deepEqual(completionCandidates('open missing/', home), []);
});

import { CommandHistory } from '../generated/history.js';

test('history restores drafts and clamps navigation', () => {
    const history = new CommandHistory();
    assert.equal(history.previous('draft'), 'draft');
    history.restore(['ls', null, 'pwd']);
    assert.equal(history.previous('draft'), 'pwd');
    assert.equal(history.previous('pwd'), 'ls');
    assert.equal(history.previous('ls'), 'ls');
    assert.equal(history.next('ls'), 'pwd');
    assert.equal(history.next('pwd'), 'draft');
});

test('history is bounded and snapshots are isolated', () => {
    const history = new CommandHistory();
    for (let i = 0; i < 110; i++) history.record(String(i));
    history.record('');
    const snapshot = history.snapshot();
    assert.equal(snapshot.length, 100);
    assert.equal(snapshot[0], '10');
    snapshot.pop();
    assert.equal(history.previous('draft'), '109');
    history.record('new');
    assert.equal(history.previous('fresh'), 'new');
    assert.equal(history.next('new'), 'fresh');
});

import { parseCommand } from '../generated/parser.js';

test('shell parser preserves existing whitespace and case semantics', () => {
    assert.deepEqual(parseCommand('  vi\t Blog/hello-terminal.md  '), { base: 'vi', rest: 'Blog/hello-terminal.md' });
    assert.deepEqual(parseCommand('   '), { base: '', rest: '' });
    assert.deepEqual(parseCommand('LS'), { base: 'LS', rest: '' });
    assert.deepEqual(parseCommand('vi a  b'), { base: 'vi', rest: 'a b' });
});

import { resolveCd, resolveFilePath, extractFirstUrl } from '../generated/command-paths.js';

test('cd retains root-first alphabetic shortcuts and relative parent traversal', () => {
    const home = [FS, findChild(FS, 'Home')];
    assert.deepEqual(resolveCd(home, 'Projects').map(n => n.name), ['/', 'Projects']);
    assert.deepEqual(resolveCd(home, '..'), [FS]);
    assert.deepEqual(resolveCd(home, ''), [FS]);
    assert.equal(resolveCd(home, 'Resume.pdf'), null);
    assert.equal(resolveCd(home, 'missing'), null);
    assert.equal(home.length, 2);
});

test('vi and open retain relative and absolute file resolution', () => {
    const home = [FS, findChild(FS, 'Home')];
    assert.equal(resolveFilePath(home, 'welcome.txt').stack.at(-1).name, 'welcome.txt');
    assert.equal(resolveFilePath(home, '~/Resume.pdf').stack.at(-1).name, 'Resume.pdf');
    assert.equal(resolveFilePath(home, '/Resume.pdf').stack.at(-1).name, 'Resume.pdf');
    assert.equal(resolveFilePath(home, 'Resume.pdf').ok, false);
    assert.equal(extractFirstUrl('link (https://example.com/x)'), 'https://example.com/x');
    assert.equal(extractFirstUrl(), null);
});

import { dispatchCommand } from '../generated/dispatch.js';

test('dispatch preserves navigation and open effects', () => {
    const home = [FS, findChild(FS, 'Home')];
    assert.deepEqual(dispatchCommand('cd Projects', home), { kind: 'cd', cwd: [FS, findChild(FS, 'Projects')], hash: '#Projects' });
    assert.deepEqual(dispatchCommand('cd', home), { kind: 'cd', cwd: [FS], hash: '' });
    assert.deepEqual(dispatchCommand('vi welcome.txt', home), { kind: 'navigate', href: 'vi.html?p=Home%2Fwelcome.txt&from=Home' });
    assert.deepEqual(dispatchCommand('open ~/Resume.pdf', home), { kind: 'open', url: 'resume.pdf', announce: true });
    assert.deepEqual(dispatchCommand('open HTTPS://example.com', home), { kind: 'open', url: 'HTTPS://example.com', announce: false });
    assert.equal(home.length, 2);
});

test('dispatch preserves errors and simple commands', () => {
    assert.deepEqual(dispatchCommand('vi Home', [FS]), { kind: 'error', message: 'vi: Home: Is a directory' });
    assert.deepEqual(dispatchCommand('vi missing', [FS]), { kind: 'error', message: 'vi: missing: No such file' });
    assert.deepEqual(dispatchCommand('open Contact/email.txt', [FS]), { kind: 'error', message: 'open: no URL in file' });
    assert.deepEqual(dispatchCommand('LS', [FS]), { kind: 'unknown', command: 'LS' });
    for (const [raw, kind] of [['', 'prompt'], ['ls', 'list'], ['pwd', 'pwd'], ['clear', 'clear'], ['help', 'help'], ['test', 'test']]) {
        assert.deepEqual(dispatchCommand(raw, [FS]), { kind });
    }
});
