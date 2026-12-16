# Reed TTS

    npm install
    npm run setup
    npm start

Select text and press Ctrl+Alt+S to speak. The Hinglish converter uses a pronunciation dictionary for common Hindi words, with a phonetic fallback for other spellings.

## Windows installer

Run `npm run build:dir`, then open `reed-tts.iss` in Inno Setup and compile it. The installer is per-user and installs under `%LOCALAPPDATA%`, so the app can update its voices folder without administrator access. The generated installer is `dist\installer\Reed-TTS-Setup.exe`.

`npm run build` creates the NSIS installer instead.

Character drawing code and fonts come from Roamies (AGPL-3.0; fonts OFL). Voices: Piper.

## Voices
`npm run setup` downloads everything once (Piper voices and the voices from other repos). Each character gets its own English and Hindi voice by default; change them on the Voice page. If a download fails, setup says so at the end and the character uses the next voice that is installed. `npm run check` tries every voice and prints which ones work.

| Character | English | Hindi |
|---|---|---|
| Anime Girl | Piper Amy | Piper Priyamvada |
| JARVIS | Jarvis Piper voice | Piper Pratham |
| FRIDAY | Piper Cori (high) | Piper Priyamvada |
| Sarah | Piper Lessac (high) | Piper Priyamvada |
| Jocasta | Piper Alba | Piper Priyamvada |
| Adrian | Piper Ryan (high) | Piper Pratham |
| EDITH | Piper LJSpeech (high) | Piper Priyamvada |
| GLaDOS | Piper John | Piper Rohan |
| Ultron | Piper Joe | Piper Rohan |

## Other voice engines
Put a `<name>.voice.json` file in the voices folder. Start the name with `hi_` for a Hindi voice.
The engine must return audio the app can play (WAV, MP3, OGG, FLAC).

A command line engine (`{text}` and `{out}` are filled in; add `"stdin": true` to send the text on stdin):

    { "command": "python", "args": ["say.py", "{text}", "{out}"] }

A voice file can run programs on your PC, so only add ones you wrote or trust.

Use "Add voice" on the Voice page to copy voices in. Everything runs offline; only `npm install` and `npm run setup` need internet, once.

## Voices that run their own server
A voice file can talk to a local server instead of running a command. Put everything inside the voices folder so the app stays portable. In a voice file, `{dir}` means the voices folder and `start` paths are relative to it.

Reed starts the server on first use, waits for `ready`, calls the `setup` URLs once, then sends `body` to `url` for each sentence (`{text}` is replaced). The reply must be audio. Servers started this way are closed when Reed quits.
