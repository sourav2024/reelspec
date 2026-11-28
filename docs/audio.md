# Audio

Everything numeric in here was measured, not guessed. Change the numbers only
by re-measuring, and record what you measured next to the change.

## The voiceover chain (synthetic speech)

`scripts/make-voiceover.sh` renders each script line separately with macOS
`say`, concatenates with exact 0.28s pauses (so beat boundaries are clean and
`blocks.json` is exact by construction), then normalizes:

```
highpass=f=70, loudnorm=I=-16:TP=-1.5:LRA=11, alimiter=limit=0.95
```

- **No `afftdn` on synthetic speech.** There is no room tone to remove;
  denoising only dulls consonants.
- **Recorded speech is the opposite**: `afftdn` before `loudnorm`. And never
  `dynaudnorm` — it raises the noise floor between words (measured +12dB on a
  recorded track) and pumps the room tone audibly.
- Target loudness ≈ −16 LUFS for vertical-video platforms; `preflight.js`
  checks peak (≤ −0.1dB) and the p5 noise floor (≤ −35dB) on the delivered
  file.

Defaults: `Samantha` @192wpm, chosen by measured pitch variation among the
locally available voices (18.3%; human conversation ≈ 40%; most `say` voices
sit near 10–15%). Override with `VOICE=`/`RATE=` env vars. Digit strings and
anything numeric that matters get their own line at a slower rate (~160wpm) —
see playbook rule 2.

## The Kokoro voice (the series standard from Day 19)

```text
engine : Kokoro-82M via kokoro-onnx, fully local (no API, no cost, deterministic)
voice  : af_heart   (en_US female — warm, confident, conversational)
pace   : 1.12 global multiplier  (af_heart @1.0 is ~168wpm; 1.12 lands ~185wpm)
speed  : 0.92–1.08 PER SEGMENT, relative — slow the payoff, push the setup
pause  : 0.20–0.55s per segment, written into vo.json
chain  : aresample=48000, highpass=f=70, loudnorm=I=-16:TP=-1.5:LRA=11, alimiter=0.95
```

What each Kokoro setting fixes compared with `say`:

| `say` symptom | cause | Kokoro answer |
| --- | --- | --- |
| flat, even pacing | one global rate for the whole reel | per-segment `speed` |
| identical sentence endings | concatenative synth, ~18% pitch variation | neural prosody |
| metronomic gaps | fixed pause between all blocks | per-segment `pause` |
| no emphasis on key terms | `say` ignores punctuation nuance | Kokoro reads `—`, `...`, `?`, `:` as real prosody |
| reading-from-a-page feel | captions fed directly to TTS | `vo.json` is a *spoken* script; captions stay exact |

These were A/B tested, and the simpler option won each time:

- **Keep segments at sentence level.** Merging related sentences into one call
  carries pitch across them, but listeners preferred the small prosodic reset
  at each sentence. On short videos it sounds like deliberate emphasis.
- **Don't add EQ.** A +1.2dB@4k / +1.5dB@8k shelf was tested. The voice
  without it won.
- **Use one voice.** A per-segment `voice` override exists, including blends
  like `{"af_heart": 0.65, "af_bella": 0.35}`, but a blend on the hook lost
  to plain af_heart.

**Pacing grammar:** set hooks and transitions to ~1.04–1.08, normal
explanation to ~1.0–1.02, the mechanism line to ~0.98, and the payoff to
~0.92 with a longer pause after it. Keep the whole file inside 0.92–1.08.
Outside that range the voice sounds like tape running at the wrong speed.

**Kokoro pronunciation traps**, each confirmed by whisper readback. The `say`
table in the playbook does not carry over, because Kokoro gets most of those
words right and has its own traps:

| write this | not this | because |
| --- | --- | --- |
| `mod-yoo-low` | `modulo` | → "Ma-JOO-lo" |
| `technical debt` | bare `debt` | → "dead", which inverts the meaning |
| `eye-dees` | `IDs` (plural) | the plural is dropped → "ID" |
| `U U I Ds` | `UUIDs` | → "UIDs" |
| `a counter of likes` | `a like counter` | → "light counter" |
| `the first replica` | `Replica A` | the bare letter A is swallowed |
| `sending everything ... again` | `resending` | → "resenting" |
| `without a second write` | `without writing anything twice` | → "rioting" |
| `any report that spans` | `Queries across` | → "Queer is across" |

**Kokoro often drops the final s from plural acronyms.** `IDs`, `UUIDs` and
`CRDTs` all lost it. Respell or reword any plural acronym, then confirm the
fix by synthesizing that line on its own. Homophones in the readback
(`write`→"right", `syncs`→"sinks") are whisper's mistake, not the voice's.
A dropped or swapped word in an isolated re-synthesis is a real fault.

## The music bed

`scripts/gen-music.py` synthesizes a warm maj7 pad (Cmaj7–Am7–Fmaj7–G6),
seeded, stdlib-only, sized to the measured voiceover duration. One generator
for every video = one sonic identity for the channel, and one place to fix
synthesis bugs.

## The mix

`scripts/mix-music.sh` sidechain-ducks the bed under the voice. The tuned
numbers, with the measurements that chose them (pause median / p90 / max, and
how far the bed sits under speech):

| gain | release | ratio | pauses (med/p90/max) | under speech | verdict |
| --- | --- | --- | --- | --- | --- |
| 0.22 | 340 | 9 | −36.8 / −33.7 / −31.7 | −30.4 dB | too loud — bed swells 13dB into every breath |
| 0.16 | 700 | 8 | −46.7 / −40.1 / −37.1 | −34.6 dB | |
| **0.15** | **800** | **10** | **−49.0 / −42.5 / −37.7** | **−36.0 dB** | **chosen** |
| 0.12 | 1200 | 14 | −54.6 / −49.2 / −42.4 | −39.3 dB | too subtle |

Lower gain AND a slower release both matter: the release stops the swell, the
gain sets the floor. Threshold 0.02 so quieter speech still triggers ducking.
Don't retune per video. Music must never swell into pauses — if you can hear
the bed rise when the voice stops, the release is too fast.

## Transcription without hanging the machine

`scripts/transcribe.sh` runs whisper over 28s windows with concurrency capped
by **free memory** (2GB per whisper process — each loads its own private model
copy), not by core count. Ten parallel windows once hung a 16GB machine while
buying nothing: whisper is already multi-threaded, so extra processes just
contend for cores. One process with `-t 8` does a 20s window in ~4s.

## The readback is usually right about the TTS

When the whisper readback of a synthetic voiceover looks wrong, suspect
whisper's transcription before suspecting the TTS — listen to the audio at
that timestamp before re-rendering anything. Word onsets are still fine even
when whisper's spelling of the word is not.
