import React, { useEffect, useRef, useState } from 'react';
import { Box, Paper, Typography, IconButton, CircularProgress } from '@mui/material';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import { styles } from './styles';
import { VersionPageModel } from '../../../../../../../../../models/VersionPageModel';
import { getDisplayImagePath } from '../../../../../../../../../utils/getDisplayImagePath';

const PAGE_VISIBLE_THRESHOLD = 0.7;

interface Props {
  pages: VersionPageModel[] | null;
  pagesLoading: boolean;
  pageIndex: number;
  onPageIndexChange: (index: number) => void;
}

const PageImagePanel: React.FC<Props> = ({ pages, pagesLoading, pageIndex, onPageIndexChange }) => {
  const [zoom, setZoom] = useState<number>(100);
  const [loadedPages, setLoadedPages] = useState<Set<number>>(new Set());
  const [erroredPages, setErroredPages] = useState<Set<number>>(new Set());
  const imageScrollRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Record<number, HTMLDivElement | null>>({});
  const imageRefs = useRef<Record<number, HTMLImageElement | null>>({});

  const handleZoomIn = () => setZoom((prev) => Math.min(prev + 10, 200));
  const handleZoomOut = () => setZoom((prev) => Math.max(prev - 10, 50));
  const handleImageLoad = (index: number) => setLoadedPages((prev) => new Set(prev).add(index));
  const handleImageError = (index: number) => setErroredPages((prev) => new Set(prev).add(index));

  useEffect(() => {
    if (!pages || pages.length === 0) return;
    const container = imageScrollRef.current;
    if (!container) return;
    let rafId: number | null = null;
    let settleId: ReturnType<typeof setTimeout> | null = null;
    const computeCurrentPage = (immediate: boolean) => {
      rafId = null;
      const containerRect = container.getBoundingClientRect();
      const containerHeight = containerRect.bottom - containerRect.top;
      let current = 0;
      let bestVisible = -1;
      let qualifiedIndex = -1;
      for (let i = 0; i < pages.length; i++) {
        let el: HTMLElement | null = imageRefs.current[i];
        let rect = el?.getBoundingClientRect();
        if (!el || !rect || (rect.width === 0 && rect.height === 0)) {
          el = pageRefs.current[i];
          rect = el?.getBoundingClientRect();
        }
        if (!el || !rect) continue;
        const visibleHeight = Math.max(0, Math.min(rect.bottom, containerRect.bottom) - Math.max(rect.top, containerRect.top));
        if (containerHeight > 0 && visibleHeight / containerHeight >= PAGE_VISIBLE_THRESHOLD) qualifiedIndex = i;
        if (visibleHeight > bestVisible) {
          bestVisible = visibleHeight;
          current = i;
        }
      }

      const nextIndex = qualifiedIndex >= 0 ? qualifiedIndex : current;
      if (immediate) {
        onPageIndexChange(nextIndex);
        return;
      }
      // Only commit once scrolling settles — a fast fling passes through every page in between,
      // and committing on every frame flashes each one before landing on the final page.
      if (settleId !== null) clearTimeout(settleId);
      settleId = setTimeout(() => onPageIndexChange(nextIndex), 120);
    };
    const handleScroll = () => {
      if (rafId === null) rafId = requestAnimationFrame(() => computeCurrentPage(false));
    };
    container.addEventListener('scroll', handleScroll, { passive: true });
    computeCurrentPage(true);
    return () => {
      container.removeEventListener('scroll', handleScroll);
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (settleId !== null) clearTimeout(settleId);
    };
  }, [pages]);

  return (
    <Paper elevation={3} sx={styles.imagePanelWrap}>
      <Box sx={styles.imagePanelHeader}>
        <Box sx={styles.imagePanelTitleGroup}>
          <Typography variant="subtitle1" fontWeight={700}>
            Page Image
          </Typography>
          {pages && pages.length > 1 && (
            <Typography variant="caption" color="text.secondary" sx={styles.imagePanelHint}>
              Scroll to view other pages/rules
            </Typography>
          )}
        </Box>
        <Box sx={styles.zoomControls}>
          <IconButton size="small" onClick={handleZoomOut} disabled={zoom <= 50}>
            <ZoomOutIcon fontSize="small" />
          </IconButton>
          <Typography variant="body2" color="text.secondary" sx={styles.zoomLabel}>
            {zoom}%
          </Typography>
          <IconButton size="small" onClick={handleZoomIn} disabled={zoom >= 200}>
            <ZoomInIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>
      <Box sx={styles.imagePanelBody} ref={imageScrollRef}>
        {pagesLoading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
            <CircularProgress size={32} />
          </Box>
        ) : !pages || pages.length === 0 ? (
          <Typography color="text.secondary">No image available</Typography>
        ) : (
          pages.map((page, idx) => {
            const imagePath = getDisplayImagePath(page, { isAiTrainedVersion: true });
            const loaded = loadedPages.has(idx);
            const errored = erroredPages.has(idx);
            return (
              <Box
                key={page.uId || idx}
                ref={(el: HTMLDivElement | null) => {
                  pageRefs.current[idx] = el;
                }}
                data-page-index={idx}
                sx={styles.pageImageWrap}
              >
                {!imagePath || errored ? (
                  <Typography color="text.secondary">No image available</Typography>
                ) : (
                  <>
                    {!loaded && (
                      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200 }}>
                        <CircularProgress size={32} />
                      </Box>
                    )}
                    <Box
                      component="img"
                      ref={(el: HTMLImageElement | null) => {
                        imageRefs.current[idx] = el;
                      }}
                      src={imagePath}
                      alt={`Page ${page.pageNumber}`}
                      onLoad={() => handleImageLoad(idx)}
                      onError={() => handleImageError(idx)}
                      sx={{ ...styles.pageImage, maxWidth: `${zoom}%`, maxHeight: `${zoom}%`, display: loaded ? 'block' : 'none' }}
                    />
                  </>
                )}
              </Box>
            );
          })
        )}
      </Box>
      {pages && pages.length > 1 && (
        <Box sx={styles.pageNav}>
          <Typography variant="caption" sx={styles.pageNavLabel}>
            Page {pageIndex + 1} of {pages.length}
          </Typography>
        </Box>
      )}
    </Paper>
  );
};

export default PageImagePanel;
