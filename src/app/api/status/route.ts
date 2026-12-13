import { json } from "@/lib/api";
import { db, pakaiPostgis } from "@/lib/db";
import { cekReadiness, cekSchemaKritis } from "@/lib/readiness";

export async function GET() {
  const readiness = await cekReadiness(pakaiPostgis, async () => {
    const extension = await db().$queryRaw<Array<{ installed: boolean }>>`
      SELECT EXISTS(SELECT 1 FROM pg_extension WHERE extname = 'postgis') AS installed
    `;
    if (!extension[0]?.installed) throw new Error("PostGIS belum aktif.");
    const migrations = await db().$queryRaw<Array<{ installed: boolean }>>`
      SELECT to_regclass('public._prisma_migrations') IS NOT NULL AS installed
    `;
    if (!migrations[0]?.installed) throw new Error("Migration belum tersedia.");
    const schema = await cekSchemaKritis(() => db().$queryRaw`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'hasil_pencocokan'
        AND column_name IN ('kandidat_master')
    `);
    if (!schema.siap) throw new Error("Schema aplikasi belum kompatibel.");
  });
  return json(
    { aplikasi: "SIMPATIK", status: readiness.siap ? "siap" : "belum_siap", versi: "1.0.2", penyimpanan: readiness.penyimpanan },
    readiness.siap ? 200 : 503,
  );
}
