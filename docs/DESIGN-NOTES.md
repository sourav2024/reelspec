# reelspec: design notes

Every frame is computed from the frame number, and every caption time comes from measuring the generated audio.

## In short

Text-to-speech durations cannot be predicted from the text, so captions timed by estimate drift away from the voice. reelspec measures instead. It generates the voiceover, records exact block start times while joining the clips, uses whisper to find word onsets inside a block, and those measured times go into the spec. A verification script then refuses to render if captions overlap, a highlight word is wrong, or the duration disagrees with the audio. Characters are drawn in code, in SVG and in three.js.

## Architecture

```mermaid
flowchart LR
  n_script["script.txt<br/>one narration block per line"]
  n_tts["make-voiceover.sh<br/>say + ffmpeg concat"]
  n_blocks["blocks.json<br/>exact block start times"]
  n_spec["specs/#lt;slug#gt;.js<br/>captions, beats, acts"]
  n_whisper["transcribe.sh<br/>whisper, word onsets"]
  n_onset["find-onset.py<br/>phrase to a time"]
  n_verify["verify-synth.js<br/>structural gate"]
  n_mix["mix-music.sh<br/>duck music under voice"]
  n_render["Remotion render<br/>frames computed from t"]
  n_script -->|"lines"| n_tts
  n_tts -->|"durations"| n_blocks
  n_blocks -->|"exact seams"| n_spec
  n_tts -->|"16 kHz wav"| n_whisper
  n_whisper -->|"words.json"| n_onset
  n_onset -->|"measured"| n_spec
  n_spec -->|"check"| n_verify
  n_verify -->|"pass"| n_render
  n_render -->|"mp4"| n_mix
  classDef key stroke-width:2px;
  class n_spec,n_onset,n_verify key;
```

Audio is generated first and measured. Those measurements drive the spec, the spec is verified, and only then is the video rendered and mixed.

## How a reel is built

1. `script.txt` holds one narration block per line.
2. `make-voiceover.sh` renders each line with macOS `say`, measures each clip with ffprobe, and writes `blocks.json` with exact start times.
3. ffmpeg joins the clips with exact silences, then normalises loudness to −16 LUFS.
4. `transcribe.sh` runs whisper in 28 s windows and writes `words.json` as time and word pairs.
5. `find-onset.py` takes a phrase and prints when it starts. The author copies those numbers into the spec.
6. `verify-synth.js` checks the spec and stops the build on an error.
7. Remotion renders: each component computes `t = frame / fps` and derives everything from it.
8. `mix-music.sh` adds a generated music bed, ducked under the voice, and `preflight.js` checks the final file.

## Libraries

| Library | Used for |
| --- | --- |
| `remotion` | React components rendered frame by frame to video. |
| `three + @react-three/fiber` | 3D character rigs built from primitives. |
| `macOS say` | Text-to-speech. |
| `ffmpeg / ffprobe` | Joining, measuring, loudness and the final mix. |
| `whisper.cpp` | Word-level timing of the generated audio. |
| `python3 standard library` | Onset matching and a simple music synthesiser. |

## Design decisions and trade-offs

### Measure the audio; never estimate it

Block starts are arithmetic from the join, so they are exact. Whisper is used only for anchors inside a block.

**Trade-off:** Captions stay in sync. The measured numbers are copied into the spec by hand.

### Onset matching on a character stream

All whisper tokens are lowercased, stripped and joined into one string, with a parallel array recording each character's token time. The phrase is found with a plain string search.

**Trade-off:** It survives whisper splitting a word into pieces. It returns the first occurrence only.

### Every frame is a function of the frame number

Breathing, blinking and talking are sine-based functions of time, not React state. Timeline values are interpolated with easing.

**Trade-off:** Frame N is identical whenever it renders. Each reel still needs a hand-written component.

### A gate before rendering

`verify-synth.js` checks caption order and overlap, highlight words, the duration against the audio, and that beats sit inside the timeline.

**Trade-off:** Catches structural mistakes cheaply. It cannot tell whether a time really matches a spoken word.

### Characters drawn in code

One SVG rig whose joints are props, plus a three.js version with the same props.

**Trade-off:** No asset licensing, and poses are data. The art is stylised.

## Numbers

- **Source:** about 3,500 lines
- **Scripts:** 8
- **Compositions:** 6 (3 reels, 3 test sheets)
- **Loudness target:** −16 LUFS
- **Output:** 1080 × 1920, H.264, 30 fps

## Design FAQ

### Why measure audio onsets?

Text-to-speech durations are not predictable from text, so timings set by estimate drift from the voice. Measuring the real audio turns sync into a data problem.

### Why two timing sources?

Block starts come from joining the clips, so they are exact. Whisper is needed only inside a block and can wobble by up to about 0.4 s near window edges.

### Why Remotion and not screen recording?

Every value is a function of the frame number, so renders are reproducible and never stutter. Recording depended on browser paint timing.

### What does verification catch, and what does it miss?

It catches caption gaps and overlaps, dead highlights and duration drift. It does not check that a time matches a spoken word or that the visuals are right.

## Known limitations

- It is a toolkit run by hand or by an agent, not a one-command product.
- No unit tests and no CI. The two gate scripts are the only checks.
- Voiceover generation is macOS-only.
- No automatic spec generation.
- Measured times are entered by hand.
- Each reel needs its own React component.

---

Written from the source code as it stood on 26 November 2026.
