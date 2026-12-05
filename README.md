# Corner Cafe menu

A responsive React and TypeScript front end for the Corner Cafe customer menu and menu editor. It has no basket, checkout, order management, or WhatsApp flow.

## Run locally

```sh
npm install
npm run dev
```

Open the local URL printed by Vite. Edit the React app under `src/`; Vite serves `dev.html` for local development. To create a deployable static build, run `npm run build`; the output is written to `dist/`.

After `npm run build`, the project-root `index.html` is a self-contained preview that can be opened directly as a `file:///` URL. Rebuild after changing the app to refresh this preview.

## Features

- Search and filter the customer menu by category. Dishes marked sold out are hidden from customers.
- Add, edit, and remove dishes in Menu management; set prices, categories, descriptions, images, and vegetarian labels.
- Toggle availability without removing a dish.
- Save menu edits in the current browser using local storage.
- Responsive layout, keyboard-operable controls, reduced-motion support, and image lazy loading.

## Front-end boundary

This project is a front end only. Menu edits are saved to the current browser and are not shared across browsers or devices. The menu editor has no authentication; connect it to a backend with access controls and shared persistence before using it as a live production admin. Seed menu details and images are examples that should be reviewed by the cafe. Dish photography and fonts load from external services.

## Project structure

- `src/pages/` — customer menu and menu management views
- `src/components/` — brand, menu editor dialog, and toast feedback
- `src/data/` — starter menu data
- `src/lib/` — browser persistence
- `src/styles.css` — responsive styling and accessibility states
