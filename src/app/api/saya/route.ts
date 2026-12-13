import { endpoint, json } from "@/lib/api";

export const GET = endpoint(async (_req, me) =>
  json({ email: me?.email ?? null, role: me?.role ?? null }),
);
