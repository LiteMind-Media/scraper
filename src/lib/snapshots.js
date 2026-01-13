// Minimal Redis snapshot util (placeholder)
export async function saveSnapshot(client, key, payload) {
  const line = JSON.stringify(payload)
  await client.rPush(key, line)
}

export async function getSnapshots(client, key, start = -100, stop = -1) {
  const arr = await client.lRange(key, start, stop)
  return arr.map((s) => { try { return JSON.parse(s) } catch { return null } }).filter(Boolean)
}
