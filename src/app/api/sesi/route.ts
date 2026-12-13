import { z } from "zod";
import { endpoint, json, body, uuid, ApiError } from "@/lib/api";
import { daftarSesi, bacaHasil, ubahSesi, ubahToleransiSesi, hapusSesiBanyak } from "@/lib/repositori";

export const GET = endpoint(async (req, user) => {
  const q = new URL(req.url).searchParams;
  const id = q.get("id");
  if (!id) return json({ sesi: await daftarSesi(user!.id) });
  uuid.parse(id);
  const offset = Number(q.get("offset") ?? 0),
    limit = Number(q.get("limit") ?? 1000),
    belum = q.get("belum") === "1";
  if (
    !Number.isInteger(offset) ||
    offset < 0 ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 2500
  )
    throw new ApiError("Paginasi tidak valid.");
  const sesi = (await daftarSesi(user!.id)).find((s) => s.id === id);
  if (!sesi) throw new ApiError("Sesi tidak ditemukan.", 404);
  return json({ sesi, hasil: await bacaHasil(id, offset, limit, belum, user!.id) });
});
export const PATCH = endpoint(async (req, user) => {
  const i = await body(
    req,
    z.union([
      z.strictObject({ id: uuid, nama: z.string().trim().min(1).max(120) }),
      z.strictObject({ id: uuid, toleransi: z.number().finite().min(0).max(10000) }),
    ]),
  );
  return json("nama" in i ? await ubahSesi(i.id, i.nama, user!.id) : await ubahToleransiSesi(i.id, i.toleransi, user!.id));
});
export const DELETE = endpoint(async (req, user) => {
  const queryId = new URL(req.url).searchParams.get("id");
  const ids = queryId
    ? [uuid.parse(queryId)]
    : (await body(
        req,
        z.object({
          ids: z.array(uuid).min(1).max(100),
        }),
      )).ids;
  if (new Set(ids).size !== ids.length)
    throw new ApiError("ID sesi tidak boleh duplikat.");
  await hapusSesiBanyak(ids, user!.id);
  return json({ ok: true });
});
