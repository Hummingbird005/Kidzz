import { z } from "zod";

// The CSP forbids eval, so Zod must not try to compile validators.
z.config({ jitless: true });

export { z };
