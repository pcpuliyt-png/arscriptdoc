# AR Scripts Documentation Portal

A Discord sign-in documentation website. Signed-in users can read published Markdown pages. The master, admin, and management Discord accounts can create and update pages; publishing commits changes to the configured GitHub repository.

## Setup

1. Create a Discord application. Under **OAuth2 → General**, copy its **Client ID** and **Client Secret**. Add the exact local redirect URL `http://localhost:3000/api/auth/discord/callback` under **OAuth2 → Redirects**. Add the production callback URL too after deployment.
2. Set `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` in `.env.local`. The local session secret is generated for you when this project is prepared; keep it private and never commit `.env.local`.
3. Configure roles using Discord **user IDs**: `DISCORD_MASTER_ID` is the top-level owner account; `DISCORD_ADMIN_IDS` and `DISCORD_MANAGEMENT_IDS` accept comma-separated IDs. The older `DISCORD_DEVELOPER_IDS` setting also works and grants the admin role. Everyone else who signs in has read-only `user` access. Master, admin, and management can create and update documentation.
4. Set `GITHUB_OWNER`, `GITHUB_REPO`, and `GITHUB_BRANCH`. Create a GitHub fine-grained token with **Contents: Read and write** access to that repository and put it in `GITHUB_TOKEN`. The token stays on the server and is used to read and publish Markdown files under `content/docs/`.
5. Run `npm install`, then `npm run dev`.

The OAuth `identify` scope reads a Discord user's identity only. The app checks the OAuth state and PKCE verifier, then uses the short-lived Discord access token to read the user's profile. It does not save Discord access or refresh tokens. A signed, HttpOnly session cookie holds the profile and role for seven days. Role assignment is based on the server-side Discord ID settings, never on browser-supplied data. The GitHub token is only used by server routes.

**Repository visibility matters:** the portal requires Discord sign-in, but a public GitHub repository exposes its Markdown files directly on GitHub. For documentation that should only be available to signed-in users, make the repository private and configure `GITHUB_TOKEN` with Contents read/write access. The app supports private repositories.

## Deploy

Deploy as a Node.js Next.js app and set the environment variables in the hosting provider. Set `APP_URL` to the final HTTPS origin and register its callback URL in Discord. Use a GitHub token limited to the target repository and `Contents: Read and write`. Never commit `.env.local` or place secrets in variables prefixed with `NEXT_PUBLIC_`.

