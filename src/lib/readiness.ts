export type SchemaRow = { table_name: string; column_name: string };
export type StatusSchema = { siap: boolean; kurang: string[] };

export async function cekSchemaKritis(probe: () => Promise<SchemaRow[]>): Promise<StatusSchema> {
  const rows = await probe();
  const found = new Set(rows.map((row) => `${row.table_name}.${row.column_name}`));
  const required = ["hasil_pencocokan.kandidat_master"];
  const kurang = required.filter((column) => !found.has(column));
  return { siap: kurang.length === 0, kurang };
}

export type StatusReadiness =
  | { siap: true; penyimpanan: "json" | "postgis" }
  | { siap: false; penyimpanan: "postgis" };

export async function cekReadiness(
  pakaiDatabase: boolean,
  probe: () => Promise<unknown>,
): Promise<StatusReadiness> {
  if (!pakaiDatabase) return { siap: true, penyimpanan: "json" };
  try {
    await probe();
    return { siap: true, penyimpanan: "postgis" };
  } catch {
    return { siap: false, penyimpanan: "postgis" };
  }
}
