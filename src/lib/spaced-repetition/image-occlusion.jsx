import { useEffect, useMemo, useRef, useState } from "react";

import { IMAGE_OCCLUSION_DEFAULT_MODE } from "./constants";
import { getImageOcclusionMaskStyle } from "./image-occlusion-logic";
import { clamp } from "./scheduler";

const SVG_SIZE = 1000;

function toSvgCoordinate(value) {
  return Number((value * SVG_SIZE).toFixed(2));
}

function rectToSvg(mask) {
  return {
    x: toSvgCoordinate(mask.x),
    y: toSvgCoordinate(mask.y),
    width: toSvgCoordinate(mask.w),
    height: toSvgCoordinate(mask.h),
  };
}

function polygonPointsToSvg(points) {
  return points.map((point) => `${toSvgCoordinate(point.x)},${toSvgCoordinate(point.y)}`).join(" ");
}

function getMaskCenter(mask) {
  if (mask?.shape === "polygon" && Array.isArray(mask?.points) && mask.points.length > 0) {
    const sum = mask.points.reduce(
      (acc, point) => ({
        x: acc.x + point.x,
        y: acc.y + point.y,
      }),
      { x: 0, y: 0 }
    );

    return {
      x: sum.x / mask.points.length,
      y: sum.y / mask.points.length,
    };
  }

  return {
    x: mask.x + mask.w / 2,
    y: mask.y + mask.h / 2,
  };
}

function buildMaskShapeProps(mask) {
  if (mask?.shape === "polygon") {
    return {
      type: "polygon",
      points: polygonPointsToSvg(mask.points || []),
    };
  }

  return {
    type: "rect",
    ...rectToSvg(mask),
    rx: 18,
    ry: 18,
  };
}

function MaskShape({ mask, style, ...props }) {
  const shapeProps = buildMaskShapeProps(mask);

  if (shapeProps.type === "polygon") {
    return <polygon {...props} points={shapeProps.points} style={style} />;
  }

  return <rect {...props} {...shapeProps} style={style} />;
}

function MaskLabel({ mask, source, active = false }) {
  if (!mask?.label) return null;

  const { palette } = getImageOcclusionMaskStyle(source, mask);
  const center = getMaskCenter(mask);

  return (
    <div
      className="pointer-events-none absolute z-20 max-w-[58%] -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1 text-xs font-semibold shadow-sm"
      style={{
        left: `${center.x * 100}%`,
        top: `${Math.max(0.06, center.y - 0.06) * 100}%`,
        background: active ? palette.chipBg : "rgba(15,23,42,0.82)",
        color: active ? palette.chipText : "rgba(255,255,255,0.92)",
      }}
    >
      {mask.label}
    </div>
  );
}

function formatModeLabel(mode) {
  return mode === "hide_all_show_one" ? "Hide All, Show One" : "Hide One, Show All";
}

function getNormalizedPointerPosition(event, overlayRect) {
  const x = clamp((event.clientX - overlayRect.left) / overlayRect.width, 0, 1);
  const y = clamp((event.clientY - overlayRect.top) / overlayRect.height, 0, 1);
  return { x, y };
}

function getReviewMaskStyle({ mask, source, isActive, mode, revealed, hinted }) {
  const { palette } = getImageOcclusionMaskStyle(source, mask);

  if (!revealed) {
    if (isActive && hinted) {
      return {
        fill: "transparent",
        stroke: palette.hintStroke,
        strokeWidth: 4,
        strokeDasharray: "18 12",
      };
    }

    if (mode === "hide_one_show_all") {
      return isActive
        ? {
            fill: palette.strongFill,
            stroke: palette.stroke,
            strokeWidth: 4,
          }
        : {
            fill: palette.tintFill,
            stroke: palette.hintStroke,
            strokeWidth: 2,
          };
    }

    return isActive
      ? {
          fill: palette.strongFill,
          stroke: palette.stroke,
          strokeWidth: 4,
        }
      : {
          fill: palette.softFill,
          stroke: palette.hintStroke,
          strokeWidth: 2,
        };
  }

  if (isActive) {
    return {
      fill: "transparent",
      stroke: palette.stroke,
      strokeWidth: 4,
    };
  }

  return mode === "hide_all_show_one"
    ? {
        fill: palette.tintFill,
        stroke: palette.hintStroke,
        strokeWidth: 2,
      }
    : {
        fill: "transparent",
        stroke: palette.hintStroke,
        strokeWidth: 2,
      };
}

export function ImageOcclusionReviewFigure({
  asset,
  source,
  mask,
  revealed = false,
  hinted = false,
  className = "",
}) {
  const masks = source?.masks || [];
  const mode = source?.mode || IMAGE_OCCLUSION_DEFAULT_MODE;

  return (
    <div className={`relative overflow-hidden rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] ${className}`}>
      <div className="relative aspect-[4/3] w-full overflow-hidden">
        <img
          src={asset?.dataUrl}
          alt={source?.title || asset?.name || "Image Occlusion"}
          className="h-full w-full object-contain"
          draggable={false}
        />

        <svg
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          {masks.map((entry) => {
            const isActive = entry.id === mask?.id;

            return (
              <MaskShape
                key={entry.id}
                mask={entry}
                style={getReviewMaskStyle({
                  mask: entry,
                  source,
                  isActive,
                  mode,
                  revealed,
                  hinted,
                })}
              />
            );
          })}
        </svg>

        {revealed ? <MaskLabel mask={mask} source={source} active /> : null}

        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-between gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/85">
          <span className="rounded-full bg-black/45 px-3 py-1 backdrop-blur-md">{formatModeLabel(mode)}</span>
          <span className="rounded-full bg-black/45 px-3 py-1 backdrop-blur-md">{source?.masks?.length || 0} Masken</span>
        </div>
      </div>
    </div>
  );
}

export function ImageOcclusionEditorStage({
  asset,
  categories = [],
  masks,
  selectedMaskId,
  tool = "rect",
  onSelectMask,
  onCreateRect,
  onCreatePolygon,
  onMoveMask,
  onMoveMaskPoint,
  className = "",
}) {
  const overlayRef = useRef(null);
  const [draftRect, setDraftRect] = useState(null);
  const [draftPolygonPoints, setDraftPolygonPoints] = useState([]);
  const [dragState, setDragState] = useState(null);
  const sourceContext = useMemo(() => ({ categories }), [categories]);
  const selectedMask = useMemo(
    () => masks.find((mask) => mask.id === selectedMaskId) || null,
    [masks, selectedMaskId]
  );

  useEffect(() => {
    if (!draftPolygonPoints.length) return undefined;

    function handlePolygonKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        setDraftPolygonPoints([]);
      }

      if (event.key === "Enter" && draftPolygonPoints.length >= 3) {
        event.preventDefault();
        onCreatePolygon(draftPolygonPoints);
        setDraftPolygonPoints([]);
      }
    }

    window.addEventListener("keydown", handlePolygonKeyDown);
    return () => window.removeEventListener("keydown", handlePolygonKeyDown);
  }, [draftPolygonPoints, onCreatePolygon]);

  function handlePointerDown(event) {
    if (!overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const point = getNormalizedPointerPosition(event, rect);

    if (tool === "polygon") {
      setDraftPolygonPoints((prev) => [...prev, point]);
      onSelectMask("");
      return;
    }

    setDraftRect({
      startX: point.x,
      startY: point.y,
      currentX: point.x,
      currentY: point.y,
    });
    onSelectMask("");
  }

  function handlePointerMove(event) {
    if (!overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const point = getNormalizedPointerPosition(event, rect);

    if (draftRect) {
      setDraftRect((prev) =>
        prev
          ? {
              ...prev,
              currentX: point.x,
              currentY: point.y,
            }
          : prev
      );
      return;
    }

    if (!dragState) return;

    if (dragState.type === "mask") {
      const nextX = clamp(point.x - dragState.offsetX, 0, 1 - dragState.mask.w);
      const nextY = clamp(point.y - dragState.offsetY, 0, 1 - dragState.mask.h);
      onMoveMask(dragState.mask.id, {
        ...dragState.mask,
        x: nextX,
        y: nextY,
      });
      return;
    }

    if (dragState.type === "vertex") {
      onMoveMaskPoint(dragState.maskId, dragState.pointIndex, point);
    }
  }

  function handlePointerUp() {
    if (draftRect) {
      const x = Math.min(draftRect.startX, draftRect.currentX);
      const y = Math.min(draftRect.startY, draftRect.currentY);
      const w = Math.abs(draftRect.currentX - draftRect.startX);
      const h = Math.abs(draftRect.currentY - draftRect.startY);

      if (w > 0.015 && h > 0.015) {
        onCreateRect({ x, y, w, h });
      }

      setDraftRect(null);
    }

    setDragState(null);
  }

  function handleMaskPointerDown(event, mask) {
    event.stopPropagation();
    if (!overlayRef.current) return;
    const rect = overlayRef.current.getBoundingClientRect();
    const point = getNormalizedPointerPosition(event, rect);
    onSelectMask(mask.id);

    if (mask.shape === "rect") {
      setDragState({
        type: "mask",
        mask,
        offsetX: point.x - mask.x,
        offsetY: point.y - mask.y,
      });
    }
  }

  function handleVertexPointerDown(event, maskId, pointIndex) {
    event.stopPropagation();
    setDragState({
      type: "vertex",
      maskId,
      pointIndex,
    });
  }

  function handleOverlayDoubleClick() {
    if (tool === "polygon" && draftPolygonPoints.length >= 3) {
      onCreatePolygon(draftPolygonPoints);
      setDraftPolygonPoints([]);
    }
  }

  const previewRect = draftRect
    ? {
        shape: "rect",
        x: Math.min(draftRect.startX, draftRect.currentX),
        y: Math.min(draftRect.startY, draftRect.currentY),
        w: Math.abs(draftRect.currentX - draftRect.startX),
        h: Math.abs(draftRect.currentY - draftRect.startY),
      }
    : null;

  return (
    <div className={`relative overflow-hidden rounded-[18px] border border-[color:var(--border)] bg-[color:var(--surface2)] ${className}`}>
      <div
        ref={overlayRef}
        className="relative aspect-[4/3] w-full touch-none select-none overflow-hidden"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onDoubleClick={handleOverlayDoubleClick}
      >
        {asset?.dataUrl ? (
          <img
            src={asset.dataUrl}
            alt={asset.name || "Image Occlusion"}
            className="h-full w-full object-contain"
            draggable={false}
          />
        ) : null}

        <svg
          viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          {masks.map((mask) => {
            const isSelected = selectedMask?.id === mask.id;
            const { palette } = getImageOcclusionMaskStyle(sourceContext, mask);

            return (
              <g key={mask.id}>
                <MaskShape
                  mask={mask}
                  onPointerDown={(event) => handleMaskPointerDown(event, mask)}
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelectMask(mask.id);
                  }}
                  style={{
                    fill: isSelected ? palette.softFill : palette.tintFill,
                    stroke: isSelected ? palette.stroke : palette.hintStroke,
                    strokeWidth: isSelected ? 4 : 2,
                    cursor: mask.shape === "rect" ? "move" : "pointer",
                  }}
                />

                {isSelected && mask.shape === "polygon"
                  ? (mask.points || []).map((point, pointIndex) => (
                      <circle
                        key={`${mask.id}-${pointIndex}`}
                        cx={toSvgCoordinate(point.x)}
                        cy={toSvgCoordinate(point.y)}
                        r="11"
                        fill="#ffffff"
                        stroke={palette.stroke}
                        strokeWidth="3"
                        onPointerDown={(event) => handleVertexPointerDown(event, mask.id, pointIndex)}
                        onClick={(event) => event.stopPropagation()}
                        style={{ cursor: "move" }}
                      />
                    ))
                  : null}
              </g>
            );
          })}

          {previewRect ? (
            <MaskShape
              mask={previewRect}
              style={{
                fill: "rgba(31,111,235,0.12)",
                stroke: "rgba(31,111,235,0.8)",
                strokeWidth: 3,
                strokeDasharray: "14 10",
              }}
            />
          ) : null}

          {tool === "polygon" && draftPolygonPoints.length ? (
            <>
              <polyline
                points={polygonPointsToSvg(draftPolygonPoints)}
                fill="rgba(31,111,235,0.08)"
                stroke="rgba(31,111,235,0.85)"
                strokeWidth="3"
                strokeDasharray="10 8"
              />
              {draftPolygonPoints.map((point, index) => (
                <circle
                  key={`draft-${index}`}
                  cx={toSvgCoordinate(point.x)}
                  cy={toSvgCoordinate(point.y)}
                  r="9"
                  fill="#ffffff"
                  stroke="rgba(31,111,235,0.85)"
                  strokeWidth="3"
                />
              ))}
            </>
          ) : null}
        </svg>

        {masks.map((mask) => (
          <MaskLabel
            key={`label-${mask.id}`}
            mask={mask}
            source={sourceContext}
            active={selectedMask?.id === mask.id}
          />
        ))}

        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-between gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-white/88">
          {tool === "polygon" ? (
            <>
              <span className="rounded-full bg-black/45 px-3 py-1 backdrop-blur-md">Klick = Punkt setzen</span>
              <span className="rounded-full bg-black/45 px-3 py-1 backdrop-blur-md">Enter/Doppelklick = schließen</span>
            </>
          ) : (
            <>
              <span className="rounded-full bg-black/45 px-3 py-1 backdrop-blur-md">Rechteck ziehen = neue Maske</span>
              <span className="rounded-full bg-black/45 px-3 py-1 backdrop-blur-md">Rechteck ziehen = verschieben</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
