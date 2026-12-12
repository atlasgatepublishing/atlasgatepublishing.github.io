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

## Standing rule: the library carries every record obtained for a published story (Terry, December 9, 2026)

The Records Library carries ALL records obtained for every story
Atlas Gate Publishing publishes, whether or not the story page links
each record individually. If a record was obtained for a published
story, it belongs in the library under that story, in full: the whole
production, the request letters and replies, and the supporting
paper, not only the pages the story itself happens to cite. A record
is excluded only if it belongs to no published story at all, for
example records held for a story that has not run. Never unlist a
record merely because its story page does not link it. Unlisting
never deletes the record file; files stay in assets/records/ either
way. (This replaces a narrower reading applied and reversed on
December 9, 2026, which removed 63 entries that were not individually
referenced on their story pages; all 63 were restored the same
night.)

Exception, December 11, 2026 (Terry's decision): the Norma J. Lipskis
case records are carried in the library as a records collection with
no published story. The collection lives in its own public repository
(the repurposed atlasgatepublishing/trace-public) and the library
carries a hand written section linking into it, the same pattern as
the December 11, 2026 per story repository migrations. Do not unlist
it under the no published story rule above.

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
