// Records the narration with the Kokoro voice (runs locally) and writes voice.json and the captions (WebVTT).
//   KOKORO=<folder with kokoro-js in node_modules, and the model in models/> node make.mjs [voice] [speed] [output folder]
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

const dir = import.meta.dirname, root = path.resolve(process.env.KOKORO)
const [voice = 'bf_emma', speed = '0.92', out = dir] = process.argv.slice(2)
const req = createRequire(path.join(root, 'x.js'))
const { env } = req('@huggingface/transformers')
env.allowRemoteModels = false; env.localModelPath = path.join(root, 'models')
const { KokoroTTS } = req('kokoro-js')
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' })

const stamp = s => `00:${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(3).padStart(6, '0')}`
const lines = fs.readFileSync(path.join(dir, 'lines.txt'), 'utf8').trim().split('\n').map(l => l.split('|'))
const cues = []
for (const [i, [at, text]] of lines.entries()) {
  const { audio, sampling_rate: sr } = await tts.generate(text, { voice, speed: Number(speed) })
  // trim the silence around the line, keeping a short breath
  let a = 0, b = audio.length - 1
  while (a < b && Math.abs(audio[a]) < 0.01) a++
  while (b > a && Math.abs(audio[b]) < 0.01) b--
  const pcm = audio.subarray(Math.max(0, a - sr * 0.04), Math.min(audio.length, b + sr * 0.12))
  const wav = Buffer.alloc(44 + pcm.length * 2)
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + pcm.length * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(sr, 24); wav.writeUInt32LE(sr * 2, 28)
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(pcm.length * 2, 40)
  pcm.forEach((x, k) => wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + k * 2))
  fs.writeFileSync(path.join(out, `v${i}.wav`), wav)
  cues.push({ t: Number(at), file: `v${i}.wav`, text, dur: Number((pcm.length / sr).toFixed(2)) })
}
cues.forEach((c, i) => console.log(c.t, c.dur, 'gap', ((cues[i + 1]?.t ?? 60) - c.t - c.dur).toFixed(2), c.text))
fs.writeFileSync(path.join(out, 'voice.json'), JSON.stringify(cues, null, 1))
fs.writeFileSync(path.join(out, 'captions.vtt'), ['WEBVTT', '', ...cues.flatMap(c => [`${stamp(c.t)} --> ${stamp(c.t + c.dur + 0.1)}`, c.text, ''])].join('\n'))
