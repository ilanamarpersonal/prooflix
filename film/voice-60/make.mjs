// Records the narration with the Kokoro voice (runs locally) and writes voice.json and the captions (WebVTT).
//   KOKORO=<folder with kokoro-js in node_modules, and the model in models/> node make.mjs [voice] [speed] [output folder]
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const dir = import.meta.dirname, root = path.resolve(process.env.KOKORO)
const [voice = 'bf_emma', speed = '0.82', out = dir] = process.argv.slice(2)
const req = createRequire(path.join(root, 'x.js'))
const { env } = req('@huggingface/transformers')
env.allowRemoteModels = false; env.localModelPath = path.join(root, 'models')
const { KokoroTTS } = req('kokoro-js')
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })

const stamp = s => `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}`
const lines = fs.readFileSync(path.join(dir, 'lines.txt'), 'utf8').trim().split('\n')
const cues = []
const FIRST = 1.1, PAUSE = 0.55, TAIL = 0.3 // seconds: first word, silence between lines, natural fade after each line
// Lines are read in passages, each starting with the last line of the one before (then dropped),
// so every line is spoken as a continuation and not as a fresh start.
const PASSAGES = [[0, 3], [2, 5], [4, 7], [6, 9], [8, 11]]

// the silences in a recording, as [start, end] in samples
function silences(audio, sr) {
  const found = [], least = sr * 0.14
  for (let k = 0, last = -1; k <= audio.length; k++) {
    if (k < audio.length && Math.abs(audio[k]) < 0.01) continue
    if (k - last - 1 > least) found.push([last + 1, k])
    last = k
  }
  return found
}
const spoken = []
for (const [a, b] of PASSAGES) {
  const part = lines.slice(a, b)
  const { audio, sampling_rate: sr } = await tts.generate(part.join(' '), { voice, speed: Number(speed) })
  const gaps = silences(audio, sr), start = gaps[0][1], end = gaps.at(-1)[0]
  const total = part.join(' ').length, cuts = []
  for (let n = 1, chars = 0; n < part.length; n++) { // the long silence nearest to where the line should end
    chars += part[n - 1].length + 1
    const guess = start + (end - start) * chars / total
    cuts.push(gaps.slice(1, -1).reduce((x, y) => cost(y) < cost(x) ? y : x))
    function cost([p, q]) { return Math.abs((p + q) / 2 - guess) / sr - 3 * (q - p) / sr }
  }
  part.forEach((_, n) => {
    if (spoken[a + n]) return
    const from = n ? cuts[n - 1][1] : start, to = n < cuts.length ? cuts[n][0] : end
    const room = n < cuts.length ? (cuts[n][1] - cuts[n][0]) * 0.8 : sr * TAIL
    const pcm = new Float32Array(Math.round(to - from + sr * (0.04 + TAIL)))
    pcm.set(audio.subarray(Math.max(0, Math.round(from - sr * 0.04)), Math.round(to + Math.min(room, sr * TAIL))))
    spoken[a + n] = { pcm, sr }
  })
}
for (const [i, text] of lines.entries()) {
  const { pcm, sr } = spoken[i]
  // every line equally loud
  const voiced = pcm.filter(x => Math.abs(x) > 0.02), level = 0.11 / Math.sqrt(voiced.reduce((s, x) => s + x * x, 0) / voiced.length)
  for (let k = 0; k < pcm.length; k++) pcm[k] *= level
  const wav = Buffer.alloc(44 + pcm.length * 2)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + pcm.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28)
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(pcm.length * 2, 40)
  pcm.forEach((x, k) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + k * 2))
  fs.writeFileSync(path.join(out, `v${i}.wav`), wav)
  cues.push({ t: 0, file: `v${i}.wav`, text, dur: Number((pcm.length / sr).toFixed(2)) })
}
cues.reduce((t, c) => { c.t = Number(t.toFixed(2)); return t + c.dur - TAIL + PAUSE }, FIRST)
cues.forEach((c, i) => console.log(c.t, c.dur, 'gap', ((cues[i + 1]?.t ?? 60) - c.t - c.dur + TAIL).toFixed(2), c.text))
fs.writeFileSync(path.join(out, 'voice.json'), JSON.stringify(cues, null, 1))
fs.writeFileSync(path.join(out, 'captions.vtt'), ['WEBVTT', '', ...cues.flatMap(c => [`${stamp(c.t)} --> ${stamp(c.t + c.dur)}`, c.text, ''])].join('\n'))
