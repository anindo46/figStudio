# FigureForge — Research Visualization Studio

**Interface release: v0.3 · Premium responsive redesign**

The v0.3 interface uses a dark navy workspace rail, a clean light analysis canvas, indigo/teal accents, responsive navigation, refined data cards, and a clearer upload-to-export hierarchy. It preserves the existing browser-only analysis workflow and keeps the same JavaScript control IDs.

FigureForge is a free, static, browser-based tool for exploring structured research data and preparing editable research figures. It is designed for GitHub Pages. It has no backend, account requirement, subscription, or paid API.

## What is included

### Interface and usability
- Responsive desktop, tablet, and mobile layouts.
- High-contrast navigation and visible keyboard focus states.
- Clear four-stage workflow: import, inspect, choose, refine/export.
- Local-processing and no-account messaging.
- Reduced-motion support and print-friendly chart layout.

### Import
- CSV, TSV, TXT, XLSX, XLS, JSON, and GeoJSON (Point features are converted into longitude/latitude columns).
- Paste delimited tables or plain text directly.
- Plain prose is converted into a transparent word-frequency table (simple token counting, not semantic text analysis).
- XLSX/XLS import reads the first worksheet.
- Maximum recommended file size: 20 MB.

### Data inspection
- Automatic numeric, categorical, date-like, and high-cardinality text classification.
- Row/column counts, missing cells, duplicate rows, unique values, and a preview.
- No destructive automatic deletion of duplicates or missing observations.

### Figure atlas (32 figure types)
- Distribution: histogram, box, violin, strip/dot, ECDF.
- Comparison: bar, horizontal bar, grouped bar, mean with SD error bars, waterfall, funnel.
- Temporal: line/time series, area, stacked area.
- Relationship: scatter, bubble, 2D histogram, density contour, correlation heatmap, scatter matrix.
- Multivariate: 3D scatter, parallel coordinates, radar.
- Composition/flow: pie, donut, treemap, sunburst, Sankey, stacked bar.
- Text/spatial/specialized: word frequency, coordinate map, candlestick.

Some figure types require specific columns or variable combinations. The interface reports missing requirements rather than silently fabricating a chart.

### Figure editing and export
- Variable mapping for X, Y, group/color, and Z/size.
- Journal-friendly color palettes, font options, axis titles, figure title, legend/grid controls, and export dimensions.
- SVG and high-resolution PNG export through Plotly.
- PDF via the browser's Print → Save as PDF workflow.
- Download a cleaned CSV or save/reopen a FigureForge project JSON.

## Scientific scope and limitations

FigureForge uses transparent, rule-based recommendations. It does **not** certify that a chart is scientifically appropriate, automatically choose inferential statistical tests, or guarantee journal acceptance. The researcher must check the research question, data structure, independence, sampling design, measurement units, transformations, outliers, missingness, and statistical assumptions.

The first release does not parse PDF/DOCX files, scanned tables, handwriting, arbitrary images, or unstructured documents other than plain-text word frequency. It does not perform full PCA, SHAP, spatial interpolation, geostatistics, machine-learning model fitting, or advanced statistical inference. Coordinate maps plot point locations only; they are not interpolated surfaces. Radar plots normalize column means and are exploratory, not a replacement for a model-based multivariate analysis.

All user data parsing, profiling, and figure construction run in the browser. Plotly.js and SheetJS are loaded from their public CDNs, so an internet connection is needed to load chart and spreadsheet functionality. The uploaded data itself is not sent to a FigureForge application server. For an offline installation, download and host the library files locally and update the script paths in `index.html`.

## Run locally

1. Download or clone the repository.
2. Open `index.html` in a modern browser. For best compatibility, use VS Code Live Server or another local static server.
3. Click **Try sample dataset** to explore the app, or upload your own data.

No `npm install`, build command, server, or API key is required.

## Deploy on GitHub Pages

1. Create a public or private GitHub repository, for example `figureforge`.
2. Upload the contents of this folder to the repository root. Do not upload the parent folder as an extra nested folder.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, select **Deploy from a branch**.
5. Choose branch `main` and folder `/ (root)`, then save.
6. Open the URL displayed by GitHub Pages. For a project site it is usually `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`.

## File structure

```text
figureforge/
├── index.html
├── styles.css
├── app.js
├── README.md
├── TESTING.md
└── examples/
    └── sample-coastal-environment.csv
```

## Libraries

- [Plotly.js](https://plotly.com/javascript/) — interactive figure rendering and image export.
- [SheetJS Community Edition](https://docs.sheetjs.com/) — browser-side XLSX/XLS reading.

Check the current library licenses and attribution requirements before redistribution or commercial use.
