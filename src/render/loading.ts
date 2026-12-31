import { Cache, LoadingManager } from 'three'

// Propagate asset failures to the loading screen. LoadingManager otherwise
// counts a failed request as finished and can reveal a partially built scene.
export function assetBatch() {
  const manager = new LoadingManager()
  const loaded = new Promise<void>((resolve, reject) => {
    manager.onLoad = resolve
    manager.onError = (url) => reject(new Error('Failed to load ' + url))
  })
  manager.onProgress = (url) => {
    // Embedded glTF images get a fresh, temporary URL on each parse.
    if (url.startsWith('blob:')) Cache.remove(url)
  }
  return { manager, loaded }
}
