import { mount } from 'svelte';
import '../design/fonts.css';
import '../design/tokens.css';
import '../design/base.css';
import { asCourt, court } from '../state/court.svelte';
import Studio from './Studio.svelte';

void court.open(asCourt(new URLSearchParams(location.search).get('court'))).then(() => mount(Studio, { target: document.getElementById('app')! }));
