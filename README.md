# Offgrid Signal Hunter

Offgrid Signal Hunter now starts from the real public coverage maps of Czech mobile operators instead of synthetic heatmaps. The runnable Vite prototype gets the user's GPS position, prepares links to authoritative operator maps, and exports a small source manifest for a future offline pack ingestion pipeline.

> Najdi nejbližší signál. Offline. Teď.

## Run it

```bash
npm install
npm run start
```

The dev server binds to `0.0.0.0:5173` with `--strictPort` so remote/web preview port forwarding can reach it at the preview URL. Keep this command running while using the preview.


## Cloud preview

Use the hosted/cloud task directly: do **not** click the client-side “Apply changes and continue locally” prompt unless you intentionally want to copy the patch to a local checkout. In the cloud workspace, run `npm run start` and open the web preview for port `5173`.

## Validate it

```bash
npm test
npm run build
```

## Implemented scope

- Real provider-first source registry for O2, T-Mobile, and Vodafone Czech coverage maps.
- Browser GPS acquisition using `navigator.geolocation`.
- Deep links to official operator coverage maps with the current coordinates attached where supported by the provider.
- Native `geo:` link for opening the user's current position in the device map app.
- JSON source manifest export to seed later offline ingestion/packaging jobs.
- No fake candidate scoring, no mock heatmap, and no invented signal predictions.

## Documentation

- [Product Requirements Document](docs/prd-offgrid-signal-hunter.md)
