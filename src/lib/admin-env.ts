import { cocokSandi } from "./akun";
import { bootstrapAdminEmail } from "./otorisasi";

export async function cocokAdminEnv(
  email: string,
  sandi: string,
  env: Readonly<Record<string, string | undefined>> = process.env,
) {
  if (!env.ADMIN_PASSWORD_HASH || email !== bootstrapAdminEmail(env))
    return false;
  return cocokSandi(sandi, env.ADMIN_PASSWORD_HASH);
}
