# Sriman Tarun Mamidi — monochrome portfolio

A responsive React portfolio inspired by the supplied cinematic monochrome reference. Uses React and CSS, with Vite as the development/build tool. No animation libraries or remote image/font dependencies.

## Run locally

Install Node.js 20+ if needed. Extract the ZIP, open a terminal in `monochrome-portfolio`, then run:

```sh
npm install
npm run dev
```

Open the URL printed in the terminal (usually http://localhost:5173). `npm start` also starts the development server.

## Production / Vercel

`npm run build` writes `dist/`. `npm run preview` previews the build. For Vercel, import the project folder/repository and choose Vite; build command `npm run build`, output directory `dist`.

## Customize

- `src/App.jsx`: portfolio text, project details, education, skills and links.
- `src/App.css`: layout, styling, motion and responsive rules.
- `public/portrait.png`: supplied portrait.
- `public/resume.pdf`: supplied résumé, unchanged. Review the contact details in this PDF before deploying publicly; remove it or replace it with a public-safe version if preferred.
- Project art is illustrative CSS/SVG, not an actual screenshot. Replace the `ProjectArt` component with real screenshots and add project URLs when you have them.

No backend is required. The contact action opens the visitor's email client. GitHub and LinkedIn links are from the CV; individual project links were not supplied.

### Interactive portrait update
The opening portrait is rendered as a grid of luminous particles using Canvas 2D. Move the cursor over the portrait (or touch and move on a phone) to scatter the dots. They spring back when the pointer leaves. No new npm dependencies are needed. Reduced-motion settings disable the interaction.
