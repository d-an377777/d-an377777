# iPhone/Safari implementation choices

Reviewed 10 Dec 2026 against current Apple developer material.

| Option | What it can do | Fit for this project |
|---|---|---|
| Safari Web Extension | Inject content scripts/styles into Safari pages after the user grants site access. | Best first step for a docked bubble over web video and accessible captions. It cannot draw over a separate app. |
| PWA / Home Screen web app | Offline notebook, subtitle import, local cards and notes. | Good for the study UI and Aurora same-origin storage. It is not a global overlay and cannot read another app's audio. |
| Web Speech `SpeechRecognition` | Browser speech recognition where implemented. | Not a dependable iPhone Safari path; current compatibility references still list Safari iOS as unsupported. |
| ReplayKit Broadcast Upload extension | User-started screen broadcast, with screen/app/mic samples. | Possible native experiment for app audio, but not equivalent to a permanent Messenger bubble; ReplayKit documents AVPlayer incompatibilities and protected video may not be capturable. Requires iOS host app, explicit system broadcast, device tests, and App Store review. |
| PiP with `AVPlayerLayer` / `AVSampleBufferDisplayLayer` | System-managed floating video/PiP window. | Candidate for native caption cards after capture exists. Apple PiP is a system media surface, not arbitrary cross-app drawing. |
| Whisper.cpp / WASM / WebGPU | Local speech inference without sending audio. | Privacy-friendly later option; model download, memory, heat, battery and chunk latency need iPhone benchmarking before promising 2–5 seconds. Not bundled in MVP. |
| Hosted STT/LLM | Usually best speed/quality and contextual analysis. | Needs a vendor/account, explicit audio consent, secure server-side credentials and possible spend. Not configured. |

## Decision

Ship a static PWA notebook and a Safari-extension source module first. The current extension only reads text exposed as caption tracks or visible YouTube captions, then transfers one selected line to the PWA. It never claims to recognize uncaptained speech. Translation is a user-approved single-sentence call to the free MyMemory translation service; it is not an LLM and can be literal or contextually wrong. Grammar AI remains disabled until an endpoint is deliberately chosen.

## Sources

- Apple: [Injecting a script into a webpage](https://developer.apple.com/documentation/safariservices/injecting-a-script-into-a-webpage) and [Safari web-extension permissions](https://developer.apple.com/documentation/safariservices/managing-safari-web-extension-permissions).
- Apple: [ReplayKit](https://developer.apple.com/documentation/replaykit) and [AVPictureInPictureController content sources](https://developer.apple.com/documentation/avkit/avpictureinpicturecontroller/contentsource-swift.class).
- API reference: [MyMemory translation endpoint](https://mymemory.translated.net/doc/spec.php) and [service terms](https://mymemory.translated.net/terms-and-conditions).
