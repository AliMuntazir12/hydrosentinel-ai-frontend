---
title: HydroSentinel AI
emoji: ⚙️
colorFrom: blue
colorTo: green
sdk: static
app_file: index.html
license: mit
pinned: false
---

# HydroSentinel AI — hydraulic diagnostics laboratory

An original Three.js interface for comparing three independent IEEE research-inspired machine-learning implementations on the UCI Condition Monitoring of Hydraulic Systems dataset.

## Live services

- [Trained models](https://huggingface.co/AliMuntazir/hydrosentinel-ai-models)
- [Public Hugging Face Gradio API](https://huggingface.co/spaces/muhammadayaan/hydrosentinel-ai-api)
- [API base URL](https://muhammadayaan-hydrosentinel-ai-api.hf.space)

The static frontend uses the anonymous Gradio call/SSE interface to request real model predictions, measured cycle data, evaluation metadata, and local sensitivity. No access token, estimator weights or hard-coded predictions are stored in the frontend. The six CPU endpoints were verified by the deployment notebook. The optional GPU batch test is independently available through the backend console, not required for normal frontend inference.

## Run locally

Extract the archive. In the directory containing index.html, run:

```bash
python -m http.server 8000
```

Then open http://localhost:8000. Internet access is required for the live API. Three.js r180 and its drag-to-rotate camera-control add-on are included locally (MIT license, see vendor/THREE-LICENSE.txt). WebGL is required for the 3D inspection view; the rest of the interface can operate without WebGL.

## Publish on GitHub Pages

Create an empty public GitHub repository, e.g. hydrosentinel-ai-frontend. Upload all files in this directory, preserving the vendor/ folder. In Settings → Pages, select Deploy from a branch, main, root. Use the generated Pages URL as the live frontend URL. Do not upload a ZIP in place of the extracted files.

## Publish on Hugging Face Static Spaces

Create a public Static Space (not Docker or Gradio) and upload the same extracted files, preserving vendor/. The README metadata selects index.html. Hosting the static website does not require dedicated runtime compute. The live model inference remains on the verified Gradio backend.

## How to operate

1. Wait for Live API connected; the first held-out cycle loads automatically.
2. Rotate/zoom the illustrative equipment skid or select a component below the 3D view.
3. Choose any measured test cycle, optionally edit the 17 sensor means, and select Run live diagnosis.
4. Compare Auto-NAHL and AdaBoost calibrated fault estimates against HELM's separately scaled anomaly ratio, including disagreement and supervised severity estimates.
5. Replay the measured or synthetically offset 60-second sensor traces. Request local sensitivity for the selected component.
6. Use Model evaluation for recorded common-holdout metrics, ROC curves and confusion matrices; Research methods for the model comparison and citations; Dataset & scope for sensor units and limitations.

## Scientific boundaries

The 3D equipment is original illustrative geometry, not a dimensionally verified CAD model, and does not simulate hydraulic physics. Custom mean offsets are applied to observed cycles and are not physically validated. Original held-out labels do not apply to artificial inputs. HELM's ratio is not a probability. Recorded benchmark metrics and inference timings do not guarantee generalization. All three implementations are independent research-inspired adaptations. This academic prototype must not control safety-critical equipment.

Dataset attribution: Helwig, N., Pignanelli, E., & Schütze, A. (2015). Condition monitoring of hydraulic systems. UCI Machine Learning Repository. https://doi.org/10.24432/C5CW21 — CC BY 4.0.

Project: Ali Muntazir and Muhammad Ayaan Ahsan, SZABIST, Machine Learning.

## Integration verification

The frontend was exercised in Chromium against the public live Gradio API: service health, 525-cycle catalog, metadata, measured cycle 231, a PS1 mean override from 156.14344787597656 to 161.7705466949463 bar, all three model predictions, and sensor sensitivity. Desktop and 412-pixel mobile layouts were checked, with no horizontal page overflow. These checks are not a claim of permanent API uptime or full browser/device compatibility.
