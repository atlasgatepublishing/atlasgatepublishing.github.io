# The Records Pipeline: Operator Note

The Records Library on records.html, the records sections on the story
pages that carry one, and the counts in assets/records-counts.json are
all generated from one file: records-manifest.json. Nobody edits the
listings on the pages by hand any more. The manifest is the single
source; the pages are what it prints.

## How a new record gets filed

1. Put the record file in assets/records/, with a clear file name.
2. Add one entry to the records list in records-manifest.json: the
   file path, a caption in the library's own style, the issuer, the
   date, the agency, and the story page it belongs to. Write the
   caption the way the library already writes them: what the record
   is, who issued it, and its date, in plain words.
3. Add one item to that story's list in the manifest. For a simple
   record, the item is just { "file": "assets/records/the-file.pdf" }
   placed inside the right list in the story's elements, and in its
   storyElements too when the story page carries its own records
   section. The generator renders it from the entry's caption, date,
   and issuer. For a record that needs a prose caption shared with
   other files, add the item as a full HTML list item string instead,
   the way the seeded items are stored.
4. Run the generator: node tools/build-records.js. It rewrites the
   library listing, the story sections, and the counts file. Or push
   the manifest change and let the GitHub Actions workflow named
   Records pipeline run the generator and commit the result.
5. Push the regenerated pages the usual way, with the manifest.

## Standing rule: story records only (Terry, December 9, 2026)

The Records Library carries ONLY records that belong to a story Atlas
Gate Publishing has published. No other records go on there. A record
belongs in the library only when it appears in a published story, in
that story's own records section or referenced in the story itself.
Records received, produced, or held for a story that has not run, or
for no story at all, are not listed, however newsworthy they look.
When in doubt, leave it out until its story publishes, then file it
under that story the usual way. An audit against this rule ran on
December 9, 2026 (records-library-audit-2026-12-09.md): 63 of 193
manifest entries came off, leaving 129 listed records, every one of
them referenced in a published story. Unlisting never deletes the
record file; files stay in assets/records/ so a listing can be
restored when its story runs.

## The one limit

The caption line comes from us at filing time. No program can read a
scanned letter and know what it is, who issued it, or which story it
belongs to. The pipeline removes the page editing, not that one line
of judgment, and that line is what keeps the captions honest.

## What the generator will refuse

It writes nothing and says why when a manifest entry names a file
that does not exist, when a list item links a file with no manifest
entry, when a manifest entry is listed nowhere and is not marked
inlineOnly, or when a page is missing its RECORDS-GENERATED markers.
Fix the manifest or the page, then run it again.

## Two things the pipeline does not do

- The counted band near the top of records.html (pages of records
  published, record files posted, stories with their records) is hand
  counted prose with its own count date. The generator does not touch
  it. Update it by hand when a count is published, or leave it; the
  machine readable counts live in assets/records-counts.json.
- Records marked inlineOnly in the manifest are referenced on the
  site only as images or inline links (story art and exhibits). They
  are counted apart in the counts file and never appear in a list.
