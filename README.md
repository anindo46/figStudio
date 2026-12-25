# FigureForge — Research Visualization Studio

**Release:** v0.4 · upload and workflow repair

FigureForge is a static, browser-based research visualization tool. It runs on GitHub Pages and does not require a backend, account, paid API, Node.js build, or npm install.

## Important: upload every project file

The page needs all three core files together. If `app.js` is missing, the interface may appear but upload, paste, chart selection, saving, and export controls will not work.

The filenames must be exactly:

```text
index.html
styles.css
app.js
```

Do not rename `index.html` to a dated or numbered filename. GitHub Pages looks for `index.html` at the published root.

## Features

- Import CSV, TSV, TXT, XLSX, XLS, JSON, and GeoJSON.
- Drag-and-drop upload, file picker, and paste-table input.
- For `.txt` files: delimited tables are parsed as tables; undelimited prose is converted into a simple word-frequency table.
- GeoJSON Point features are converted into longitude and latitude columns.
- XLSX/XLS import reads the first worksheet.
- Automatic column profiling, missing-cell counts, duplicate-row counts, and data preview.
- Rule-based recommendations and a 32-recipe figure atlas.
- Figure controls for variable mapping, grouping, palette, titles, fonts, dimensions, legend, gridlines, and markers.
- SVG and high-resolution PNG export through Plotly; PDF through the browser's Print → Save as PDF workflow.
- Cleaned CSV export and FigureForge project JSON save/reopen.
- Responsive desktop and mobile interface.

## Run locally

1. Keep `index.html`, `styles.css`, and `app.js` in the same folder.
2. Open `index.html` in a modern browser, or use VS Code Live Server.
3. Select **Load sample data** to verify that the app is running before importing your own file.

No build step is required.

## Deploy on GitHub Pages

1. Extract the ZIP file on your computer.
2. Open the extracted `figureforge` folder.
3. Upload the **contents** of that folder—not the outer folder itself—to the repository root.
4. Confirm that `index.html`, `styles.css`, and `app.js` are visible at the repository root.
5. Open **Settings → Pages**.
6. Under **Build and deployment**, select **Deploy from a branch**.
7. Select branch `main` and folder `/ (root)`, then save.
8. Open the published URL shown by GitHub Pages.

For a project site, the URL usually has this form:

```text
https://YOUR-USERNAME.github.io/REPOSITORY-NAME/
```

## File structure

```text
figureforge/
├── index.html
├── styles.css
├── app.js
├── README.md
├── TESTING.md
├── .nojekyll
└── examples/
    └── sample-coastal-environment.csv
```

## Troubleshooting

### The page appears, but upload and buttons do nothing

Check that `app.js` exists beside `index.html` at the repository root. The page now displays an explicit error if this core file fails to load.

### The design is missing or looks unstyled

Check that the stylesheet is named exactly `styles.css` and is in the same folder as `index.html`.

### Excel files do not load

The SheetJS browser library must load from its public CDN. Check the internet connection, browser console, and any network/ad-blocking extensions. CSV and TSV do not require SheetJS.

### Data loads, but charts do not appear

Plotly.js must load from its public CDN. Data parsing and profiling can still work when Plotly is unavailable, but chart rendering and image export require Plotly.

### GitHub shows a 404 or directory listing

Make sure the file is named `index.html`, not `index(1).html`, `index-2026.html`, or another variation. Also make sure it is at the published root, not nested inside an additional folder.

## Libraries

- Plotly.js — interactive research charts and image export: <https://plotly.com/javascript/>
- SheetJS Community Edition — browser-side Excel reading: <https://docs.sheetjs.com/docs/getting-started/installation/standalone/>

These libraries are loaded from their public CDNs. An internet connection is required for chart rendering and spreadsheet import. The dataset itself is processed locally in the browser and is not sent to a FigureForge application server.

## Scientific limitations

Figure recommendations are rule-based suggestions, not statistical validation. Researchers must check the research question, variable definitions, units, sampling design, independence, aggregation choices, missingness, transformations, outliers, and figure-specific assumptions. A visually polished chart is not automatically scientifically valid or journal-ready.

This release does not parse PDF/DOCX files, scanned tables, handwriting, or arbitrary images. It does not perform full PCA, SHAP, spatial interpolation, geostatistics, machine-learning model fitting, or inferential statistical testing. Coordinate maps plot points only; they do not create interpolated surfaces.
