# Third-party notices

Techies Help's own code and wording are covered by `LICENSE`. This file lists third-party data and code we
include, with their licences. (Vendor icon packs are covered by their vendors' terms; see `README.md`.)

## endoflife.date

The IT Calendar studio's product lifecycle dates (`src/itcal/data/endoflife.json`) are imported from the
endoflife.date project's product files (https://github.com/endoflife-date/endoflife.date). Only dates and product
names are used; no text. Corrections we find are sent upstream.

```
The MIT License (MIT)

Copyright 2020 endoflife.date contributors

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
documentation files (the "Software"), to deal in the Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of
the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR
OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## DuckDB-Wasm

Cloud Cost Explorer's SQL engine is DuckDB compiled to WebAssembly (`@duckdb/duckdb-wasm`, https://github.com/duckdb/duckdb-wasm). The engine files are served from our own site (`/engines/duckdb/<version>/`) and run in the reader's browser. Licence: MIT, as declared in the package. DuckDB itself is MIT-licensed by the DuckDB Foundation (https://github.com/duckdb/duckdb/blob/main/LICENSE).

## PDF.js (pdfjs-dist)

Document Studio renders PDF pages and reads their text in the browser with Mozilla's PDF.js (`pdfjs-dist`,
https://github.com/mozilla/pdf.js). Licence: Apache 2.0. The worker and the data files it loads are copied by
`scripts/pdfjs-assets.mjs` and served from our own site (`/engines/pdfjs/<version>/`), each folder with its own
licence file:

- Adobe CMap resources (`cmaps/`): BSD 3-clause, Copyright 1990-2009 Adobe Systems Incorporated.
- Foxit standard fonts from PDFium (`standard_fonts/Foxit*`): BSD 3-clause, Copyright 2014 PDFium Authors.
- OpenJPEG decoder (`wasm/openjpeg.wasm`): BSD 2-clause.
- JBIG2 decoder (`wasm/jbig2.wasm`): BSD 3-clause (PDFium Authors) and Apache 2.0 (Mozilla Foundation).
- qcms colour management (`wasm/qcms_bg.wasm`): MIT, Copyright Mozilla Corporation and Marti Maria.

Not copied: the Liberation fonts (GPL 2 with a font exception), the QuickJS engine (only used to run JavaScript
inside PDFs, which Document Studio never does) and the CC0 colour profile.

## hyparquet and hyparquet-compressors

Cloud Cost Explorer reads Parquet bill files in the browser with hyparquet and hyparquet-compressors (https://github.com/hyparam/hyparquet). Licence: MIT.

## Atkinson Hyperlegible Next and Atkinson Hyperlegible Mono (fonts)

The site's typefaces, designed for the Braille Institute of America. We serve the Google Fonts distribution
(https://github.com/googlefonts/atkinson-hyperlegible-next and https://github.com/googlefonts/atkinson-hyperlegible-next-mono),
as packaged by Fontsource 5.3.1: the Latin subset of each variable font, unmodified, from our own site
(`src/fonts/`). Copyright 2020-2024 The Atkinson Hyperlegible Next Project Authors and The Atkinson Hyperlegible
Mono Project Authors. Licence: SIL Open Font License 1.1, with the Reserved Font Names "Atkinson" and
"Hyperlegible"; the full text is in `src/fonts/OFL.txt` and at https://openfontlicense.org.

## Homemade Apple, Satisfy and Calligraffitti (fonts)

Document Studio offers these handwriting fonts for a typed signature. We serve the Latin subset of each, unmodified,
from our own site (`src/fonts/signature/`), as packaged by Fontsource 5.3.1 (`@fontsource/homemade-apple`,
`@fontsource/satisfy`, `@fontsource/calligraffitti`). Licence: Apache 2.0, as declared in each package; the full text
is in `src/fonts/signature/LICENSE.txt`.
