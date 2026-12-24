# skywardmind58.github.io

Personal site: an interactive, WebGL take on my GitHub profile README.

**Stack:** Astro 7 · Tailwind CSS 4 · Three.js · TypeScript (strict)

## Develop

```sh
npm install
npm run dev       # http://localhost:4321
npm run build     # type-checks, then builds to dist/
npm run preview
```

## Where things live

| What | File |
| --- | --- |
| Name, contact, work history, education, map coordinates | `src/data/profile.ts` |
| Title, taglines, domain cards, principles | `src/data/site.ts` |
| Architecture diagram and terminal script | `src/components/Architecture.astro`, `src/components/Terminal.astro` |
| Tech universe orbits and skills | `src/data/universe.ts` |
| Brand icon paths (Simple Icons, CC0) | `src/data/icons.json` |
| Hero WebGL scene (aurora, stars, grid) | `src/scripts/hero-scene.ts` |
| 3D tech universe | `src/scripts/universe-scene.ts` |
| Design tokens and component styles | `src/styles/global.css` |

Three.js is code-split and loaded only when a scene is about to be visible; both scenes pause off-screen,
respect `prefers-reduced-motion`, and fall back to static HTML/CSS without WebGL.

## Deploy

Pushing to `main` (or `master`) runs `.github/workflows/deploy.yml`. In the repository settings set
**Pages → Source → GitHub Actions** once.
