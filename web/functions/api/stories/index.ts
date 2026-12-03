interface Env {
  DB: D1Database;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const status = url.searchParams.get("status");

  const query = status
    ? env.DB.prepare("SELECT * FROM stories WHERE status = ? ORDER BY total_score DESC, updated_at DESC").bind(status)
    : env.DB.prepare("SELECT * FROM stories WHERE status != 'rejected' ORDER BY total_score DESC, updated_at DESC");

  const { results } = await query.all();
  return Response.json({ stories: results });
};
