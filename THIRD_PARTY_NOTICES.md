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

## hyparquet and hyparquet-compressors

Cloud Cost Explorer reads Parquet bill files in the browser with hyparquet and hyparquet-compressors (https://github.com/hyparam/hyparquet). Licence: MIT.
