/**
 * StarterTemplate — Canonical Luno App Starter (3D + 2D + UITools + Living Docs)
 * ---------------------------------------------------------------------------
 * • Set `this.enable3D = false` in constructor() for a pure 2D app (Three.js will never load).
 * • All demo scene/UI builders are cleanly isolated (`_buildDemoPrimitives`, `_buildThickLine`,
 *   `_openControlsDialog`, `_spawnExtraDialog`) so an LLM can replace them in 1 step.
 * • Clicking "📖 Docs" lazy-loads the shared Luno Living Documentation system (DocumentReader).
 */
class StarterTemplate {

  constructor() {
      // Toggle off for pure 2D apps — zero Three.js overhead when false
      this.enable3D = true;

      this.env = null;
      this.meta = null;
      this.rootElement = null;
      this.rootGroup = null;
      this.activeView = 'stage'; // 'stage' | 'docs'

      // 3D state (populated lazily when enable3D === true)
      this.app = null;
      this.meshes = [];
      this.grid = null;
      this.thickLine = null;
      this.loadedModel = null;
      this.envEnabled = true;
      this.raycastingEnabled = true;
      this.intersected = null;
      this.isShiftDown = false;
      this.paintedObjectsThisStroke = new Set();

      // Lazy AccuDraw / CAD & Manipulation state
      this._accuDrawSlice = null;
      this._cadToolsLoaded = false;
      this._activeCadTool = 'orbit';
      this._manipulator = null;

      // Lazy Advanced View state (CameraViewTools + ViewDepth3D)
      this._advancedViewLoaded = false;
      this._flyState = null;
      this._wobbleCleanup = null;
      this._cursorZoomCleanup = null;

      // UI & Docs state
      this.controlsDialog = null;
      this.extraDialogs = [];
      this.reader = null;
      this.sidePanel = null;
      this.aardvark = null;
      this._cleanupFns = [];
    }
  getThemeColors() {
    const THREE = this.app.THREE;
    return [
      new THREE.Color(0x00f2fe), // Electric Cyan
      new THREE.Color(0xff5e7e), // Coral Rose
      new THREE.Color(0x3fb950), // Emerald
      new THREE.Color(0xfacc15), // Solar Gold
      new THREE.Color(0xa855f7), // Vivid Violet
      new THREE.Color(0x38bdf8), // Sky Blue
      new THREE.Color(0xfb923c)  // Tangerine
    ];
  }

  async run(env) {
      if (this.rootElement) this.destroy();
      if (!env || !env.container) {
        throw new Error('[StarterTemplate] run() requires an env object with a valid container.');
      }

      if (typeof DomBasics !== 'undefined' && typeof DomBasics.run === 'function') {
        DomBasics.run();
      }

      this.env = env;
      this.meta = env.meta || { name: 'StarterTemplate' };
      globalThis._starterTemplateMeta = this.meta;

      const appTitle = this.meta.title || this.meta.name || 'StarterTemplate';
      if (typeof document !== 'undefined') {
        document.title = appTitle;
      }

      // Remember user's last 3D preference per app in localStorage
      this._pref3dKey = 'luno_app_3d_' + (this.meta.name || 'StarterTemplate');
      try {
        const saved3d = localStorage.getItem(this._pref3dKey);
        if (saved3d === 'false') this.enable3D = false;
        else if (saved3d === 'true') this.enable3D = true;
      } catch (e) {}

      // Example of applyCss(cssString, id) for scoped component styling
      applyCss(`
        .st-ctrl-group { display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: #c9d1d9; }
        .st-ctrl-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
        .st-ctrl-btn {
          width: 100%; padding: 6px 10px; border-radius: 6px; border: 1px solid #30363d;
          background: #21262d; color: #f0f6fc; font-weight: 600; font-size: 12px; cursor: pointer;
        }
        .st-ctrl-btn:hover { background: #2d333b; border-color: #00f2fe; }
        .st-ctrl-btn.primary { background: #238636; border-color: #3fb950; color: #fff; }
        .st-ctrl-btn.primary:hover { background: #2ea043; }
        .st-chk-row { display: flex; align-items: center; gap: 6px; font-size: 12px; cursor: pointer; user-select: none; }
        .st-chk-row input { accent-color: #00f2fe; cursor: pointer; }
        .st-drop-zone {
          border: 1.5px dashed #30363d; border-radius: 8px; padding: 10px; text-align: center;
          font-size: 11px; color: #8b949e; background: rgba(13, 17, 23, 0.6); transition: all 0.15s ease;
        }
        .st-drop-zone.dragover { border-color: #00f2fe; background: rgba(0, 242, 254, 0.12); color: #00f2fe; }
        .st-svg-box {
          display: flex; align-items: center; justify-content: space-between; gap: 8px;
          padding: 6px 8px; border-radius: 6px; background: rgba(13, 17, 23, 0.7); border: 1px solid #21262d;
        }
        .st-status { font-family: ui-monospace, monospace; font-size: 11px; color: #7ee787; min-height: 1.3em; }
      `, 'starterTemplate-dialog-styles');

      const parent = env.container;
      parent.innerHTML = '';

      this._brandBadge = makeElement('span', { className: 'st-brand-badge' }, this.enable3D ? '3D + UI + Docs' : '2D + UI + Docs');

      this._stageBtn = makeElement('button', {
        className: 'st-btn active',
        onclick: () => this.switchView('stage')
      }, '✨ Stage');

      this._toggle3dBtn = makeElement('button', {
        className: 'st-btn' + (this.enable3D ? ' active' : ''),
        title: 'Lazy-load or close the 3D WebGL viewport (remembered automatically)',
        onclick: () => this.toggle3D()
      }, this.enable3D ? '🧊 3D: ON' : '🧊 3D: OFF');

      this._controlsBtn = makeElement('button', {
        className: 'st-btn',
        onclick: () => this.toggleControlsDialog()
      }, '🎛️ Controls');

      this._docsBtn = makeElement('button', {
        className: 'st-btn',
        onclick: () => this.switchView('docs')
      }, '📖 Docs');

      const topBar = makeElement('div', { className: 'st-topbar' }, [
        makeElement('div', { className: 'st-brand' }, [
          makeElement('span', {}, appTitle),
          this._brandBadge
        ]),
        makeElement('div', { className: 'st-nav' }, [
          this._stageBtn,
          this._toggle3dBtn,
          this._controlsBtn,
          this._docsBtn
        ])
      ]);

      this._stage3dEl = makeElement('div', { className: 'st-stage-3d' });
      this._stage2dEl = makeElement('div', { className: 'st-stage-2d' });
      this._stageDocsEl = makeElement('div', { className: 'st-stage-docs' });

      const stageWrap = makeElement('div', { className: 'st-stage-wrap' }, [
        this._stage3dEl,
        this._stage2dEl,
        this._stageDocsEl
      ]);

      this.rootElement = makeElement('div', { className: 'st-shell' }, [topBar, stageWrap]);
      parent.appendChild(this.rootElement);

      if (this.enable3D) {
        await this._init3D();
      } else {
        this._render2DStage();
      }

      if (!env.hideUi) {
        this._openControlsDialog();
      }

      globalThis._activeStarterTemplate = this;
      return this;
    }
  async switchView(viewName) {
    this.activeView = viewName;
    const isDocs = viewName === 'docs';

    this._stageBtn.classList.toggle('active', !isDocs);
    this._docsBtn.classList.toggle('active', isDocs);

    this._stage3dEl.style.display = (!isDocs && this.enable3D) ? 'block' : 'none';
    this._stage2dEl.style.display = (!isDocs && !this.enable3D) ? 'block' : 'none';
    this._stageDocsEl.style.display = isDocs ? 'block' : 'none';

    if (this.controlsDialog && this.controlsDialog.element) {
      this.controlsDialog.element.style.display = isDocs ? 'none' : 'flex';
    }
    this.extraDialogs.forEach(d => {
      if (d && d.element) d.element.style.display = isDocs ? 'none' : 'flex';
    });

    if (this.app) {
      this.app.isPaused = isDocs;
    }

    if (isDocs) {
      await this._ensureLivingDocsMounted();
    } else if (this.sidePanel && this.sidePanel.isOpen) {
      this.sidePanel.close();
    }
  }

  // =========================================================================
  // 2D STAGE (Used automatically when `this.enable3D = false`)
  // =========================================================================
  _render2DStage() {
    this._stage3dEl.style.display = 'none';
    this._stage2dEl.style.display = 'block';
    this._stage2dEl.innerHTML = '';

    const appTitle = this.meta?.title || this.meta?.name || 'StarterTemplate';
    const card = makeElement('div', {
      style: {
        maxWidth: '560px', margin: '24px auto', padding: '20px',
        borderRadius: '12px', background: '#161b22', border: '1px solid #30363d',
        display: 'flex', flexDirection: 'column', gap: '12px'
      }
    }, [
      makeElement('h2', { style: { color: '#00f2fe', fontSize: '18px' } }, appTitle),
      makeElement('p', { style: { color: '#8b949e', fontSize: '13px', lineHeight: '1.5' } }, [
        'Running in lightweight ', ['strong', { style: { color: '#f0f6fc' } }, '2D mode'],
        ' (Three.js skipped). Use ', ['strong', { style: { color: '#7ee787' } }, 'makeElement'],
        ', ', ['strong', { style: { color: '#7ee787' } }, 'applyCss'],
        ', and ', ['strong', { style: { color: '#7ee787' } }, 'UITools.makeDialog'],
        ' to build your interface.'
      ])
    ]);
    this._stage2dEl.appendChild(card);
  }

  // =========================================================================
  // LAZY-LOADED 3D SANDBOX (Cube, Cone, Sphere + HDR + Line2 + GLB Drop)
  // =========================================================================
  async _init3D() {
    if (typeof ThreeJSLoader === 'undefined' || typeof ModelLoader === 'undefined') {
      if (typeof LunoLoader !== 'undefined' && typeof LunoLoader.lazyLoad === 'function') {
        await LunoLoader.lazyLoad(['Library/ThreeJSLoader.js', 'Library/ModelLoader.js']);
      }
    }
    if (typeof ThreeJSLoader === 'undefined') {
      throw new Error('[StarterTemplate] ThreeJSLoader could not be loaded.');
    }

    const canvasId = 'st-3d-' + Math.random().toString(36).slice(2, 8);
    this._stage3dEl.id = canvasId;

    this.app = new ThreeJSLoader(canvasId, {
      cameraPos: { x: 1.5, y: 1.6, z: 2.8 },
      enableControls: true,
      useThickLines: true,
      useRaycaster: true,
      commonLoaders: true,
      lighting: true,
      environment: this.envEnabled
    });

    await this.app.init(this._stage3dEl);
    if (this.app.controls) {
      this.app.controls.target.set(0, 0.45, 0);
      this.app.controls.update();
    }

    this._buildDemoPrimitives();
    this._buildThickLine();
    this._setupRaycasting();
    this._randomizeColors();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => {
        if (this.app && typeof this.app.resize === 'function') this.app.resize();
      });
      ro.observe(this._stage3dEl);
      this._cleanupFns.push(() => ro.disconnect());
    }
  }

  _buildDemoPrimitives(targetParent = null, opts = {}) {
      const THREE = this.app.THREE;
      const parent = targetParent || this.app.scene;
      if (!targetParent) this._clearSceneGeometry();

      const group = new THREE.Group();
      group.name = (this.meta?.name || 'StarterTemplate') + 'Root';
      group.userData.isRoomPropRoot = true;
      group.userData.roomPropId = (this.meta?.name || 'StarterTemplate').toLowerCase();
      group.userData.roomPropLabel = this.meta?.name || 'StarterTemplate';
      group.userData.starterInstance = this;

      const glossyMat = new THREE.MeshPhysicalMaterial({
        metalness: 0.05,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        reflectivity: 0.9
      });

      // Canonical local-origin convention: floor-seated at minY = 0, front facing +Z
      const S = 0.72;
      const cube = new THREE.Mesh(new THREE.BoxGeometry(S, S, S), glossyMat.clone());
      cube.name = 'DemoCube';
      const cone = new THREE.Mesh(new THREE.ConeGeometry(S * 0.52, S * 1.15, 48), glossyMat.clone());
      cone.name = 'DemoCone';
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(S * 0.52, 48, 32), glossyMat.clone());
      sphere.name = 'DemoSphere';

      const radius = 0.88;
      [cube, cone, sphere].forEach((mesh, idx) => {
        mesh.geometry.computeBoundingBox();
        const h = mesh.geometry.boundingBox.max.y - mesh.geometry.boundingBox.min.y;
        const angle = idx * ((Math.PI * 2) / 3) - Math.PI / 6;
        mesh.position.set(radius * Math.cos(angle), h * 0.5, radius * Math.sin(angle));
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.userData.locked = false;
        mesh.userData.isRoomPropRoot = true;
        mesh.userData.roomPropLabel = mesh.name;
        group.add(mesh);
        this.meshes.push(mesh);
      });

      if (opts.scale !== undefined) group.scale.setScalar(opts.scale);
      parent.add(group);
      this.rootGroup = group;

      if (opts.includeGrid !== false && !this.grid && !targetParent) {
        this.grid = new THREE.GridHelper(10, 20, 0x00f2fe, 0x21262d);
        this.grid.position.y = -0.005;
        this.app.scene.add(this.grid);
      }

      return group;
    }
  _buildThickLine() {
    const { Line2, LineGeometry, LineMaterial } = this.app.modules || {};
    if (!Line2 || !LineGeometry || !LineMaterial) return;

    const points = [];
    const radius = 1.38;
    const y = 0.42;
    const segments = 64;
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      points.push(radius * Math.cos(theta), y, radius * Math.sin(theta));
    }

    const geometry = new LineGeometry();
    geometry.setPositions(points);

    const material = new LineMaterial({
      color: 0x00f2fe,
      linewidth: 4
    });

    const { clientWidth, clientHeight } = this.app.renderer.domElement;
    material.resolution.set(clientWidth || 640, clientHeight || 360);

    const line = new Line2(geometry, material);
    line.computeLineDistances();
    line.userData.locked = false;
    this.app.scene.add(line);
    this.thickLine = line;
  }

  _randomizeColors() {
    if (!this.app || !this.app.THREE) return;
    const colors = this.getThemeColors();
    const shuffled = [...colors].sort(() => Math.random() - 0.5);

    this.meshes.forEach((m, i) => {
      if (m.userData.locked !== true && m.material && m.material.color) {
        m.material.color.copy(shuffled[i % shuffled.length]);
      }
    });

    if (this.thickLine && this.thickLine.userData.locked !== true && this.thickLine.material) {
      this.thickLine.material.color.copy(shuffled[3 % shuffled.length]);
    }
  }

  _setupRaycasting() {
      if (!this.app || !this.app.raycaster) return;
      const THREE = this.app.THREE;
      this.pointer = new THREE.Vector2(-9, -9);

      const onPointerMove = (event) => {
        if (!this.raycastingEnabled || !this.app?.renderer) return;
        const rect = this.app.renderer.domElement.getBoundingClientRect();
        this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      };

      const onKeyDown = (e) => {
        if (e.key === 'Shift' && !this.isShiftDown) {
          this.isShiftDown = true;
          this.paintedObjectsThisStroke.clear();
        }
      };
      const onKeyUp = (e) => {
        if (e.key === 'Shift') this.isShiftDown = false;
      };

      const domEl = this.app.renderer.domElement;
      domEl.addEventListener('pointermove', onPointerMove);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      this._cleanupFns.push(() => {
        domEl.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
      });

      let lastFrameMs = performance.now();
      this.app.onUpdateCallback = () => {
        const nowMs = performance.now();
        const dtMs = Math.min(80, Math.max(1, nowMs - lastFrameMs));
        lastFrameMs = nowMs;

        if (this._flyState && typeof globalThis.CameraViewTools !== 'undefined') {
          const dtStep = this._flyState.duration > 10 ? dtMs : dtMs / 1000;
          const stillFlying = globalThis.CameraViewTools.stepCameraFly(
            this.app.THREE,
            this.app.camera,
            this.app.controls,
            this._flyState,
            dtStep
          );
          if (!stillFlying) this._flyState = null;
        }

        if (this.thickLine && this.thickLine.visible) {
          this.thickLine.rotation.y = nowMs * 0.00021;
        }
        this._updateRaycasting();
      };
    }

  _updateRaycasting() {
      if (this._cadToolsLoaded && this._activeCadTool !== 'orbit' && this._activeCadTool !== 'manipulate') {
        if (this.intersected) {
          this._unhighlight(this.intersected);
          this.intersected = null;
        }
        return;
      }

      if (!this.app?.raycaster || !this.raycastingEnabled) {
        if (this.intersected) {
          this._unhighlight(this.intersected);
          this.intersected = null;
        }
        return;
      }

      this.app.raycaster.setFromCamera(this.pointer, this.app.camera);
      if (this.thickLine && this.app.raycaster.params?.Line) {
        this.app.raycaster.params.Line.threshold = 0.03;
      }

      const targets = this.thickLine ? [...this.meshes, this.thickLine] : this.meshes;
      const hits = this.app.raycaster.intersectObjects(targets.filter(o => o && o.visible), false);
      const hit = hits.length > 0 ? hits[0] : null;

      if (this.isShiftDown) {
        if (this.intersected) {
          this._unhighlight(this.intersected);
          this.intersected = null;
        }
        if (hit && !this.paintedObjectsThisStroke.has(hit.object)) {
          this._paintObject(hit.object);
          this.paintedObjectsThisStroke.add(hit.object);
        }
        return;
      }

      const hitObj = hit ? hit.object : null;
      if (this.intersected !== hitObj) {
        this._unhighlight(this.intersected);
        this.intersected = hitObj;
        this._highlight(this.intersected);
      }
    }
  _paintObject(object) {
    if (!object || !this.app?.THREE) return;
    const colors = this.getThemeColors();
    const pick = colors[Math.floor(Math.random() * colors.length)];
    object.userData.locked = true;
    if (object.material && object.material.color) {
      object.material.color.copy(pick);
    }
  }

  _highlight(object) {
    if (!object || !this.app?.THREE) return;
    if (object.isMesh && object.material?.emissive) {
      object.userData._origEmissive = object.material.emissive.getHex();
      object.material.emissive.setHex(0x1f3a4d);
    } else if (object.isLine2 && object.material?.color) {
      object.userData._origColor = object.material.color.clone();
      object.material.color.lerp(new this.app.THREE.Color(0xffffff), 0.45);
    }
  }

  _unhighlight(object) {
    if (!object) return;
    if (object.isMesh && object.material?.emissive && object.userData._origEmissive !== undefined) {
      object.material.emissive.setHex(object.userData._origEmissive);
    } else if (object.isLine2 && object.userData._origColor && object.material?.color) {
      object.material.color.copy(object.userData._origColor);
    }
  }

  _clearSceneGeometry() {
    if (typeof ModelLoader !== 'undefined' && this.app) {
      ModelLoader.clearSceneGeometry(this.app, this.meshes, this.loadedModel);
    } else if (this.app) {
      this.meshes.forEach(m => {
        this.app.scene.remove(m);
        if (m.geometry) m.geometry.dispose();
        if (m.material && m.material.dispose) m.material.dispose();
      });
      this.meshes = [];
    }
    this.loadedModel = null;
  }

  _loadGLB(file, feedbackEl) {
    if (typeof ModelLoader === 'undefined' || !this.app) {
      if (feedbackEl) feedbackEl.textContent = 'ModelLoader unavailable.';
      return;
    }
    ModelLoader.loadGLB(file, this.app, feedbackEl, (loadedModel) => {
      this._clearSceneGeometry();
      this.loadedModel = loadedModel;
      this.app.add(loadedModel);
      loadedModel.traverse(child => {
        if (child.isMesh) {
          child.userData.locked = false;
          this.meshes.push(child);
        }
      });
    });
  }

  // =========================================================================
  // FLOATING UITOOLS DIALOG + SVG SYNTAX SHOWCASE
  // =========================================================================
  toggleControlsDialog() {
    if (this.activeView !== 'stage') {
      this.switchView('stage');
    }
    if (this.controlsDialog && this.controlsDialog.element && this.controlsDialog.element.isConnected) {
      const isHidden = this.controlsDialog.element.style.display === 'none';
      this.controlsDialog.element.style.display = isHidden ? 'flex' : 'none';
      if (isHidden) this.controlsDialog.bringToFront();
      return;
    }
    this._openControlsDialog();
  }

  _openControlsDialog() {
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
      const bridgeInfo = (typeof globalThis.LunoAppBridge !== 'undefined' && globalThis.LunoAppBridge.getInfo)
        ? globalThis.LunoAppBridge.getInfo()
        : null;
      const bridgeStatusText = bridgeInfo?.lunoHostId
        ? (bridgeInfo.isIframe ? '🌙 Linked to Luno (iframe) · Ready for RUN: APP' : '🌙 Linked to Luno (window) · Ready for RUN: APP')
        : '🌙 Bridge Ready (RUN: APP enabled)';

      const feedback = makeElement('div', { className: 'st-status' }, bridgeStatusText);
      this._feedbackEl = feedback;
      const sizeReadout = makeElement('div', { style: { fontSize: '10px', color: '#8b949e', fontFamily: 'monospace' } }, 'Dialog: —');

      const children = [];

      if (this.enable3D) {
        const makeToggle = (id, label, checked, onChange) => {
          const chk = makeElement('input', { type: 'checkbox', id, checked, onchange: (e) => onChange(e.target.checked) });
          return makeElement('label', { className: 'st-chk-row', htmlFor: id }, [chk, label]);
        };

        const btnColors = makeElement('button', {
          className: 'st-ctrl-btn primary',
          onclick: () => {
            this._randomizeColors();
            feedback.textContent = 'Colors updated ' + new Date().toLocaleTimeString();
          }
        }, '🎲 Randomize Colors');

        const cadToolsSlot = makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } });
        const renderCadControls = () => {
          cadToolsSlot.innerHTML = '';
          if (!this._cadToolsLoaded) {
            cadToolsSlot.appendChild(makeElement('button', {
              className: 'st-ctrl-btn',
              onclick: async () => {
                feedback.textContent = 'Loading AccuDraw & CAD tools...';
                await this._ensureAccuDrawLoaded();
                renderCadControls();
                feedback.textContent = 'AccuDraw ready (pick a tool or press K for shortcuts).';
              }
            }, '🧭 Load AccuDraw & Tools'));
            return;
          }

          const tools = [
            { id: 'orbit', label: 'Orbit' },
            { id: 'path', label: 'Line' },
            { id: 'curve', label: 'Curve' },
            { id: 'arc', label: 'Arc' },
            { id: 'rectangle', label: 'Rect' },
            { id: 'circle', label: 'Circle' },
            { id: 'move', label: 'Move' },
            { id: 'delete', label: 'Del' },
            { id: 'manipulate', label: 'Gizmo' }
          ];
          const pillRow = makeElement('div', { style: { display: 'flex', gap: '4px', flexWrap: 'wrap' } }, tools.map(t =>
            makeElement('button', {
              className: 'st-ctrl-btn' + (this._activeCadTool === t.id ? ' primary' : ''),
              style: { flex: '1 1 46px', padding: '4px 5px', fontSize: '11px' },
              onclick: async () => {
                await this._selectCadTool(t.id);
                renderCadControls();
                feedback.textContent = 'Tool: ' + t.label;
              }
            }, t.label)
          ));
          cadToolsSlot.appendChild(pillRow);
        };
        this._renderCadControls = renderCadControls;
        renderCadControls();

        const advViewSlot = makeElement('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } });
        this._advViewSlot = advViewSlot;
        if (typeof this._renderAdvancedViewControls === 'function') {
          this._renderAdvancedViewControls(advViewSlot, feedback);
        }

        const dropZone = makeElement('div', { className: 'st-drop-zone' }, 'Drop .glb 3D model here');
        dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add('dragover'); };
        dropZone.ondragleave = () => { dropZone.classList.remove('dragover'); };
        dropZone.ondrop = (e) => {
          e.preventDefault();
          dropZone.classList.remove('dragover');
          const file = e.dataTransfer.files[0];
          if (file && file.name.toLowerCase().endsWith('.glb')) {
            this._loadGLB(file, feedback);
          } else {
            feedback.textContent = 'Please drop a .glb file.';
          }
        };

        children.push(
          btnColors,
          makeToggle('st-env-chk', 'HDR Environment Map', this.envEnabled, (on) => {
            this.envEnabled = on;
            if (this.app) this.app.setEnvironment(on);
            feedback.textContent = on ? 'Environment map ON' : 'Environment map OFF';
          }),
          makeToggle('st-line-chk', 'Thick Line Halo (Line2)', true, (on) => {
            if (this.thickLine) this.thickLine.visible = on;
            feedback.textContent = on ? 'Thick line ON' : 'Thick line OFF';
          }),
          makeToggle('st-grid-chk', 'Ground Grid', true, (on) => {
            if (this.grid) this.grid.visible = on;
            feedback.textContent = on ? 'Grid ON' : 'Grid OFF';
          }),
          makeToggle('st-hover-chk', 'Enable hover', this.raycastingEnabled, (on) => {
            this.raycastingEnabled = on;
            feedback.textContent = on ? 'Hover ON' : 'Hover OFF';
          }),
          cadToolsSlot,
          advViewSlot,
          dropZone
        );
      }

      const svgShowcase = makeElement('div', { className: 'st-svg-box' }, [
        makeElement('span', { style: { fontSize: '11px', color: '#8b949e' } }, [
          ['strong', { style: { color: '#00f2fe' } }, 'svg:'], ' syntax'
        ]),
        makeElement('svg:svg', { width: 108, height: 28, viewBox: '0 0 108 28' }, [
          ['svg:rect', { x: 4, y: 4, width: 20, height: 20, rx: 4, fill: '#00f2fe', stroke: '#0d1117', 'stroke-width': 1.5 }],
          ['svg:polygon', { points: '48,4 60,24 36,24', fill: '#facc15' }],
          ['svg:circle', { cx: 78, cy: 14, r: 10, fill: '#ff5e7e' }],
          ['svg:path', { d: 'M 94 22 Q 100 4 106 22', fill: 'none', stroke: '#3fb950', 'stroke-width': 2.5, 'stroke-linecap': 'round' }]
        ])
      ]);

      const btnExtraDialog = makeElement('button', {
        className: 'st-ctrl-btn',
        onclick: () => this._spawnExtraDialog()
      }, '🪟 Spawn Dialog Demo');

      children.push(svgShowcase, btnExtraDialog, feedback, sizeReadout);

      const content = makeElement('div', { className: 'st-ctrl-group' }, children);
      const dlgW = isMobile ? Math.min(270, window.innerWidth - 24) : 260;
      const dlgH = this.enable3D ? (isMobile ? 270 : 420) : 210;
      const posX = isMobile ? 12 : 16;
      const posY = isMobile ? Math.max(54, window.innerHeight - dlgH - 16) : 58;

      this.controlsDialog = UITools.makeDialog({
        env: this.env,
        title: 'Controls',
        contentElement: content,
        size: [dlgW, dlgH],
        position: [posX, posY],
        onGeometryChange: (_box, geo) => {
          if (geo?.inner) {
            sizeReadout.textContent = `Inner: ${Math.round(geo.inner.width)} × ${Math.round(geo.inner.height)} px`;
          }
        },
        onClose: () => { this.controlsDialog = null; }
      });
    }
  _spawnExtraDialog() {
    const idx = this.extraDialogs.length + 1;
    const body = makeElement('div', { className: 'st-ctrl-group' }, [
      makeElement('p', { style: { margin: 0, lineHeight: '1.45' } }, [
        'Spawned via ', ['strong', { style: { color: '#00f2fe' } }, 'UITools.makeDialog'],
        '. Drag by header, resize from corners, or double-click header to maximize.'
      ])
    ]);
    const dlg = UITools.makeDialog({
      env: this.env,
      title: `Demo Dialog #${idx}`,
      contentElement: body,
      size: [240, 140],
      position: [Math.min(window.innerWidth - 252, 48 + idx * 24), Math.min(window.innerHeight - 160, 90 + idx * 24)],
      onClose: () => {
        this.extraDialogs = this.extraDialogs.filter(d => d !== dlg);
      }
    });
    this.extraDialogs.push(dlg);
  }

  // =========================================================================
  // LAZY-LOADED LIVING DOCUMENTATION (DocumentReader + SidePanel + Comments)
  // =========================================================================
  async _ensureLivingDocsMounted() {
    if (this.reader) return;
    this._stageDocsEl.innerHTML = '<div style="padding:2rem;text-align:center;color:#00f2fe;font-family:monospace;">⚡ Loading Living Documentation Engine...</div>';

    if (typeof LunoLoader !== 'undefined') {
      if (typeof LunoLoader.ensureDocsLoaded === 'function') {
        await LunoLoader.ensureDocsLoaded();
      } else if (typeof LunoLoader.lazyLoad === 'function') {
        await LunoLoader.lazyLoad([
          'Library/SidePanel.js',
          'Library/CadPlanDataRegistry.js',
          'Library/SupabaseCommentsAdapter.js',
          'Library/CadPlanItemNotes.js',
          'Library/CadPlanDocumentEditor.js',
          'Library/CadPlanAardvark.js',
          'Library/DocumentReader.js'
        ]);
        if (typeof LunoLoader.ensureCommentsLoaded === 'function') {
          await LunoLoader.ensureCommentsLoaded().catch(() => {});
        }
      }
    }

    this._stageDocsEl.innerHTML = '';
    if (typeof DocumentReader === 'undefined' || typeof StarterTemplateDocs === 'undefined') {
      this._stageDocsEl.innerHTML = '<div style="padding:1.5rem;color:#ff7b72;font-family:monospace;">DocumentReader unavailable.</div>';
      return;
    }

    const appName = this.meta?.name || 'StarterTemplate';
    const pages = [
      { id: 'overview', title: `📖 ${appName} Overview`, docClass: () => globalThis.StarterTemplateDocs }
    ];

    this.reader = new DocumentReader({
      container: this._stageDocsEl,
      embedded: true,
      brandTitle: `${appName} Docs`,
      brandIcon: '📖',
      dossierId: appName,
      pages,
      itemNotes: globalThis.CadPlanItemNotes || null,
      itemNotesClass: globalThis.CadPlanItemNotes || null,
      editorClass: globalThis.CadPlanDocumentEditor || null
    });

    await this.reader.init();

    if (typeof CadPlanAardvark !== 'undefined') {
      try {
        this.aardvark = new CadPlanAardvark({
          container: this._stageDocsEl,
          dossierId: appName,
          itemNotes: globalThis.CadPlanItemNotes || null,
          documentReader: this.reader
        });
        this.aardvark.init();
        this.reader.aardvark = this.aardvark;
      } catch (e) {}
    }

    if (typeof SidePanel !== 'undefined') {
      try {
        this.sidePanel = new SidePanel('left', 260, null);
        this.reader.options.sidePanel = this.sidePanel;
        this.sidePanel.header.innerHTML = `<div style="font-family:monospace;font-size:11px;font-weight:800;color:#00f2fe;flex:1;">📖 ${appName}</div>`;
        const closeBtn = makeElement('button', {
          className: 'dr-nav-btn',
          style: { padding: '2px 7px', fontSize: '10px' },
          onclick: () => this.sidePanel.close()
        }, '✕');
        this.sidePanel.header.appendChild(closeBtn);
        this.sidePanel.contentContainer.innerHTML = '';
        this.sidePanel.contentContainer.style.cssText = 'flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:6px;font-family:monospace;';
        const manifest = StarterTemplateDocs.manifest();
        manifest.forEach(sec => {
          this.sidePanel.contentContainer.appendChild(makeElement('div', {
            style: {
              padding: '7px 9px', borderRadius: '6px', background: '#0d1117',
              border: '1px solid #30363d', fontSize: '11px', color: '#c9d1d9', cursor: 'pointer'
            },
            onclick: () => {
              if (sec.blocks?.[0] && this.reader?.highlightTarget) {
                this.reader.highlightTarget(sec.blocks[0].id);
              }
              if (window.innerWidth < 1000) this.sidePanel.close();
            }
          }, '• ' + sec.title));
        });
      } catch (e) {}
    }
  }

  onResize(width, height) {
    if (this.app && typeof this.app.resize === 'function') {
      this.app.resize(width, height);
    }
  }

  destroy() {
      for (const fn of this._cleanupFns.splice(0)) {
        try { fn(); } catch (e) {}
      }
      this._cursorZoomCleanup = null;
      this._wobbleCleanup = null;
      this._flyState = null;

      if (this._manipulator) {
        try { this._manipulator.detach?.(); } catch (e) {}
        this._manipulator = null;
      }
      if (this._accuDrawSlice) {
        try { this._accuDrawSlice.destroy?.(); } catch (e) {}
        this._accuDrawSlice = null;
      }
      if (this.controlsDialog && typeof this.controlsDialog.close === 'function') {
        try { this.controlsDialog.close(); } catch (e) {}
        this.controlsDialog = null;
      }
      this.extraDialogs.forEach(d => { try { d.close(); } catch (e) {} });
      this.extraDialogs = [];

      if (this.aardvark && typeof this.aardvark.destroy === 'function') {
        try { this.aardvark.destroy(); } catch (e) {}
        this.aardvark = null;
      }
      if (this.sidePanel && typeof this.sidePanel.destroy === 'function') {
        try { this.sidePanel.destroy(); } catch (e) {}
        this.sidePanel = null;
      }
      if (this.reader && typeof this.reader.destroy === 'function') {
        try { this.reader.destroy(); } catch (e) {}
        this.reader = null;
      }
      if (this.app && typeof this.app.destroy === 'function') {
        try { this.app.destroy(); } catch (e) {}
        this.app = null;
      }
      if (this.rootElement && this.rootElement.parentElement) {
        this.rootElement.parentElement.removeChild(this.rootElement);
      }
      this.rootElement = null;
      this.rootGroup = null;
      this.meshes = [];
      this.grid = null;
      this.thickLine = null;
      this.intersected = null;
      this.loadedModel = null;
      this._cadToolsLoaded = false;
      this._advancedViewLoaded = false;
    }
  async toggle3D(forceState) {
      const next = typeof forceState === 'boolean' ? forceState : !this.enable3D;
      this.enable3D = next;
      try {
        if (this._pref3dKey) localStorage.setItem(this._pref3dKey, String(next));
      } catch (e) {}

      if (this._toggle3dBtn) {
        this._toggle3dBtn.textContent = next ? '🧊 3D: ON' : '🧊 3D: OFF';
        this._toggle3dBtn.classList.toggle('active', next);
      }
      if (this._brandBadge) {
        this._brandBadge.textContent = next ? '3D + UI + Docs' : '2D + UI + Docs';
      }

      if (this.activeView !== 'stage') {
        await this.switchView('stage');
      }

      if (next) {
        this._stage2dEl.style.display = 'none';
        this._stage3dEl.style.display = 'block';
        if (!this.app) {
          await this._init3D();
        } else {
          this.app.isPaused = false;
          this.app.resize();
        }
      } else {
        if (this.app) {
          this.app.isPaused = true;
        }
        this._stage3dEl.style.display = 'none';
        this._render2DStage();
      }

      // Refresh Controls dialog to show/hide 3D controls cleanly
      if (this.controlsDialog && typeof this.controlsDialog.close === 'function') {
        this.controlsDialog.close();
        this.controlsDialog = null;
        this._openControlsDialog();
      }
    }

  _renderAdvancedViewControls(slotEl, feedbackEl) {
      if (!slotEl) return;
      slotEl.innerHTML = '';

      if (!this._advancedViewLoaded) {
        slotEl.appendChild(makeElement('button', {
          className: 'st-ctrl-btn',
          onclick: async () => {
            if (feedbackEl) feedbackEl.textContent = 'Loading CameraViewTools & ViewDepth3D...';
            await this._ensureAdvancedViewLoaded();
            this._renderAdvancedViewControls(slotEl, feedbackEl);
            if (feedbackEl) feedbackEl.textContent = 'Advanced View ON (cursor-zoom + dbl-click fly).';
          }
        }, '🎥 Load Advanced View'));
        return;
      }

      const wobbleChk = makeElement('input', {
        type: 'checkbox',
        id: 'st-wobble-chk',
        checked: Boolean(this._viewSettings?.oscillationEnabled),
        onchange: (e) => {
          this._viewSettings.oscillationEnabled = e.target.checked;
          if (feedbackEl) feedbackEl.textContent = e.target.checked ? 'Camera wobble ON' : 'Camera wobble OFF';
        }
      });

      const frameBtn = makeElement('button', {
        className: 'st-ctrl-btn',
        style: { width: 'auto', padding: '4px 10px', fontSize: '11px' },
        onclick: () => {
          this.flyToTarget(this.rootGroup || this.loadedModel);
          if (feedbackEl) feedbackEl.textContent = 'Framing scene...';
        }
      }, '🎯 Frame');

      slotEl.appendChild(makeElement('div', { className: 'st-ctrl-row' }, [
        frameBtn,
        makeElement('label', { className: 'st-chk-row', htmlFor: 'st-wobble-chk' }, [wobbleChk, 'Wobble'])
      ]));
    }

  async _ensureAdvancedViewLoaded() {
        if (this._advancedViewLoaded || !this.app) return true;

        if (typeof LunoLoader !== 'undefined') {
          if (typeof LunoLoader.loadSlice === 'function') {
            await LunoLoader.loadSlice('view3d');
          } else if (typeof LunoLoader.lazyLoad === 'function') {
            await LunoLoader.lazyLoad(['Library/ViewDepth3D.js', 'Library/CameraViewTools.js']);
          }
        }

        this._viewSettings = {
          oscillationEnabled: false,
          oscillationRadius: 0.08,
          oscillationSpeed: 0.30
        };

        const domEl = this.app.renderer?.domElement;
        if (domEl && typeof globalThis.ViewDepth3D !== 'undefined') {
          this._cursorZoomCleanup = globalThis.ViewDepth3D.attachCursorZoom(domEl, {
            THREE: this.app.THREE,
            camera: this.app.camera,
            controls: this.app.controls
          });
          this._cleanupFns.push(() => {
            if (this._cursorZoomCleanup) {
              this._cursorZoomCleanup();
              this._cursorZoomCleanup = null;
            }
          });
        }

        if (typeof globalThis.CameraViewTools !== 'undefined') {
          this._wobbleCleanup = globalThis.CameraViewTools.installCameraWobble(
            this.app.THREE,
            this.app.camera,
            this.app.controls,
            {
              getActiveManipulator: () => this._manipulator,
              getSettings: () => this._viewSettings
            }
          );
          this._cleanupFns.push(() => {
            if (this._wobbleCleanup) {
              this._wobbleCleanup();
              this._wobbleCleanup = null;
            }
          });
        }

        if (domEl) {
          const onDblClick = (event) => {
            if (!this.app?.raycaster) return;
            const rect = domEl.getBoundingClientRect();
            const ndc = new this.app.THREE.Vector2(
              ((event.clientX - rect.left) / rect.width) * 2 - 1,
              -((event.clientY - rect.top) / rect.height) * 2 + 1
            );
            this.app.raycaster.setFromCamera(ndc, this.app.camera);
            const hits = this.app.raycaster.intersectObjects(this.meshes.filter(m => m && m.visible), false);
            this.flyToTarget(hits.length > 0 ? hits[0].object : (this.rootGroup || this.loadedModel));
          };
          domEl.addEventListener('dblclick', onDblClick);
          this._cleanupFns.push(() => domEl.removeEventListener('dblclick', onDblClick));
        }

        this._advancedViewLoaded = true;
        return true;
      }
  flyToTarget(targetObj) {
      if (!this.app || !targetObj || typeof globalThis.CameraViewTools === 'undefined') return null;
      const res = globalThis.CameraViewTools.flyToObject(
        this.app.THREE,
        this.app.camera,
        this.app.controls,
        targetObj,
        { durationMs: 650, circleAround: false }
      );
      if (res && res.flyState) {
        this._flyState = res.flyState;
      }
      return res;
    }

  async _ensureAccuDrawLoaded() {
        if (!this.app) return null;
        if (!this._accuDrawSlice && typeof this.app.loadAccuDraw === 'function') {
          this._accuDrawSlice = await this.app.loadAccuDraw({
            size: 0.9,
            center: [0, 0.02, 0],
            showUi: false,
            keyboard: true,
            snapping: true,
            active: false,
            pauseKeyboardWhenInactive: false,
            viewMode: 'smart-background',
            wheelZoomMode: 'always',
            keyboardContainer: this._stage3dEl,
            onToolChange: (cmd) => {
              const adapter = this._accuDrawSlice?.adapter;
              if (!cmd && this._activeCadTool !== 'manipulate') {
                this._activeCadTool = 'orbit';
              } else if (cmd && adapter?.commands) {
                const match = Object.keys(adapter.commands).find(k => adapter.commands[k] === cmd);
                if (match) this._activeCadTool = match;
              }
              if (this._renderCadControls) this._renderCadControls();
            }
          });
        }
        this._cadToolsLoaded = true;
        return this._accuDrawSlice;
      }
  async _selectCadTool(toolId) {
      this._activeCadTool = toolId || 'orbit';

      // Detach 3D object manipulator if switching away from manipulate mode
      if (this._activeCadTool !== 'manipulate' && this._manipulator) {
        try { this._manipulator.detach?.(); } catch (e) {}
        this._manipulator = null;
      }

      if (this._activeCadTool === 'orbit') {
        if (this._accuDrawSlice && typeof this._accuDrawSlice.setTool === 'function') {
          try { this._accuDrawSlice.setTool(null); } catch (e) {}
        }
        if (this.app?.controls) this.app.controls.enabled = true;
        return;
      }

      if (this._activeCadTool === 'manipulate') {
        if (this._accuDrawSlice && typeof this._accuDrawSlice.setTool === 'function') {
          try { this._accuDrawSlice.setTool(null); } catch (e) {}
        }
        await this._ensureManipulatorLoaded();
        const target = this.intersected?.isMesh ? this.intersected : this.meshes[0];
        if (target && typeof globalThis.ScenePropKit !== 'undefined') {
          const threeCtx = {
            THREE: this.app.THREE,
            scene: this.app.scene,
            camera: this.app.camera,
            renderer: this.app.renderer,
            controls: this.app.controls
          };
          this._manipulator = globalThis.ScenePropKit.attachSmartManipulator(threeCtx, target, {
            label: target.name || 'Shape'
          });
        }
        return;
      }

      await this._ensureAccuDrawLoaded();
      if (this._accuDrawSlice && typeof this._accuDrawSlice.loadTool === 'function') {
        await this._accuDrawSlice.loadTool(this._activeCadTool, true);
      }
    }

  async _ensureManipulatorLoaded() {
        if (typeof LunoLoader !== 'undefined' && typeof LunoLoader.loadSlice === 'function') {
          await LunoLoader.loadSlice('manipulator');
          return;
        }
        if (typeof ThreeJSLoader !== 'undefined' && typeof ThreeJSLoader.loadScript === 'function') {
          const resolve = (p) => (typeof LunoLoader !== 'undefined' ? LunoLoader.resolveScriptUrl(p) : '/' + p);
          if (typeof globalThis.ScenePropKit === 'undefined') {
            await ThreeJSLoader.loadScript(resolve('Library/ScenePropKit.js'));
          }
          if (typeof globalThis.AccuDrawManipulator === 'undefined') {
            await ThreeJSLoader.loadScript(resolve('Library/AccuDrawManipulator.js'));
          }
        }
      }
  buildInto(THREE, parentObj, opts = {}) {
      this.app = opts.app || { THREE, scene: parentObj || new THREE.Group() };
      const group = this._buildDemoPrimitives(parentObj || this.app.scene, {
        includeGrid: opts.includeGrid === true,
        scale: opts.scale
      });
      this._randomizeColors();
      if (typeof globalThis.ScenePropKit !== 'undefined') {
        globalThis.ScenePropKit.registerProp(group, {
          id: (this.meta?.name || 'StarterTemplate').toLowerCase(),
          label: this.meta?.name || 'StarterTemplate'
        });
      }
      return group;
    }

  static getAssetSpec() {
      return {
        id: 'starter_template',
        name: 'StarterTemplate',
        category: 'exhibits',
        attachment: 'floor',
        seatable: true,
        supportSurfaces: [],
        defaultScale: 1.0,
        cameraHint: { dir: [0.52, 0.48, 0.85], orbitRad: 0 }
      };
    }

  static buildWirePreview(THREE, opts = {}) {
      const scale = opts.scale !== undefined ? opts.scale : 1.0;
      const grp = new THREE.Group();
      grp.name = 'StarterTemplateWirePreview';
      grp.scale.setScalar(scale);

      const mat = new THREE.MeshBasicMaterial({ color: 0x00f2fe, wireframe: true, transparent: true, opacity: 0.7 });
      const S = 0.72;
      const r = 0.88;
      const items = [
        new THREE.Mesh(new THREE.BoxGeometry(S, S, S), mat),
        new THREE.Mesh(new THREE.ConeGeometry(S * 0.52, S * 1.15, 10), mat),
        new THREE.Mesh(new THREE.SphereGeometry(S * 0.52, 10, 8), mat)
      ];
      items.forEach((m, idx) => {
        m.geometry.computeBoundingBox();
        const h = m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y;
        const ang = idx * ((Math.PI * 2) / 3) - Math.PI / 6;
        m.position.set(r * Math.cos(ang), h * 0.5, r * Math.sin(ang));
        grp.add(m);
      });
      return grp;
    }

  getLunoAppInfo() {
      return {
        name: this.meta?.name || 'StarterTemplate',
        activeView: this.activeView,
        enable3D: Boolean(this.enable3D),
        meshCount: Array.isArray(this.meshes) ? this.meshes.length : 0,
        meshNames: Array.isArray(this.meshes) ? this.meshes.map(m => m.name || m.type) : [],
        activeCadTool: this._activeCadTool,
        advancedViewLoaded: Boolean(this._advancedViewLoaded),
        extraDialogsCount: Array.isArray(this.extraDialogs) ? this.extraDialogs.length : 0
      };
    }

  onLunoBridgeActivity(detail) {
      if (!detail || !this._feedbackEl) return;
      if (detail.kind === 'exec-ok') {
        const stepTag = detail.stepId ? ` #${detail.stepId}` : '';
        this._feedbackEl.textContent = `🌙 Luno RUN: APP${stepTag} OK (${detail.ms}ms)`;
      } else if (detail.kind === 'exec-error') {
        this._feedbackEl.textContent = `❌ Luno RUN: APP error: ${detail.error || 'failed'}`;
      }
    }
}

globalThis.StarterTemplate = StarterTemplate;
if (typeof module !== 'undefined' && module.exports) module.exports = StarterTemplate;