# Vendored OCR libraries

These libraries serve one purpose: the packet builder's review step
reads PDFs and images on the reader's own device. They are served as
static files by this site only. They are loaded lazily, only when a
review reaches a PDF or image exhibit, never on page load. Nothing in
them is configured to reach any other server, and the packet module
sets the Tesseract cache method to 'none', so the engine writes
nothing to the device's storage either.

## Versions, exactly as installed

Installed from npm on December 10, 2026, and copied from the packages
without modification.

- pdf.js, package pdfjs-dist, version 6.5.438, license Apache-2.0
  (license text at pdfjs/LICENSE).
  Files: pdfjs/pdf.min.mjs (474,284 bytes),
  pdfjs/pdf.worker.min.mjs (1,271,915 bytes).
- Tesseract.js, package tesseract.js, version 7.0.0, license
  Apache-2.0 (license text at tesseract/LICENSE.md; the per file
  license notes that ship inside the builds are kept beside them).
  Files: tesseract/tesseract.min.js (62,961 bytes),
  tesseract/worker.min.js (111,307 bytes).
- Tesseract core, package tesseract.js-core, version 7.0.0, license
  Apache-2.0 (license text at tesseract/core/LICENSE). Only the LSTM
  core variants are vendored, because the packet module creates its
  worker with the LSTM engine only. Each variant ships as a loader
  script and a WebAssembly binary:
  tesseract-core-lstm.wasm.js (3,896,484 bytes) and
  tesseract-core-lstm.wasm (2,855,361 bytes);
  tesseract-core-simd-lstm.wasm.js (3,899,472 bytes) and
  tesseract-core-simd-lstm.wasm (2,857,601 bytes);
  tesseract-core-relaxedsimd-lstm.wasm.js (3,905,767 bytes) and
  tesseract-core-relaxedsimd-lstm.wasm (2,862,266 bytes).
  The worker picks the fastest variant the device supports; only the
  one it picks is ever downloaded.
- English language data, package @tesseract.js-data/eng, version
  1.0.0, data set 4.0.0_best_int (the integer LSTM model, the smaller
  and faster of the two English data sets the package carries),
  package license MIT as recorded in its package.json.
  File: tesseract/lang/eng.traineddata.gz (2,952,873 bytes).

## Weight

Total on disk in this folder: 25,186,403 bytes, about 24 MB. That is
repository weight, not what a reader downloads. A reader who reaches
the review with a PDF or image exhibit downloads, once, on that step
only: the Tesseract scripts (about 175 KB), one core variant (about
6.8 MB), and the English data (about 3 MB). pdf.js (about 1.75 MB)
downloads only when a PDF exhibit is actually present. A reader who
never opens the packet panel downloads none of it.
