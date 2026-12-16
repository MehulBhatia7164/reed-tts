# Reed TTS

**Select text anywhere, press `Ctrl+Alt+S`, and a little desktop character reads it aloud.**
Fully offline after the voices are downloaded. English, Hindi and Hinglish (Hindi written in English letters).

> Replace the images below with your screenshots (see `docs/images/`).

| Model | Voice |
|---|---|
| ![Model page](docs/images/model.png) | ![Voice page](docs/images/voice.png) |
| **Speed** | **Download** |
| ![Speed page](docs/images/speed.png) | ![Download page](docs/images/download.png) |

## Features

- Reads any selected text in any app with one hotkey (`Ctrl+Alt+S`).
- 9 animated characters (EDITH, JARVIS, FRIDAY, Anime Girl, Sarah, Adrian, GlayOS, Ultron, Jocasta), each with its own default English and Hindi voice.
- Hindi, English and Hinglish: a pronunciation dictionary for common Hindi words, with a phonetic fallback.
- Runs offline with [Piper](https://github.com/rhasspy/piper). Lives in the system tray, can start with Windows.
- **Small installer:** voices are not bundled. On first launch Reed TTS opens the **Download** page and fetches the starter voices. Later you can download, delete or add voices from the same page.
- Bring your own voices: any Piper `.onnx` voice, or a command-line / local-server engine through a `.voice.json` file.

## Install (Windows)

1. Download `Reed-TTS-Setup.exe` from the [Releases](../../releases) page.
2. Run it (no administrator needed; it installs under `%LOCALAPPDATA%\Programs\Reed TTS`).
3. On first launch the Download page opens and fetches the starter voices (about 190 MB). Needs internet once.
4. Select text anywhere and press `Ctrl+Alt+S`.

Windows may show a SmartScreen warning because the installer is not code-signed: click **More info → Run anyway**.

## The settings window

| Page | What it does |
|---|---|
| **Model** | Pick the character. |
| **Voice** | Pick the English and Hindi voice for each character and test it. |
| **Speed** | Reading speed (0.5x to 1.75x) and "Start when Windows starts". |
| **Download** | See which voices are installed. Download, cancel or delete any voice, pick your own voice files to copy in, and change or open the voices folder. |

The voices folder is `<install folder>\resources\app\voices` by default (`voices` next to the app when run from source).

## Build from source

Requirements: Windows 10/11, [Node.js](https://nodejs.org) 20 or newer, Git. (Optional for the installer: [Inno Setup 6](https://jrsoftware.org/isinfo.php).)

```bash
git clone https://github.com/YOUR-USERNAME/reeed-tts.git
cd reeed-tts
npm install
npm run setup     # Piper engine (~20 MB) into ./piper; needed before building the installer
npm start         # on first launch the app downloads anything missing
```

Optional: `npm run voices` downloads the starter voices from the terminal, `npm run voices -- all` downloads every voice, `npm run check` tests each installed voice.

### Make the installer

```bash
npm run setup          # once
npm run build:dir      # builds dist/win-unpacked (voices are excluded)
```

Then either:

- open `reed-tts.iss` in Inno Setup and press Compile, or run `ISCC.exe reed-tts.iss` → `dist/installer/Reed-TTS-Setup.exe`; or
- `npm run build` → NSIS installer in `dist/`.

Pushing a tag such as `v1.0.0` also builds and publishes the installer through GitHub Actions (`.github/workflows/release.yml`).

## Voices

All downloads come from the [Piper voices collection](https://huggingface.co/rhasspy/piper-voices) (plus one community JARVIS voice). Sizes are approximate: medium voices ~63 MB, high voices ~110 MB. Starter set: Amy, Ryan (medium), Priyamvada (Hindi). The Download page offers 17 voices, including HFC female, Kathleen and Jenny (British). Characters whose own voice is not installed use the next installed one.

| Character | English | Hindi |
|---|---|---|
| Anime Girl | Amy | Priyamvada |
| JARVIS | JARVIS community voice | Pratham |
| FRIDAY | Cori (high) | Priyamvada |
| Sarah | Lessac (high) | Priyamvada |
| Jocasta | Alba | Priyamvada |
| Adrian | Ryan (high) | Pratham |
| EDITH | LJSpeech (high) | Priyamvada |
| GlayOS | John | Rohan |
| Ultron | Joe | Rohan |

### Other voice engines

Put a `<name>.voice.json` file in the voices folder (start the name with `hi_` for Hindi). The engine must return audio the app can play (WAV, MP3, OGG, FLAC).

```json
{ "command": "python", "args": ["say.py", "{text}", "{out}"] }
```

Add `"stdin": true` to send the text on stdin. A voice file can also talk to a local server (`"http": { ... }`; `{dir}` is the voices folder). **A voice file can run programs on your PC: only add ones you wrote or trust.**

## Credits

- **Characters and drawing code: [Roamies](https://github.com/KenKaiii/Roamies) by Ken Kai** (AGPL-3.0). Thank you!
- Speech engine: [Piper](https://github.com/rhasspy/piper) (MIT). Voices: [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices).
- Fonts: [Doto](https://github.com/oliverlalan/Doto) and [Martian Mono](https://github.com/evilmartians/mono) (SIL OFL 1.1).
- Built with [Electron](https://www.electronjs.org).

Full details in [NOTICE](NOTICE).

## License

[GNU AGPL-3.0](LICENSE). Reed TTS includes AGPL-3.0 code from Roamies, so the whole project is AGPL-3.0. Voices keep their own licenses (see their model cards).
