# Use CSS `light-dark()` for theme tokens

Theme color tokens in `src/app/globals.css` use native CSS `light-dark()`
driven by `color-scheme` rather than duplicate dark-mode variable blocks or
JavaScript-resolved theme attributes. This removes duplicated token
declarations and keeps system-preference dark mode working without JavaScript
in both the app and the prototype canvas. It raises the browser baseline for
automatic light/dark styling to Baseline 2024 (Chrome 123, Edge 123, Firefox
120, Safari 17.5).

## Considered Options

- **Duplicate `:root[data-theme="dark"]` and `@media (prefers-color-scheme: dark)` blocks**: preserves the older Next.js/Tailwind default floor (Chrome 111 / Safari 16.4), but duplicates every dark token and risks drift.
- **Single `:root[data-resolved-theme="dark"]` attribute set by JavaScript**: avoids duplicate blocks on older browsers, but couples system dark mode to client scripts and `matchMedia` listeners.
