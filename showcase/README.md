# DocVision website

`site-v4/` is the only site deployed by the GitHub Pages workflow. Serve it locally with `python3 -m http.server 8770 --directory showcase/site-v4` and open http://127.0.0.1:8770/.

Home, Research and Live Studio use the saved Phase 3 evidence. Studio connects to the configured E05 API and falls back to labeled precomputed predictions for the six original demos when offline. The older `site-v3/` source is retained for history and is not part of the Pages deployment.
