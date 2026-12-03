interface Env {
  DB: D1Database;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() || "";
  const filterStatus = url.searchParams.get("filter_status") || "";
  const limit = Math.min(Number(url.searchParams.get("limit") || 50), 100);

  let sql = "SELECT id, wp_url, title, published_at, publish_year, campus, gri_tags, stars_tags, filter_status, maturity_score FROM articles WHERE 1=1";
  const params: unknown[] = [];

  if (q) {
    sql += " AND (title LIKE ? OR ai_summary LIKE ?)";
    params.push(`%${q}%`, `%${q}%`);
  }
  if (filterStatus) {
    sql += " AND filter_status = ?";
    params.push(filterStatus);
  }
  sql += " ORDER BY published_at DESC LIMIT ?";
  params.push(limit);

  const { results } = await env.DB.prepare(sql).bind(...params).all();
  return Response.json({ articles: results });
};
