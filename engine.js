// Loads Kokoro; the model is kept in ./voices inside the app folder.
const path = require('path');
require('@huggingface/transformers').env.cacheDir = path.join(__dirname, 'voices');
const { KokoroTTS, TextSplitterStream } = require('kokoro-js');
const load = () => KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'q8', device: 'cpu' });
module.exports = { load, TextSplitterStream };
