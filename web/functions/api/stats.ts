interface Env {
  DB: D1Database;
}

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const totalArticles = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM articles"
  ).first<{ count: number }>();

  const discovered = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM stories WHERE status = 'discovered'"
  ).first<{ count: number }>();

  const developing = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM stories WHERE status = 'developing'"
  ).first<{ count: number }>();

  const publishedGradeA = await env.DB.prepare(
    "SELECT COUNT(*) AS count FROM stories WHERE status = 'published' AND total_score >= 20"
  ).first<{ count: number }>();

  return Response.json({
    totalArticles: totalArticles?.count ?? 0,
    discovered: discovered?.count ?? 0,
    developing: developing?.count ?? 0,
    publishedGradeA: publishedGradeA?.count ?? 0,
  });
};
