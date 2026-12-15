# Masterer

A desktop mastering app for Mac and Windows. Load a track, shape it, A/B it against the original and export a finished master.

**Chain:** input trim → high-pass & 4-band EQ → compressor → saturation → stereo width → limiter (hard ceiling)

- Drag-the-dots EQ over the live spectrum, with EQ presets and matching sliders alongside
- Compressor with a live curve, draggable threshold and ratio, and its own presets
- Plain-English tips for every control (turn off with **Show tips**)
- Level-matched A/B (press **B**), live spectrum with EQ curve, peak / loudness / gain-reduction meters
- Integrated loudness (BS.1770, K-weighted, gated) and estimated true peak
- **Auto-gain to target** (−14 Spotify/YouTube, −16 Apple, −11, −9, −18)
- Presets, undo (Cmd/Ctrl+Z), double-click any slider to reset, settings remembered
- Export 24-bit WAV, 16-bit dithered WAV, or 320 kbps MP3 at the source sample rate
- Open files from the File menu (Cmd/Ctrl+O), by drag and drop, or by double-clicking audio files once installed

## Run it from source

```
npm install
npm start
```

## Build the installers

Installers are built by GitHub Actions (`.github/workflows/build.yml`):

- **Push a tag** such as `v1.1.0` → builds the Mac `.dmg` (universal: Apple Silicon + Intel) and Windows `.exe` installer, and attaches each one to the GitHub Release as soon as it's ready.
- Or open **Actions → Build installers → Run workflow** to build without releasing; the files appear under the run's *Artifacts*.

```
git tag v1.1.0
git push origin v1.1.0
```

Locally: `npm run dist:mac` on a Mac, `npm run dist:win` on Windows. Output goes to `dist/`.

## First launch (unsigned builds)

The builds aren't code-signed yet, so the operating system will warn the first time:

- **macOS:** right-click the app in Applications → **Open** → **Open**. (Or System Settings → Privacy & Security → **Open Anyway**.)
- **Windows:** on the SmartScreen prompt, click **More info** → **Run anyway**.

To remove these warnings you need an Apple Developer ID ($99 USD/year, plus notarisation) and a Windows code-signing certificate; electron-builder picks them up from the `CSC_LINK` / `CSC_KEY_PASSWORD` (and `APPLE_ID` etc.) secrets.

## Notes

The limiter is built on the Web Audio compressor plus a hard clip at the ceiling, so no sample exceeds the ceiling, but it has no long look-ahead. For heavy loudness push a dedicated limiter will sound cleaner; around −14 LUFS with a −1 dB ceiling it's transparent on most material.
