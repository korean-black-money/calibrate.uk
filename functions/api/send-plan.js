// Cloudflare Pages Function: POST /api/send-plan
// Sends the Calibrate plan by email through Resend when RESEND_API_KEY is set
// in the Pages project environment. Without the key it returns 501 so the
// page can tell the user clearly instead of failing silently.
export async function onRequestPost(context) {
  const { request, env } = context;
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad_json' }, 400); }
  const email = String(body.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'bad_email' }, 400);
  if (!env.RESEND_API_KEY) return json({ error: 'email_not_configured' }, 501);

  const text = [
    'Your Calibrate plan',
    '',
    `Daily calorie target: ${body.tdee} kcal`,
    `Estimated maintenance: ${body.maintenance} kcal`,
    `Protein ${body.protein}g · Fats ${body.fat}g · Carbs ${body.carbs}g`,
    `Goal: ${body.goal_label}`,
    '',
    'Korean recipe plan',
    body.recipe_summary || '',
    '',
    '7-day shopping list',
    body.shopping_list || '',
    '',
    'Workout types: ' + (body.workout_types || ''),
    body.weekly_routine || '',
    '',
    'Nearby venues',
    body.venues || '',
    '',
    'General wellness guidance only, not medical advice.',
  ].join('\n');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.RESEND_FROM || 'Calibrate <plan@calibrate.uk>',
      to: [email],
      subject: 'Your Calibrate plan',
      text,
    }),
  });
  if (!res.ok) return json({ error: 'send_failed' }, 502);
  return json({ ok: true }, 200);
}
function json(obj, status) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
}
