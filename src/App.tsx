import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Aperture, ArrowDownToLine, ArrowLeftRight, Check, ChevronDown, CircleHelp,
  FileImage, FolderOpen, ImagePlus, Maximize2, Minus, Plus, RotateCcw,
  Scan, Settings2, Sparkles, Upload, X, ZoomIn, ZoomOut
} from 'lucide-react';

type Mode = 'spline' | 'polygon' | 'pixel';
type Clustering = 'color' | 'binary' | 'watershed';
type View = 'compare' | 'vector' | 'outlines';
type Panel = 'background' | 'palette' | 'regions' | 'geometry' | 'corners';

type WorkerMessage =
  | { type: 'progress'; id: string; stage: string; progress: number }
  | { type: 'complete'; id: string; svg: string; width: number; height: number }
  | { type: 'error'; id: string; message: string };

const PRESETS = [2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 48, 64];
const MAX_IMAGE_PIXELS = 20_000_000;

export default function App() {
  const [file, setFile] = useState<File | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [svg, setSvg] = useState('');
  const [committedSvg, setCommittedSvg] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [maxColors, setMaxColors] = useState(20);
  const [draftColors, setDraftColors] = useState(20);
  const [paletteEditing, setPaletteEditing] = useState(false);
  const [mode, setMode] = useState<Mode>('spline');
  const [clustering, setClustering] = useState<Clustering>('color');
  const [speckle, setSpeckle] = useState(4);
  const [simplify, setSimplify] = useState(0);
  const [watershedDetail, setWatershedDetail] = useState(128);
  const [view, setView] = useState<View>('vector');
  const [panel, setPanel] = useState<Panel>('palette');
  const [zoom, setZoom] = useState(100);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const workerRef = useRef<Worker | null>(null);
  const jobRef = useRef('');
  const sourceKeyRef = useRef('');
  const workerSourceKeyRef = useRef('');

  const createWorker = useCallback(() => {
    const instance = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
    workerRef.current = instance;
    instance.onmessage = (event: MessageEvent<WorkerMessage>) => {
      const data = event.data;
      if (data.id !== jobRef.current) return;
      if (data.type === 'progress') {
        setProgress(data.progress);
        setStage(data.stage);
      } else if (data.type === 'complete') {
        setHistory(previous => previous[previous.length - 1] === data.svg ? previous : [...previous, data.svg].slice(-30));
        setFuture([]);
        setSvg(data.svg);
        setCommittedSvg(data.svg);
        setWidth(data.width);
        setHeight(data.height);
        setProgress(100);
        setStage('Vectorization complete');
        setBusy(false);
        setPaletteEditing(false);
      } else if (data.type === 'error') {
        setError(data.message);
        setBusy(false);
      }
    };
    instance.onerror = () => {
      setError('The vector engine worker stopped unexpectedly. Please try the conversion again.');
      setBusy(false);
    };
    return instance;
  }, []);

  useEffect(() => {
    createWorker();
    return () => workerRef.current?.terminate();
  }, [createWorker]);

  const runConversion = useCallback(async (imageFile: File, colors: number, currentMode: Mode, overrides: Partial<{ clustering: Clustering; speckle: number; simplify: number; watershedDetail: number }> = {}, requestedSourceKey = sourceKeyRef.current) => {
    const id = crypto.randomUUID();
    jobRef.current = id;
    setBusy(true);
    setError('');
    setProgress(4);
    setStage('Preparing image');
    const config = {
      id, maxColors: colors, mode: currentMode,
      clustering: overrides.clustering ?? clustering,
      speckle: overrides.speckle ?? speckle,
      simplify: overrides.simplify ?? simplify,
      watershedDetail: overrides.watershedDetail ?? watershedDetail
    };
    try {
      const activeWorker = workerRef.current ?? createWorker();
      if (workerSourceKeyRef.current === requestedSourceKey && requestedSourceKey) {
        activeWorker.postMessage({ type: 'render', ...config, sourceKey: requestedSourceKey });
        return;
      }
      setStage('Decoding image');
      const bitmap = await createImageBitmap(imageFile);
      if (jobRef.current !== id) {
        bitmap.close();
        return;
      }
      const pixelCount = bitmap.width * bitmap.height;
      if (pixelCount > MAX_IMAGE_PIXELS) {
        bitmap.close();
        throw new Error(`This image is ${pixelCount.toLocaleString()} pixels. The current browser safety limit is ${MAX_IMAGE_PIXELS.toLocaleString()} pixels. Resize or crop it before conversion.`);
      }
      activeWorker.postMessage({ type: 'load', ...config, bitmap, sourceKey: requestedSourceKey }, [bitmap]);
      workerSourceKeyRef.current = requestedSourceKey;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not decode this image.');
      setBusy(false);
    }
  }, [createWorker, clustering, speckle, simplify, watershedDetail]);

  const loadFile = useCallback((next: File) => {
    if (!next.type.startsWith('image/')) {
      setError('Please select a supported image file.');
      return;
    }
    if (next.size > 30 * 1024 * 1024) {
      setError('This MVP currently limits uploads to 30 MB.');
      return;
    }
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    const url = URL.createObjectURL(next);
    const sourceKey = crypto.randomUUID();
    sourceKeyRef.current = sourceKey;
    workerSourceKeyRef.current = '';
    setFile(next);
    setSourceUrl(url);
    setSvg('');
    setCommittedSvg('');
    setHistory([]);
    setFuture([]);
    setZoom(100);
    setView('vector');
    setPanel('palette');
    runConversion(next, maxColors, mode, {}, sourceKey);
  }, [sourceUrl, runConversion, maxColors, mode]);

  useEffect(() => () => {
    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  }, [sourceUrl]);

  const changeColors = (value: number) => {
    setDraftColors(value);
    if (file) runConversion(file, value, mode);
  };

  const beginPaletteEdit = () => {
    setDraftColors(maxColors);
    setPaletteEditing(true);
  };

  const applyPalette = () => {
    setMaxColors(draftColors);
    setCommittedSvg(svg);
    setPaletteEditing(false);
  };

  const discardPalette = () => {
    setSvg(committedSvg);
    setDraftColors(maxColors);
    setPaletteEditing(false);
  };

  const downloadSvg = () => {
    if (!svg) return;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, 'vectorarin-artwork.svg');
  };

  const downloadPng = async () => {
    if (!svg) return;
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    try {
      const image = new Image();
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas is unavailable.');
      ctx.drawImage(image, 0, 0);
      canvas.toBlob(blob => blob && downloadBlob(blob, 'vectorarin-artwork.png'), 'image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  const undo = () => {
    if (history.length < 2) return;
    const current = history[history.length - 1];
    const previous = history[history.length - 2];
    setHistory(history.slice(0, -1));
    setFuture(items => [...items, current]);
    setSvg(previous);
    setCommittedSvg(previous);
    setError('');
  };

  const redo = () => {
    if (!future.length) return;
    const next = future[future.length - 1];
    setFuture(future.slice(0, -1));
    setHistory(items => [...items, next].slice(-30));
    setSvg(next);
    setCommittedSvg(next);
    setError('');
  };

  const cancel = () => {
    // WASM conversion is synchronous; terminate the worker to interrupt it.
    workerRef.current?.terminate();
    workerRef.current = createWorker();
    workerSourceKeyRef.current = '';
    jobRef.current = crypto.randomUUID();
    setBusy(false);
    setProgress(0);
    setStage('Cancelled');
  };

  const svgUrl = useMemo(() => svg ? URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })) : '', [svg]);
  useEffect(() => () => { if (svgUrl) URL.revokeObjectURL(svgUrl); }, [svgUrl]);

  const openPicker = () => fileInput.current?.click();

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={e => { e.preventDefault(); setFile(null); setSvg(''); }}>
          <span className="brand-mark"><Aperture size={21}/></span>
          <span>VECTOR<span className="brand-accent">ARIN</span><small>RASTER TO VECTOR STUDIO</small></span>
        </a>
        <div className="topbar-center"><span className="live-dot"/> LOCAL PROCESSING <span className="topbar-sep">/</span> VTRACER ENGINE</div>
        <div className="topbar-actions">
          {file && <span className="filename"><FileImage size={14}/>{file.name}</span>}
          <button className="icon-button" title="Help"><CircleHelp size={17}/></button>
          <button className="icon-button" title="Settings"><Settings2 size={17}/></button>
        </div>
      </header>

      {!file ? (
        <main className="landing">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={14}/> RASTER INTELLIGENCE, VECTOR PRECISION</div>
            <h1>Pixels in.<br/><em>Possibilities out.</em></h1>
            <p>Turn raster artwork into clean, scalable vector graphics. Your images stay on your device — conversion runs locally in your browser.</p>
            <div className="hero-actions">
              <button className="primary-button" onClick={openPicker}><Upload size={17}/> Upload an image</button>
              <span>PNG · JPG · WEBP · BMP · GIF</span>
            </div>
            <div className="trust-note"><span className="live-dot"/> No upload to external servers</div>
          </div>
          <div className={`dropzone ${dragging ? 'dragging' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={e => { e.preventDefault(); setDragging(false); const next = e.dataTransfer.files[0]; if (next) loadFile(next); }}
            onClick={openPicker} role="button" tabIndex={0}
            onKeyDown={e => e.key === 'Enter' && openPicker()}>
            <div className="drop-icon"><ImagePlus size={34}/></div>
            <h2>Drop your artwork here</h2>
            <p>or <span>browse files</span> from your computer</p>
            <div className="drop-footer"><FolderOpen size={15}/> Maximum file size 30 MB <span>•</span> Local processing</div>
          </div>
          <div className="landing-foot"><span>BUILT FOR DESIGNERS</span><span>PRIVATE BY DESIGN</span><span>POWERED BY OPEN SOURCE</span></div>
          <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp,image/bmp,image/gif" hidden onChange={e => { const next = e.target.files?.[0]; if (next) loadFile(next); }}/>
        </main>
      ) : (
        <main className="editor">
          <div className="editor-toolbar">
            <div className="view-tabs">
              {(['compare','vector','outlines'] as View[]).map(v => <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>{v}</button>)}
            </div>
            <div className="view-controls">
              <button className="icon-button" title="Zoom out" onClick={() => setZoom(z => Math.max(10, z - 10))}><ZoomOut size={16}/></button>
              <span className="zoom-label">{zoom}%</span>
              <button className="icon-button" title="Zoom in" onClick={() => setZoom(z => Math.min(400, z + 10))}><ZoomIn size={16}/></button>
              <button className="icon-button" title="Reset zoom" onClick={() => setZoom(100)}><Maximize2 size={16}/></button>
              <span className="toolbar-divider"/>
              <button className="secondary-button" onClick={downloadPng}><FileImage size={15}/> PNG</button>
              <button className="primary-button compact" onClick={downloadSvg}><ArrowDownToLine size={15}/> SVG</button>
            </div>
          </div>
          <div className="editor-body">
            <aside className="sidebar">
              <div className="sidebar-heading">REFINE RESULT</div>
              {([
                ['background','Background',Scan],
                ['palette','Palette',Sparkles],
                ['regions','Regions',Aperture],
                ['geometry','Geometry',Settings2],
                ['corners','Corners',RotateCcw]
              ] as const).map(([key,label,Icon]) =>
                <button key={key} className={`panel-tab ${panel === key ? 'selected' : ''}`} onClick={() => setPanel(key)}>
                  <Icon size={17}/><span>{label}</span>{key === panel && <span className="tab-indicator"/>}
                </button>
              )}
              <div className="sidebar-bottom">
                <div className="history-row"><button className="icon-button" title="Undo" aria-label="Undo" disabled={history.length < 2 || busy} onClick={undo}><RotateCcw size={16}/></button><button className="icon-button" title="Redo" aria-label="Redo" disabled={!future.length || busy} onClick={redo}><RotateCcw size={16} className="flip"/></button></div>
                <button className="secondary-button full" onClick={() => { setFile(null); setSvg(''); }}><Upload size={15}/> New image</button>
              </div>
            </aside>
            <section className="workspace">
              {busy && <div className="processing-banner"><div className="spinner"/><div><strong>{stage || 'Processing image'}</strong><span>{progress}%</span></div><button onClick={cancel}><X size={15}/></button><div className="progress-track"><i style={{ width: `${progress}%` }}/></div></div>}
              {error && <div className="error-banner">{error}<button onClick={() => setError('')}><X size={14}/></button></div>}
              <div className={`canvas-stage ${view === 'outlines' ? 'outline-stage' : ''}`}>
                <div className="canvas-content" style={{ transform: `scale(${zoom / 100})` }}>
                  {view === 'compare' ? <div className="compare-grid">
                    <div><span className="canvas-label">ORIGINAL</span><img src={sourceUrl} alt="Original artwork"/></div>
                    <div><span className="canvas-label">VECTOR</span>{svgUrl && <img src={svgUrl} alt="Vector result"/>}</div>
                  </div> : view === 'vector' ? (svgUrl ? <img className="vector-image" src={svgUrl} alt="Vectorized artwork"/> : <div className="empty-canvas">Preparing vector preview…</div>) :
                    (svgUrl ? <img className="vector-image outline-image" src={svgUrl} alt="Vector outlines"/> : <div className="empty-canvas">Preparing vector preview…</div>)}
                </div>
                <div className="canvas-meta">{width} × {height} px <span>·</span> {maxColors} colors <span>·</span> {mode}</div>
              </div>
            </section>
            <aside className="properties">
              {paletteEditing ? (
                <>
                  <div className="properties-title"><div><small>PALETTE</small><h3>Edit palette</h3></div><button className="icon-button" onClick={discardPalette}><X size={17}/></button></div>
                  <div className="draft-actions"><button className="secondary-button" onClick={discardPalette}>Discard</button><button className="primary-button compact" onClick={applyPalette}><Check size={14}/> Apply</button></div>
                  <div className="property-section"><label>Maximum colors <strong>{draftColors}</strong></label><input type="range" min="2" max="64" value={draftColors} onChange={e => changeColors(Number(e.target.value))}/></div>
                  <div className="property-section"><label>Palette presets</label><div className="preset-grid">{PRESETS.map(n => <button key={n} className={draftColors === n ? 'chosen' : ''} onClick={() => changeColors(n)}>{n}</button>)}</div></div>
                </>
              ) : (
                <>
                  <div className="properties-title"><div><small>REFINEMENT</small><h3>{panel}</h3></div><button className="icon-button"><ChevronDown size={17}/></button></div>
                  {panel === 'palette' ? <>
                    <div className="property-section"><div className="section-row"><label>Color palette</label><span>{maxColors} colors</span></div><p className="muted">Reduce the number of colors to simplify your vector artwork.</p><button className="primary-button full" onClick={beginPaletteEdit}>Edit palette</button></div>
                    <div className="property-section"><label>Curve fitting</label><div className="mode-options">{(['spline','polygon','pixel'] as Mode[]).map(m => <button key={m} className={mode === m ? 'chosen' : ''} onClick={() => { setMode(m); if (file) runConversion(file, maxColors, m); }}>{m}</button>)}</div></div>
                  </> : panel === 'regions' ? <>
                    <div className="property-section"><label>Segmentation strategy</label><div className="mode-options">{(['color','watershed','binary'] as Clustering[]).map(c => <button key={c} className={clustering === c ? 'chosen' : ''} onClick={() => { setClustering(c); if (file) runConversion(file, maxColors, mode, { clustering: c }); }}>{c}</button>)}</div><p className="muted">Color clustering suits flat artwork; watershed can preserve finer region boundaries; binary is for high-contrast artwork.</p></div>
                    {clustering === 'watershed' && <div className="property-section"><label>Watershed detail <strong>{watershedDetail}</strong></label><input type="range" min="16" max="256" step="8" value={watershedDetail} onChange={e => { const v = Number(e.target.value); setWatershedDetail(v); if (file) runConversion(file, maxColors, mode, { watershedDetail: v }); }}/></div>}
                    <div className="property-section"><label>Speckle filtering <strong>{speckle}</strong></label><input type="range" min="0" max="16" value={speckle} onChange={e => { const v = Number(e.target.value); setSpeckle(v); if (file) runConversion(file, maxColors, mode, { speckle: v }); }}/><p className="muted">Removes small isolated regions. Higher values remove more detail.</p></div>
                  </> : panel === 'geometry' ? <>
                    <div className="property-section"><label>Curve simplification <strong>{simplify.toFixed(1)} px</strong></label><input type="range" min="0" max="4" step="0.1" value={simplify} onChange={e => { const v = Number(e.target.value); setSimplify(v); if (file) runConversion(file, maxColors, mode, { simplify: v }); }}/><p className="muted">Simplifies fitted spline curves within the selected tolerance. Set to zero to disable.</p></div>
                    <div className="property-section"><label>Output optimization</label><p className="muted">The engine currently uses its standard SVG optimization pass.</p></div>
                  </> : <div className="future-panel"><div className="future-icon"><Sparkles size={21}/></div><h4>{panel[0].toUpperCase() + panel.slice(1)} tools</h4><p>Interactive editing of individual boundaries and corners requires the next document-editing layer.</p><span>IN DEVELOPMENT</span></div>}
                  <div className="property-footer"><span>VECTORARIN ENGINE</span><span>v0.1.0</span></div>
                </>
              )}
            </aside>
          </div>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={e => { const next = e.target.files?.[0]; if (next) loadFile(next); }}/>
        </main>
      )}
      {busy && !file && <div className="modal-backdrop"><div className="upload-modal"><div className="spinner"/><h3>Processing artwork</h3><p>{stage}</p></div></div>}
      <footer className="app-footer"><span>VECTORARIN © 2027</span><span>LOCAL-FIRST VECTOR GRAPHICS</span><span>RUST · WASM · REACT</span></footer>
    </div>
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
