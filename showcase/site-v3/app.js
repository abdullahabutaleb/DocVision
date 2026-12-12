"use strict";

const evidence = window.docvisionEvidence;
const byId = (id) => document.getElementById(id);
const percent = (value) => (Number(value) * 100).toFixed(2) + "%";
const integer = (value) => Number(value).toLocaleString("en-US");

function tag(name, text, className) {
  const node = document.createElement(name);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function svgTag(name, attributes, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

function drawBars(container, entries, format, maximum) {
  const bars = entries.map(({ label, value, highlighted, warning, status }) => {
    const row = tag("div", undefined, "bar-row" + (highlighted ? " bar-primary" : "") + (warning ? " bar-warning" : ""));
    row.setAttribute("role", "listitem");
    const track = tag("span", undefined, "bar-track");
    track.setAttribute("aria-hidden", "true");
    const fill = tag("span");
    fill.style.width = (maximum ? (value / maximum) * 100 : 0) + "%";
    track.append(fill);
    const labelNode = tag("span", label, "bar-label");
    if (status) labelNode.append(tag("span", status, "bar-status"));
    row.append(labelNode, track, tag("span", format(value), "bar-number"));
    return row;
  });
  container.replaceChildren(...bars);
}

function initOverview() {
  const buttons = document.querySelectorAll("[data-cover-layer]");
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const showPrediction = button.dataset.coverLayer === "prediction";
      document.querySelector(".folio-frame").dataset.view = showPrediction ? "prediction" : "original";
      byId("cover-caption").textContent = showPrediction ?
        "Fictional document · 13 detections in the archived Colab run" :
        "Fictional document · Original input to the archived Colab run";
      document.querySelector(".folio-tag").textContent = showPrediction ? "Archived E05 prediction" : "Original demo page";
      for (const option of buttons) option.setAttribute("aria-pressed", option === button);
    });
  }
  for (const value of document.querySelectorAll("[data-stat]")) {
    value.textContent = percent(evidence.test[value.dataset.stat]);
  }
  for (const value of document.querySelectorAll("[data-count]")) {
    value.textContent = integer(evidence.coverage["Test-200"][value.dataset.count]);
  }
  for (const value of document.querySelectorAll("[data-experiment-score]")) {
    const run = evidence.experiments.find((experiment) => experiment.Experiment === value.dataset.experimentScore);
    value.textContent = percent(run.mAP50);
  }
}

function initDataset() {
  const split = byId("split-select");
  const unit = byId("coverage-unit");
  const update = () => {
    const data = evidence.coverage[split.value];
    byId("coverage-summary").textContent =
      integer(data.pages) + " pages · " + integer(data.documents) + " documents · " + integer(data.boxes) + " boxes";
    const bars = data.classes.map((entry) => ({ label: entry.name, value: entry[unit.value] }));
    drawBars(byId("coverage-bars"), bars, integer, Math.max(...bars.map((bar) => bar.value)));
  };
  split.addEventListener("change", update);
  unit.addEventListener("change", update);
  update();
}

function initPreparation() {
  const range = byId("compare-range");
  range.addEventListener("input", () => {
    byId("compare-image").style.setProperty("--reveal", (100 - Number(range.value)) + "%");
  });
  const buttons = document.querySelectorAll("[data-box-format]");
  function setFormat(format) {
    const isCoco = format === "coco";
    const recorded = evidence.preprocessing[format];
    const coordinates = recorded.slice(1).map((value) => value.toFixed(isCoco ? 1 : 6));
    byId("format-description").textContent = isCoco ?
      "Pixels: class, top-left x, top-left y, width, height." :
      "Normalized: class, center x, center y, width, height.";
    byId("format-value").textContent = [recorded[0], ...coordinates].join("  ");
    byId("coordinate-anchor").textContent = isCoco ? "top-left anchor" : "box center";
    byId("coordinate-point").setAttribute("cx", isCoco ? 72 : 109);
    byId("coordinate-point").setAttribute("cy", isCoco ? 30 : 40.5);
    for (const button of buttons) button.setAttribute("aria-pressed", button.dataset.boxFormat === format);
  }
  for (const button of buttons) button.addEventListener("click", () => setFormat(button.dataset.boxFormat));
  setFormat("coco");
}

function initCurves() {
  const model = byId("curve-run");
  const metric = byId("curve-metric");
  const epoch = byId("epoch-range");
  const chart = byId("training-chart");
  function draw() {
    const rows = evidence.training[model.value];
    const metricKey = metric.value;
    const series = metricKey.startsWith("metrics/") ?
      [{ title: "Validation", key: metricKey, dash: "chart-validation" }] :
      [{ title: "Train", key: "train/" + metricKey, dash: "" },
        { title: "Validation", key: "val/" + metricKey, dash: "chart-validation" }];
    const index = Number(epoch.value) - 1;
    const maximum = Math.max(...rows.flatMap((row) => series.map((line) => row[line.key]))) * 1.05;
    const x = (i) => 47 + i * (585 / (rows.length - 1));
    const y = (value) => 188 - (value / maximum) * 156;
    const nodes = [];
    for (let step = 0; step <= 4; step += 1) {
      const value = step * maximum / 4;
      const yPos = y(value);
      nodes.push(svgTag("line", { x1: 47, y1: yPos, x2: 632, y2: yPos, class: "chart-grid" }));
      nodes.push(svgTag("text", { x: 41, y: yPos + 4, "text-anchor": "end", class: "chart-label" }, value.toFixed(2)));
    }
    nodes.push(svgTag("text", { x: 47, y: 211, class: "chart-label" }, "Epoch 1"));
    nodes.push(svgTag("text", { x: 632, y: 211, "text-anchor": "end", class: "chart-label" }, "Epoch " + rows.length));
    nodes.push(svgTag("line", { x1: x(index), y1: 31, x2: x(index), y2: 188, class: "chart-cursor" }));
    const values = [];
    for (const [i, line] of series.entries()) {
      nodes.push(svgTag("polyline", {
        points: rows.map((row, rowIndex) => x(rowIndex) + "," + y(row[line.key])).join(" "),
        class: "chart-line " + line.dash,
      }));
      nodes.push(svgTag("circle", { cx: x(index), cy: y(rows[index][line.key]), r: 4, class: "chart-point " + line.dash }));
      const legendX = 47 + i * 115;
      nodes.push(svgTag("line", { x1: legendX, y1: 12, x2: legendX + 16, y2: 12, class: "chart-line " + line.dash }));
      nodes.push(svgTag("text", { x: legendX + 21, y: 16, class: "chart-label" }, line.title));
      values.push(line.title + " " + rows[index][line.key].toFixed(4));
    }
    chart.replaceChildren(...nodes);
    chart.setAttribute("aria-label", model.value + " archived " + metric.selectedOptions[0].textContent + " by epoch");
    byId("epoch-value").textContent = "Epoch " + (index + 1) + " · " + values.join(" · ");
    byId("curve-meta").textContent = model.value === "E05" ?
      "50 epochs · Train-1000 · 960 px" : "25 epochs · Train-280 · 640 px";
  }
  model.addEventListener("change", () => {
    epoch.max = evidence.training[model.value].length;
    epoch.value = epoch.max;
    draw();
  });
  metric.addEventListener("change", draw);
  epoch.addEventListener("input", draw);
  draw();
}

function initExperiments() {
  const key = byId("experiment-metric");
  const runs = evidence.experiments;
  const update = () => {
    drawBars(byId("experiment-bars"), runs.map((run) => ({
      label: run.Experiment === "E05" ? "E05 · Selected" : run.Experiment + " · " + (run.model === run.Experiment ? run.Detector : run.model),
      value: Number(run[key.value]), highlighted: run.Experiment === "E05",
      warning: run.Experiment === "E07", status: run.Experiment === "E05" ? "CHOSEN" : run.Experiment === "E07" ? "GATE MISSED" : "",
    })), percent, 1);
  };
  key.addEventListener("change", update);
  update();
  drawBars(byId("slide-experiment-bars"), runs.map((run) => ({
    label: run.Experiment, value: Number(run.mAP50), highlighted: run.Experiment === "E05",
    warning: run.Experiment === "E07", status: run.Experiment === "E05" ? "CHOSEN" : run.Experiment === "E07" ? "GATE MISSED" : "",
  })), percent, 1);
  byId("precision-drop").textContent = Math.abs(evidence.e07Precision.delta * 100).toFixed(4);
  byId("precision-limit").textContent = Math.abs(evidence.e07Precision.minimum * 100).toFixed(2);
  byId("slide-precision-drop").textContent = Math.abs(evidence.e07Precision.delta * 100).toFixed(2);
  byId("slide-precision-limit").textContent = Math.abs(evidence.e07Precision.minimum * 100).toFixed(2);
  const weakest = evidence.perClass.reduce((lowest, row) => Number(row.AP50) < Number(lowest.AP50) ? row : lowest);
  drawBars(byId("slide-class-bars"), [...evidence.perClass].sort((a, b) => Number(b.AP50) - Number(a.AP50)).map((row) => ({
    label: row.Class, value: Number(row.AP50), warning: row.Class === weakest.Class,
  })), percent, 1);
  byId("slide-weakest-class").textContent = "Weakest class: " + weakest.Class + " (" + integer(weakest.objects) + " objects)";
  const headers = ["Run", "Model", "Train pages", "Epochs", "Train px", "Mosaic", "Precision",
    "Recall", "mAP@0.5", "mAP@0.5:0.95", "Fixed micro", "Fixed macro", "Decision"];
  const table = byId("experiment-table");
  const header = table.createTHead().insertRow();
  for (const title of headers) {
    const cell = tag("th", title);
    cell.scope = "col";
    header.append(cell);
  }
  const tbody = table.createTBody();
  for (const run of runs) {
    const row = tbody.insertRow();
    row.classList.toggle("highlight", run.Experiment === "E05");
    const values = [run.Experiment, run.Detector, integer(run.training_pages), run.epochs, run.training_imgsz,
      run.Mosaic, ...["Precision", "Recall", "mAP50", "mAP50-95", "Micro Recall@0.25", "Macro Recall@0.25"]
        .map((field) => percent(run[field])), run.Decision];
    for (const value of values) row.insertCell().textContent = value;
  }
}

function initEvaluation() {
  const metrics = [
    ["AP50", "mAP@0.5"], ["AP95", "mAP@0.5:0.95"], ["P", "Precision"],
    ["R", "Recall"], ["Micro", "Micro Recall at 0.25"], ["Macro", "Macro Recall at 0.25"],
  ];
  for (const [key, title] of metrics) {
    const card = tag("div", undefined, "evaluation-score");
    const [lower, upper] = evidence.intervals["E05_" + key];
    card.append(tag("strong", percent(evidence.test[key])), tag("span", title),
      tag("small", "95% CI " + percent(lower) + " to " + percent(upper)));
    byId("test-scores").append(card);
  }
  const key = byId("class-metric");
  const update = () => drawBars(byId("class-bars"), evidence.perClass.map((row) => ({
    label: row.Class + " · " + integer(row.objects), value: Number(row[key.value]),
    warning: row.Class === "Footnote",
  })), percent, 1);
  key.addEventListener("change", update);
  update();
}

function initGallery() {
  const totals = evidence.test;
  byId("error-totals").textContent = "At confidence ≥ 0.25 and same-class IoU ≥ 0.50: " +
    integer(totals.fixed_TP) + " true positives, " + integer(totals.fixed_FP) +
    " false positives, and " + integer(totals.fixed_FN) + " false negatives.";
  const pageControl = byId("gallery-page");
  const classControl = byId("gallery-class");
  const truth = byId("show-truth");
  const predictions = byId("show-predictions");
  const caseControl = byId("gallery-case");
  const boxControl = byId("gallery-box");
  const image = byId("gallery-image");
  const overlay = byId("gallery-overlay");
  const kinds = {
    correct: "Correct detection",
    classification: "Class confusion",
    localization: "Localization error",
    duplicate: "Duplicate detection",
    low_confidence: "Low-confidence miss",
  };
  evidence.gallery.forEach((page, index) => pageControl.add(new Option(page.title, index)));
  evidence.classes.forEach((name, index) => classControl.add(new Option(name, index)));
  evidence.cases.forEach((record, index) => caseControl.add(new Option(kinds[record.kind], index)));

  function draw(preferred = "") {
    const page = evidence.gallery[Number(pageControl.value)];
    const example = caseControl.value === "" ? null : evidence.cases[Number(caseControl.value)];
    const matchesClass = (box) => classControl.value === "all" || box.classId === Number(classControl.value);
    if (!image.getAttribute("src").endsWith(page.image)) image.src = "assets/" + page.image;
    image.alt = page.title + ", held-out test document";

    const boxes = [];
    if (truth.checked) {
      page.truth.forEach((box, index) => {
        if (matchesClass(box)) boxes.push({ ...box, key: "t" + index, isPrediction: false });
      });
    }
    if (predictions.checked) {
      for (const box of page.predictions) {
        if (matchesClass(box) && (box.confidence >= .25 || example?.predIndex === box.index)) {
          boxes.push({ ...box, key: "p" + box.index, isPrediction: true });
        }
      }
    }
    const active = boxes.find((box) => box.key === preferred);
    const choice = (box) => (box.isPrediction ? "Prediction" : "Ground truth") + " · " + evidence.classes[box.classId];
    boxControl.replaceChildren(new Option(boxes.length ? "Select a visible box" : "No boxes visible", ""));
    for (const box of boxes) boxControl.add(new Option(choice(box) + " · Box " + (Number(box.key.slice(1)) + 1), box.key));
    boxControl.value = active?.key || "";
    boxControl.disabled = boxes.length === 0;
    const rectangles = boxes.map((box) => {
      const [x, y, w, h] = box.xywh.map((number) => number * 1000);
      const focused = active === box || (example && box.key === "t" + example.truthIndex);
      const type = box.isPrediction ? "box-prediction" : "box-truth";
      const rect = svgTag("rect", {
        x: x - w / 2, y: y - h / 2, width: w, height: h, class: type + (focused ? " box-active" : ""),
        "data-box": box.key,
      });
      rect.append(svgTag("title", {}, choice(box)));
      return rect;
    });
    overlay.replaceChildren(...rectangles);
    let description = boxes.length + " visible boxes. Select a box to see its class and confidence.";
    if (active) {
      description = choice(active) + " · Class ID " + active.classId;
      if (active.isPrediction) description += " · Confidence " + percent(active.confidence);
    }
    if (example) {
      const details = kinds[example.kind] + " · " + example.predicted + " predicted / " + example.actual + " annotated" +
        " · IoU " + example.iou.toFixed(3);
      description = details + (active ? ". " + description : ".");
    }
    byId("gallery-info").textContent = description;
  }

  caseControl.addEventListener("change", () => {
    if (caseControl.value === "") {
      draw();
      return;
    }
    const example = evidence.cases[Number(caseControl.value)];
    pageControl.value = evidence.gallery.findIndex((page) => page.id === example.pageId);
    classControl.value = "all";
    truth.checked = true;
    predictions.checked = true;
    draw("p" + example.predIndex);
  });
  for (const control of [pageControl, classControl, truth, predictions]) {
    control.addEventListener("change", () => {
      const preferred = boxControl.value;
      caseControl.value = "";
      draw(control === pageControl ? "" : preferred);
    });
  }
  boxControl.addEventListener("change", () => draw(boxControl.value));
  overlay.addEventListener("click", (event) => {
    if (event.target.dataset.box) draw(event.target.dataset.box);
  });
  draw();
}

function initMatrix() {
  const table = byId("matrix");
  const { labels, values } = evidence.matrix;
  const header = table.createTHead().insertRow();
  header.append(tag("th", "Predicted / Actual"));
  for (const label of labels) {
    const heading = tag("th", label);
    heading.scope = "col";
    header.append(heading);
  }
  const tbody = table.createTBody();
  const grid = [];
  let selected = null;
  function select(r, c, focus) {
    if (selected) {
      selected.tabIndex = -1;
      selected.classList.remove("matrix-selected");
      selected.setAttribute("aria-pressed", "false");
    }
    selected = grid[r][c];
    selected.tabIndex = 0;
    selected.classList.add("matrix-selected");
    selected.setAttribute("aria-pressed", "true");
    if (focus) selected.focus({ preventScroll: true });
    if (focus) selected.scrollIntoView({ block: "nearest", inline: "nearest" });
    byId("matrix-inspection").textContent =
      integer(values[r][c]) + " · Predicted " + labels[r] + " / Actual " + labels[c];
  }
  for (const [r, label] of labels.entries()) {
    const row = tbody.insertRow();
    const heading = tag("th", label);
    heading.scope = "row";
    row.append(heading);
    grid[r] = [];
    for (const [c, actual] of labels.entries()) {
      const count = values[r][c];
      const tint = count >= 120 ? "matrix-high" : count >= 20 ? "matrix-mid" : count > 0 ? "matrix-low" : "";
      const button = tag("button", integer(count), tint);
      button.type = "button";
      button.tabIndex = -1;
      button.setAttribute("aria-label", "Predicted " + label + ", actual " + actual + ", " + count);
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => select(r, c, false));
      button.addEventListener("keydown", (event) => {
        const offsets = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
        if (!Object.hasOwn(offsets, event.key)) return;
        event.preventDefault();
        const [dr, dc] = offsets[event.key];
        const clamp = (i) => Math.max(0, Math.min(labels.length - 1, i));
        select(clamp(r + dr), clamp(c + dc), true);
      });
      row.insertCell().append(button);
      grid[r][c] = button;
    }
  }
  select(0, 0, false);
}

initOverview();
initDataset();
initPreparation();
initCurves();
initExperiments();
initEvaluation();
initGallery();
initMatrix();

if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("entered");
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll(".section").forEach((section) => observer.observe(section));
}
