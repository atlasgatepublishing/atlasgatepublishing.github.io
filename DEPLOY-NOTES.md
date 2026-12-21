# Atlas Gate Publishing Website: Deploy Notes

This folder is a complete static website: plain HTML and CSS, hosted as is on GitHub Pages or on any ordinary web hosting account that accepts uploaded files. The site has two external elements: the GoatCounter visitor counting script described in the next section, and a weather widget on the home page described below. There are no advertising trackers, no cookies, and no reader accounts or paywall anywhere on the site.

## BEFORE LAUNCH: the one value to swap (GoatCounter site code)

Every page carries a GoatCounter counting include at the end of the body, so the outlet can see how many people come and which stories get read. It currently points at a placeholder:

`data-goatcounter="https://PLACEHOLDER.goatcounter.com/count"`

Before the site goes live, register the GoatCounter account (under atlasgatepublishing@gmail.com; GoatCounter is free for non-commercial use), note the site code it assigns, and replace the word PLACEHOLDER with that code in all 17 HTML files (one find and replace across the folder). Until that swap is made, the counter simply records nothing; the site itself works either way. An HTML comment next to the include in every page says the same thing.

What GoatCounter shows the outlet, on its dashboard: page views per page, so each story's readership is visible on its own; totals across the site; referrers, meaning where readers came from (for example a Facebook post or a search engine); and rough visitor counts over time. It collects no reader personal data and sets no cookies, which is why it fits this site: readers stay anonymous, and there is still no paywall and no reader account involved anywhere.

## Weather widget on the home page

Added December 2, 2026, at the outlet's direction: a Springfield, Illinois weather box in the home page side rail, just under the Latest headlines. The provider is weatherwidget.io, whose free widget needs no account, no API key, and no signup. The box loads its script from weatherwidget.io and links to the Springfield forecast at forecast7.com, in United States units. It appears on the home page only, and it is the site's second external element after GoatCounter.

## What the site contains

- `index.html`: the home page. Masthead, featured story (December 2, 2026), the story list, a Latest rail with the five most recent headlines, and an About summary.
- `stories.html`: the Story Archive, chronological, July 30, 2026 forward, with a plain statement that each story was originally published on the Atlas Gate Publishing Facebook Page on the date shown.
- Ten article pages, one per published story, each an expanded website edition: headline, true original publication date, a byline of Atlas Gate Publishing only, an expanded edition note, the expanded website text, the original post verbatim in its own marked section, a records section listing the documents behind the story with file links where held, and a line stating it was originally published on the Facebook Page on that date:
  - `story-2026-07-30-springfield-code-enforcement.html`
  - `story-2026-08-04-springfield-media-credentials.html`
  - `story-2026-08-04-companion-emails.html`
  - `story-2026-08-05-springfield-update.html`
  - `story-2026-08-05-commentary.html`
  - `story-2026-11-22-case-dismissed.html`
  - `story-2026-11-23-shotspotter.html`
  - `story-2026-11-25-book-release.html`
  - `story-2026-12-01-chief-emails.html`
  - `story-2026-12-02-taylorville-foia.html`
- `about.html`: About and Editorial Standards: what the outlet is, how it works, verification against public records before publication, documents published with the reporting, comment and corrections standards, and the no money statement.
- `records.html`: the Records Library page: the practice of posting the underlying public records with the reporting, a link to the Facebook Page where the record images currently live, and a note that documents are being moved to this site.
- `corrections.html`: the Corrections Policy: how to request a factual correction by email, and what the outlet does with a request. Linked in the footer of every page and from About.
- `contact.html`: contact by email only, atlasgatepublishing@gmail.com, with the no phone and private individuals notes.
- `assets/style.css`: the single stylesheet for the whole site.
- `assets/logo.jpg`: the outlet's real logo, pulled from the Facebook Page's own profile picture (1024 by 1024 JPEG: navy globe over an open book, columns, gold sunburst, ATLAS GATE banner, PUBLISHING in gold, tagline SEEKING TRUTH. EXPOSING SECRETS.). It sits in the masthead of every page, above the typographic nameplate.
- `assets/records/`: the record files linked from the article pages (agency letters, response letters, email exports, production documents, and record images), 68 files after the exhaustive records pass described below.
- `story-2026-12-02-letter-to-the-president.html`: the open letter page, added December 2, 2026 (see below). The site is now 17 pages.
- `source-texts/`: the verbatim original post texts for the November 22, November 23, and December 1 stories, pulled from the Page and verified on December 2, 2026. These are the source of truth for those pages' "original post" sections. The folder does not need to be uploaded for the site to work, but keeping it with the site files preserves the sourcing.

## The expanded website editions (December 2 to 3, 2026)

All ten article pages were upgraded in place to expanded website editions. Each article page now has, in order: the headline and byline with the story's true original publication date; an "Expanded website edition" note stating plainly that the page was prepared for this website from the outlet's records and that the expanded text is new; the expanded text itself, written for the site from held documents; a clearly marked section, "The original post, as published," carrying the original Facebook post verbatim and intact; a section, "The records behind this story," listing the specific documents the story rests on (name, date, issuer), with links to the files in `assets/records/` where a clean file is held; and the original line, "Originally published on the Atlas Gate Publishing Facebook Page on [date]."

The November 22, November 23, and December 1 pages now carry the full verbatim post texts from `source-texts/` (verified December 2, 2026), replacing the summary stand-ins from the first build. The other six text pages kept their original post text word for word (verified by diff against the pre-expansion build). The August 4 companion page is the one exception by design: a check of the Page found no separate text post for it, because that post published the FOIA officers' own emails as screenshots. The page says so plainly, carries no invented post text, and its records section lists the emails themselves.

Verification run after the expansion: original post sections match their sources exactly; zero em or en dashes in authored text (the only dashes on the site are inside the verbatim November 22 post, which keeps its own characters); zero broken internal links; no unpublished material anywhere (no Sangamon jail story, nothing McWard, no unpublished Taylorville material); no names of anyone behind the outlet.

## The open letter page (December 2, 2026)

`story-2026-12-02-letter-to-the-president.html` carries Atlas Gate Publishing's open letter to the President of the United States, dated December 2, 2026, verbatim and complete from the approved final text (`~/workspace/letter-to-the-president-2026-12-02-FINAL.txt`). It is presented as a letter, not an investigation: byline Atlas Gate Publishing, a one paragraph site introduction, the letter itself, and no records section and no Facebook line, because it was published on this website. It is linked as the newest item on the home page (story list and Latest rail) and in the Story Archive, whose introduction now notes the letter as the one item not first published on Facebook. Verified word for word against the final text.

## The exhaustive records pass (December 2, 2026)

Per the outlet's direction, the records sections were made exhaustive: everything the outlet holds that supports a published story was added, as files in `assets/records/` with honest captions (what it is, who issued it, its date), except items held back under the guardrails listed at the end of this section.

Added, by story:

- July 30, Springfield code enforcement: the FOIA 47382 completion notice, City Clerk's Office, July 30, 2026 (email export), the message that delivered the four response letters.
- August 4, Springfield report: FOIA request 47517 as sent on July 29, 2026, with the City Clerk's Office acknowledgment signed by FOIA Records Clerk Dustin P. Ray the same day (email export), and the Clerk's Office reply on the media credential, July 29, 2026 ("Received, thank you," email export). The two certification letters were already linked.
- August 4, companion post: the same credential reply, plus the outlet's August 4, 2026 email to FOIA Officer Dustin Ray quoting his earlier message (email export). Ray's original message is described and listed without its own file; it survives as quoted in that linked email.
- August 5, Springfield update: the final chance email itself, August 4, 2026 (email export), previously described only.
- November 22, Monroe dismissal: the complete Taylorville Police case file, Report 25T-7234, in the department's redacted release copy, all 21 pages as images, including the witness statements (pages 19 and 20) and the tow report (page 21). Page 10 is the redacted render in which the home address on the Property Control Report is covered; the outlet's November 27, 2026 redaction check verified the other 20 pages clean.
- November 23, ShotSpotter: the full Ground Truth outcome reports for July, August, September, October, and November 1 to 12, 2026 (five PDFs); the Gunfire Overview reports for 2024 to 2025 and 2025 to 2026 (PDFs); the ward by ward alert counts and the ward demographics table behind the post's figures (CSVs); the ward map with street detail; and the outlet's November 23, 2026 follow up letter to FOIA Officer Dustin Ray asking again for the renewal invoices (email export). The response letter, tracking sheets, Ground Truth page, and ward map were already linked.
- December 1, chief's emails: the Dispatch Call Log attached to the chief's November 25 email, pages 2 and 3 (page 3 in the redacted copy prepared from the department's release, home addresses covered). The eight email pages were already linked.
- December 2, Taylorville FOIA fight: the outlet's response to the December 2 designation letters (PDF), and the Page monetization dashboard screenshots filed with the Request for Review (PDF), showing no program activated and nothing earned. The four designation letters, the main response, and the exhibit were already linked.
- November 25, book release: the book itself, The $100 Question, public edition (PDF, 414 pages as counted in the file actually posted, the fixed edition served from the outlet's own repository), as released free on November 25, 2026. Its full text was scanned before posting: it carries Atlas Gate Publishing only and no personal names. The GitHub link to the code and app stays on the page alongside it. (Correction, December 2, 2026: an early pass reported the book was not held as a postable file. That was wrong; the search behind it had not finished. The released public edition was in the workspace all along and is now posted.) (Second correction, December 2, 2026: an earlier draft of these notes and of the page caption said 417 pages. The file recovered from the outlet's repository and posted measures 414 pages; the caption and these notes now match the posted file.)

Held back under the guardrails, and why:

- The combined case file PDF in the workspace (`25T-7234_FULL_CASE_FOLDER_Redacted.pdf`): despite its filename, its page 10 is NOT redacted. A complete home street address, city, and ZIP for Monroe are fully readable in it. It was not posted and must never be posted as it stands. The site uses the verified redacted page images instead. This mislabeled file is a hazard worth fixing in the workspace.
- Dispatch Call Log page 1: posted as a redacted copy (dispatch-log-page-1-redacted.png) on the outlet's December 2, 2026 direction. An unrelated person's name and a license plate number in the radio log were blacked out before posting; the December 1 page caption says so plainly.
- The ShotSpotter alert spreadsheet and the derived alerts by ward file: each carries a street address for every one of the 1,993 alerts. The counts are published; the address list is not. Listed by description on the November 23 page.
- The body camera and dash camera footage: the outlet's standing plan is to release the footage together with Monroe's own recording, as the December 1 post states. Not posted.
- The filed PAC Request for Review letter: signed with a personal name, so it stays listed by name and date without a file link, as before.
- Two Facebook comment screenshots found in the ShotSpotter folder: reader comments with private commenters' names, not records behind the story. Not posted.
- The outlet's internal audits, viewing notes, drafts, and the counsel package: work product and analysis, not records behind the published stories. Not posted.
- Nothing from unpublished work was added anywhere: no Sangamon jail material, nothing McWard, no unpublished Taylorville investigation material, no Harton material (two Harton thread exports surfaced during the records search and were excluded untouched).

Re-verification after this pass: all original post sections and the letter still match their sources exactly; zero broken links across all 17 pages; zero em or en dashes in authored text; the forbidden content scan (unpublished subjects and behind the outlet names) is clean across the pages and across every text readable record file; the held back files above are confirmed absent from `assets/records/`.

## Route 1: GitHub Pages (recommended, free)

The outlet already has a GitHub account, `atlasgatepublishing`, and GitHub Pages hosting is free.

1. Sign in to GitHub as `atlasgatepublishing`.
2. Create a new public repository named exactly `atlasgatepublishing.github.io`. That name is what makes the site address `https://atlasgatepublishing.github.io`.
3. Upload every file and folder from this folder to the repository root, keeping the structure exactly as it is: the HTML files at the root, and `assets/` holding the stylesheet, the logo, and the records folder. The web upload button works; so does git if it is set up.
4. Open the repository Settings, then Pages. The source should be set to deploy from the default branch, root folder. GitHub usually detects this automatically for a user site repository.
5. Wait a few minutes, then open `https://atlasgatepublishing.github.io`. The site is live.
6. To update later (a new story, the logo, a correction), edit or add the file in the repository and commit. The site rebuilds itself in a minute or two.

Custom domain later: a domain bought later can be pointed at this same site. Buy the domain, add a file named `CNAME` containing only the domain name to the repository root, set the DNS records at the registrar the way the GitHub Pages custom domain screen instructs (it shows the exact records), and turn on Enforce HTTPS in the Pages settings once the certificate issues. The site files do not change.

## Route 2: GoDaddy hosting with uploaded files

1. Buy a domain (see the privacy warning below before checking out).
2. Buy a hosting plan that accepts uploaded site files: a Web Hosting (cPanel) plan. Do not buy only the drag and drop Website Builder product; it cannot take these files.
3. In the hosting control panel, open the File Manager (or connect by FTP) and go to the web root folder, usually `public_html`.
4. Upload every file and folder from this folder into the web root, keeping the structure: HTML files at the root, `assets/` as a folder.
5. Open the domain in a browser. The site is live. Updates are made by uploading the changed files again.

## Later upgrades, not needed at launch

- Domain email: an address at a future custom domain can be set up later through the registrar or an email service. Until then, and by design, contact stays the Gmail address, atlasgatepublishing@gmail.com, which is what the site publishes.
- Custom domain on GitHub Pages: covered in Route 1 above.

## Domain privacy warning (only if a domain is bought later)

This warning applies only when a domain is purchased, on either route. Domain registrations create a public record. Before paying, make sure domain privacy protection is turned on for the registration (GoDaddy sells it as Domain Privacy, sometimes bundled as Full Domain Protection), so the registrant's personal name and home address are not published in the public WHOIS directory. Register using the outlet's email address, atlasgatepublishing@gmail.com, and outlet details only. If privacy protection is not on the order, add it before checkout, not after.

## Keeping the site honest after launch

- New stories: copy any existing story page as the starting point, keep the same furniture (kicker, headline, byline, expanded edition note where the story first ran elsewhere, the original post section when there is one, the records section, originally published line, and the GoatCounter include at the end of the body), and add the story to `stories.html`, `index.html`, and the Latest rail. Stories written for the site first need no edition note and no original post section; they still get a records section.
- The archive pages state their true Facebook publication dates. Do not backdate the website itself: the site's own launch date is whenever it goes live, and nothing on the site claims otherwise.
- Corrections: follow `corrections.html`. Fix the article, and note the correction on the article.

## Editorial cleanup pass, December 2, 2026

- December 2, 2026: an editorial cleanup pass ran at the outlet's direction. The authored text across all 17 pages was rewritten in a plainer, human voice, the expanded story texts were rewritten as full narratives told from the held records (with documented open questions at the end where the record genuinely has a gap), the "Expanded website edition" boilerplate notes were replaced with short per page notes, and every story page was put in the same order of parts. The verbatim "original post, as published" sections, the December 2, 2026 letter text, and all records lists and captions were left untouched and were verified byte identical against a pre cleanup snapshot of the folder.

## GoatCounter (2026-12-02)
Account registered 2026-12-02 under atlasgatepublishing@gmail.com. Site code: atlasgatepublishing. Dashboard: https://atlasgatepublishing.goatcounter.com/ . Counting endpoint: https://atlasgatepublishing.goatcounter.com/count , live in all 17 pages; the PLACEHOLDER is gone. The setting "Allow adding visitor counts on your website" is ON. Every page footer carries a public total visits counter (path TOTAL). GoatCounter caches public counts for up to four hours, so the displayed number steps up in batches rather than ticking live. A verification email from GoatCounter sits in the atlasgatepublishing@gmail.com inbox; the account and counter work without it.
