async function parse(res) {
  const json = await res.json().catch(() => ({}))
  if (!res.ok) {
    return {
      ok: false,
      error: typeof json.error === 'string' ? json.error : 'Something went wrong. Please try again.',
      fieldErrors: json.fieldErrors ?? undefined,
    }
  }
  return { ok: true, data: json }
}

/** POST JSON to a Worker route and normalise the response. */
export async function postJson(url, body) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
    return await parse(res)
  } catch {
    return { ok: false, error: 'We could not reach the server. Check your connection and try again.' }
  }
}

/** GET JSON from a Worker route and normalise the response. */
export async function getJson(url) {
  try {
    const res = await fetch(url)
    return await parse(res)
  } catch {
    return { ok: false, error: 'We could not reach the server. Check your connection and try again.' }
  }
}
