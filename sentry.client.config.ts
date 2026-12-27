import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN || "https://placeholder-sentry-dsn@o0.ingest.sentry.io/0",
  
  // Adjust this value in production, or use env variables
  tracesSampleRate: 0.1,

  // Setting this option to true will print useful info to the console for debugging
  debug: false,

  // Replay integration settings
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,
});
