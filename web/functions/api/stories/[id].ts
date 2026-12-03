interface Env {
  DB: D1Database;
}

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const id = String(params.id);
  const story = await env.DB.prepare("SELECT * FROM stories WHERE id = ?").bind(id).first();
  if (!story) {
    return Response.json({ error: "Story not found" }, { status: 404 });
  }

  const { results: articles } = await env.DB.prepare(
    `SELECT a.*, sa.timeline_order
     FROM articles a
     JOIN story_articles sa ON sa.article_id = a.id
     WHERE sa.story_id = ?
     ORDER BY a.published_at ASC`
  )
    .bind(id)
    .all();

  const { results: logs } = await env.DB.prepare(
    "SELECT * FROM review_logs WHERE story_id = ? ORDER BY created_at DESC"
  )
    .bind(id)
    .all();

  return Response.json({ story, articles, logs });
};

export const onRequestPatch: PagesFunction<Env> = async ({ params, request, env }) => {
  const id = String(params.id);
  const body = (await request.json()) as Record<string, unknown>;

  const existing = await env.DB.prepare("SELECT * FROM stories WHERE id = ?")
    .bind(id)
    .first<Record<string, unknown>>();
  if (!existing) {
    return Response.json({ error: "Story not found" }, { status: 404 });
  }

  const nextActive = Number(body.is_active ?? existing.is_active);
  const nextCompliant = Number(body.is_compliant ?? existing.is_compliant);
  const nextAuthorized = Number(body.is_authorized ?? existing.is_authorized);
  const nextStatus = String(body.status ?? existing.status);

  // 紅線檢核一票否決：任一為 0 禁止轉為 published
  if (nextStatus === "published" && !(nextActive === 1 && nextCompliant === 1 && nextAuthorized === 1)) {
    return Response.json(
      { error: "紅線檢核未全數通過（is_active, is_compliant, is_authorized 皆須為 true），禁止核定發布。" },
      { status: 400 }
    );
  }

  const s1 = Number(body.score_time_depth ?? existing.score_time_depth);
  const s2 = Number(body.score_institutionalization ?? existing.score_institutionalization);
  const s3 = Number(body.score_tension ?? existing.score_tension);
  const s4 = Number(body.score_human_legacy ?? existing.score_human_legacy);
  const s5 = Number(body.score_mrv_evidence ?? existing.score_mrv_evidence);
  const totalScore = s1 + s2 + s3 + s4 + s5;

  await env.DB.prepare(
    `UPDATE stories SET
      status = ?,
      score_time_depth = ?,
      score_institutionalization = ?,
      score_tension = ?,
      score_human_legacy = ?,
      score_mrv_evidence = ?,
      total_score = ?,
      is_active = ?,
      is_compliant = ?,
      is_authorized = ?,
      updated_at = datetime('now')
     WHERE id = ?`
  )
    .bind(nextStatus, s1, s2, s3, s4, s5, totalScore, nextActive, nextCompliant, nextAuthorized, id)
    .run();

  if (body.review_log && typeof body.review_log === "object") {
    const log = body.review_log as Record<string, string>;
    await env.DB.prepare(
      "INSERT INTO review_logs (story_id, stage, reviewer, action, comment) VALUES (?, ?, ?, ?, ?)"
    )
      .bind(id, log.stage || "developing_edit", log.reviewer || "顧問", log.action || "comment", log.comment || "")
      .run();
  }

  return Response.json({ ok: true, total_score: totalScore, status: nextStatus });
};
