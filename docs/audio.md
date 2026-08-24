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
