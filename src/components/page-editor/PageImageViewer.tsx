import React, { useRef, useState, MouseEvent as ReactMouseEvent } from 'react';
import { Button, Box, Typography, Paper, Tooltip, IconButton, alpha } from '@mui/material';
import { ZoomOut, ZoomIn, CropFree, DeleteSweep, CloseRounded } from '@mui/icons-material';
import { FieldZone, ImageDimensions, Rect } from '../../models/VersionPageModel';
import { fractionRectToOriginal, getZoneColor, MIN_ZONE_DIMENSION_PX } from '../../utils/zoneUtils';

interface PageImageViewerProps {
  imageUrl: string | undefined;
  pageNumber: number;
  // Free-form regions already drawn on this page - not tied to any specific
  // validation rule, rendered as numbered, color-coded overlays (color and
  // number match this zone's row in PageZonesPanel).
  zones?: FieldZone[];
  // Gates whether "Draw Region" can be toggled on at all (permission check).
  canDraw?: boolean;
  // Fired once per completed drag, in ORIGINAL image pixel coordinates (plus
  // the image's own dimensions - see FieldZone). Not fired for a stray click
  // smaller than MIN_ZONE_DIMENSION_PX. The caller appends it to its list -
  // draw mode stays on afterwards so multiple regions can be drawn in a row.
  onZoneDrawn?: (zone: FieldZone) => void;
  // Opens the "clear all regions" confirmation - lives beside "Draw Region"
  // so clearing doesn't require scrolling down to PageZonesPanel. Omitted
  // (or zones empty) hides/disables the button rather than no-oping it.
  onClearZones?: () => void;
  // Index of the zone currently hovered in PageZonesPanel (or on the canvas
  // itself), so the same region highlights in both places at once. null/
  // undefined means nothing is hovered.
  hoveredZoneIndex?: number | null;
  onHoverZoneChange?: (index: number | null) => void;
  // Removes a single zone by index - shown as a small delete icon on the
  // zone's own label, always visible (not just on hover) for quick removal
  // directly from the canvas.
  onRemoveZone?: (index: number) => void;
}

const PageImageViewer: React.FC<PageImageViewerProps> = ({
  imageUrl,
  pageNumber,
  zones = [],
  canDraw = true,
  onZoneDrawn,
  onClearZones,
  hoveredZoneIndex = null,
  onHoverZoneChange,
  onRemoveZone,
}) => {
  const [zoomLevel, setZoomLevel] = useState(100);
  const [isDrawModeOn, setIsDrawModeOn] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const [naturalSize, setNaturalSize] = useState<ImageDimensions | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [liveFractionRect, setLiveFractionRect] = useState<Rect | null>(null);

  const handleZoomIn = () => {
    setZoomLevel((prev) => Math.min(prev + 10, 200));
  };

  const handleZoomOut = () => {
    setZoomLevel((prev) => Math.max(prev - 10, 50));
  };

  const isValidImageUrl = !!imageUrl && imageUrl.trim() !== '';
  const isDrawing = canDraw && isDrawModeOn;

  const handleImageLoad = () => {
    const img = imgRef.current;
    if (!img || img.naturalWidth <= 0 || img.naturalHeight <= 0) return;
    setNaturalSize({ width: img.naturalWidth, height: img.naturalHeight });
  };

  // Mouse position -> a 0..1 fraction of the image's CURRENT rendered box.
  // getBoundingClientRect() reflects the zoom transform below, so this stays
  // correct at any zoom level without tracking zoomLevel separately.
  function getFractionPoint(e: ReactMouseEvent): { x: number; y: number } | null {
    const img = imgRef.current;
    if (!img) return null;
    const bounds = img.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return null;
    const x = clamp((e.clientX - bounds.left) / bounds.width, 0, 1);
    const y = clamp((e.clientY - bounds.top) / bounds.height, 0, 1);
    return { x, y };
  }

  function handleMouseDown(e: ReactMouseEvent) {
    if (!isDrawing) return;
    const point = getFractionPoint(e);
    if (!point) return;
    setDragStart(point);
    setLiveFractionRect({ x: point.x, y: point.y, width: 0, height: 0 });
  }

  function handleMouseMove(e: ReactMouseEvent) {
    if (!isDrawing || !dragStart) return;
    const point = getFractionPoint(e);
    if (!point) return;
    setLiveFractionRect({
      x: Math.min(dragStart.x, point.x),
      y: Math.min(dragStart.y, point.y),
      width: Math.abs(point.x - dragStart.x),
      height: Math.abs(point.y - dragStart.y),
    });
  }

  function completeDrag() {
    if (!isDrawing || !dragStart || !liveFractionRect || !naturalSize) {
      setDragStart(null);
      setLiveFractionRect(null);
      return;
    }
    const rect = fractionRectToOriginal(liveFractionRect, naturalSize);
    setDragStart(null);
    setLiveFractionRect(null);

    if (rect.width < MIN_ZONE_DIMENSION_PX || rect.height < MIN_ZONE_DIMENSION_PX) {
      // Stray click, not a real selection - discard silently.
      return;
    }
    onZoneDrawn?.({ ...rect, originalWidth: naturalSize.width, originalHeight: naturalSize.height });
  }

  return (
    <Paper elevation={3} sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Header */}
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid',
          borderColor: 'grey.200',
          backgroundColor: 'grey.50',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
        }}
      >
        <Typography variant="h6">Page Image</Typography>
        <Box display="flex" alignItems="center" gap={1}>
          <Tooltip title={canDraw ? '' : "You don't have permission to draw regions"}>
            <span>
              <Button
                variant={isDrawModeOn ? 'contained' : 'outlined'}
                color={isDrawModeOn ? 'warning' : 'primary'}
                size="small"
                startIcon={<CropFree fontSize="small" />}
                disabled={!canDraw}
                onClick={() => setIsDrawModeOn((prev) => !prev)}
              >
                {isDrawModeOn ? 'Drawing…' : 'Draw Region'}
              </Button>
            </span>
          </Tooltip>
          <Tooltip title={zones.length === 0 ? 'No regions to clear' : 'Clear all drawn regions'}>
            <span>
              <IconButton
                size="small"
                color="error"
                aria-label="Clear all drawn regions"
                disabled={!canDraw || zones.length === 0}
                onClick={() => onClearZones?.()}
                sx={{ border: '1px solid', borderColor: 'divider' }}
              >
                <DeleteSweep fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
          <Button variant="contained" onClick={handleZoomOut}>
            <ZoomOut />
          </Button>
          <Typography>{zoomLevel}%</Typography>
          <Button variant="contained" onClick={handleZoomIn}>
            <ZoomIn />
          </Button>
        </Box>
      </Box>
      {isDrawModeOn && (
        <Box sx={{ px: 1.5, py: 0.5, backgroundColor: 'warning.light', fontSize: '0.8rem' }}>
          Drag on the page image below to add a region. Stays on until you click “Drawing…” again.
        </Box>
      )}
      <Box
        sx={{
          overflowY: 'auto',
          backgroundColor: 'white',
          maxHeight: 'calc(100vh - 0px)',
        }}
      >
        {/* Image Viewer */}
        <Box
          sx={{
            transform: `scale(${zoomLevel / 100})`,
            transition: 'transform 0.2s ease-in-out',
            transformOrigin: zoomLevel < 100 ? 'center' : 'top left',
          }}
        >
          {isValidImageUrl ? (
            <Box sx={{ position: 'relative', display: 'inline-block' }}>
              <Box
                component="img"
                ref={imgRef}
                src={imageUrl}
                alt={`Page ${pageNumber}`}
                onLoad={handleImageLoad}
                draggable={false}
                sx={{
                  maxWidth: '100%',
                  boxShadow: 3,
                  backgroundColor: 'white',
                  display: 'block',
                }}
              />
              {naturalSize && (
                <Box
                  onMouseDown={handleMouseDown}
                  onMouseMove={handleMouseMove}
                  onMouseUp={completeDrag}
                  onMouseLeave={completeDrag}
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    cursor: isDrawing ? 'crosshair' : 'default',
                    pointerEvents: isDrawing ? 'auto' : 'none',
                  }}
                >
                  {zones.map((zone, index) => {
                    const color = getZoneColor(index);
                    const isHovered = hoveredZoneIndex === index;
                    // Dim every OTHER zone while one is hovered, so the
                    // hovered region (from here or from PageZonesPanel)
                    // stands out instead of competing with same-colored
                    // borders elsewhere on a busy page.
                    const isDimmed = hoveredZoneIndex !== null && !isHovered;
                    return (
                      <Box
                        key={index}
                        onMouseEnter={() => onHoverZoneChange?.(index)}
                        onMouseLeave={() => onHoverZoneChange?.(null)}
                        sx={{
                          position: 'absolute',
                          left: `${(zone.x / zone.originalWidth) * 100}%`,
                          top: `${(zone.y / zone.originalHeight) * 100}%`,
                          width: `${(zone.width / zone.originalWidth) * 100}%`,
                          height: `${(zone.height / zone.originalHeight) * 100}%`,
                          border: isHovered ? '3px solid' : '2px solid',
                          borderColor: color,
                          backgroundColor: alpha(color, isHovered ? 0.3 : 0.14),
                          opacity: isDimmed ? 0.35 : 1,
                          transition: 'opacity 0.15s ease, background-color 0.15s ease',
                          pointerEvents: isDrawing ? 'none' : 'auto',
                          cursor: isDrawing ? 'inherit' : 'default',
                          zIndex: isHovered ? 2 : 1,
                        }}
                      >
                        <Box
                          sx={{
                            position: 'absolute',
                            top: -34,
                            left: 0,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 0.5,
                          }}
                        >
                          <Typography
                            variant="caption"
                            sx={{
                              backgroundColor: color,
                              color: 'white',
                              px: 0.5,
                              borderRadius: '2px',
                              whiteSpace: 'nowrap',
                              lineHeight: 1.4,
                              fontWeight: isHovered ? 700 : 400,
                            }}
                          >
                            Region {index + 1}
                            <br />
                            {zone.x}, {zone.y} · {zone.width}×{zone.height}px
                          </Typography>
                          {onRemoveZone && (
                            <Tooltip title="Remove this region">
                              <IconButton
                                size="small"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onRemoveZone(index);
                                }}
                                sx={{
                                  p: 0.25,
                                  backgroundColor: 'white',
                                  boxShadow: 1,
                                  '&:hover': { backgroundColor: 'error.light' },
                                }}
                              >
                                <CloseRounded fontSize="inherit" sx={{ fontSize: 14 }} />
                              </IconButton>
                            </Tooltip>
                          )}
                        </Box>
                      </Box>
                    );
                  })}
                  {liveFractionRect && (
                    <Box
                      sx={{
                        position: 'absolute',
                        left: `${liveFractionRect.x * 100}%`,
                        top: `${liveFractionRect.y * 100}%`,
                        width: `${liveFractionRect.width * 100}%`,
                        height: `${liveFractionRect.height * 100}%`,
                        border: '2px dashed',
                        borderColor: 'warning.main',
                        backgroundColor: 'rgba(255, 152, 0, 0.15)',
                        pointerEvents: 'none',
                      }}
                    />
                  )}
                </Box>
              )}
            </Box>
          ) : (
            <Box
              sx={{
                width: 612,
                height: 792,
                backgroundColor: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 3,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                No image URL provided
              </Typography>
            </Box>
          )}
        </Box>
      </Box>
    </Paper>
  );
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

export default PageImageViewer;
