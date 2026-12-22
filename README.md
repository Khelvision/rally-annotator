# Rally Annotator

**Rally Annotator is an open labeling tool by [KhelSutra](https://khelsutra.guru), the research and
open-tooling brand behind KhelVision.** It produces human rally labels for evaluation and other
authorized uses. The tool and its CSV contracts do not establish KhelVision inference quality or
product availability.

Hand-label rally **start/end + shot count + point-ending result** while you watch a match, for **racquet
sports** — badminton, tennis, table tennis, pickleball, padel and squash. Two front-ends, **same CSV**:

- 🎬 **VLC plugin** — label **local video files** inside VLC (this README); the dialog is English-only.
- 🌐 **Browser extension** _(new)_ — label **web video, including YouTube**, right in the page;
  the panel is English-only. See **[web/](web/)**.

You watch the video in VLC, pause/scrub freely, and click **Mark START** / **Mark END** (with a
reason). It writes one CSV row per rally — clean ground-truth labels for training/evaluating rally
(point) segmentation models, or just for cutting highlights.

```
rally_number,start_time,end_time,ending_reason,sport,shots_count
1,8.800,11.500,winner,badminton,9
2,24.389,46.589,unforced_error,badminton,21
```

Times are **decimal seconds**. Racquet-sport labels require `shots_count` as a whole number of 1 or more. Cricket uses the timing-only profile below.
See [docs/CSV_FORMAT.md](docs/CSV_FORMAT.md).

### Rally labels plus video metadata

The rally CSV says **when** each rally happened. Optional compatibility artifacts can record what it
cannot:

| File | What it holds | Format |
|---|---|---|
| `<clip>.rallies.csv` | one row per rally — start/end/reason/shots plus the video's repeated sport projection | [CSV_FORMAT.md](docs/CSV_FORMAT.md) |
| `<clip>.clipmeta.json` | authoritative video sport plus optional target/capture properties; legacy target profiles are preserved | [CLIP_METADATA.md](docs/CLIP_METADATA.md) · [TARGET_REVIEW.md](docs/TARGET_REVIEW.md) |
| `<clip>.target-review.csv` | legacy sparse target-state answers, preserved for compatibility | [TARGET_REVIEW.md](docs/TARGET_REVIEW.md) |

Court/capture fields and the review sidecar are optional. A fresh video must save its one sport in
Clip info before the first rally; a unanimous legacy CSV can seed that value when no sidecar exists.
**Only the prominent target match is ever indexed**: nothing here asks you to identify or time a
rally on a neighbouring court.

## Generating rally annotations — pick your front-end

| You're labeling… | Use | Output |
|---|---|---|
| a **local video file** | the **VLC plugin** (install + use below) | `<video>.rallies.csv` next to the file |
| **web video / YouTube** (`youtube.com/watch`) | the **browser extension** → [web/](web/) | complete golden CSV after valid saves; blocked while legacy rows need repair |

Both write the **identical CSV schema**, so labels from either path can feed the same evaluation pipeline. The
VLC flow is documented below; the browser extension has its own [README](web/README.md), a
[design doc with locked decisions](web/DESIGN.md), and a [testing strategy](web/TESTING.md). Either way the
racquet workflow is **Mark START → Mark END → enter shots → pick the reason → Save**, one CSV row per rally.
Cricket uses START/END-only response timing as described below.

## Cricket batting-action timing

Select **cricket** in Clip info and click **Save clip info**, then use
**Mark START → Mark END → Save Rally** for each real
batting response to a delivery, including a **deliberate leave**. Start when the batter commits to
the stroke or begins the leave; end when the immediate response/follow-through settles. Include
defensive strokes, misses and edges. A deliberate leave always counts, even without a bat swing
or contact. Exclude waiting, bat tapping, shadow swings, bowling alone and running between wickets.
Full delivery context (run-up through the bowler turning back) is a separate labeling task.

This leaves-positive rule is the owner decision of 12 December 2026. Earlier pilot labels used a
stroke-only definition; audit their unmarked gaps before using them for leaves-positive training.
The current SFT import profile is `cricket_batting_action_with_leaves_v2`; see the
[canonical label/import guidance](https://avis-pbook.tail651ec3.ts.net/avidullu/sft-factory/src/branch/master/docs/CRICKET_INTERVAL_INPUTS.md).

Both frontends retain the existing CSV header. For cricket, `ending_reason` and `shots_count`
are **blank and not applicable**; the annotator does not invent a racquet result or a count.

```csv
rally_number,start_time,end_time,ending_reason,sport,shots_count
1,12.000,14.500,,cricket,
```

Review the entire assigned excerpt, including the gaps, so unmarked time can be used as a negative
only within a completed review. Times refer to the file being annotated. A supplied excerpt must
retain its source-offset mapping when imported. Cricket labels require a cricket-aware consumer;
this annotation mode does not enable cricket inference in KhelVision's serving API.

## Why
Labeling rally boundaries is the slow, expensive prerequisite for any rally-detection model. Most tools
make you transcribe timestamps by hand. This lets a rater do it **inside the player they already use**,
pausing to the exact frame before each mark — turning "watch a match" into "produce golden labels."

## Install
1. Copy `vlc/rally_annotator.lua` into your VLC Lua **extensions** folder:
   - **Windows:** `%APPDATA%\vlc\lua\extensions\`
   - **macOS:** `~/Library/Application Support/org.videolan.vlc/lua/extensions/`
   - **Linux:** `~/.local/share/vlc/lua/extensions/`
   (create the `extensions` folder if it doesn't exist)
2. In VLC: **Tools → Plugins and extensions → Reload extensions** (or just restart VLC).
3. Enable it from the **View** menu → **Rally Annotator**. A small dialog opens and stays open while you watch.

Requires **VLC 3.0.x or VLC 4.x**. Playback helpers support both APIs (`vlc.object.input` /
`vlc.var` on 3.x, `vlc.player.*` on 4.x). On Linux Snap VLC, install the extension under
`~/snap/vlc/current/.local/share/vlc/lua/extensions/` (or the deb path
`~/.local/share/vlc/lua/extensions/`).
The annotator exposes only **Rallies** and **Clip info**. There is no Target, Review, or court-picker
step. Court metadata is optional; the video sport is required once before the first rally save.

## Use
**Playback is built in** — the **Back 5s · Play / Pause · Fwd 5s** row drives the VLC player from the
annotation window, so you can pause, label, and resume without ever switching to the main VLC window. **Play / Pause**
is a single toggle (it resumes when paused, pauses when playing).

1. Open **Clip info**, choose the video's **Sport**, then click **Save clip info**. This one choice owns
   the whole video and normalizes any legacy rally rows that disagree.
2. When a rally begins, click **Mark START** — it snapshots the current playback time into the **Start** field
   (pause/scrub first for frame accuracy; you can also edit the field by hand).
3. When the rally ends, click **Mark END** (fills the **End** field). This *arms* the rally; nothing is written yet.
4. Enter **Number of shots** as a whole number of 1 or more, counting racket/paddle contacts including the
   serve. Choose `service_fault`, `unforced_error`, or `winner`, then click **Save Rally**. For racquet sports both fields are
   required and clear after every save, so neither silently reuses the previous rally's value. Use the
   **Next rally #** field to choose an unused number. If that number is already taken, Save uses
   the highest saved number plus one. Check the saved number in the confirmation.

   VLC and the browser check timestamps when saving or editing any sport. When the shared time
   covers at least 80% of the total span of two intervals, Save identifies the existing rally and
   keeps your marks without writing. Adjust the times or use **Undo last** once to clear the
   pending mark or cancel the edit. Use **Edit selected** to correct a saved rally. Reopening a
   clip leaves its existing rows intact.
5. **Recent rallies** list: select a row, then **Jump selected** to pause the video at that rally's exact
   start, or **Edit selected** to jump there and load start/end/shots/reason for correction → **Save changes**.
   VLC's Lua list control does not expose a row-click callback, so the explicit Jump/Edit click is required.
   Use **Delete selected** to remove a row. **Undo last** removes the most recent row —
   the button shows which one, e.g. `Undo last (#7)`, and the status panel shows that row's details — or clears an
   in-progress mark, or cancels an edit.
6. **Help** button → usage + an [ending-reason decision guide](docs/ENDING_REASONS.md), rendered inside the dialog.
7. The nav row at the top switches between **Rallies** and **Clip info**. Switching screens never
   discards an in-progress `START → END`.

**Clip info** (once per video): when no sidecar exists, the form opens as a first-use prompt. Choose
the required video sport. Optionally record the venue, target court, camera orientation, how many courts are **visible**
and **in play**, how many are partly in frame, and the match format, then **Save clip info**. VLC
prefills editable values from a sibling sidecar in the same folder when available, but does not
write anything until you save. Leave anything you did not check **blank** — blank means "not
screened." The camera picker offers `court-left-corner`, `court-right-corner`, `court-center`, and
`court-side-middle`, with free text for older identifiers. **Courts in play** may never exceed
**courts visible**.

**Output:** `<video-stem>.rallies.csv` next to the video (falls back to your home dir if the path can't be
resolved). Re-opening the extension **continues** rally numbering from the existing file — no duplicate IDs.

**Resuming a half-finished video:** labels are saved to that CSV as you go. Open the **same video** and enable the
extension and it **reloads your existing rallies** (shown in the Recent list) and continues numbering — so you can
stop and pick up later. Easiest flow: **open the video first, then enable the extension.** If you enable it *before*
the video is loaded, that's fine too — the moment you click **Mark START** (the video is playing by then) the tool
switches to that video's own `<video-stem>.rallies.csv` and loads any rallies already saved for it, so nothing is
written to the home-dir fallback by mistake. If you switch videos with the dialog already open, click **Refresh** to
point at the current video and load its rallies. (Playback *position* isn't restored — scrub to where you stopped.)

> **Where's the help / "About" text?** The empty *"About …lua"* box under **Tools → Plugins and extensions →
> Add-ons** is VLC's own add-on info dialog; its body ("Lua script") is a constant baked into VLC and **can't be
> set by an extension**. Use the **Help** button inside the Rally Annotator dialog instead. (The descriptor's
> description does show in the *Active Extensions* tab's **"More information"** dialog, and the *Active Extensions*
> list shows the title with its version (it tracks the plugin's `VERSION`, currently **`Rally Annotator v2.6.1`**), so you can confirm which build is loaded.)

## Sports & taxonomy
The same last-contact/result taxonomy applies to all supported racquet sports:

| Sport | Notes |
|---|---|
| badminton | the reference sport |
| tennis | `service_fault` includes a point-ending double fault |
| table_tennis | fast cadence; count every paddle contact |
| pickleball | `service_fault` for a point-ending serve fault |
| padel | net-separated; rally boundaries as in tennis |
| squash | Count racket contacts including the serve. Exclude wall and floor rebounds. |

### Labelling squash

Select **squash** in **Clip info** and save it before marking rallies. Start at serve
contact and end when the point is decided, for example at a second bounce or a
ball hitting the tin. A ball hitting a side wall and then the front wall still
counts as one shot. Use the last-contact definitions below for ordinary points.

Keep no-point lets, referee-awarded strokes and disputed interference decisions
out of golden rows. Preserve their timecodes for review. The three results cannot
encode those decisions reliably. Do not mark the recording fully labelled while
unresolved intervals remain. Separate warm-ups, drills and breaks from match points.
Check that downstream tools accept `squash` in both the CSV and clip metadata before import.

For racquet sports, `ending_reason` is exactly one of `{service_fault, unforced_error, winner}` for every new or updated
golden row. Cricket timing rows leave this field blank.

### What the ending reasons mean
| Reason | When the rally ended because… |
|---|---|
| `service_fault` | the faulty or illegal serve itself ends the point. |
| `unforced_error` | the point-losing side made the final contact, so the opposite side gains the point. |
| `winner` | the point-winning side made the final contact and the defending side made no contact with the final shot. |

Historical `unknown`, `let`, `forced_error`, `other`, and blank values remain readable repair inputs.
They are visibly marked and never silently changed. A true no-point let remains source history and is
excluded from the three-result training corpus. See **[docs/ENDING_REASONS.md](docs/ENDING_REASONS.md)**.

## Roadmap
- [x] **English-only UI (v2.3.1)** — both front-ends use one reviewed English message catalog; language
      selectors, stored locale preferences, translated catalogs, font-only CI setup, and per-locale E2E legs are removed.
- [x] **Per-clip metadata (v2.3.1)** — **Clip info** writes `clipmeta_version: 3` with the required
      video sport plus optional target/capture properties, a camera-orientation picker, first-open intake,
      same-folder VLC prefill, and completeness refreshed throughout the rally pass. Legacy target
      profiles/reviews remain readable but are no longer operator workflows. Both front-ends.
- [ ] Optional per-sport reason presets / hotkeys.
- [x] **Browser front-end for web video incl. YouTube** — Chrome MV3 extension emitting the same CSV
      ([web/](web/)). Firefox/Safari build legs and embedded-iframe (`youtube.com/embed`) support are
      documented follow-ups (see [web/DESIGN.md](web/DESIGN.md)).
- [ ] A `python-vlc` + Tk/Qt app with global keyboard shortcuts (S/E/1–6/U) for power users / remote raters.
- [x] Required positive `shots_count` plus three-result `ending_reason` for golden rows (v2.4).

## Tests
The dialog logic has a headless test suite that stubs VLC's `vlc` API (widgets + playback), loads the real
extension, drives its callbacks, and asserts the results — run with **Lua 5.1** (the interpreter VLC 3.x embeds):

```bash
lua5.1 test/dialog_test.lua        # exit 0 = pass; covers video sport, reason reset, shots, numbering, undo, help, Play/Pause
```

It covers all the logic but not VLC's GUI rendering or real playback (there's no headless VLC UI automation) — those
are checked by loading in VLC with `vlc -vv --file-logging` (must scan with no `Error loading` line) plus a manual
click-through. See [test/README.md](test/README.md).

## About KhelVision and KhelSutra

[KhelVision](https://khelvision.in) is the sports-video product built by KhelSutra. Rally Annotator is
the separate, open-source tool for producing human rally labels. Its CSVs can support evaluation when
the footage and labels are authorized for that use. This repository does not publish KhelVision model
results, product availability, or rights to use someone else's footage.

## Contributing
Issues and PRs welcome — live test reports per sport/OS, browser-extension features, and UX fixes. Every
change is gated by tests (which is what lets us merge outside PRs with confidence): keep the VLC suite
(`lua5.1 test/dialog_test.lua`) and the web suite (`cd web && npm test`) green and add a case for new logic.
See **[CONTRIBUTING.md](CONTRIBUTING.md)** for the full dev setup, the rigorous merge bar each PR must
pass, and how to add tests for a change.

## License
MIT — see [LICENSE](LICENSE).
