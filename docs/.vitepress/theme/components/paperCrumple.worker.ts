import { createCrumpleMesh, createPaperPath } from './paperCrumplePath'

// The constraint solver runs once, off the main thread. All scroll frames then
// interpolate the same path, including when the user reverses direction.
const { original, uvs, indices } = createCrumpleMesh()
const samples = createPaperPath(original, indices, 1, 6, .6, .65, 7)
const transfer: Transferable[] = [
  uvs.buffer as ArrayBuffer,
  ...samples.map(frame => frame.buffer as ArrayBuffer),
]
self.postMessage({ uvs, indices, samples }, transfer)
