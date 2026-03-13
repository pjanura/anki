# Feature Status Report

Source document: `/Users/philipp/Downloads/deep-research-report.md`  
Code reviewed: `/Users/philipp/Desktop/anki/src/App.jsx`  
Date: 2026-03-07

## Status legend

- `Implemented`: clearly present in the current app
- `Partial`: present in a limited/basic form
- `Open`: not implemented yet

## Executive summary

The current app already covers the core single-user study loop well:

- spaced-repetition reviews with `Again / Hard / Good / Easy`
- due dates plus memory-state values (`difficulty`, `stability`, `retrievability`)
- plain text cards and cloze deletion sentences
- manual authoring, bulk import, preview, filtering, tags, notes, and export
- a focused study mode and local persistence on one device

The largest open gaps versus the research report are:

- media and advanced content types (`image occlusion`, `audio`, `video`, `LaTeX`)
- packaged deck interoperability (`.apkg`, `.colpkg`, `.db`, `.xml`)
- true note/template modelling and richer import mapping
- multi-device sync, conflict resolution, and media handling
- advanced scheduler controls such as retention targets, optimizer, and load forecasting

## Feature matrix

| Area | Feature from research report | Status | Notes |
| --- | --- | --- | --- |
| Scheduling | Basic spaced repetition scheduler | Implemented | Due dates, intervals, lapses, and review states exist. |
| Scheduling | `Again / Hard / Good / Easy` review flow | Implemented | Present in learn mode and focus mode. |
| Scheduling | Memory-state variables (difficulty/stability/retrievability) | Implemented | Stored and surfaced in the UI. |
| Scheduling | SM-2 style transparency / tunable scheduler params | Partial | Behavior is explicit in code, but there is no user-facing scheduler settings UI. |
| Scheduling | FSRS-style retention target and optimizer | Open | No retention target control, no parameter fitting from review logs. |
| Scheduling | Scheduler switching / migration | Open | Only one scheduler path exists. |
| Scheduling | Workload forecast / future load planning | Open | Session progress exists, but no future review forecast. |
| Scheduling | Confidence-based 1-5 mastery model | Open | The app uses four review buttons, not a mastery/confidence model. |
| Scheduling | Leech handling / rewrite workflow | Open | Lapses are tracked, but there is no leech or rewrite workflow. |
| Content | Basic text flashcards | Implemented | Standard front/back cards are fully supported. |
| Content | Cloze deletion | Implemented | Anki-style `{{c1::...}}` syntax is supported in learning and authoring. |
| Content | Multi-cloze note semantics (`c1/c2/...` as separate scheduled cards) | Partial | Cloze text works, but all clozes on one card are learned/revealed together. |
| Content | Rich text / formatted text | Partial | Multiline plain text works, but there is no real rich-text editor. |
| Content | Images | Open | No image field or image rendering pipeline. |
| Content | Image occlusion | Open | Not implemented. |
| Content | Audio / pronunciation / TTS | Open | Not implemented. |
| Content | Video | Open | Not implemented. |
| Content | LaTeX / equation rendering | Open | Not implemented. |
| Authoring | Manual create/edit cards | Implemented | Front, back, tags, and notes can be created and edited. |
| Authoring | Bulk import from plain text / CSV / TSV / TXT | Implemented | File import plus text-area import exist. |
| Authoring | Import preview and include/exclude per row | Implemented | Preview table with select/deselect flow exists. |
| Authoring | Auto-detect import delimiters | Implemented | Comma, semicolon, tab, and text-block parsing are supported. |
| Authoring | Anki cloze CSV field support (`Text`, `Back Extra`) | Implemented | Header handling now recognizes Anki-style cloze exports. |
| Authoring | Field mapping UI during import | Partial | Auto-detection exists, but there is no explicit field-mapping step. |
| Authoring | Templates / notes / one-note-to-many-cards model | Open | Current model is still card-centric, not a full note/template system. |
| Authoring | Tags and notes | Implemented | Both are first-class fields. |
| Authoring | Search, filters, and maintenance | Implemented | Search, status filters, selection, reset, and delete are present. |
| Import/Export | CSV export | Implemented | Project cards can be exported as CSV. |
| Import/Export | Plain-text tab-separated export | Implemented | Project cards can be exported as tab-separated text. |
| Import/Export | Full round-trip export with media + scheduling fidelity | Partial | CSV exports some scheduling fields, but there is no full packaged round-trip format. |
| Import/Export | `.apkg` import/export | Open | Not implemented. |
| Import/Export | `.colpkg` import/export | Open | Not implemented. |
| Import/Export | Mnemosyne `.db` import | Open | Not implemented. |
| Import/Export | SuperMemo `.xml` import | Open | Not implemented. |
| Platform / data | Local persistence | Implemented | Data is stored in localStorage. |
| Platform / data | Offline-first single-device use | Partial | The app is local-only in practice, but there is no dedicated offline architecture. |
| Platform / data | Multi-device sync | Open | Not implemented. |
| Platform / data | Sync conflict resolution / merge semantics | Open | Not implemented. |
| Platform / data | Media storage / quotas / media sync | Open | Not implemented. |
| Ecosystem | Collaboration / sharing / marketplace | Open | Not implemented. |
| Analytics | Daily/session stats | Implemented | Overview stats and session progress exist. |
| Analytics | Deep learning insights / retention analytics | Partial | Some scheduler state is visible, but there are no advanced reports or retention analytics. |
| Customization | Plugins / scripting / custom CSS / API hooks | Open | Not implemented. |
| Accessibility / localization | Keyboard-driven study actions | Implemented | Review hotkeys exist in learning mode. |
| Accessibility / localization | Broader accessibility tooling | Partial | Basic UI controls exist, but no dedicated accessibility feature set is visible. |
| Privacy / account | Local-only, no account required | Implemented | The app works without accounts or cloud services. |
| Privacy / account | Formal security/account model | Open | No auth, permissions, encryption, or security model beyond local browser storage. |
| Business model | Licensing / monetization model | Open / N/A | No product/business model is implemented in the app. |

## What is already strong

- The app already has a real learning workflow, not just card CRUD.
- Import/export coverage for plain text use cases is already practical.
- Cloze support is now present and usable in both normal learn mode and focus mode.
- Maintenance tooling is better than a toy app: edit, reset, delete, search, filter, bulk actions, tags, and notes are all there.

## Biggest open items

1. Packaged interoperability
   - `.apkg`, `.colpkg`, Mnemosyne `.db`, and SuperMemo `.xml`
2. Richer content model
   - images, image occlusion, audio, video, LaTeX
3. Sync and portability
   - multi-device sync, conflict handling, media sync, durable offline model
4. Advanced scheduler controls
   - retention target, optimizer, scheduler settings, future load forecast
5. Note/template architecture
   - one note -> many cards, richer field schemas, template logic

## Recommended next roadmap

1. Implement packaged import/export next
   - highest leverage for migration and interoperability
2. Add image support, then image occlusion
   - strongest content-model upgrade after cloze
3. Introduce a real note/template model
   - foundation for better cloze semantics and future advanced card types
4. Add scheduler settings and forecasting
   - retention target, future load, and safer review planning
5. Add sync only after the local data model is stabilized
   - otherwise sync complexity will lock in weak foundations
