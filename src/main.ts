import { mount } from 'svelte';
import './theme/themes.css';
import App from './App.svelte';

const app = mount(App, { target: document.getElementById('app')! });

// Dev-only offline preview: `?demo` loads a synthetic bank so the panel can be
// explored without the hardware connected.
if (import.meta.env.DEV && new URLSearchParams(location.search).has('demo')) {
  void (async () => {
    const [{ synth }, { buildDemoImage }] = await Promise.all([
      import('./lib/state/synth.svelte'),
      import('./lib/demo'),
    ]);
    synth.ingestImage(buildDemoImage());
  })();
}

export default app;
