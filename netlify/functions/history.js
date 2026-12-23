import { getStore } from "@netlify/blobs";

const store = () => getStore("todos");

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

// GET /api/history  -> daftar semua tanggal yang punya task, urut terbaru dulu
// GET /api/history?month=YYYY-MM -> hanya bulan tertentu (buat laporan ke PIC)
export default async (req) => {
  if (req.method !== "GET") return json(405, { error: "Method tidak didukung." });

  const url = new URL(req.url);
  const month = url.searchParams.get("month"); // optional, format YYYY-MM

  const blobs = store();
  const { blobs: list } = await blobs.list({ prefix: "tasks-" });

  const history = [];
  for (const { key } of list) {
    const date = key.replace("tasks-", "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    if (month && !date.startsWith(month)) continue;

    const tasks = (await blobs.get(key, { type: "json" })) || [];
    if (!tasks.length) continue;

    history.push({
      date,
      total: tasks.length,
      done: tasks.filter((t) => t.done).length,
      scheduled: tasks.filter((t) => t.time).length,
      tasks,
    });
  }

  history.sort((a, b) => b.date.localeCompare(a.date));
  return json(200, { history });
};

export const config = { path: "/api/history" };
