# AURORA AI Bubble — architecture and MVP status

## Boundaries

- **Safari Web Extension:** only component that can sit over a web page in Safari. It reads text tracks/visible caption nodes with the current-page permission granted by the user.
- **Aurora PWA:** static same-origin study notebook at `/ai-bubble/`; stores clips and cards under `aurora_ai_bubble_v1` in localStorage and supports SRT/VTT import/export.
- **Aurora JLPT/BJT library:** the builder adds the namespaced key to Aurora's backup registry and includes saved Bubble cards in its existing folder/category deck. Existing keys and cards remain intact.
- **Translation adapter:** MyMemory receives a single subtitle line only after explicit user consent. Translation is optional, off by default, capped per request/day, and is not presented as AI.
- **Future native audio bridge:** a Swift/iOS host plus ReplayKit Broadcast Upload extension may supply explicit user-started screen/audio samples to on-device Whisper. This is not part of the current executable MVP: it needs Xcode, a signed iOS host, device validation, and a separate DRM/permission review.

## Current MVP capabilities

| Capability | State | Constraint |
|---|---|---|
| Safari page bubble, dock, drag, opacity, resize | Source implemented | Needs Xcode Safari-extension host to install on iPhone |
| Read YouTube visible caption DOM / HTML video text cues | Source implemented | Only if captions exist and are exposed to the page |
| Manual caption entry and SRT/VTT import | Implemented in PWA | No audio recognition |
| One-line Japanese→Vietnamese translation | Implemented, opt-in | MyMemory translation memory/MT; internet and daily quota apply |
| Local clip/notes/card saving | Implemented | Same-device browser storage |
| JLPT/BJT folder and SRS integration | Builder integration | Cards deduplicated against existing level vocab/grammar |
| Local speech playback | Implemented via system speech synthesis | Voice availability varies by device |
| AI grammar explanation/Q&A | Not enabled | Needs a configured model endpoint; no spend/key was authorized |
| Audio-only video transcription / cross-app bubble | Not enabled | Needs native iOS app; website and Safari extension cannot capture other apps' system audio |

## Privacy/data contract

The app never requests microphone access. Captions, notes, and cards stay in localStorage. A user must explicitly approve each external translation mode before caption text leaves the device. No Vercel AI Gateway, API credential, cloud database, or paid provider is configured. The Bubble storage key is included in Aurora's existing JSON backup registry.
