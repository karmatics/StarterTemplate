/**
 * StarterTemplateDocs — Living Documentation Chapter (DocumentReader format)
 * ---------------------------------------------------------------------------
 * Every Luno app keeps living docs right inside the app using this compact
 * getMeta() + manifest() + static block method contract.
 *
 * NOTE FOR LLMs STARTING A NEW APP FROM THIS FORK:
 * Once you turn this fork into your real app, replace the starter-onboarding
 * blocks below with your actual app's architecture, roadmap, and usage notes!
 */
class StarterTemplateDocs {
  static getMeta() {
    const appName = (typeof globalThis._starterTemplateMeta !== 'undefined' && globalThis._starterTemplateMeta?.name)
      ? globalThis._starterTemplateMeta.name
      : 'StarterTemplate';
    return {
      kicker: 'Luno Living Documentation • Forkable Starter',
      title: `📖 ${appName} — Architecture, Lego 3D & Quickstart`,
      subtitle: 'Self-documenting reference for DomBasics (makeElement / svg: / applyCss), UITools dialogs, lazy-loaded ThreeJSLoader + AccuDraw + Advanced View, Dual-Mode Lego 3D Assets, and DocumentReader docs.'
    };
  }

  static manifest() {
    return [
      {
        section: 'llm_strip_guide',
        partLabel: 'Section 1 • Starting From This Fork',
        title: 'How to Strip This Demo Into a Clean App (1–2 Steps)',
        blocks: [
          { id: 'p_strip_guide', type: 'p' },
          { id: 'sidebar_strip_recipe', type: 'sidebar', kicker: 'Fast Reset Recipe', title: 'Turning StarterTemplate Into Your Real App' }
        ]
      },
      {
        section: 'lego_asset_contract',
        partLabel: 'Section 2 • Composable Lego 3D Architecture',
        title: 'Dual-Mode Standalone + Drop-In Asset Contract (Workshop / WorkshopAssets)',
        blocks: [
          { id: 'p_lego_contract', type: 'p' },
          { id: 'sidebar_lego_conventions', type: 'sidebar', kicker: 'Canonical Coordinates & Methods', title: 'How Every 3D App Plugs Into Workshop Like Lego' }
        ]
      },
      {
        section: 'core_patterns',
        partLabel: 'Section 3 • Built-in Luno Patterns & Lazy 3D Tools',
        title: 'DomBasics, UITools, Lazy AccuDraw, Advanced View & Living Docs',
        blocks: [
          { id: 'p_dom_and_ui', type: 'p' },
          { id: 'p_three_and_lazy', type: 'p' },
          { id: 'comp_live_badge', type: 'component', component: 'StarterTemplateDocDemoWidget' }
        ]
      },
      {
        section: 'library_and_tools',
        partLabel: 'Section 4 • Optional Lego Modules & Luno Power Tools',
        title: 'What Else You Can Plug In On Demand',
        blocks: [
          { id: 'sidebar_library_lego', type: 'sidebar', kicker: 'Library/ Lego Catalog', title: 'Load via luno.json "library" or LunoLoader.lazyLoad(...)' },
          { id: 'sidebar_power_tools', type: 'sidebar', kicker: 'Luno Workspace Tools', title: 'Built-in Visual, 3D, Image Slicing & Web Tools' }
        ]
      }
    ];
  }

  static p_strip_guide() {
    return [
      '**Clean Fork Workflow:** Forking `StarterTemplate` in Luno automatically renames the project, entrypoint class, `*Docs.js`, `luno.json`, and HTML `<title>` to your new app name.',
      '**Remove Demo Scaffolding Fast:** All demo primitives, thick-line halo, and sample controls live cleanly inside `_buildDemoPrimitives`, `_buildThickLine`, `_openControlsDialog`, and `_spawnExtraDialog`. To build a **2D app**, set `this.enable3D = false` and put your UI inside `_render2DStage()`. To build a **3D app**, replace `_buildDemoPrimitives()` / `_openControlsDialog()` (or wipe/swap the whole class in 1 step via `data-action="replace-class"` / `clear-class`) — and rewrite `*Docs.js` to document your new app!'
    ];
  }

  static sidebar_strip_recipe() {
    return [
      'LLM 2-Step Reset Checklist:\n' +
      '1. Update `luno.json` "description" (keep optional 3D/Docs/CAD modules lazy-loaded via LunoLoader.lazyLoad / ensureDocsLoaded).\n' +
      '2. Replace the demo methods (or use data-action="replace-class") while keeping `buildInto(THREE, parentObj, opts)` if your 3D app should plug into Workshop, and update `*Docs.js` for your new app.'
    ];
  }

  static p_lego_contract() {
    return [
      '**Dual-Mode Lego Philosophy:** Just like `WorkshopAssets` props and standalone exhibits (`Fireplace`, `Gears`, `ChristmasTree`, `teacup`, `Piano3D`), any 3D app forked from `StarterTemplate` can both **run standalone** (`run(env)`) AND **plug directly into another Three.js scene** (such as `Workshop`) via `buildInto(THREE, parentObj, opts)`.',
      '**Zero Coupling:** Host scenes call `inst.buildInto(THREE, targetGroup, { includeGrid: false, scale: 1.0 })` and receive a self-contained local-origin `THREE.Group` with `userData.isRoomPropRoot = true` so `Workshop`, `AssetCatalog`, `SupportSurface3D`, and `AccuDrawManipulator` can seat, snap, move, and inspect it automatically.'
    ];
  }

  static sidebar_lego_conventions() {
    return [
      'Canonical AssetCatalog / Workshop Conventions:\n' +
      '• Front always faces +Z.\n' +
      '• Local Origin (0,0,0) sits on the attachment face:\n' +
      '  - floor / tabletop: bottom-center (minY = 0)\n' +
      '  - wall: back-center mount face (z = 0, protruding into +Z)\n' +
      '  - ceiling: top-center mount point (y = 0, hanging into -Y)\n' +
      '• buildInto(THREE, parentObj, opts): builds & returns rootGroup (supports opts.includeGrid, opts.scale, opts.app).\n' +
      '• static getAssetSpec(): returns { id, name, category, attachment, seatable, supportSurfaces, cameraHint }.\n' +
      '• static buildWirePreview(THREE, opts): fast lightweight wireframe proxy for placement.'
    ];
  }

  static p_dom_and_ui() {
    return [
      '**`makeElement(tag, attrs, children)` (`Library/DomBasics.js`):** Supports nested style objects (`{ style: { display: "flex" } }`), event handlers (`onclick`, `oninput`), compact array children (`["strong", "Hello"]`), and SVG elements via the **`svg:` prefix** (`makeElement("svg:svg", { viewBox: "0 0 120 34" }, [ ["svg:circle", { cx: 18, cy: 17, r: 10, fill: "#00f2fe" }] ])`).',
      '**`applyCss(cssString, id)` & `UITools.makeDialog(opts)`:** Inject scoped CSS idempotently without duplicate `<style>` tags, and create draggable, resizable floating dialogs that clamp cleanly on mobile & desktop and emit live `{ outer, inner }` bounds via `onGeometryChange`.'
    ];
  }

  static p_three_and_lazy() {
    return [
      '**Lazy-Loaded 3D, AccuDraw & Advanced View:** `StarterTemplate` loads `ThreeJSLoader.js` + `ModelLoader.js` on demand via `LunoLoader.lazyLoad(...)` (with live remembered **🧊 3D: ON / OFF** toggle). Clicking **🧭 Load AccuDraw & Tools** lazy-loads `app.loadAccuDraw(...)` (`CadModules` drawing tools: SmartLine, Rectangle, Circle) and `AccuDrawManipulator` (3D move/rotate/scale handles). Clicking **🎥 Load Advanced View** lazy-loads `CameraViewTools.js` + `ViewDepth3D.js` (smooth fly-to framing, cursor depth-plane zoom, and camera wobble).',
      '**On-Demand Living Docs:** Clicking **📖 Docs** calls `await LunoLoader.ensureDocsLoaded()` to load `DocumentReader`, `SidePanel`, `CadPlanAardvark`, `CadPlanDocumentEditor`, and inline `Comments` — keeping startup fast while giving every app rich documentation and inline commenting.'
    ];
  }

  static sidebar_library_lego() {
    return [
      'Reusable Library/ Modules (load on demand via LunoLoader.lazyLoad or luno.json "library"):\n' +
      '• 3D & CAD: ThreeJSLoader.js, ModelLoader.js, Simple3dShapes.js, AccuDrawManipulator.js, CadModules.js, ScenePropKit.js, SceneObjectInteractor.js, CameraViewTools.js, ViewDepth3D.js, MaterialStudio3D.js, SupportSurface3D.js, SelectionOutlineFX.js, TentativeSnap3D.js, DropInAsset.js\n' +
      '• Controls & UI: UITools.js, SidePanel.js, SliderControl.js, ColorPicker.js, HueRingCP.js, JogShuttleWheel.js, RadialMenu.js, SplitButton.js, CompactMenu.js, GlowingTooltip.js\n' +
      '• Media, Sprites & Voice: SpriteAtlasKit.js (image slicing & dual-BG matting), DictationComposer.js (voice input), VideoPlayer.js, KeyCommandHandler.js, QRCodeGenerator.js\n' +
      '• Living Docs: LunoLoader.ensureDocsLoaded() -> DocumentReader.js, SidePanel.js, PartialDocumentEngine.js, UniversalCommentsOverlay.js'
    ];
  }

  static sidebar_power_tools() {
      return [
        'Luno ↔ App Live Bridge & Workspace Power Tools:\n' +
        '• 📱 RUN: APP (Built-in via Library/LunoAppBridge.js — auto-attached by LunoLoader): Luno can run live code directly inside this app (preferring the iframe or tab opened by Luno, or via LunoExtension). Receives (app, env) with `env.prev` / `env.steps` pipeline data, `env.log()`, and `env.sendToLuno()`. Expose `getLunoAppInfo()` and `onLunoBridgeActivity(detail)` on your app class for instant diagnostics.\n' +
        '• 🔀 Ordered Pipeline: Combine `RUN: SERVER`, `RUN: LUNO`, and `RUN: APP` in one paste — they run in exact document order and automatically pass each step\'s return value into the next step\'s `prev` & `steps` (use `data-id="name"` and `data-reload="true"`).\n' +
        '• 🎨 SVG Lab (luno.svg() in RUN: LUNO / data-action="svg-patch"): Zero-refresh 2D SVG tracing & pixel diffing\n' +
        '• 🔬 GLB Lab (luno.glb(url) in RUN: LUNO): Live 3D .glb mesh/material inspection & digest export\n' +
        '• ✂️ Image Slicer (Library/SpriteAtlasKit.js + QuoraToys): Dual-BG matte knockout & sprite sheet slicing\n' +
        '• 🕸️ Live Tab Bridge (luno.ext / luno.tp in RUN: LUNO): Scripted DOM inspection across open browser tabs'
      ];
    }
}

/**
 * Tiny example of a `type: 'component'` interactive widget embedded inside DocumentReader.
 */
class StarterTemplateDocDemoWidget {
  static render(el) {
    if (!el || typeof makeElement === 'undefined') return;
    el.innerHTML = '';
    let clicks = 0;
    const counter = makeElement('span', { style: { color: '#7ee787', fontWeight: 'bold', fontFamily: 'monospace' } }, 'Clicks: 0');
    const card = makeElement('div', {
      style: {
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px',
        padding: '10px 14px', borderRadius: '8px', background: '#0d1117', border: '1px solid #30363d'
      }
    }, [
      makeElement('div', { style: { display: 'flex', alignItems: 'center', gap: '10px' } }, [
        makeElement('svg:svg', { width: 28, height: 28, viewBox: '0 0 28 28' }, [
          ['svg:circle', { cx: 14, cy: 14, r: 11, fill: 'rgba(0,242,254,0.16)', stroke: '#00f2fe', 'stroke-width': 2 }],
          ['svg:polygon', { points: '14,7 20,19 8,19', fill: '#facc15' }]
        ]),
        makeElement('div', {}, [
          makeElement('div', { style: { fontSize: '12px', fontWeight: '700', color: '#f0f6fc' } }, 'Embedded DocumentReader Component Example'),
          makeElement('div', { style: { fontSize: '11px', color: '#8b949e' } }, 'Any class with static render(el) can mount live interactive demos inside your docs.')
        ])
      ]),
      makeElement('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, [
        counter,
        makeElement('button', {
          style: {
            padding: '4px 10px', borderRadius: '6px', border: '1px solid #3fb950',
            background: '#0d2818', color: '#7ee787', fontWeight: '700', fontSize: '11px', cursor: 'pointer'
          },
          onclick: () => { clicks += 1; counter.textContent = 'Clicks: ' + clicks; }
        }, '+ Test Interactive')
      ])
    ]);
    el.appendChild(card);
  }
}

globalThis.StarterTemplateDocs = StarterTemplateDocs;
globalThis.StarterTemplateDocDemoWidget = StarterTemplateDocDemoWidget;
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { StarterTemplateDocs, StarterTemplateDocDemoWidget };
}