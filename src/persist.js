// Data sirf is browser (is device) ke IndexedDB mein save hota hai. Koi server ya dusra device ise nahi dekhta.
import { useEffect, useState } from 'react'

const DB = 'trip-report', STORE = 'kv'
const open = () => new Promise((res, rej) => {
  const r = indexedDB.open(DB, 1)
  r.onupgradeneeded = () => r.result.createObjectStore(STORE)
  r.onsuccess = () => res(r.result)
  r.onerror = () => rej(r.error)
})

export async function loadSaved(key) {
  try {
    const db = await open()
    return await new Promise((res) => {
      const q = db.transaction(STORE).objectStore(STORE).get(key)
      q.onsuccess = () => res(q.result ?? null)
      q.onerror = () => res(null)
    })
  } catch { return null }
}

export async function writeSaved(key, val) {
  try {
    const db = await open()
    await new Promise((res) => {
      const t = db.transaction(STORE, 'readwrite')
      if (!val || !val.length) t.objectStore(STORE).delete(key)
      else t.objectStore(STORE).put(val, key)
      t.oncomplete = () => res()
      t.onerror = () => res()
    })
  } catch { /* storage band ho to bhi app chalta rahe */ }
}

// useState jaisa, bas refresh ke baad bhi usi browser mein data wapas aata hai
export function usePersisted(key) {
  const [value, setValue] = useState([])
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let on = true
    loadSaved(key).then((x) => { if (on) { if (x) setValue((cur) => (cur.length ? cur : x)); setReady(true) } })
    return () => { on = false }
  }, [key])
  useEffect(() => { if (ready) writeSaved(key, value) }, [key, value, ready])
  return [value, setValue]
}
