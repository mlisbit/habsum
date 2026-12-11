---
title: Overview
description: development overview
sidebar:
  order: 1
---

Webapp is built in React. Server is built with node. Admin utility is built with Bun (JS still tho). All typescript.

## File structure

- `src/apps/*` contains the seeperate deployables -- web, api, and admin helper scripts.
- `src/packages/*` contains shared packages used between web and API, or packages that by design have a strong seperation of concerns (for example "UI" which is only used by `web` but is technically easy to pull out and used by other applications.)
- `src/packages/types` shared types used between web and api, including the API responses.

If you're looking for more details into what a particular chunk of code does, there should be a README somewhere in the directory tree that'll have more information, ideally.

## Local Development

All commands below assume you're in the repo root.

### With Docker

Docker's the recommended way to run everything locally. You'll need Docker running and Docker Compose available, then:

```bash
docker compose -f docker/compose.dev.yaml up --build
```

This starts four services:

| Service  | URL                           | What it does                    |
| -------- | ----------------------------- | ------------------------------- |
| Web app  | `http://localhost:3000`       | The habit tracking app          |
| API      | `http://localhost:3001`       | The server the web app talks to |
| Homepage | `http://localhost:3002`       | The public homepage             |
| Docs     | `http://localhost:3003/docs/` | These docs                      |

The homepage also serves the docs at `http://localhost:3002/docs/` through a development proxy. If you're only working on the app, you can start just its two services:

```bash
docker compose -f docker/compose.dev.yaml up --build server web
```

The Compose file already sets `HABSUM_INITIAL_WEB_SIGNUP=true`, so on a fresh database you can open the app and create your first admin account. It also enables demo mode and verbose server logs to make development a bit easier.

Development data lives in `config/habsum2.db` on your machine, mounted as `/data/habsum2.db` in the server container. The directory and database get created for you. Rebuilding the containers keeps that data around.

Source files, homepage assets, and docs are mounted into the containers. The server restarts when its source changes, and the web app, homepage, and docs have hot reload. You don't need to rebuild for every edit.

If you change the Dockerfile, rebuild with `--build`. After changing dependencies, refresh the anonymous volumes that hold workspace dependencies too:

```bash
docker compose -f docker/compose.dev.yaml up --build --renew-anon-volumes
```

That refreshes the dependency volumes; your `config` directory stays on the host.

### Without Docker

If you'd rather run things directly, use Node 22 and npm. You'll also need Bun if you want to run the admin utility on your machine; it's already included in the Docker server image.

Install the workspace dependencies:

```bash
npm ci
```

Then start the API and web app together:

```bash
HABSUM_DB="$PWD/config/habsum.db" \
HABSUM_INITIAL_WEB_SIGNUP=true \
npm run dev
```

Open `http://localhost:3000` and create your first admin account. The API runs on port `3001`, and the web app connects to it automatically with the default settings.

This example uses `config/habsum.db`, while Docker development uses `config/habsum2.db`, so they'll have separate accounts and habit data. `HABSUM_DB` lets you choose the database file. The server creates it if it doesn't exist.

The environment variables above are passed directly to the processes. The API doesn't load a `.env` file automatically. Once you have an account, you can leave out `HABSUM_INITIAL_WEB_SIGNUP`; it's only used when the database has no users.

You can also run the API and web app in separate terminals with `npm run dev:server` and `npm run dev:webapp`. Pass the database and signup variables to the server command if you're using those.

### Working on the homepage or docs

The root `npm run dev` command only starts the API and web app. To work on the homepage and docs without Docker, run these in separate terminals:

```bash
npm --workspace @habsum/homepage run dev
```

```bash
npm --workspace @habsum/docs run dev
```

The URLs are the same as in the table above. The homepage's `/docs` route expects the docs server to be running too.

The development Compose file at `docker/compose.dev.yaml` has the environment settings used by the containers. There's a full list on the [environment variables page](../environment-variables/), and the [testing page](../testing/) covers tests and linting.

## Homepage

`src/apps/homepage` is a separate React/Vite application using `@habsum/ui`. It builds to static files and does not need the Habsum API or a Node server at runtime.

- Build with `npm run build:homepage`. Output is in `src/apps/homepage/dist`.
- Development Compose runs Vite at `http://localhost:3002` with hot reload. Homepage source, shared packages, and screenshots are bind mounted, with polling enabled for Docker file changes. Source edits appear automatically without rebuilding the image.
- After changing the Compose configuration or dependencies, rebuild and recreate just this service with `docker compose -f compose.dev.yaml up --build -d --no-deps homepage`.
- The Dockerfile's `homepage` target serves the production static build using Nginx.
- Homepage assets live in `public/homepage`. These are independent copies of the README screenshots; replace them here without changing the README.
- Stars and the latest published release/date load from GitHub's public REST API in the browser, without a token. GitHub links remain available when the API is unavailable or rate limited.
- The theme switch uses the same UI components, theme tokens, and saved preference as the main app.

The **Publish homepage** workflow deploys to GitHub Pages on relevant pushes to `main`, or when run manually. In the repository's **Settings → Pages → Build and deployment**, set **Source** to **GitHub Actions** before the first deployment. Assets use relative URLs, so the build works at `/habsum/`, a custom domain, or the root of the local preview.

## Note on emails, password resets, and user account creation

For context, the application was originally hosted on a third party site so friends can use it. They didn't really. But because of that, there's a whole "forgot password", "user account creation" flow. In order to get these to work there needed to be emails -- this all still exists in the code, and is available to you to use -- but you don't have to.

If you decide you want emails, we only support [`resend`](https://resend.com) integration for now; you'll need an API key from them.

Adding an email will enable users to;

- sign up for their own accounts (admins still need to enable this feature though)
- reset their own password with the email they have on their account. One thing to keep in mind tho; emails are no longer required -- admins can create accounts with no emails, but if a user creates an account, they'll require an email. It's in a weird state -- but essentially, I didn't want to force admins to provide emails for people.

## Continued development

Things can change -- but there shouldnt be any backward incompatible changes.

Some more high level features I plan to add in the future;

- public API. This will enable users to integrate easier with third party tools.
