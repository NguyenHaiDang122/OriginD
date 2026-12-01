import React, { useEffect, useMemo, useRef, useState } from "react";
import type {
  BuilderElement,
  DropPosition,
  DragItem,
  BuilderSiteSettings,
} from "../../types/builder";
import BuilderElementRenderer from "./BuilderElementRenderer";
import { BuilderCanvasProvider, type SnapGuideLine } from "./BuilderCanvasContext";
import { Plus, Eye, ArrowLeft } from "lucide-react";

interface BuilderCanvasProps {
  elements: BuilderElement[];
  selectedId: string | null;
  onSelectElement: (element: BuilderElement | null) => void;
  onDeleteElement: (id: string) => void;
  onDuplicateElement: (id: string) => void;
  onMoveUpElement: (id: string) => void;
  onMoveDownElement: (id: string) => void;
  onUpdateElement?: (id: string, updater: (el: BuilderElement) => BuilderElement, recordHistory?: boolean) => void;
  onDropItem: (item: DragItem, target: DropPosition) => void;
  siteSettings: BuilderSiteSettings;
  isPreview?: boolean;
  onExitPreview?: () => void;
}

export default function BuilderCanvas({
  elements,
  selectedId,
  onSelectElement,
  onDeleteElement,
  onDuplicateElement,
  onMoveUpElement,
  onMoveDownElement,
  onUpdateElement,
  onDropItem,
  siteSettings,
  isPreview = false,
  onExitPreview,
}: BuilderCanvasProps) {
  const [isRootDropOver, setIsRootDropOver] = useState(false);
  const [snapGuides, setSnapGuides] = useState<SnapGuideLine[]>([]);
  const [activeHud, setActiveHud] = useState<{ text: string; x: number; y: number } | null>(null);
  const outerScrollRef = useRef<HTMLDivElement | null>(null);
  const canvasRootRef = useRef<HTMLDivElement | null>(null);
  const [availableWidth, setAvailableWidth] = useState<number>(1200);

  useEffect(() => {
    const el = outerScrollRef.current;
    if (!el) return;

    const updateWidth = () => {
      const w = el.clientWidth;
      if (w > 0) setAvailableWidth(w);
    };

    updateWidth();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  const viewportWidth = Math.max(768, availableWidth);

  const canvasContextValue = useMemo(
    () => ({
      canvasRootRef,
      setSnapGuides,
      setActiveHud,
      deviceMode: "desktop" as const,
      viewportWidth,
      desktopReferenceWidth: viewportWidth,
      fitScale: 1,
    }),
    [viewportWidth]
  );

  const minCanvasHeight = useMemo(() => {
    return elements.reduce((max, el) => {
      if (el.styles.position === 'absolute') {
        const top = parseFloat(el.styles.top || '0') || 0;
        const height = parseFloat(el.styles.height || '0') || 160;
        return Math.max(max, top + height + 120);
      }
      return max;
    }, 0);
  }, [elements]);

  const handleRootDragOver = (e: React.DragEvent) => {
    if (isPreview) return;
    e.preventDefault();
    setIsRootDropOver(true);
  };

  const handleRootDragLeave = (e: React.DragEvent) => {
    if (isPreview) return;
    e.preventDefault();
    setIsRootDropOver(false);
  };

  const handleRootDrop = (e: React.DragEvent) => {
    if (isPreview) return;
    e.preventDefault();
    setIsRootDropOver(false);

    try {
      const dataStr = e.dataTransfer.getData("application/json");
      if (dataStr) {
        const item: DragItem = JSON.parse(dataStr);
        onDropItem(item, {
          parentId: null,
          targetIndex: elements.length,
          position: 'after',
        });
      }
    } catch {}
  };

  return (
    <div
      ref={outerScrollRef}
      onClick={() => onSelectElement(null)}
      className="flex-1 bg-slate-950 overflow-y-auto overflow-x-hidden flex flex-col items-center custom-scrollbar relative"
      style={{
        backgroundImage: !isPreview
          ? 'radial-gradient(rgba(255, 255, 255, 0.05) 1px, transparent 1px)'
          : undefined,
        backgroundSize: '24px 24px',
      }}
    >
      {/* Floating Preview Banner */}
      {isPreview && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-slate-900/90 border border-white/20 backdrop-blur-xl px-4 py-2 rounded-full shadow-2xl flex items-center gap-3 text-xs text-white">
          <span className="flex items-center gap-1.5 font-semibold text-emerald-400">
            <Eye size={14} />
            <span>Chế độ Xem Trước (Preview)</span>
          </span>
          <span className="text-white/40">|</span>
          <button
            type="button"
            onClick={onExitPreview}
            className="flex items-center gap-1 font-bold text-indigo-400 hover:text-indigo-300 transition"
          >
            <ArrowLeft size={14} />
            <span>Thoát Xem Trước</span>
          </button>
        </div>
      )}

      {/* Viewport Canvas */}
      <div
        style={{
          width: '100%',
          maxWidth: '100%',
          fontFamily: siteSettings.fontFamily || 'Inter, sans-serif',
          backgroundColor: siteSettings.backgroundColor || '#090d16',
        }}
        className="w-full min-h-[calc(100vh-3.5rem)] flex flex-col relative text-white shrink-0 transition-all duration-300"
      >

        {/* Empty Canvas Placeholder */}
        {elements.length === 0 ? (
          isPreview ? (
            <div className="flex-1" />
          ) : (
            <div
              onDragOver={handleRootDragOver}
              onDragLeave={handleRootDragLeave}
              onDrop={handleRootDrop}
              className={`flex-1 m-8 border-2 border-dashed rounded-3xl flex flex-col items-center justify-center p-12 text-center transition ${
                isRootDropOver
                  ? 'border-indigo-400 bg-indigo-500/10 scale-99'
                  : 'border-white/15 bg-white/[0.02] hover:border-white/25'
              }`}
            >
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-4">
                <Plus size={32} />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Trang web của bạn đang trống</h3>
              <p className="text-sm text-white/50 max-w-md leading-relaxed mb-6">
                Kéo các thành phần từ thanh công cụ bên trái (Section, Banner, Tiêu đề, v.v.) vào khu vực này để bắt đầu thiết kế website.
              </p>
              <div className="flex items-center gap-2 text-xs text-indigo-400/80 bg-indigo-500/10 px-4 py-2 rounded-xl border border-indigo-500/20">
                <span>💡 Mẹo: Bắt đầu bằng một Section hoặc Banner</span>
              </div>
            </div>
          )
        ) : (
          <BuilderCanvasProvider value={canvasContextValue}>
            <div
              ref={canvasRootRef}
              onDragOver={handleRootDragOver}
              onDragLeave={handleRootDragLeave}
              onDrop={handleRootDrop}
              style={{
                minHeight: minCanvasHeight > 0 ? `${minCanvasHeight}px` : undefined,
              }}
              className="flex-1 flex flex-col relative"
            >
              {/* Elements list */}
              {elements.map((elem, idx) => (
                <BuilderElementRenderer
                  key={elem.id}
                  element={elem}
                  selectedId={selectedId}
                  isEditor={!isPreview}
                  onSelect={(selectedElem) => onSelectElement(selectedElem)}
                  onDelete={onDeleteElement}
                  onDuplicate={onDuplicateElement}
                  onMoveUp={onMoveUpElement}
                  onMoveDown={onMoveDownElement}
                  onUpdateElement={onUpdateElement}
                  onDropItem={onDropItem}
                  parentId={null}
                  index={idx}
                  totalSiblings={elements.length}
                />
              ))}

              {/* Figma-style Smart Alignment Guides */}
              {!isPreview &&
                snapGuides.map((g, idx) => (
                  <div
                    key={idx}
                    style={
                      g.axis === 'x'
                        ? {
                            left: `${g.pos}px`,
                            top: `${g.start}px`,
                            height: `${Math.max(0, g.end - g.start)}px`,
                            width: '1px',
                          }
                        : {
                            top: `${g.pos}px`,
                            left: `${g.start}px`,
                            width: `${Math.max(0, g.end - g.start)}px`,
                            height: '1px',
                          }
                    }
                    className="absolute bg-rose-500 pointer-events-none z-[120] shadow-[0_0_8px_rgba(244,63,94,0.85)]"
                  />
                ))}

              {/* Live Drag / Resize Coordinates Pill */}
              {!isPreview && activeHud && (
                <div
                  style={{
                    left: `${Math.max(8, activeHud.x)}px`,
                    top: `${Math.max(8, activeHud.y)}px`,
                  }}
                  className="absolute -translate-y-full -mt-2 px-2.5 py-1 rounded-md bg-indigo-600 text-white text-[11px] font-mono font-bold shadow-xl pointer-events-none z-[130] whitespace-nowrap"
                >
                  {activeHud.text}
                </div>
              )}

              {/* Root bottom drop zone indicator */}
              {!isPreview && isRootDropOver && (
                <div className="m-4 py-6 border-2 border-dashed border-indigo-400 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-300 text-xs font-semibold animate-pulse">
                  Thả phần tử vào cuối trang web
                </div>
              )}
            </div>
          </BuilderCanvasProvider>
        )}
      </div>
    </div>
  );
}
