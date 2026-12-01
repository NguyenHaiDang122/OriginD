import React, { useState, useRef, useEffect } from "react";
import type {
  BuilderElement,
  DeviceMode,
  DropPosition,
  DragItem,
} from "../../types/builder";
import DynamicIcon from "./DynamicIcon";
import InlineEditableText from "./InlineEditableText";
import { useBuilderCanvasContext, type SnapGuideLine } from "./BuilderCanvasContext";
import { getResponsiveAbsoluteBox, getResponsiveElementStyles } from "../../utils/builderResponsive";
import {
  Copy,
  Trash2,
  ChevronUp,
  ChevronDown,
  GripVertical,
  Plus,
  Move,
  Check,
  Star,
  Send,
  CheckCircle2,
  Zap,
  Type,
} from "lucide-react";

interface BuilderElementRendererProps {
  element: BuilderElement;
  isSelected?: boolean;
  selectedId?: string | null;
  isEditor?: boolean;
  onSelect?: (element: BuilderElement, e: React.MouseEvent) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onMoveUp?: (id: string) => void;
  onMoveDown?: (id: string) => void;
  onUpdateElement?: (id: string, updater: (el: BuilderElement) => BuilderElement, recordHistory?: boolean) => void;
  onDropItem?: (item: DragItem, target: DropPosition) => void;
  draggedItem?: DragItem | null;
  parentId?: string | null;
  index?: number;
  totalSiblings?: number;
}

type ResizeDirection = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w';

// Convert common YouTube or Vimeo links to embed URLs
function getEmbedVideoUrl(url: string): { type: 'youtube' | 'vimeo' | 'mp4'; embedUrl: string } {
  if (!url) return { type: 'mp4', embedUrl: '' };

  const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (ytMatch && ytMatch[1]) {
    return {
      type: 'youtube',
      embedUrl: `https://www.youtube.com/embed/${ytMatch[1]}`,
    };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/([^\/]*)\/videos\/|album\/(\d+)\/video\/|video\/|)(\d+)/);
  if (vimeoMatch && vimeoMatch[3]) {
    return {
      type: 'vimeo',
      embedUrl: `https://player.vimeo.com/video/${vimeoMatch[3]}`,
    };
  }

  return { type: 'mp4', embedUrl: url };
}

// Countdown timer display component
function CountdownTimerDisplay({
  targetDate,
  deviceMode = 'desktop',
}: {
  targetDate?: string;
  deviceMode?: DeviceMode;
}) {
  const [timeLeft, setTimeLeft] = useState<{ d: number; h: number; m: number; s: number }>({
    d: 3,
    h: 12,
    m: 45,
    s: 20,
  });

  useEffect(() => {
    const calc = () => {
      const target = targetDate ? new Date(targetDate).getTime() : Date.now() + 3 * 86400000;
      const diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / (1000 * 60 * 60 * 24));
      const h = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ d, h, m, s });
    };
    calc();
    const interval = setInterval(calc, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  const isMobile = deviceMode === 'mobile';

  return (
    <div className={`flex items-center justify-center ${isMobile ? 'gap-2 my-4' : 'gap-4 my-6'} flex-wrap`}>
      {[
        { val: timeLeft.d, label: 'Ngày' },
        { val: timeLeft.h, label: 'Giờ' },
        { val: timeLeft.m, label: 'Phút' },
        { val: timeLeft.s, label: 'Giây' },
      ].map((item, idx) => (
        <div key={idx} className="flex flex-col items-center">
          <div
            className={`${
              isMobile ? 'w-14 h-14 rounded-xl text-xl' : 'w-20 h-20 rounded-2xl text-3xl'
            } bg-slate-900/90 border border-white/20 flex items-center justify-center font-black text-amber-400 font-mono shadow-2xl backdrop-blur-md`}
          >
            {String(item.val).padStart(2, '0')}
          </div>
          <span className={`${isMobile ? 'text-[10px]' : 'text-xs'} font-semibold text-white/60 mt-1.5 uppercase tracking-wider`}>
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}

// Collapsible FAQ Accordion component
function FaqAccordion({
  items,
  isEditor,
  onUpdateItem,
  onEditingChange,
}: {
  items: any[];
  isEditor: boolean;
  onUpdateItem?: (idx: number, field: 'q' | 'a', val: string, commit?: boolean) => void;
  onEditingChange?: (editing: boolean) => void;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="w-full max-w-3xl mx-auto space-y-3">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div
            key={idx}
            className="rounded-2xl border border-white/10 bg-white/5 hover:border-white/20 overflow-hidden transition"
          >
            <button
              type="button"
              onClick={(e) => {
                if (isEditor) e.stopPropagation();
                setOpenIndex(isOpen ? null : idx);
              }}
              className="w-full p-4 sm:p-5 flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-white hover:text-indigo-300 transition"
            >
              <InlineEditableText
                as="span"
                value={item.q || `Câu hỏi ${idx + 1}`}
                isEditor={isEditor}
                onChange={(val) => onUpdateItem?.(idx, 'q', val, false)}
                onCommit={(val) => onUpdateItem?.(idx, 'q', val, true)}
                onEditingChange={onEditingChange}
                className="flex-1"
              />
              <ChevronDown
                size={18}
                className={`shrink-0 text-white/50 transition-transform duration-200 ${
                  isOpen ? 'rotate-180 text-indigo-400' : ''
                }`}
              />
            </button>
            {isOpen && (
              <div className="px-4 pb-5 sm:px-5 text-xs sm:text-sm text-white/70 leading-relaxed border-t border-white/5 pt-3">
                <InlineEditableText
                  as="div"
                  multiline
                  value={item.a || 'Nội dung giải đáp chi tiết...'}
                  isEditor={isEditor}
                  onChange={(val) => onUpdateItem?.(idx, 'a', val, false)}
                  onCommit={(val) => onUpdateItem?.(idx, 'a', val, true)}
                  onEditingChange={onEditingChange}
                  className="whitespace-pre-line"
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// Lead Capture Form component
function LeadCaptureForm({
  props,
  isEditor,
  deviceMode = 'desktop',
  onUpdateProp,
  onEditingChange,
}: {
  props: any;
  isEditor: boolean;
  deviceMode?: DeviceMode;
  onUpdateProp?: (key: string, val: any, commit?: boolean) => void;
  onEditingChange?: (editing: boolean) => void;
}) {
  const isMobile = deviceMode === 'mobile';
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', message: '' });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditor) return;
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 4000);
  };

  return (
    <div className={`w-full ${isMobile ? 'text-center' : 'text-left'}`}>
      {props.badge && (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-3">
          <InlineEditableText
            as="span"
            value={props.badge}
            isEditor={isEditor}
            onChange={(val) => onUpdateProp?.('badge', val, false)}
            onCommit={(val) => onUpdateProp?.('badge', val, true)}
            onEditingChange={onEditingChange}
          />
        </div>
      )}
      <InlineEditableText
        as="h3"
        multiline
        value={props.title || 'Đăng Ký Tư Vấn'}
        isEditor={isEditor}
        onChange={(val) => onUpdateProp?.('title', val, false)}
        onCommit={(val) => onUpdateProp?.('title', val, true)}
        onEditingChange={onEditingChange}
        className={`${isMobile ? 'text-lg' : 'text-2xl'} font-bold text-white mb-2`}
      />
      <InlineEditableText
        as="p"
        multiline
        value={props.subtitle || 'Để lại thông tin...'}
        isEditor={isEditor}
        onChange={(val) => onUpdateProp?.('subtitle', val, false)}
        onCommit={(val) => onUpdateProp?.('subtitle', val, true)}
        onEditingChange={onEditingChange}
        className={`${isMobile ? 'text-xs' : 'text-sm'} text-white/60 mb-6`}
      />

      {submitted ? (
        <div className="p-6 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-sm font-semibold flex items-center justify-center gap-2">
          <CheckCircle2 size={20} />
          <span>{props.successMessage || 'Gửi thông tin thành công!'}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <input
            type="text"
            required
            placeholder={props.namePlaceholder || 'Họ và tên của bạn'}
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className={`w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 ${isMobile ? 'text-xs' : 'text-sm'} text-white placeholder-white/40 focus:outline-none focus:border-indigo-500 transition`}
          />
          <div className={`grid ${isMobile ? 'grid-cols-1' : 'grid-cols-2'} gap-3.5`}>
            <input
              type="tel"
              required
              placeholder={props.phonePlaceholder || 'Số điện thoại'}
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className={`w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 ${isMobile ? 'text-xs' : 'text-sm'} text-white placeholder-white/40 focus:outline-none focus:border-indigo-500 transition`}
            />
            <input
              type="email"
              placeholder={props.emailPlaceholder || 'Email'}
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className={`w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 ${isMobile ? 'text-xs' : 'text-sm'} text-white placeholder-white/40 focus:outline-none focus:border-indigo-500 transition`}
            />
          </div>
          <textarea
            rows={3}
            placeholder={props.messagePlaceholder || 'Nội dung hoặc câu hỏi...'}
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs sm:text-sm text-white placeholder-white/40 focus:outline-none focus:border-indigo-500 transition resize-none"
          />
          <button
            type="submit"
            className="w-full py-3.5 px-6 rounded-xl border border-white/25 bg-white/10 hover:bg-white/20 hover:border-white/40 text-white font-semibold text-sm shadow-lg backdrop-blur-xl transition transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer flex items-center justify-center gap-2"
          >
            <Send size={16} />
            <InlineEditableText
              as="span"
              value={props.buttonText || 'Gửi Thông Tin Ngay'}
              isEditor={isEditor}
              onChange={(val) => onUpdateProp?.('buttonText', val, false)}
              onCommit={(val) => onUpdateProp?.('buttonText', val, true)}
              onEditingChange={onEditingChange}
            />
          </button>
        </form>
      )}
    </div>
  );
}

export default function BuilderElementRenderer({
  element,
  isSelected: propsIsSelected = false,
  selectedId,
  isEditor = false,
  onSelect,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onUpdateElement,
  onDropItem,
  draggedItem = null,
  parentId = null,
  index = 0,
  totalSiblings = 1,
}: BuilderElementRendererProps) {
  const isSelected = selectedId !== undefined ? selectedId === element.id : propsIsSelected;
  const [dropHoverPosition, setDropHoverPosition] = useState<'before' | 'after' | 'inside' | null>(null);
  const [isSelfDragging, setIsSelfDragging] = useState(false);

  const { type, props, styles, children } = element;
  const isAbsolute = styles.position === 'absolute';

  const elementRef = useRef<HTMLDivElement>(null);
  const canvasCtx = useBuilderCanvasContext();
  const deviceMode: DeviceMode = canvasCtx?.deviceMode || 'desktop';
  const viewportWidth = canvasCtx?.viewportWidth || 1280;
  const desktopReferenceWidth = canvasCtx?.desktopReferenceWidth || 960;
  const fitScale = canvasCtx?.fitScale || 1;
  const isMobileView = deviceMode === 'mobile';
  const isTabletView = deviceMode === 'tablet';
  const isDesktopView = deviceMode === 'desktop';

  const responsiveBox = isAbsolute
    ? getResponsiveAbsoluteBox(styles, type, deviceMode, viewportWidth, desktopReferenceWidth)
    : null;
  const effStyles = getResponsiveElementStyles(styles, type, deviceMode, viewportWidth, desktopReferenceWidth);

  // Inline text editing state
  const [isEditingText, setIsEditingText] = useState(false);
  const [inlineEditTrigger, setInlineEditTrigger] = useState(0);

  // Free-form Drag & Resize State
  const [isFreeDragging, setIsFreeDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const suppressNextClickRef = useRef(false);

  // Helper to update top-level prop cleanly
  const updateProp = (key: string, val: any, commit = false) => {
    if (!onUpdateElement) return;
    onUpdateElement(
      element.id,
      (el) => ({
        ...el,
        props: {
          ...el.props,
          [key]: val,
        },
      }),
      commit
    );
  };

  // Helper to update an object item inside a props array immutably
  const updateArrayItemField = (
    arrayKey: string,
    itemIdx: number,
    fieldKey: string,
    val: any,
    commit = false
  ) => {
    if (!onUpdateElement) return;
    onUpdateElement(
      element.id,
      (el) => {
        const list = Array.isArray(el.props[arrayKey]) ? el.props[arrayKey] : [];
        return {
          ...el,
          props: {
            ...el.props,
            [arrayKey]: list.map((item: any, idx: number) =>
              idx === itemIdx ? { ...item, [fieldKey]: val } : item
            ),
          },
        };
      },
      commit
    );
  };

  // Figma-smooth 60fps drag with magnetic alignment guides
  const startFigmaDrag = (e: React.MouseEvent, requireThreshold: boolean) => {
    if (!isEditor || !onUpdateElement || isEditingText || e.button !== 0) return;

    const targetEl = e.target as HTMLElement | null;
    if (
      targetEl?.closest('[contenteditable="true"], input, textarea, select, [data-builder-control="true"]')
    ) {
      return;
    }

    e.stopPropagation();
    e.preventDefault();

    const domEl = elementRef.current;
    if (!domEl) return;

    const parentEl = (domEl.offsetParent as HTMLElement) || domEl.parentElement || document.body;
    const parentRect = parentEl.getBoundingClientRect();

    // For inline elements (button/icon) still in flow, measure the actual visual box rather than full-width block wrapper
    const visualEl =
      !isAbsolute && (type === 'button' || type === 'icon')
        ? ((domEl.querySelector(':scope > a, :scope > div') as HTMLElement) || domEl)
        : domEl;
    const elemRect = visualEl.getBoundingClientRect();

    const parsedLeft = parseFloat(styles.left || '');
    const parsedTop = parseFloat(styles.top || '');
    const initialLeft =
      isAbsolute && Number.isFinite(parsedLeft)
        ? (responsiveBox ? parseFloat(responsiveBox.left) : parsedLeft)
        : Math.round((elemRect.left - parentRect.left) / fitScale);
    const initialTop =
      isAbsolute && Number.isFinite(parsedTop)
        ? (responsiveBox ? parseFloat(responsiveBox.top) : parsedTop)
        : Math.round((elemRect.top - parentRect.top) / fitScale);

    const elemWidth = Math.max(1, Math.round(elemRect.width / fitScale));
    const elemHeight = Math.max(1, Math.round(elemRect.height / fitScale));
    const preservedWidth =
      type === 'button' || type === 'icon'
        ? styles.width || 'fit-content'
        : styles.width || `${elemWidth}px`;

    // Wrapper offset if visualEl was inside domEl (e.g. centered button in flow)
    const domRect = domEl.getBoundingClientRect();
    const wrapperOffsetX = isAbsolute ? 0 : Math.round((elemRect.left - domRect.left) / fitScale);
    const wrapperOffsetY = isAbsolute ? 0 : Math.round((elemRect.top - domRect.top) / fitScale);

    const canvasRoot = canvasCtx?.canvasRootRef.current;
    const canvasRect = canvasRoot?.getBoundingClientRect();
    const canvasOffsetX = canvasRect ? (parentRect.left - canvasRect.left) / fitScale : 0;
    const canvasOffsetY = canvasRect ? (parentRect.top - canvasRect.top) / fitScale : 0;

    // Collect sibling snap targets once at drag start
    const siblingBoxes = Array.from(parentEl.children)
      .filter((child) => child !== domEl && child.hasAttribute('data-builder-elem-id'))
      .map((child) => {
        const r = child.getBoundingClientRect();
        const l = (r.left - parentRect.left) / fitScale;
        const t = (r.top - parentRect.top) / fitScale;
        const w = r.width / fitScale;
        const h = r.height / fitScale;
        return {
          left: l,
          right: l + w,
          centerX: l + w / 2,
          top: t,
          bottom: t + h,
          centerY: t + h / 2,
        };
      });

    const parentWidth = parentRect.width / fitScale;
    const parentHeight = parentRect.height / fitScale;
    const SNAP_THRESHOLD = 6;

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    let dragStarted = !requireThreshold;
    let rafId = 0;
    let latestDx = 0;
    let latestDy = 0;
    let latestAltKey = e.altKey;
    let finalLeft = initialLeft;
    let finalTop = initialTop;

    const beginDragVisuals = () => {
      suppressNextClickRef.current = true;
      setIsFreeDragging(true);
      onSelect?.(element, e);
      domEl.style.zIndex = '80';
      domEl.style.willChange = 'transform';
    };

    if (dragStarted) {
      beginDragVisuals();
    }

    const updateFrame = () => {
      rafId = 0;
      let rawLeft = Math.max(0, Math.round(initialLeft + latestDx));
      let rawTop = Math.max(0, Math.round(initialTop + latestDy));

      const guides: SnapGuideLine[] = [];

      if (!latestAltKey) {
        // Snap X axis
        const xTargets = [
          { val: parentWidth / 2, start: 0, end: parentHeight },
          { val: 0, start: 0, end: parentHeight },
          { val: parentWidth, start: 0, end: parentHeight },
        ];
        for (const sb of siblingBoxes) {
          xTargets.push({ val: sb.left, start: Math.min(rawTop, sb.top), end: Math.max(rawTop + elemHeight, sb.bottom) });
          xTargets.push({ val: sb.centerX, start: Math.min(rawTop, sb.top), end: Math.max(rawTop + elemHeight, sb.bottom) });
          xTargets.push({ val: sb.right, start: Math.min(rawTop, sb.top), end: Math.max(rawTop + elemHeight, sb.bottom) });
        }

        let bestXDiff = SNAP_THRESHOLD + 1;
        let snappedLeft = rawLeft;
        let bestXGuide: SnapGuideLine | null = null;

        for (const tgt of xTargets) {
          const candidates = [
            { edge: rawLeft, nextLeft: tgt.val },
            { edge: rawLeft + elemWidth / 2, nextLeft: tgt.val - elemWidth / 2 },
            { edge: rawLeft + elemWidth, nextLeft: tgt.val - elemWidth },
          ];
          for (const cand of candidates) {
            const diff = Math.abs(cand.edge - tgt.val);
            if (diff < bestXDiff) {
              bestXDiff = diff;
              snappedLeft = Math.max(0, Math.round(cand.nextLeft));
              bestXGuide = {
                axis: 'x',
                pos: Math.round(tgt.val + canvasOffsetX),
                start: Math.round(Math.min(tgt.start, rawTop) + canvasOffsetY),
                end: Math.round(Math.max(tgt.end, rawTop + elemHeight) + canvasOffsetY),
              };
            }
          }
        }
        if (bestXGuide) {
          rawLeft = snappedLeft;
          guides.push(bestXGuide);
        }

        // Snap Y axis
        const yTargets = [
          { val: parentHeight / 2, start: 0, end: parentWidth },
          { val: 0, start: 0, end: parentWidth },
        ];
        for (const sb of siblingBoxes) {
          yTargets.push({ val: sb.top, start: Math.min(rawLeft, sb.left), end: Math.max(rawLeft + elemWidth, sb.right) });
          yTargets.push({ val: sb.centerY, start: Math.min(rawLeft, sb.left), end: Math.max(rawLeft + elemWidth, sb.right) });
          yTargets.push({ val: sb.bottom, start: Math.min(rawLeft, sb.left), end: Math.max(rawLeft + elemWidth, sb.right) });
        }

        let bestYDiff = SNAP_THRESHOLD + 1;
        let snappedTop = rawTop;
        let bestYGuide: SnapGuideLine | null = null;

        for (const tgt of yTargets) {
          const candidates = [
            { edge: rawTop, nextTop: tgt.val },
            { edge: rawTop + elemHeight / 2, nextTop: tgt.val - elemHeight / 2 },
            { edge: rawTop + elemHeight, nextTop: tgt.val - elemHeight },
          ];
          for (const cand of candidates) {
            const diff = Math.abs(cand.edge - tgt.val);
            if (diff < bestYDiff) {
              bestYDiff = diff;
              snappedTop = Math.max(0, Math.round(cand.nextTop));
              bestYGuide = {
                axis: 'y',
                pos: Math.round(tgt.val + canvasOffsetY),
                start: Math.round(Math.min(tgt.start, rawLeft) + canvasOffsetX),
                end: Math.round(Math.max(tgt.end, rawLeft + elemWidth) + canvasOffsetX),
              };
            }
          }
        }
        if (bestYGuide) {
          rawTop = snappedTop;
          guides.push(bestYGuide);
        }
      }

      finalLeft = rawLeft;
      finalTop = rawTop;

      const translateX = finalLeft - initialLeft + wrapperOffsetX;
      const translateY = finalTop - initialTop + wrapperOffsetY;
      domEl.style.transform = `translate3d(${translateX}px, ${translateY}px, 0)`;

      canvasCtx?.setSnapGuides(guides);
      canvasCtx?.setActiveHud({
        text: `X: ${finalLeft}px  Y: ${finalTop}px`,
        x: finalLeft + canvasOffsetX,
        y: finalTop + canvasOffsetY,
      });
    };

    const handleMouseMove = (moveEv: MouseEvent) => {
      latestDx = (moveEv.clientX - startMouseX) / fitScale;
      latestDy = (moveEv.clientY - startMouseY) / fitScale;
      latestAltKey = moveEv.altKey;

      if (!dragStarted) {
        if (Math.hypot(latestDx, latestDy) < 4) return;
        dragStarted = true;
        beginDragVisuals();
      }

      if (!rafId) {
        rafId = requestAnimationFrame(updateFrame);
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }

      domEl.style.transform = '';
      domEl.style.zIndex = '';
      domEl.style.willChange = '';

      canvasCtx?.setSnapGuides([]);
      canvasCtx?.setActiveHud(null);
      setIsFreeDragging(false);

      if (dragStarted) {
        onUpdateElement(
          element.id,
          (el) => ({
            ...el,
            styles: {
              ...el.styles,
              position: 'absolute',
              left: `${finalLeft}px`,
              top: `${finalTop}px`,
              zIndex: el.styles.zIndex ?? 10,
              ...(el.type === 'button' || el.type === 'icon'
                ? { width: el.styles.width || 'fit-content' }
                : !el.styles.width
                ? { width: preservedWidth }
                : {}),
            },
          }),
          true
        );

        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 50);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  const handleElementMouseDown = (e: React.MouseEvent) => {
    startFigmaDrag(e, true);
  };

  const handleFreeDragMouseDown = (e: React.MouseEvent) => {
    startFigmaDrag(e, false);
  };

  // Smooth 8-handle Figma resize
  const handleResizeMouseDown = (e: React.MouseEvent, dir: ResizeDirection = 'se') => {
    if (!isEditor || !onUpdateElement) return;
    e.stopPropagation();
    e.preventDefault();

    const domEl = elementRef.current;
    if (!domEl) return;

    const parentEl = (domEl.offsetParent as HTMLElement) || domEl.parentElement || document.body;
    const parentRect = parentEl.getBoundingClientRect();
    const elemRect = domEl.getBoundingClientRect();
    const canvasRoot = canvasCtx?.canvasRootRef.current;
    const canvasRect = canvasRoot?.getBoundingClientRect();
    const canvasOffsetX = canvasRect ? (parentRect.left - canvasRect.left) / fitScale : 0;
    const canvasOffsetY = canvasRect ? (parentRect.top - canvasRect.top) / fitScale : 0;

    const startX = e.clientX;
    const startY = e.clientY;
    const startW = Math.round(elemRect.width / fitScale);
    const startH = Math.round(elemRect.height / fitScale);
    const startLeft = isAbsolute
      ? (responsiveBox ? parseFloat(responsiveBox.left) : parseFloat(styles.left || '') || Math.round((elemRect.left - parentRect.left) / fitScale))
      : Math.round((elemRect.left - parentRect.left) / fitScale);
    const startTop = isAbsolute
      ? (responsiveBox ? parseFloat(responsiveBox.top) : parseFloat(styles.top || '') || Math.round((elemRect.top - parentRect.top) / fitScale))
      : Math.round((elemRect.top - parentRect.top) / fitScale);

    const resizeWidth = dir.includes('e') || dir.includes('w');
    const resizeHeight = dir.includes('n') || dir.includes('s');

    let newW = startW;
    let newH = startH;
    let newLeft = startLeft;
    let newTop = startTop;
    let rafId = 0;

    setIsResizing(true);
    const innerTarget = domEl.querySelector(':scope > img, :scope > div, :scope > a, :scope > section, :scope > header, :scope > footer') as HTMLElement | null;

    const applyResizeFrame = () => {
      rafId = 0;
      if (resizeWidth) {
        domEl.style.width = `${newW}px`;
        if (innerTarget) {
          innerTarget.style.width = '100%';
          innerTarget.style.maxWidth = 'none';
        }
      }
      if (resizeHeight) {
        domEl.style.height = `${newH}px`;
        if (innerTarget && (type === 'image' || type === 'video')) {
          innerTarget.style.height = `${newH}px`;
        }
      }
      if (isAbsolute && dir.includes('w')) {
        domEl.style.left = `${newLeft}px`;
      }
      if (isAbsolute && dir.includes('n')) {
        domEl.style.top = `${newTop}px`;
      }

      canvasCtx?.setActiveHud({
        text: resizeWidth && resizeHeight ? `${newW} × ${newH} px` : resizeWidth ? `W: ${newW}px` : `H: ${newH}px`,
        x: newLeft + canvasOffsetX,
        y: newTop + canvasOffsetY,
      });
    };

    const handleMouseMove = (moveEv: MouseEvent) => {
      const dx = (moveEv.clientX - startX) / fitScale;
      const dy = (moveEv.clientY - startY) / fitScale;

      if (dir.includes('e')) {
        newW = Math.max(40, Math.round(startW + dx));
      } else if (dir.includes('w')) {
        const nextW = Math.max(40, Math.round(startW - dx));
        if (isAbsolute) {
          newLeft = Math.max(0, Math.round(startLeft + (startW - nextW)));
        }
        newW = nextW;
      }

      if (dir.includes('s')) {
        newH = Math.max(24, Math.round(startH + dy));
      } else if (dir.includes('n')) {
        const nextH = Math.max(24, Math.round(startH - dy));
        if (isAbsolute) {
          newTop = Math.max(0, Math.round(startTop + (startH - nextH)));
        }
        newH = nextH;
      }

      if (!rafId) {
        rafId = requestAnimationFrame(applyResizeFrame);
      }
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      if (rafId) cancelAnimationFrame(rafId);

      domEl.style.width = '';
      domEl.style.height = '';
      domEl.style.left = '';
      domEl.style.top = '';
      if (innerTarget) {
        innerTarget.style.width = '';
        innerTarget.style.maxWidth = '';
        innerTarget.style.height = '';
      }

      setIsResizing(false);
      canvasCtx?.setActiveHud(null);

      onUpdateElement(
        element.id,
        (el) => ({
          ...el,
          styles: {
            ...el.styles,
            ...(resizeWidth ? { width: `${newW}px`, maxWidth: 'none' } : {}),
            ...(resizeHeight ? { height: `${newH}px` } : {}),
            ...(isAbsolute && dir.includes('w') ? { left: `${newLeft}px` } : {}),
            ...(isAbsolute && dir.includes('n') ? { top: `${newTop}px` } : {}),
          },
        }),
        true
      );
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // CSS Properties mapped from responsive styles
  const computedStyle: React.CSSProperties = {
    color: effStyles.color,
    fontSize: effStyles.fontSize,
    fontWeight: effStyles.fontWeight,
    fontFamily: effStyles.fontFamily,
    textAlign: effStyles.textAlign,
    lineHeight: effStyles.lineHeight,
    letterSpacing: effStyles.letterSpacing,
    backgroundColor: effStyles.backgroundColor,
    backgroundImage: effStyles.backgroundImage ? `url(${effStyles.backgroundImage})` : undefined,
    backgroundSize: effStyles.backgroundSize || 'cover',
    backgroundPosition: effStyles.backgroundPosition || 'center',
    width: isAbsolute && responsiveBox?.width ? '100%' : effStyles.width,
    maxWidth: isAbsolute && responsiveBox?.width ? '100%' : (isMobileView || isTabletView ? '100%' : effStyles.maxWidth),
    height: isAbsolute && responsiveBox?.height ? '100%' : (isMobileView || isTabletView ? (type === 'image' || type === 'video' ? responsiveBox?.height || effStyles.height : undefined) : effStyles.height),
    minHeight: effStyles.minHeight,
    padding: effStyles.padding,
    margin: effStyles.margin,
    paddingTop: effStyles.paddingTop,
    paddingRight: effStyles.paddingRight,
    paddingBottom: effStyles.paddingBottom,
    paddingLeft: effStyles.paddingLeft,
    marginTop: effStyles.marginTop,
    marginRight: effStyles.marginRight,
    marginBottom: effStyles.marginBottom,
    marginLeft: effStyles.marginLeft,
    borderWidth: effStyles.borderWidth,
    borderStyle: effStyles.borderStyle,
    borderColor: effStyles.borderColor,
    borderRadius: effStyles.borderRadius,
    boxShadow: effStyles.boxShadow,
    opacity: effStyles.opacity ? Number(effStyles.opacity) : undefined,
    display: effStyles.display,
    flexDirection: effStyles.flexDirection,
    justifyContent: effStyles.justifyContent,
    alignItems: effStyles.alignItems,
    gap: effStyles.gap,
    gridTemplateColumns: effStyles.gridTemplateColumns,
    overflow: effStyles.overflow,
    boxSizing: 'border-box',
    transition: isFreeDragging || isResizing ? 'none' : 'all 0.15s ease',
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (!isEditor || !onDropItem || isAbsolute) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const height = rect.height;

    const isContainerLike = type === 'section' || type === 'container';

    if (isContainerLike) {
      if (offsetY < 20) {
        setDropHoverPosition('before');
      } else if (offsetY > height - 20) {
        setDropHoverPosition('after');
      } else {
        setDropHoverPosition('inside');
      }
    } else {
      if (offsetY < height / 2) {
        setDropHoverPosition('before');
      } else {
        setDropHoverPosition('after');
      }
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isEditor) return;
    e.preventDefault();
    e.stopPropagation();
    setDropHoverPosition(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (!isEditor || !onDropItem || isAbsolute) return;
    e.preventDefault();
    e.stopPropagation();

    const currentPosition = dropHoverPosition || 'after';
    setDropHoverPosition(null);

    let rawData: any = null;
    try {
      const dataStr = e.dataTransfer.getData("application/json");
      if (dataStr) rawData = JSON.parse(dataStr);
    } catch {}

    const item: DragItem = rawData || draggedItem;
    if (!item) return;

    if (currentPosition === 'inside' && (type === 'section' || type === 'container')) {
      onDropItem(item, {
        parentId: element.id,
        targetIndex: children ? children.length : 0,
        position: 'inside',
      });
    } else if (currentPosition === 'before') {
      onDropItem(item, {
        parentId: parentId,
        targetIndex: index,
        position: 'before',
      });
    } else {
      onDropItem(item, {
        parentId: parentId,
        targetIndex: index + 1,
        position: 'after',
      });
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    if (!isEditor) return;
    e.stopPropagation();
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (onSelect) {
      onSelect(element, e);
    }
  };

  // Render Inner Content by Type
  const renderContent = () => {
    switch (type) {
      case 'heading': {
        const HeadingTag = (props.level || 'h2') as keyof React.JSX.IntrinsicElements;
        return (
          <InlineEditableText
            as={HeadingTag}
            multiline
            style={computedStyle}
            className="leading-tight"
            value={props.content ?? 'Tiêu đề'}
            placeholder="Tiêu đề"
            isEditor={isEditor}
            triggerEditCount={inlineEditTrigger}
            onChange={(val) => updateProp('content', val, false)}
            onCommit={(val) => updateProp('content', val, true)}
            onEditingChange={setIsEditingText}
          />
        );
      }

      case 'text': {
        return (
          <InlineEditableText
            as="div"
            multiline
            style={computedStyle}
            className="whitespace-pre-line"
            value={props.content ?? 'Nội dung văn bản...'}
            placeholder="Nội dung văn bản..."
            isEditor={isEditor}
            triggerEditCount={inlineEditTrigger}
            onChange={(val) => updateProp('content', val, false)}
            onCommit={(val) => updateProp('content', val, true)}
            onEditingChange={setIsEditingText}
          />
        );
      }

      case 'image': {
        return (
          <img
            src={props.src || 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80'}
            alt={props.alt || 'Hình ảnh'}
            draggable={false}
            style={computedStyle}
            className="transition duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80';
            }}
          />
        );
      }

      case 'video': {
        const videoInfo = getEmbedVideoUrl(props.url || '');
        return (
          <div style={computedStyle} className="relative aspect-video overflow-hidden">
            {videoInfo.type === 'youtube' || videoInfo.type === 'vimeo' ? (
              <iframe
                src={videoInfo.embedUrl}
                title="Video player"
                className="w-full h-full border-0 absolute inset-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                src={props.url}
                controls={props.controls !== false}
                autoPlay={props.autoplay === true}
                className="w-full h-full object-cover"
              />
            )}
          </div>
        );
      }

      case 'button': {
        const isExternal = props.target === '_blank';
        return (
          <a
            href={isEditor ? undefined : (props.url || '#')}
            target={isExternal ? '_blank' : '_self'}
            rel={isExternal ? 'noopener noreferrer' : undefined}
            draggable={false}
            style={computedStyle}
            onClick={(e) => {
              if (isEditor) e.preventDefault();
            }}
            className="inline-flex items-center justify-center gap-2 cursor-pointer transition-transform active:scale-95 hover:opacity-95 text-decoration-none select-none"
          >
            {props.icon && <DynamicIcon name={props.icon} size={18} />}
            <InlineEditableText
              as="span"
              value={props.text ?? 'Nút bấm'}
              placeholder="Nút bấm"
              isEditor={isEditor}
              triggerEditCount={inlineEditTrigger}
              onChange={(val) => updateProp('text', val, false)}
              onCommit={(val) => updateProp('text', val, true)}
              onEditingChange={setIsEditingText}
            />
          </a>
        );
      }

      case 'icon': {
        return (
          <div style={computedStyle} className="inline-flex items-center justify-center">
            <DynamicIcon
              name={props.iconName || 'Sparkles'}
              size={Number(props.size) || 32}
              color={props.color || styles.color || '#818cf8'}
            />
          </div>
        );
      }

      case 'divider': {
        return (
          <div
            style={{
              ...computedStyle,
              borderTopStyle: props.style || 'solid',
              borderTopWidth: computedStyle.height || '1px',
              borderTopColor: computedStyle.backgroundColor || 'rgba(255, 255, 255, 0.15)',
              backgroundColor: 'transparent',
              height: '0px',
            }}
          />
        );
      }

      case 'header': {
        const links = Array.isArray(props.links) ? props.links : [];
        return (
          <header
            style={computedStyle}
            className={`flex items-center justify-between flex-wrap ${isMobileView ? 'gap-3 flex-col text-center' : isTabletView ? 'gap-4' : 'gap-6'}`}
          >
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              {props.logoImage ? (
                <img src={props.logoImage} alt="Logo" draggable={false} className="h-8 max-w-[140px] object-contain" />
              ) : null}
              <InlineEditableText
                as="span"
                value={props.logoText ?? 'OriginD Brand'}
                placeholder="OriginD Brand"
                isEditor={isEditor}
                onChange={(val) => updateProp('logoText', val, false)}
                onCommit={(val) => updateProp('logoText', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-base' : 'text-xl'} font-bold tracking-tight text-white`}
              />
            </div>

            {/* Nav links */}
            <nav className={`flex items-center justify-center font-medium text-white/80 flex-wrap ${isMobileView ? 'gap-3 text-xs' : 'gap-6 text-sm'}`}>
              {links.map((link: any, idx: number) => (
                <a
                  key={idx}
                  href={isEditor ? undefined : (link.url || '#')}
                  draggable={false}
                  onClick={(e) => isEditor && e.preventDefault()}
                  className="hover:text-white transition"
                >
                  <InlineEditableText
                    as="span"
                    value={link.label ?? `Mục ${idx + 1}`}
                    isEditor={isEditor}
                    onChange={(val) => updateArrayItemField('links', idx, 'label', val, false)}
                    onCommit={(val) => updateArrayItemField('links', idx, 'label', val, true)}
                    onEditingChange={setIsEditingText}
                  />
                </a>
              ))}
            </nav>

            {/* CTA */}
            {props.ctaText && (
              <a
                href={isEditor ? undefined : (props.ctaUrl || '#')}
                draggable={false}
                onClick={(e) => isEditor && e.preventDefault()}
                className="px-4 py-2 text-xs font-semibold rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 hover:border-white/35 text-white shadow-sm backdrop-blur-xl transition"
              >
                <InlineEditableText
                  as="span"
                  value={props.ctaText}
                  isEditor={isEditor}
                  onChange={(val) => updateProp('ctaText', val, false)}
                  onCommit={(val) => updateProp('ctaText', val, true)}
                  onEditingChange={setIsEditingText}
                />
              </a>
            )}
          </header>
        );
      }

      case 'footer': {
        const columns = Array.isArray(props.columns) ? props.columns : [];
        const updateFooterLink = (colIdx: number, lkIdx: number, val: string, commit = false) => {
          if (!onUpdateElement) return;
          onUpdateElement(
            element.id,
            (el) => {
              const cols = Array.isArray(el.props.columns) ? el.props.columns : [];
              return {
                ...el,
                props: {
                  ...el.props,
                  columns: cols.map((c: any, ci: number) =>
                    ci === colIdx
                      ? {
                          ...c,
                          links: (Array.isArray(c.links) ? c.links : []).map((l: any, li: number) =>
                            li === lkIdx ? { ...l, label: val } : l
                          ),
                        }
                      : c
                  ),
                },
              };
            },
            commit
          );
        };

        return (
          <footer style={computedStyle} className="w-full">
            <div className={`max-w-7xl mx-auto flex justify-between ${isDesktopView ? 'flex-row gap-10' : 'flex-col gap-7'}`}>
              <div className="max-w-sm">
                <div className="text-xl font-bold text-white mb-2">OriginD</div>
                <InlineEditableText
                  as="p"
                  multiline
                  value={props.description ?? 'Nền tảng kiến tạo website trực quan số 1 - Sáng tạo không giới hạn.'}
                  isEditor={isEditor}
                  onChange={(val) => updateProp('description', val, false)}
                  onCommit={(val) => updateProp('description', val, true)}
                  onEditingChange={setIsEditingText}
                  className="text-sm text-white/60 leading-relaxed"
                />
              </div>

              <div className={`grid ${isMobileView ? 'grid-cols-1 gap-6' : isTabletView ? 'grid-cols-2 gap-8' : 'grid-cols-3 gap-8'}`}>
                {columns.map((col: any, idx: number) => (
                  <div key={idx}>
                    <InlineEditableText
                      as="div"
                      value={col.title ?? 'Mục'}
                      isEditor={isEditor}
                      onChange={(val) => updateArrayItemField('columns', idx, 'title', val, false)}
                      onCommit={(val) => updateArrayItemField('columns', idx, 'title', val, true)}
                      onEditingChange={setIsEditingText}
                      className="text-sm font-semibold text-white/90 mb-3"
                    />
                    <ul className="space-y-2 text-xs text-white/60">
                      {Array.isArray(col.links) && col.links.map((lk: any, lkIdx: number) => (
                        <li key={lkIdx}>
                          <a
                            href={isEditor ? undefined : (lk.url || '#')}
                            draggable={false}
                            onClick={(e) => isEditor && e.preventDefault()}
                            className="hover:text-white transition"
                          >
                            <InlineEditableText
                              as="span"
                              value={lk.label ?? 'Liên kết'}
                              isEditor={isEditor}
                              onChange={(val) => updateFooterLink(idx, lkIdx, val, false)}
                              onCommit={(val) => updateFooterLink(idx, lkIdx, val, true)}
                              onEditingChange={setIsEditingText}
                            />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-12 pt-6 border-t border-white/10 text-xs text-white/40 text-center">
              <InlineEditableText
                as="span"
                value={props.copyright ?? '© 2026 OriginD. Tất cả các quyền được bảo lưu.'}
                isEditor={isEditor}
                onChange={(val) => updateProp('copyright', val, false)}
                onCommit={(val) => updateProp('copyright', val, true)}
                onEditingChange={setIsEditingText}
              />
            </div>
          </footer>
        );
      }

      case 'banner': {
        return (
          <div style={computedStyle} className="flex flex-col items-center justify-center text-center relative overflow-hidden">
            {props.badge && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-4 backdrop-blur-sm">
                <InlineEditableText
                  as="span"
                  value={props.badge}
                  isEditor={isEditor}
                  onChange={(val) => updateProp('badge', val, false)}
                  onCommit={(val) => updateProp('badge', val, true)}
                  onEditingChange={setIsEditingText}
                />
              </div>
            )}
            <InlineEditableText
              as="h1"
              multiline
              value={props.title ?? 'Tiêu Đề Banner Nổi Bật'}
              isEditor={isEditor}
              onChange={(val) => updateProp('title', val, false)}
              onCommit={(val) => updateProp('title', val, true)}
              onEditingChange={setIsEditingText}
              className={`${isMobileView ? 'text-2xl' : isTabletView ? 'text-3xl' : 'text-5xl'} font-black text-white tracking-tight max-w-3xl leading-tight mb-4`}
            />
            <InlineEditableText
              as="p"
              multiline
              value={props.subtitle ?? 'Mô tả ngắn gọn về sản phẩm, dịch vụ hoặc thông điệp chính mà bạn muốn truyền tải.'}
              isEditor={isEditor}
              onChange={(val) => updateProp('subtitle', val, false)}
              onCommit={(val) => updateProp('subtitle', val, true)}
              onEditingChange={setIsEditingText}
              className={`${isMobileView ? 'text-sm mb-5' : isTabletView ? 'text-base mb-6' : 'text-lg mb-8'} text-white/70 max-w-2xl leading-relaxed`}
            />
            {props.buttonText && (
              <a
                href={isEditor ? undefined : (props.buttonUrl || '#')}
                draggable={false}
                onClick={(e) => isEditor && e.preventDefault()}
                className={`${isMobileView ? 'px-5 py-2.5 text-xs' : 'px-8 py-3.5 text-sm'} rounded-xl font-semibold text-white border border-white/25 bg-white/10 hover:bg-white/20 hover:border-white/40 shadow-lg backdrop-blur-xl transition transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer`}
              >
                <InlineEditableText
                  as="span"
                  value={props.buttonText}
                  isEditor={isEditor}
                  onChange={(val) => updateProp('buttonText', val, false)}
                  onCommit={(val) => updateProp('buttonText', val, true)}
                  onEditingChange={setIsEditingText}
                />
              </a>
            )}
          </div>
        );
      }

      case 'features': {
        const items = Array.isArray(props.items) ? props.items : [];
        return (
          <div style={computedStyle} className="w-full">
            <div className="max-w-6xl mx-auto text-center">
              {props.badge && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-3 backdrop-blur-sm">
                  <InlineEditableText
                    as="span"
                    value={props.badge}
                    isEditor={isEditor}
                    onChange={(val) => updateProp('badge', val, false)}
                    onCommit={(val) => updateProp('badge', val, true)}
                    onEditingChange={setIsEditingText}
                  />
                </div>
              )}
              <InlineEditableText
                as="h2"
                multiline
                value={props.title ?? 'Tính Năng Đột Phá'}
                isEditor={isEditor}
                onChange={(val) => updateProp('title', val, false)}
                onCommit={(val) => updateProp('title', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xl' : isTabletView ? 'text-3xl' : 'text-4xl'} font-extrabold text-white tracking-tight mb-3`}
              />
              <InlineEditableText
                as="p"
                multiline
                value={props.subtitle ?? 'Khám phá những điểm mạnh độc đáo được xây dựng riêng cho thành công của bạn.'}
                isEditor={isEditor}
                onChange={(val) => updateProp('subtitle', val, false)}
                onCommit={(val) => updateProp('subtitle', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xs mb-8' : 'text-base mb-12'} text-white/60 max-w-2xl mx-auto leading-relaxed`}
              />

              <div className={`grid ${isMobileView ? 'grid-cols-1 gap-4' : isTabletView ? 'grid-cols-2 gap-5' : 'grid-cols-3 gap-8'}`}>
                {items.map((it: any, idx: number) => (
                  <div
                    key={idx}
                    className={`${isMobileView ? 'p-5' : 'p-7'} rounded-2xl border border-white/10 bg-white/5 hover:bg-white/[0.08] hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-500/10 transition duration-300 flex flex-col items-center text-center group`}
                  >
                    <div className="w-14 h-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mb-5 group-hover:scale-110 group-hover:bg-indigo-500 group-hover:text-white transition duration-300 shadow-lg">
                      <DynamicIcon name={it.icon || 'Zap'} size={24} />
                    </div>
                    <InlineEditableText
                      as="h3"
                      value={it.title ?? `Tính năng ${idx + 1}`}
                      isEditor={isEditor}
                      onChange={(val) => updateArrayItemField('items', idx, 'title', val, false)}
                      onCommit={(val) => updateArrayItemField('items', idx, 'title', val, true)}
                      onEditingChange={setIsEditingText}
                      className="text-lg font-bold text-white mb-2.5 group-hover:text-indigo-300 transition"
                    />
                    <InlineEditableText
                      as="p"
                      multiline
                      value={it.description ?? 'Mô tả chi tiết về lợi ích của tính năng này mang lại cho khách hàng.'}
                      isEditor={isEditor}
                      onChange={(val) => updateArrayItemField('items', idx, 'description', val, false)}
                      onCommit={(val) => updateArrayItemField('items', idx, 'description', val, true)}
                      onEditingChange={setIsEditingText}
                      className="text-xs sm:text-sm text-white/60 leading-relaxed"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'pricing': {
        const tiers = Array.isArray(props.tiers) ? props.tiers : [];
        const updateTierFeature = (tierIdx: number, featIdx: number, val: string, commit = false) => {
          if (!onUpdateElement) return;
          onUpdateElement(
            element.id,
            (el) => {
              const list = Array.isArray(el.props.tiers) ? el.props.tiers : [];
              return {
                ...el,
                props: {
                  ...el.props,
                  tiers: list.map((tier: any, ti: number) =>
                    ti === tierIdx
                      ? {
                          ...tier,
                          features: (Array.isArray(tier.features) ? tier.features : []).map((f: string, fi: number) =>
                            fi === featIdx ? val : f
                          ),
                        }
                      : tier
                  ),
                },
              };
            },
            commit
          );
        };

        return (
          <div style={computedStyle} className="w-full">
            <div className="max-w-6xl mx-auto text-center">
              {props.badge && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-3 backdrop-blur-sm">
                  <InlineEditableText
                    as="span"
                    value={props.badge}
                    isEditor={isEditor}
                    onChange={(val) => updateProp('badge', val, false)}
                    onCommit={(val) => updateProp('badge', val, true)}
                    onEditingChange={setIsEditingText}
                  />
                </div>
              )}
              <InlineEditableText
                as="h2"
                multiline
                value={props.title ?? 'Bảng Giá Dịch Vụ'}
                isEditor={isEditor}
                onChange={(val) => updateProp('title', val, false)}
                onCommit={(val) => updateProp('title', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xl' : isTabletView ? 'text-3xl' : 'text-4xl'} font-extrabold text-white tracking-tight mb-3`}
              />
              <InlineEditableText
                as="p"
                multiline
                value={props.subtitle ?? 'Lựa chọn gói dịch vụ phù hợp với nhu cầu và quy mô của bạn.'}
                isEditor={isEditor}
                onChange={(val) => updateProp('subtitle', val, false)}
                onCommit={(val) => updateProp('subtitle', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xs mb-8' : 'text-base mb-12'} text-white/60 max-w-2xl mx-auto leading-relaxed`}
              />

              <div className={`grid ${isMobileView ? 'grid-cols-1 gap-5' : isTabletView ? 'grid-cols-2 gap-6' : 'grid-cols-3 gap-8'} items-stretch`}>
                {tiers.map((t: any, idx: number) => {
                  const isPop = t.isPopular === true;
                  return (
                    <div
                      key={idx}
                      className={`${isMobileView ? 'p-5' : 'p-7'} rounded-3xl border flex flex-col justify-between transition-all duration-300 relative ${
                        isPop
                          ? `border-indigo-400 bg-gradient-to-b from-indigo-900/30 to-slate-900/60 ring-2 ring-indigo-500/40 shadow-2xl shadow-indigo-500/20 ${isDesktopView ? '-translate-y-2' : ''}`
                          : 'border-white/10 bg-white/5 hover:border-white/20'
                      }`}
                    >
                      {isPop && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md">
                          Phổ Biến Nhất
                        </div>
                      )}

                      <div className="text-left">
                        <InlineEditableText
                          as="div"
                          value={t.name ?? ''}
                          isEditor={isEditor}
                          onChange={(val) => updateArrayItemField('tiers', idx, 'name', val, false)}
                          onCommit={(val) => updateArrayItemField('tiers', idx, 'name', val, true)}
                          onEditingChange={setIsEditingText}
                          className="text-sm font-bold text-indigo-400 mb-1"
                        />
                        <div className="flex items-baseline gap-1 my-3">
                          <InlineEditableText
                            as="span"
                            value={t.price ?? ''}
                            isEditor={isEditor}
                            onChange={(val) => updateArrayItemField('tiers', idx, 'price', val, false)}
                            onCommit={(val) => updateArrayItemField('tiers', idx, 'price', val, true)}
                            onEditingChange={setIsEditingText}
                            className="text-3xl sm:text-4xl font-black text-white"
                          />
                          <InlineEditableText
                            as="span"
                            value={t.period ?? '/tháng'}
                            isEditor={isEditor}
                            onChange={(val) => updateArrayItemField('tiers', idx, 'period', val, false)}
                            onCommit={(val) => updateArrayItemField('tiers', idx, 'period', val, true)}
                            onEditingChange={setIsEditingText}
                            className="text-xs text-white/50"
                          />
                        </div>
                        <InlineEditableText
                          as="p"
                          multiline
                          value={t.description ?? ''}
                          isEditor={isEditor}
                          onChange={(val) => updateArrayItemField('tiers', idx, 'description', val, false)}
                          onCommit={(val) => updateArrayItemField('tiers', idx, 'description', val, true)}
                          onEditingChange={setIsEditingText}
                          className="text-xs text-white/60 mb-6 leading-relaxed"
                        />

                        <div className="space-y-2.5 mb-8 border-t border-white/10 pt-6">
                          {Array.isArray(t.features) &&
                            t.features.map((feat: string, fIdx: number) => (
                              <div key={fIdx} className="flex items-center gap-2.5 text-xs text-white/80">
                                <Check size={14} className="text-emerald-400 shrink-0" />
                                <InlineEditableText
                                  as="span"
                                  value={feat}
                                  isEditor={isEditor}
                                  onChange={(val) => updateTierFeature(idx, fIdx, val, false)}
                                  onCommit={(val) => updateTierFeature(idx, fIdx, val, true)}
                                  onEditingChange={setIsEditingText}
                                />
                              </div>
                            ))}
                        </div>
                      </div>

                      <a
                        href={isEditor ? undefined : (t.buttonUrl || '#')}
                        draggable={false}
                        onClick={(e) => isEditor && e.preventDefault()}
                        className={`w-full py-3 rounded-xl font-bold text-xs sm:text-sm text-center transition cursor-pointer ${
                          isPop
                            ? 'border border-indigo-400/40 bg-indigo-500/20 hover:bg-indigo-500/30 text-indigo-200 backdrop-blur-xl shadow-md'
                            : 'border border-white/15 bg-white/5 hover:bg-white/15 text-white backdrop-blur-xl'
                        }`}
                      >
                        <InlineEditableText
                          as="span"
                          value={t.buttonText ?? 'Chọn Gói Này'}
                          isEditor={isEditor}
                          onChange={(val) => updateArrayItemField('tiers', idx, 'buttonText', val, false)}
                          onCommit={(val) => updateArrayItemField('tiers', idx, 'buttonText', val, true)}
                          onEditingChange={setIsEditingText}
                        />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      }

      case 'testimonials': {
        const items = Array.isArray(props.items) ? props.items : [];
        return (
          <div style={computedStyle} className="w-full">
            <div className="max-w-6xl mx-auto text-center">
              {props.badge && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-3 backdrop-blur-sm">
                  <InlineEditableText
                    as="span"
                    value={props.badge}
                    isEditor={isEditor}
                    onChange={(val) => updateProp('badge', val, false)}
                    onCommit={(val) => updateProp('badge', val, true)}
                    onEditingChange={setIsEditingText}
                  />
                </div>
              )}
              <InlineEditableText
                as="h2"
                multiline
                value={props.title ?? 'Đánh Giá Từ Khách Hàng'}
                isEditor={isEditor}
                onChange={(val) => updateProp('title', val, false)}
                onCommit={(val) => updateProp('title', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xl' : isTabletView ? 'text-3xl' : 'text-4xl'} font-extrabold text-white tracking-tight mb-3`}
              />
              <InlineEditableText
                as="p"
                multiline
                value={props.subtitle ?? 'Lắng nghe những trải nghiệm thực tế từ các đối tác và khách hàng tin cậy.'}
                isEditor={isEditor}
                onChange={(val) => updateProp('subtitle', val, false)}
                onCommit={(val) => updateProp('subtitle', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xs mb-8' : 'text-base mb-12'} text-white/60 max-w-2xl mx-auto leading-relaxed`}
              />

              <div className={`grid ${isMobileView ? 'grid-cols-1 gap-4' : isTabletView ? 'grid-cols-2 gap-6' : 'grid-cols-3 gap-8'}`}>
                {items.map((it: any, idx: number) => (
                  <div
                    key={idx}
                    className={`${isMobileView ? 'p-5' : 'p-7'} rounded-2xl border border-white/10 bg-white/5 hover:border-white/20 transition duration-300 flex flex-col justify-between text-left`}
                  >
                    <div>
                      {/* 5 Stars */}
                      <div className="flex items-center gap-1 text-amber-400 mb-4">
                        {[...Array(Number(it.rating) || 5)].map((_, sIdx) => (
                          <Star key={sIdx} size={15} className="fill-amber-400 text-amber-400" />
                        ))}
                      </div>

                      {/* Content */}
                      <InlineEditableText
                        as="p"
                        multiline
                        value={it.content ?? 'Dịch vụ tuyệt vời, chất lượng vượt ngoài kỳ vọng.'}
                        isEditor={isEditor}
                        onChange={(val) => updateArrayItemField('items', idx, 'content', val, false)}
                        onCommit={(val) => updateArrayItemField('items', idx, 'content', val, true)}
                        onEditingChange={setIsEditingText}
                        className="text-xs sm:text-sm text-white/75 leading-relaxed italic mb-6"
                      />
                    </div>

                    {/* Author */}
                    <div className="flex items-center gap-3 pt-4 border-t border-white/10">
                      {it.avatar ? (
                        <img
                          src={it.avatar}
                          alt={it.name}
                          draggable={false}
                          className="w-10 h-10 rounded-full object-cover border border-indigo-500/40"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-indigo-600/30 text-indigo-300 flex items-center justify-center font-bold text-xs">
                          {it.name ? it.name[0] : 'U'}
                        </div>
                      )}
                      <div>
                        <InlineEditableText
                          as="div"
                          value={it.name ?? ''}
                          isEditor={isEditor}
                          onChange={(val) => updateArrayItemField('items', idx, 'name', val, false)}
                          onCommit={(val) => updateArrayItemField('items', idx, 'name', val, true)}
                          onEditingChange={setIsEditingText}
                          className="text-xs sm:text-sm font-bold text-white"
                        />
                        <InlineEditableText
                          as="div"
                          value={it.role ?? ''}
                          isEditor={isEditor}
                          onChange={(val) => updateArrayItemField('items', idx, 'role', val, false)}
                          onCommit={(val) => updateArrayItemField('items', idx, 'role', val, true)}
                          onEditingChange={setIsEditingText}
                          className="text-[11px] text-white/50"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      }

      case 'faq': {
        const items = Array.isArray(props.items) ? props.items : [];
        return (
          <div style={computedStyle} className="w-full">
            <div className="max-w-4xl mx-auto text-center mb-8">
              {props.badge && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-3">
                  <InlineEditableText
                    as="span"
                    value={props.badge}
                    isEditor={isEditor}
                    onChange={(val) => updateProp('badge', val, false)}
                    onCommit={(val) => updateProp('badge', val, true)}
                    onEditingChange={setIsEditingText}
                  />
                </div>
              )}
              <InlineEditableText
                as="h2"
                multiline
                value={props.title ?? 'Câu Hỏi Thường Gặp (FAQ)'}
                isEditor={isEditor}
                onChange={(val) => updateProp('title', val, false)}
                onCommit={(val) => updateProp('title', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xl' : isTabletView ? 'text-3xl' : 'text-4xl'} font-extrabold text-white tracking-tight mb-3`}
              />
              <InlineEditableText
                as="p"
                multiline
                value={props.subtitle ?? 'Giải đáp nhanh chóng các thắc mắc phổ biến nhất của người dùng.'}
                isEditor={isEditor}
                onChange={(val) => updateProp('subtitle', val, false)}
                onCommit={(val) => updateProp('subtitle', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xs' : 'text-base'} text-white/60 max-w-xl mx-auto leading-relaxed`}
              />
            </div>
            <FaqAccordion
              items={items}
              isEditor={isEditor}
              onUpdateItem={(idx, field, val, commit) => updateArrayItemField('items', idx, field, val, commit)}
              onEditingChange={setIsEditingText}
            />
          </div>
        );
      }

      case 'form': {
        return (
          <div style={computedStyle}>
            <LeadCaptureForm
              props={props}
              isEditor={isEditor}
              deviceMode={deviceMode}
              onUpdateProp={updateProp}
              onEditingChange={setIsEditingText}
            />
          </div>
        );
      }

      case 'countdown': {
        return (
          <div style={computedStyle} className="w-full">
            <div className="max-w-3xl mx-auto">
              {props.badge && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/40 mb-3">
                  <InlineEditableText
                    as="span"
                    value={props.badge}
                    isEditor={isEditor}
                    onChange={(val) => updateProp('badge', val, false)}
                    onCommit={(val) => updateProp('badge', val, true)}
                    onEditingChange={setIsEditingText}
                  />
                </div>
              )}
              <InlineEditableText
                as="h2"
                multiline
                value={props.title ?? 'Chương Trình Khuyến Mãi Sắp Kết Thúc'}
                isEditor={isEditor}
                onChange={(val) => updateProp('title', val, false)}
                onCommit={(val) => updateProp('title', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xl' : isTabletView ? 'text-3xl' : 'text-4xl'} font-black text-white tracking-tight mb-2`}
              />
              <InlineEditableText
                as="p"
                multiline
                value={props.subtitle ?? 'Nhanh tay nhận ngay ưu đãi đặc biệt trước khi đồng hồ điểm 00:00.'}
                isEditor={isEditor}
                onChange={(val) => updateProp('subtitle', val, false)}
                onCommit={(val) => updateProp('subtitle', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xs' : 'text-base'} text-white/70 max-w-xl mx-auto leading-relaxed`}
              />

              <CountdownTimerDisplay targetDate={props.targetDate} deviceMode={deviceMode} />

              {props.ctaText && (
                <a
                  href={isEditor ? undefined : (props.ctaUrl || '#')}
                  draggable={false}
                  onClick={(e) => isEditor && e.preventDefault()}
                  className={`inline-flex items-center gap-2 ${isMobileView ? 'px-5 py-2.5 text-xs' : 'px-8 py-3.5 text-sm'} rounded-xl font-semibold text-white border border-white/25 bg-white/15 hover:bg-white/25 hover:border-white/40 shadow-xl backdrop-blur-xl transition transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer`}
                >
                  <Zap size={16} className="fill-slate-950" />
                  <InlineEditableText
                    as="span"
                    value={props.ctaText}
                    isEditor={isEditor}
                    onChange={(val) => updateProp('ctaText', val, false)}
                    onCommit={(val) => updateProp('ctaText', val, true)}
                    onEditingChange={setIsEditingText}
                  />
                </a>
              )}
            </div>
          </div>
        );
      }

      case 'stats': {
        const items = Array.isArray(props.items) ? props.items : [];
        return (
          <div style={computedStyle} className="w-full">
            <div className={`max-w-6xl mx-auto grid ${isMobileView ? 'grid-cols-2 gap-3' : isTabletView ? 'grid-cols-2 gap-5' : 'grid-cols-4 gap-6'} text-center`}>
              {items.map((it: any, idx: number) => (
                <div key={idx} className={`${isMobileView ? 'p-2.5' : 'p-4'} flex flex-col items-center`}>
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center mb-2.5">
                    <DynamicIcon name={it.icon || 'Award'} size={20} />
                  </div>
                  <InlineEditableText
                    as="div"
                    value={it.value ?? ''}
                    isEditor={isEditor}
                    onChange={(val) => updateArrayItemField('items', idx, 'value', val, false)}
                    onCommit={(val) => updateArrayItemField('items', idx, 'value', val, true)}
                    onEditingChange={setIsEditingText}
                    className={`${isMobileView ? 'text-xl' : isTabletView ? 'text-3xl' : 'text-4xl'} font-black text-white font-mono tracking-tight mb-1`}
                  />
                  <InlineEditableText
                    as="div"
                    value={it.label ?? ''}
                    isEditor={isEditor}
                    onChange={(val) => updateArrayItemField('items', idx, 'label', val, false)}
                    onCommit={(val) => updateArrayItemField('items', idx, 'label', val, true)}
                    onEditingChange={setIsEditingText}
                    className="text-xs text-white/60 font-medium"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }

      case 'cta': {
        return (
          <div style={computedStyle} className="w-full">
            <div className="max-w-3xl mx-auto flex flex-col items-center justify-center text-center">
              {props.badge && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-4 backdrop-blur-sm">
                  <InlineEditableText
                    as="span"
                    value={props.badge}
                    isEditor={isEditor}
                    onChange={(val) => updateProp('badge', val, false)}
                    onCommit={(val) => updateProp('badge', val, true)}
                    onEditingChange={setIsEditingText}
                  />
                </div>
              )}
              <InlineEditableText
                as="h2"
                multiline
                value={props.title ?? 'Bắt Đầu Xây Dựng Website Ngay Hôm Nay'}
                isEditor={isEditor}
                onChange={(val) => updateProp('title', val, false)}
                onCommit={(val) => updateProp('title', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-2xl' : isTabletView ? 'text-4xl' : 'text-5xl'} font-black text-white tracking-tight mb-4 leading-tight`}
              />
              <InlineEditableText
                as="p"
                multiline
                value={props.subtitle ?? 'Giải pháp toàn diện giúp doanh nghiệp của bạn bứt phá doanh số mạnh mẽ.'}
                isEditor={isEditor}
                onChange={(val) => updateProp('subtitle', val, false)}
                onCommit={(val) => updateProp('subtitle', val, true)}
                onEditingChange={setIsEditingText}
                className={`${isMobileView ? 'text-xs mb-6' : 'text-lg mb-8'} text-white/70 max-w-xl leading-relaxed`}
              />
              <div className="flex items-center gap-3 flex-wrap justify-center">
                {props.primaryButtonText && (
                  <a
                    href={isEditor ? undefined : (props.primaryButtonUrl || '#')}
                    draggable={false}
                    onClick={(e) => isEditor && e.preventDefault()}
                    className="px-8 py-3.5 rounded-xl font-bold text-white bg-indigo-600 hover:bg-indigo-500 shadow-xl shadow-indigo-600/30 transition transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer text-sm"
                  >
                    <InlineEditableText
                      as="span"
                      value={props.primaryButtonText}
                      isEditor={isEditor}
                      onChange={(val) => updateProp('primaryButtonText', val, false)}
                      onCommit={(val) => updateProp('primaryButtonText', val, true)}
                      onEditingChange={setIsEditingText}
                    />
                  </a>
                )}
                {props.secondaryButtonText && (
                  <a
                    href={isEditor ? undefined : (props.secondaryButtonUrl || '#')}
                    draggable={false}
                    onClick={(e) => isEditor && e.preventDefault()}
                    className="px-6 py-3.5 rounded-xl font-semibold text-white/80 hover:text-white bg-white/10 hover:bg-white/15 transition cursor-pointer text-sm"
                  >
                    <InlineEditableText
                      as="span"
                      value={props.secondaryButtonText}
                      isEditor={isEditor}
                      onChange={(val) => updateProp('secondaryButtonText', val, false)}
                      onCommit={(val) => updateProp('secondaryButtonText', val, true)}
                      onEditingChange={setIsEditingText}
                    />
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      }

      case 'section':
      case 'container': {
        const Tag = type === 'section' ? 'section' : 'div';
        const hasChildren = children && children.length > 0;

        return (
          <Tag style={computedStyle} className="relative">
            {hasChildren ? (
              children!.map((child, idx) => (
                <BuilderElementRenderer
                  key={child.id}
                  element={child}
                  selectedId={selectedId}
                  isEditor={isEditor}
                  onSelect={onSelect}
                  onDelete={onDelete}
                  onDuplicate={onDuplicate}
                  onMoveUp={onMoveUp}
                  onMoveDown={onMoveDown}
                  onUpdateElement={onUpdateElement}
                  onDropItem={onDropItem}
                  draggedItem={draggedItem}
                  parentId={element.id}
                  index={idx}
                  totalSiblings={children!.length}
                />
              ))
            ) : isEditor ? (
              <div
                className={`py-8 px-4 rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center transition ${
                  dropHoverPosition === 'inside'
                    ? 'border-indigo-400 bg-indigo-500/20 text-indigo-200 scale-[1.01]'
                    : 'border-white/20 bg-white/[0.02] text-white/40 hover:border-white/40 hover:bg-white/[0.04]'
                }`}
              >
                <Plus size={24} className="mb-2 opacity-60" />
                <span className="text-xs font-medium">
                  {type === 'section' ? 'Kéo thả Container hoặc Phần tử vào Section này' : 'Kéo thả phần tử vào Container này'}
                </span>
              </div>
            ) : null}
          </Tag>
        );
      }

      default:
        return <div>Unknown element type</div>;
    }
  };

  if (!isEditor) {
    if (isAbsolute && responsiveBox) {
      return (
        <div
          style={{
            position: 'absolute',
            left: responsiveBox.left,
            top: responsiveBox.top,
            zIndex: Number(styles.zIndex) || 10,
            width: responsiveBox.width,
            height: responsiveBox.height,
            maxWidth: responsiveBox.maxWidth,
          }}
        >
          {renderContent()}
        </div>
      );
    }
    return renderContent();
  }

  // Quick Action Toolbar atop selected element
  const typeLabelMap: Record<string, string> = {
    section: 'Section',
    container: 'Container',
    heading: 'Heading',
    text: 'Text',
    image: 'Image',
    video: 'Video',
    button: 'Button',
    icon: 'Icon',
    divider: 'Divider',
    header: 'Header',
    footer: 'Footer',
    banner: 'Banner',
    features: 'Tính Năng',
    pricing: 'Bảng Giá',
    testimonials: 'Đánh Giá',
    faq: 'Hỏi Đáp',
    form: 'Form',
    countdown: 'Đếm Ngược',
    stats: 'Thống Kê',
    cta: 'CTA',
  };

  const isTextQuickEditable = type === 'heading' || type === 'text' || type === 'button';

  return (
    <div
      ref={elementRef}
      data-builder-elem-id={element.id}
      onMouseDown={handleElementMouseDown}
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        position: isAbsolute ? 'absolute' : 'relative',
        left: isAbsolute && responsiveBox ? responsiveBox.left : undefined,
        top: isAbsolute && responsiveBox ? responsiveBox.top : undefined,
        zIndex: isAbsolute ? (Number(styles.zIndex) || 10) : undefined,
        width: isAbsolute && responsiveBox ? responsiveBox.width : undefined,
        height: isAbsolute && responsiveBox ? responsiveBox.height : undefined,
        maxWidth: isAbsolute && responsiveBox ? responsiveBox.maxWidth : (isMobileView || isTabletView ? '100%' : undefined),
      }}
      className={`group/elem ${
        isFreeDragging || isResizing
          ? 'transition-none'
          : 'transition-[outline,box-shadow,opacity] duration-150'
      } ${
        isFreeDragging
          ? 'outline outline-2 outline-indigo-400 shadow-2xl cursor-grabbing z-50'
          : isSelected
          ? 'outline outline-2 outline-indigo-500 ring-2 ring-indigo-500/20 z-30'
          : 'hover:outline hover:outline-1 hover:outline-indigo-400/50'
      } ${!isFreeDragging && !isEditingText ? 'cursor-grab' : ''} ${
        isSelfDragging ? 'opacity-40 scale-98' : ''
      }`}
    >
      {/* Drop Indicator (Line Before) - only for flow elements */}
      {!isAbsolute && dropHoverPosition === 'before' && (
        <div className="absolute -top-1.5 left-0 right-0 h-1 bg-indigo-500 rounded-full z-40 shadow-[0_0_10px_#6366f1] animate-pulse">
          <div className="absolute -left-1.5 -top-1 w-3 h-3 rounded-full bg-indigo-500" />
          <div className="absolute -right-1.5 -top-1 w-3 h-3 rounded-full bg-indigo-500" />
        </div>
      )}

      {/* Floating Action Toolbar on Selected */}
      {isSelected && !isFreeDragging && (
        <div
          data-builder-control="true"
          className="absolute -top-10 left-0 flex items-center gap-1 bg-slate-900/95 border border-indigo-500/60 rounded-lg px-2 py-1 shadow-2xl z-50 text-white backdrop-blur-md select-none text-xs whitespace-nowrap"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Element Type Badge */}
          <div className="flex items-center gap-1.5 font-semibold text-indigo-300 pr-2 border-r border-white/20">
            <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" />
            <span>{typeLabelMap[type] || type}</span>
          </div>

          {/* Quick Inline Text Edit Button */}
          {isTextQuickEditable && (
            <button
              type="button"
              onClick={() => setInlineEditTrigger((c) => c + 1)}
              className="px-2 py-0.5 rounded bg-indigo-500/20 hover:bg-indigo-500/35 border border-indigo-400/30 text-indigo-200 text-[11px] font-semibold flex items-center gap-1 transition"
              title="Sửa chữ trực tiếp trên khung (hoặc nhấp đúp vào chữ)"
            >
              <Type size={12} />
              <span>Sửa chữ</span>
            </button>
          )}

          {/* Drag Handle: Free Drag if Absolute, HTML5 Drag if Flow */}
          {isAbsolute ? (
            <div
              onMouseDown={handleFreeDragMouseDown}
              className="p-1 hover:bg-white/10 rounded cursor-move text-indigo-300 hover:text-white flex items-center gap-1"
              title="Nhấn giữ chuột để kéo tự do đến bất kỳ vị trí nào trên Canvas"
            >
              <Move size={14} />
              <span className="text-[10px] text-indigo-300 font-mono hidden sm:inline">Kéo</span>
            </div>
          ) : (
            <div
              draggable
              onDragStart={(e) => {
                setIsSelfDragging(true);
                e.dataTransfer.setData(
                  'application/json',
                  JSON.stringify({ source: 'canvas', elementId: element.id })
                );
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragEnd={() => setIsSelfDragging(false)}
              className="p-1 hover:bg-white/10 rounded cursor-grab active:cursor-grabbing text-white/70 hover:text-white"
              title="Kéo di chuyển vị trí"
            >
              <GripVertical size={14} />
            </div>
          )}

          {/* Move Up (only for flow layout) */}
          {!isAbsolute && onMoveUp && index > 0 && (
            <button
              type="button"
              onClick={() => onMoveUp(element.id)}
              className="p-1 hover:bg-white/10 rounded text-white/70 hover:text-white transition"
              title="Di chuyển lên trên"
            >
              <ChevronUp size={14} />
            </button>
          )}

          {/* Move Down (only for flow layout) */}
          {!isAbsolute && onMoveDown && index < totalSiblings - 1 && (
            <button
              type="button"
              onClick={() => onMoveDown(element.id)}
              className="p-1 hover:bg-white/10 rounded text-white/70 hover:text-white transition"
              title="Di chuyển xuống dưới"
            >
              <ChevronDown size={14} />
            </button>
          )}

          {/* Duplicate */}
          {onDuplicate && (
            <button
              type="button"
              onClick={() => onDuplicate(element.id)}
              className="p-1 hover:bg-white/10 rounded text-white/70 hover:text-white transition"
              title="Nhân bản (Ctrl+D)"
            >
              <Copy size={14} />
            </button>
          )}

          {/* Delete */}
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(element.id)}
              className="p-1 hover:bg-red-500/20 text-red-400 hover:text-red-300 rounded transition"
              title="Xóa phần tử (Del)"
            >
              <Trash2 size={14} />
            </button>
          )}
        </div>
      )}

      {/* 8-Point Figma Resize Handles */}
      {isSelected && !isFreeDragging && !isEditingText && (
        <>
          <div
            data-builder-control="true"
            onMouseDown={(e) => handleResizeMouseDown(e, 'nw')}
            className="absolute -top-1.5 -left-1.5 w-2.5 h-2.5 bg-white border-2 border-indigo-500 rounded-[2px] cursor-nwse-resize z-50 shadow hover:scale-125 transition-transform"
            title="Kéo góc trên-trái để đổi kích thước"
          />
          <div
            data-builder-control="true"
            onMouseDown={(e) => handleResizeMouseDown(e, 'ne')}
            className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5 bg-white border-2 border-indigo-500 rounded-[2px] cursor-nesw-resize z-50 shadow hover:scale-125 transition-transform"
            title="Kéo góc trên-phải để đổi kích thước"
          />
          <div
            data-builder-control="true"
            onMouseDown={(e) => handleResizeMouseDown(e, 'sw')}
            className="absolute -bottom-1.5 -left-1.5 w-2.5 h-2.5 bg-white border-2 border-indigo-500 rounded-[2px] cursor-nesw-resize z-50 shadow hover:scale-125 transition-transform"
            title="Kéo góc dưới-trái để đổi kích thước"
          />
          <div
            data-builder-control="true"
            onMouseDown={(e) => handleResizeMouseDown(e, 'se')}
            className="absolute -bottom-1.5 -right-1.5 w-2.5 h-2.5 bg-white border-2 border-indigo-500 rounded-[2px] cursor-nwse-resize z-50 shadow hover:scale-125 transition-transform"
            title="Kéo góc dưới-phải để đổi kích thước"
          />

          <div
            data-builder-control="true"
            onMouseDown={(e) => handleResizeMouseDown(e, 'n')}
            className="absolute -top-1 left-1/2 -translate-x-1/2 w-5 h-2 bg-white border border-indigo-500 rounded-full cursor-ns-resize z-50 shadow hover:scale-110 transition-transform"
            title="Kéo cạnh trên để đổi chiều cao"
          />
          <div
            data-builder-control="true"
            onMouseDown={(e) => handleResizeMouseDown(e, 's')}
            className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-5 h-2 bg-white border border-indigo-500 rounded-full cursor-ns-resize z-50 shadow hover:scale-110 transition-transform"
            title="Kéo cạnh dưới để đổi chiều cao"
          />
          <div
            data-builder-control="true"
            onMouseDown={(e) => handleResizeMouseDown(e, 'w')}
            className="absolute top-1/2 -left-1 -translate-y-1/2 w-2 h-5 bg-white border border-indigo-500 rounded-full cursor-ew-resize z-50 shadow hover:scale-110 transition-transform"
            title="Kéo cạnh trái để đổi chiều rộng"
          />
          <div
            data-builder-control="true"
            onMouseDown={(e) => handleResizeMouseDown(e, 'e')}
            className="absolute top-1/2 -right-1 -translate-y-1/2 w-2 h-5 bg-white border border-indigo-500 rounded-full cursor-ew-resize z-50 shadow hover:scale-110 transition-transform"
            title="Kéo cạnh phải để đổi chiều rộng"
          />
        </>
      )}

      {/* Render Component Content */}
      {renderContent()}

      {/* Drop Indicator (Line After) - only for flow elements */}
      {!isAbsolute && dropHoverPosition === 'after' && (
        <div className="absolute -bottom-1.5 left-0 right-0 h-1 bg-indigo-500 rounded-full z-40 shadow-[0_0_10px_#6366f1] animate-pulse">
          <div className="absolute -left-1.5 -top-1 w-3 h-3 rounded-full bg-indigo-500" />
          <div className="absolute -right-1.5 -top-1 w-3 h-3 rounded-full bg-indigo-500" />
        </div>
      )}

      {/* Drop Indicator (Inside highlight) */}
      {!isAbsolute && dropHoverPosition === 'inside' && (
        <div className="absolute inset-0 bg-indigo-500/10 border-2 border-indigo-400 rounded-lg pointer-events-none z-30" />
      )}
    </div>
  );
}
