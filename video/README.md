# YouTube Shorts

Makes 3D ArchiMate Shorts from script files: one JSON file per Short, one command to render it. Nothing here runs on the website or goes into its Docker image.

## Make a Short

Render in a build chat's cloud workspace, never on Chalks' laptop. You need Python 3.13, ffmpeg and `npm ci`.

```bash
bash video/setup.sh                                                             # once
video/.cache/venv/bin/python video/make.py archimate-in-60-seconds --stills     # about a minute: one picture per line
video/.cache/venv/bin/python video/make.py archimate-in-60-seconds              # the full Short: about 75 minutes on two cores
```

Look at `video/out/<slug>/stills.jpg` before the full render. If a render stops, run the same command again: it carries on. After an edit, only frames whose picture changed are drawn again.

`video/out/<slug>/` then holds the MP4, the captions (`.srt`), a thumbnail and the text to paste into YouTube. Finished videos are not committed: send them to Chalks, who watches every Short before it goes up.

## Write a script

Copy `shorts/archimate-in-60-seconds.json` and run `npx vitest run video` as you go. The test checks that pages, cues and elements exist, and that ArchiMate allows every relationship.

| Field | What it does |
|---|---|
| `slug` | Same as the file name |
| `title` | One or two short lines, shown large at the start |
| `opening` | `finished` shows the whole model first, then clears it for the build. `empty` starts with nothing |
| `model.template` | A Diagram Studio ArchiMate template to take elements and relationships from |
| `model.elements`, `model.relationships` | Your own, added to the template's. An element with the same `id` replaces the template's: use this to shorten a name |
| `model.version` | `3.2` (the default) or `4` |
| `floors` | Top to bottom, four at most. `slots` lists up to four element ids, left to right; `null` leaves a gap. `color` and `labelSide` are optional |
| `skipRelations` | Relationships to leave out, as `source>target` |
| `lines` | The narration, below. The last line is spoken over the end card |
| `endCard` | `kicker` and one or two `title` lines: the page's name. The site address is added |
| `upload` | YouTube title (100 characters at most), description, links, hashtags and tags. The trademark line is added |
| `thumbnail` | The second to take the thumbnail from |

Element types are the keys in `src/notation/archimate/catalogue.ts`, plus `box` and `rounded-box` for anything that isn't ArchiMate, such as C4 or a TOGAF phase. Either can have its own `color`.

A relationship can join neighbours on one floor, or any two elements on neighbouring floors.

### Lines

```json
{
  "id": "process",
  "say": "The process, handle claim, realises that service.",
  "source": ["/walkthroughs/archimate-in-5-minutes", "studio:am-layered-view"],
  "show": { "process": "process" },
  "draw": { "process>claimSvc": "realises" },
  "pause": 0.45
}
```

| Field | What it does |
|---|---|
| `say` | Spoken, and shown as the caption. Write it as it should be read: `3.2`, `techieshelp.com` |
| `source` | The pages of ours that the line was checked against. Every line needs one |
| `floor` | This floor appears as the line starts |
| `show`, `hide` | Element id, then the word it appears or leaves on. `word#2` means the second time it's said |
| `draw` | Relationship, then its word. Without this, it draws itself once both ends are there |
| `focus` | `square` or `rounded` lights every box of that shape. Or a list of `{ at, elements, relations }`, to light things in turn |
| `heading` | `{ text, sub }` at the top, until the next heading. `null` goes back to the title |
| `camera` | Changes the automatic camera at this line: `floor`, `distance`, `azimuth`, `elevation` |
| `pause` | Seconds of silence after the line |

Aim for 45 to 60 seconds: about 125 words. Every floor and every element needs its moment.

If the voice says something wrongly, add it to `pronunciations.json`: `words` respells it, `phonemes` corrects the sounds. Build chats can't hear it, so ask Chalks to listen for new names.

## Rules

- **Our own ArchiMate shapes only.** Never the Orbus stencils, and no AWS, Azure or other vendor icons: extruding one is restyling it.
- **Check every line against its source page.** Where the page calls ArchiMate 4 content guidance, so does the narration.
- **Examples are fictional.** No employer data.
- **Never imitate a real person's voice.** No music unless it's royalty-free and its licence is recorded here.
- **Tick "altered content" on every upload.** There's no upload automation, and no YouTube secrets belong in this repo.

## How it works

1. `lib/voice.py` records each line with Kokoro. The lengths of the recordings time everything else.
2. `export-model.ts` reads the template, our icons (`src/apps/Archi.svg.ts`) and the relationship styles.
3. `lib/scene.py` builds the scene in Blender and renders it. The light is flat with one hard sun, so four samples a pixel are enough without a graphics card. Only the part of the frame with something in it is rendered.
4. `lib/captions.py` writes the captions, headings, end card and upload text.
5. `make.py` joins it all in one ffmpeg encode and checks the result.

## Tools and licences

These are used to make the videos. None is copied into this repo or shipped with the site.

- Kokoro voice model: Apache 2.0. Run through kokoro-onnx (MIT).
- Blender's `bpy` module: GPL. Blender's licence doesn't cover the pictures you make with it.
- Phonemizer and eSpeak NG, which turn words into sounds: GPL 3.
- Atkinson Hyperlegible, the site's typeface: SIL Open Font License 1.1.
