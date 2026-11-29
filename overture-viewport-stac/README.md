# Overture viewport query prototype

Serve this directory with any static HTTP host. For a local test, open a terminal here and run:

```sh
python -m http.server 8766 --bind 127.0.0.1
```

Open http://127.0.0.1:8766/ and click **Analyze Coverage**. The starting viewport is the Pittsburgh test area. The release field pins the data version for repeatable runs.

On click, the browser worker reads the public Overture STAC index and selects only transportation files whose bounds overlap the viewport. The worker then performs Parquet range reads, skips row groups when their bounding-box statistics rule them out, and checks the candidate road geometries against the viewport. There is no application backend. The results show elapsed time, bytes read from Parquet files, row groups read or skipped, and matching road count. Elapsed time includes worker startup and index loading. Index payload bytes and road-file range bytes are reported separately.

The prototype stops after 25 seconds, 8 MiB of index data, or 32 MiB of requested road-file ranges. Browser access requires CORS for the public STAC index, road file sizes, and range reads, plus access to the pinned Parquet reader modules on jsDelivr. This measures road loading only. Widget integration, imagery matching, and overlay rendering are outside this prototype.
