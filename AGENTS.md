# Project decisions

- Money movements use trusted edge functions backed by atomic Postgres functions, preventing partial updates and client-side balance mutation.
- Offline mode is read-only; financial actions are never queued and service-worker caching is disabled in preview and development.
- Android distribution uses Capacitor package `com.popetechnologies.cryptopope`, built by GitHub Actions; the site is bundled for offline use unless CAP_SERVER_URL is set, and the native app starts at /auth/login. iOS uses Safari home-screen installation only.
- Pope Technologies is the sole creator and publisher identity; previous brand names and platform branding must not be user-visible.