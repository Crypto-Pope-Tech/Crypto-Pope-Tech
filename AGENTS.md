# Project decisions

- Money movements use trusted edge functions backed by atomic Postgres functions, preventing partial updates and client-side balance mutation.
- Offline mode is read-only; financial actions are never queued and service-worker caching is disabled in preview and development.
- Android distribution uses Capacitor package `com.popetechnologies.cryptopope`; iOS uses Safari home-screen installation only.
- Pope Technologies is the sole creator and publisher identity; previous brand names and platform branding must not be user-visible.