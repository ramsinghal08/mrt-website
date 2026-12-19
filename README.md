# Mars Rover Team, IIT Bombay: website

Built with [Astro](https://astro.build). Needs Node 22.

    npm install
    npm run dev

Most updates only touch the files in `src/data`:

- `team.json`: people, roles and LinkedIn links. Portraits go in `src/assets/photos/portraits`, square.
- `results.json`: competition results. `home: true` also shows one on the home page.
- `sponsors.json`: logos go in `src/assets/sponsors`.
- `rovers.json`: earlier rovers.

Pushing to the `redesign` branch publishes the site.

Never commit CAD here. Agni is shown as video and stills in `public/agni`, rendered from a private folder that git ignores.
