import { getStore } from "@netlify/blobs";

const store = () => getStore("todos");

// Bulan lokal sekarang (default WIB = UTC+7), format YYYY-MM
function localMonth() {
  const offset = Number(process.env.APP_TZ_OFFSET ?? 7);
  const now = new Date(Date.now() + offset * 60 * 60 * 1000);
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${yyyy}-${mm}`;
}

// Jalan otomatis tiap tanggal 1 jam 00:00 UTC (= 07:00 WIB).
// Hapus semua task yang tanggalnya SEBELUM bulan berjalan.
// Task bulan ini (termasuk hari ini & besok) aman, gak ikut kehapus.
export default async () => {
  const currentMonth = localMonth();
  const blobs = store();
  const { blobs: list } = await blobs.list({ prefix: "tasks-" });

  let deleted = 0;
  for (const { key } of list) {
    const date = key.replace("tasks-", "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    if (date.slice(0, 7) < currentMonth) {
      await blobs.delete(key);
      deleted++;
    }
  }

  console.log(`[monthly-cleanup] bulan berjalan ${currentMonth}, dihapus ${deleted} hari dari bulan sebelumnya.`);
  return new Response(`ok, deleted ${deleted}`);
};

export const config = { schedule: "0 0 1 * *" };
