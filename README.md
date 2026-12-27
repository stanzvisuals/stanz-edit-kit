# Stanz Visuals Edit Kit

[![Stanz Visuals Edit Kit. Sunset and blue hour on the Lagos lagoon.](cover.jpg)](demo.mp4)

Three local tools for music video editors. Sort a shoot, bridge two shots and render transparent effects for the timeline.

**[Watch the 26-second demo](demo.mp4)** · [Start editing](#start-editing) · [Premiere workflow](#premiere-workflow) · [Run the checks](#run-the-checks)

## Start editing

1. Choose **Code → Download ZIP** on GitHub. Extract the whole folder.
2. Open **index.html** in desktop Chrome or Edge. Keep the files together.
3. Press Play on the built-in Lagos sunset and night bridge. Click a preset to preview it. Click either source slot to use your own material.

The app runs in a browser. It needs no account, build step, server or API key. Media processing happens on the device. Nothing is uploaded by the app. Local edits and selections are cleared on reload.

## Organise a shoot

Select a shoot folder, inspect the proposed destinations and save a CSV. **Try sample list** lets you experiment without choosing any files.

| Example input | Destination bin |
| --- | --- |
| A001C002.MOV | 01 Footage / Camera A |
| Cam B / performance.mp4 | 01 Footage / Camera B |
| DJI_003.MP4 | 01 Footage / Drone |
| take_04_proxy.mov | 01 Footage / Proxies |
| Master.wav | 02 Audio |
| continuity.jpg | 03 Stills |
| titles.png | 04 Graphics |
| video.prproj | 05 Projects |
| A001C002.xmp | 06 Sidecars |
| Call sheet.pdf | 07 Documents |

The rules use file extensions, filenames and folder hints. Unlabelled clips go to **Unassigned**, and unknown file types go to **08 Other**. Check the plan for misclassified shots, especially DJI handheld footage and ambiguous filenames.

- **Copy to folder** asks for a writable destination. Pick one outside the source. Each run creates a fresh folder, checks copied byte counts and adds an ingest CSV. The originals stay in place. Partial copies can remain after cancellation or an error.
- **Save ZIP** makes a portable copy for batches up to 500 MB and 65,000 files. **Save CSV** exports only the plan. Search filters the displayed rows. All three actions use the full list.
- Subfolders are preserved inside each bin by default. Turn that setting off to flatten a bin. The planner adds suffixes such as `_2` to avoid duplicate filenames.
- Keep a complete, separately verified backup of every camera card. Binning can separate sidecars and spanned clips and cannot relink an existing project. A file size check alone cannot verify a backup.

## Make a transition

| Preset | What it does | A good place to try it |
| --- | --- | --- |
| Prism whip | Slides the shots through a slanted seam with coloured light and motion trails | Camera whip or direction change |
| Crash zoom | Pushes through the image centre with a flash and radial echoes | Beat drop into a close-up |
| Split shutter | Alternates diagonal strips from above and below | Choreography or an outfit change |
| Film burn | Sweeps an irregular warm exposure edge across the cut | Day-to-night change or flashback |

Select two trimmed videos or stills. The generator takes the end of A and the start of B. Pick 6 to 60 frames, adjust intensity, then export the overlap. A short clip holds its nearest end frame. A still fills the selected duration. Pictures are centre-cropped to fill the output.

## Make a transparent overlay

Choose **Lens streak**, **Gold embers**, **Ink sparks** or **Film leak**. Adjust tint, intensity and duration from 6 to 150 frames. Test it over black, a checkerboard, the night bridge or your own still. Only the effect exports. Its first and last frames are clear.

## Premiere workflow

**For a transition**, trim your source files to the exact edit points first. At 25 fps, a 25-frame transition is one second. Overlap the end of A with the start of B by that second. Lay the exported bridge on a track above both pictures for precisely that interval. Keep the song on its own track. The rendered bridge is silent.

**For an overlay**, put the MOV above the picture on V2 with blend mode set to Normal. If a player shows black, check the clip over actual footage. The MOV uses QuickTime Animation with straight ARGB alpha. If your system cannot decode it, export a PNG sequence.

**For PNG sequences**, extract the ZIP into an empty folder. In Premiere, choose **File → Import**, select the first numbered PNG and enable **Image Sequence**. Check that the clip plays at the chosen frame rate. [Adobe image sequence guide](https://helpx.adobe.com/premiere/desktop/organize-media/import-files/import-images-as-image-sequence.html)

## Formats and limits

- Landscape 1920 × 1080 or 1280 × 720, vertical 1080 × 1920 or 720 × 1280, square 1080 × 1080. Choose 24, 25 or 30 fps.
- The editor accepts images and video your browser can decode. H.264 MP4, JPG and PNG are practical first choices. The organiser can file camera originals even if they cannot play in the browser.
- Use constant-frame-rate SDR material at the target frame rate for best timing. Browser seeks can vary with codecs or variable frame rates. This is an 8-bit canvas workflow. Grade log or HDR sources before using them.
- MOV and PNG exports contain only the visual effect or bridge. They have no sound or watermark. Allow space for lossless files. The working limit per render is 1.45 GB. Shorten the effect or lower the resolution on memory-constrained systems.
- For folder-write restrictions, use a writable local destination, the small-batch ZIP option, or serve the project on localhost. To do that with Python installed, run `python -m http.server 8000 --bind 127.0.0.1` in this folder and visit [the local editor](http://127.0.0.1:8000). Stop it with Ctrl+C.

## Run the checks

Open **checks.html** next to the editor. Eight browser checks cover bin rules, path collisions, CSV quoting, transition ends, overlay transparency and file headers. For a manual end-to-end test, try two short local clips, render a 12-frame transition, then check an overlay above the result in your editor.

## Project files

| File | Purpose |
| --- | --- |
| index.html and studio.css | Interface and layout |
| studio.js | Playback, media loading and export controls |
| organise.js | Folder rules, copy plan and CSV |
| motion.js | Transition and overlay drawing functions |
| scenes.js | Two original animated demo scenes |
| formats.js | QuickTime Animation and ZIP writers |
| checks.html | Offline checks |
| cover.jpg and demo.mp4 | Project cover and silent walkthrough |

Created for **Stanz Visuals**.
