---
title: Unraid
description: Run Habsum on Unraid with Docker Compose, without Community Applications.
---

This is the [Docker Compose setup](../quick-start/) with your files stored under `/mnt/apps/habsum`. You don't need Community Applications.

You'll need Docker enabled under **Settings → Docker** and Docker Compose installed on your Unraid server. Run `docker compose version` in Unraid's terminal to check. If it's missing, set it up first using Docker's [manual Compose installation instructions](https://docs.docker.com/compose/install/linux/#install-the-plugin-manually).

The commands below assume you have a storage pool mounted at `/mnt/apps`. If your pool has a different name, use its mount path instead.

## Step 1 — Create a folder

Open Unraid's terminal, or connect over SSH, and run:

```sh
mkdir -p /mnt/apps/habsum
cd /mnt/apps/habsum
```

## Step 2 — Add the Compose file

Save this as `compose.yml` in that folder. It uses the same images and settings as the repository's [Compose file](https://github.com/mlisbit/habsum/blob/main/docker/compose.yml), with `./data` on your pool mounted at `/data` inside the server container.

```yaml
services:
  server:
    image: ghcr.io/mlisbit/habsum/habsum-server:latest
    restart: unless-stopped
    environment:
      HABSUM_DB: /data/habsum.db
      HABSUM_INITIAL_WEB_SIGNUP: 'true'
    volumes:
      - ./data:/data

  web:
    image: ghcr.io/mlisbit/habsum/habsum-webapp:latest
    restart: unless-stopped
    ports:
      - '23123:3000'
    environment:
      HABSUM_SERVER_URL: http://server:3001
    depends_on:
      - server
```

If port `23123` is already taken, change the number before `:3000` to a free port.

## Step 3 — Start Habsum

From the same folder, run:

```sh
docker compose up -d
```

Open `http://<unraid-ip>:23123` in your browser and create your admin account. Replace `<unraid-ip>` with your Unraid server's IP address, and use your chosen port if you changed it.

Habsum creates the database for you at `/mnt/apps/habsum/data/habsum.db` on Unraid, which the container sees as `/data/habsum.db`. Once you've created an account, the initial signup option goes away.

Turn on **Auto-Start** for both Habsum containers in Unraid's **Docker** tab so they start with Unraid.

If something isn't working, run `docker compose logs --tail 100` from the same folder to check the logs.
