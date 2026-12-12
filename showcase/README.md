# DocVision Research Folio

Open `site-v3/index.html` in a browser for the offline showcase. Select **Presentation** for the nine-scene mode, then use the arrow keys or the on-screen controls. The Resources section includes an offline copy of the official notebook. **Open in Colab** requires internet.

The site uses the frozen E05 results. The example image in the demo is a saved prediction. The Test-200 explorer reads archived predictions and ground-truth labels.

## Evidence

To regenerate the site data, run `python3 showcase/tools/export_evidence.py /path/to/docvision-e07-complete.zip` from the project checkout. The exporter uses the approved local data ZIPs, the saved notebook figures, and the specified training/evaluation archive. Python and Pillow are needed only for export.

`site-v3/` is the canonical site root. Source-derived DocLayNet pages are covered by the attribution and redistribution conditions in `THIRD_PARTY_NOTICES.md`. The older `site/` is local history.
