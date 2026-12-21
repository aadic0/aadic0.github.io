import { mount } from 'svelte';
import TerminalWindow from './TerminalWindow.svelte';

mount(TerminalWindow, { target: document.getElementById('terminal-root') });
await import('./shell.js');
