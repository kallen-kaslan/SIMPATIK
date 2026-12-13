export const PERAN = ["ADMIN", "USER"] as const;
export type Peran = (typeof PERAN)[number];

export type IdentitasPengguna = {
  id: string;
  email: string;
  role: Peran;
  aktif: boolean;
};

export function bootstrapAdminEmail(env: Readonly<Record<string, string | undefined>> = process.env) {
  const email = env.ADMIN_EMAIL?.trim().toLowerCase();
  return email || null;
}

export function bolehAksesSesi(user: IdentitasPengguna, pemilikId: string | null | undefined) {
  return user.aktif && pemilikId === user.id;
}

export function bolehKelolaAkun(user: IdentitasPengguna) {
  return user.aktif && user.role === "ADMIN";
}

export function bolehKelolaMaster(user: IdentitasPengguna) {
  return user.aktif && user.role === "ADMIN";
}

export function bolehUbahAdmin(
  current: { role: Peran; aktif: boolean },
  next: { role: Peran; aktif: boolean },
  activeAdminCount: number,
) {
  return current.role !== "ADMIN" || !current.aktif ||
    (next.role === "ADMIN" && next.aktif) || activeAdminCount > 1;
}
