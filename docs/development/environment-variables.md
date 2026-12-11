---
title: Environment Variables
description: Environment Variables overview
---

### Server Container

| Name                        | Description                                                                                                                                                                                                                                                                                      | Default           |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| `HABSUM_INITIAL_WEB_SIGNUP` | When you initially start the application with an empty database, the initial person to visit the application can create an admin account                                                                                                                                                         | `false`           |
| `HABSUM_DB`                 | Path to the SQLite database inside the container. If it doesn't exist, Habsum creates it for you.                                                                                                                                                                                                | `/data/habsum.db` |
| `HABSUM_ENABLE_DEMO`        | When true, the application is in "demo" mode. Admins will be able to create demo accounts, and provide login credentials to anyone who visits the page. Demo users will be able to interact with the application but in a limited capacity; no changing username/email, no creating habits, etc. | `false`           |
| `HABSUM_DEV_VERSION_OFFSET` | When true, version checks will increase the currently released version to +1, this will show the "update available" link in the footer.                                                                                                                                                          | `false`           |
| `HABSUM_WEBAPP_URL`         | Browser-facing URL for password-reset emails, account invitations, and admin-generated reset links.                                                                                                                                                                                              |                   |
| `HABSUM_DEBUG`              | Set to `TRACE` for in depth logs. Password outputs will be obfuscated                                                                                                                                                                                                                            |                   |
| `HABSUM_LOG_FORMAT`         | Set to `pretty` for formatted JSON of debug logs                                                                                                                                                                                                                                                 |                   |

The server image defaults to `/data/habsum.db`. Development Compose uses `/data/habsum2.db`. When you run the server directly without Docker or `HABSUM_DB`, it falls back to `./config/habsum.db` relative to the launch directory.

### Web

| Name                | Description | Default |
| ------------------- | ----------- | ------- |
| `HABSUM_SERVER_URL` | server url  |         |
