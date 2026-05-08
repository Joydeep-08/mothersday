export async function onRequestGet({ request, env }) {
  try {
    const id = new URL(request.url).searchParams.get('id');

    if (!id) {
      return Response.json({ error: 'id required' }, { status: 400 });
    }

    const val = await env.SURPRISES.get(id);

    if (!val) {
      return Response.json({ error: 'not found or expired' }, { status: 404 });
    }

    return new Response(val, {
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (e) {
    return Response.json({ error: e.message }, { status: 500 });
  }
}