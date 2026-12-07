# Third-party files used by the Hanukkah Magic Mirror

These run in the visitor's browser and are served from techrabbi.org instead of other sites.

| File | What it is | Source | License |
| --- | --- | --- | --- |
| `mediapipe/vision_bundle.mjs`, `mediapipe/wasm/vision_wasm_internal.*` | Google MediaPipe Tasks Vision 0.10.14 | npm package `@mediapipe/tasks-vision@0.10.14` (via cdn.jsdelivr.net) | Apache License 2.0, see `mediapipe/LICENSE` |
| `models/pose_landmarker_lite.task` | Body landmark model, used for the hats | storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/ | See Google's MediaPipe model card for the Pose Landmarker |
| `models/selfie_segmenter_landscape.tflite` | Person segmentation model, used without a green screen | storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/latest/ | See Google's MediaPipe model card for the Selfie Segmenter |

Downloaded 2026-12-06.
