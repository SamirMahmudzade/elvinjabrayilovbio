# elvin-web

Official page of Elvin Cəbrayılov (Elviss). Vite and React, deployed to Cloudflare Workers from `main`.

```bash
bun install
bunx vite        # development, http://localhost:3000
bunx tsc -p .    # type check
bun run build    # dist/, with the page prerendered into index.html
```

- `src/App.tsx`: all content (songs, profiles, contact) and the video player.
- `src/stage.ts`, `src/lens.frag`: the live first screen. Scrolling goes through the right lens of his glasses, and each song changes the view behind it. The look of each song is in `song()` in `lens.frag`, in the same order as `VIDEOS`.
- `src/index.css`: the page is complete without `stage.ts`. That static form is what visitors get with reduced motion, without WebGL or without JavaScript.
- `public/elvin.jpg`: the lens and frame outlines in `App.tsx` are traced from this photo. A new photo needs new outlines.
- `public/og.jpg`: the share image, a 1200×630 screenshot of the first screen without the links.
- `public/fonts/anybody.woff2`: Anybody (OFL), cut to Latin and Azerbaijani letters.
