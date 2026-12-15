# Harshit Dave, portfolio

A static, dependency-free portfolio site: plain HTML, CSS and JavaScript.

- **Hero:** a live orbital simulation. The planet is the laptop and the moons are projects, a nod to Nyx. Drag a moon and throw it; gravity and a gentle station-keeping force settle it back into orbit. Click a moon to jump to that project.
- **Motion:** spring-physics magnetic buttons, a spring-eased name entrance, a timeline that draws as you scroll, and a looping Nyx illustration that only plays while on screen.
- **Accessibility:** respects `prefers-reduced-motion`, has visible keyboard focus and a skip link, and works without the canvas.

## Files

```
index.html                     page content
styles.css                     design tokens and layout
main.js                        orbit simulation and interactions
assets/Harshit_Dave_Resume.pdf résumé linked from the site
assets/favicon.svg             tab icon
.nojekyll                      tells GitHub Pages to serve files as-is
```

## Run locally

```
python -m http.server 5173
```

Then open http://localhost:5173.

## Publish on GitHub Pages

1. Create a repository, for example `Harshit269.github.io` (it is then served at `https://harshit269.github.io/`) or any other name (served at `https://harshit269.github.io/<name>/`).
2. Push these files to the `main` branch.
3. In the repository, open **Settings > Pages**, set **Source** to *Deploy from a branch*, pick `main` and `/ (root)`, and save.

## Updating content

Everything is in `index.html`. To add a project, copy one `<li class="project">` block. To give it a moon in the hero, add an entry to the `moons` array near the top of the orbit section in `main.js`, with `id` set to the project's element id.
