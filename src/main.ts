import { mount } from 'svelte';
import './design/fonts.css';
import './design/tokens.css';
import './design/base.css';
import App from './App.svelte';
import { boot } from './state/boot';

void boot().then(() => mount(App, { target: document.getElementById('app')! }));
