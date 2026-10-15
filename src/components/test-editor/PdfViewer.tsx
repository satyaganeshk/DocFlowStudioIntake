import { useEffect, useState, useRef, useMemo } from 'react';
import { Box, Paper, Toolbar as MuiToolbar, IconButton, alpha } from '@mui/material';
import { Viewer, Worker, SpecialZoomLevel, Plugin, RenderPageProps } from '@react-pdf-viewer/core';
import { toolbarPlugin } from '@react-pdf-viewer/toolbar';
import { rotatePlugin } from '@react-pdf-viewer/rotate';
import LinearProgress from '@mui/material/LinearProgress';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import '@react-pdf-viewer/core/lib/styles/index.css';
import '@react-pdf-viewer/toolbar/lib/styles/index.css';
import { Download } from '@mui/icons-material';
import { useSnackbar } from '../ui/SnackbarProvider';
import { PageExtractionMode, VersionPageModel } from '../../models/VersionPageModel';
import { getZoneColor, getPaddedZoneFraction } from '../../utils/zoneUtils';

// Use local worker for faster loading
const WORKER_URL = 'https://unpkg.com/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

const EXTRACTION_MODE_LABELS: Record<Exclude<PageExtractionMode, 'normal_flow'>, string> = {
  crop: 'Crop only',
  full_crop: 'Full + crop',
  three_split: 'Three splits',
};

type PdfDocContainerProps = {
  file: string;
  documentMetadata: any;
  numPages: number | null;
  setNumPages: React.Dispatch<React.SetStateAction<number | null>>;
  setCurrentPage: React.Dispatch<React.SetStateAction<number>>;
  pdfRef: React.RefObject<HTMLDivElement | null>;
  onScroll: () => void;
  pages?: VersionPageModel[];
  showNavigation?: boolean;
  showSearch?: boolean;
  showZoom?: boolean;
  showTheme?: boolean;
  showOpenFile?: boolean;
  showPrint?: boolean;
  customZoomLevels?: { value: number | SpecialZoomLevel; label: string }[];
  defaultZoom?: number | SpecialZoomLevel;
};

const PdfDocContainer: React.FC<PdfDocContainerProps> = ({
  file,
  documentMetadata,
  numPages,
  setNumPages,
  setCurrentPage,
  pdfRef,
  onScroll,
  pages = [],
  showNavigation = true,
  showSearch = false,
  showZoom = true,
  showTheme = false,
  showOpenFile = false,
  showPrint = false,
  customZoomLevels = [
    { value: SpecialZoomLevel.PageWidth, label: 'Page Width' },
    { value: SpecialZoomLevel.PageFit, label: 'Page Fit' },
    { value: SpecialZoomLevel.ActualSize, label: 'Actual Size' },
    { value: 0.5, label: '50%' },
    { value: 1, label: '100%' },
    { value: 1.5, label: '150%' },
    { value: 1.75, label: '175%' },
    { value: 2, label: '200%' },
    { value: 2.5, label: '250%' },
  ],
  defaultZoom = 1.25, // Reduced from 1.5 for faster initial render
}) => {
  // Plugin instances - these are stable by design, no need to memoize
  const toolbarPluginInstance = toolbarPlugin();
  const { Toolbar } = toolbarPluginInstance;

  const rotatePluginInstance = rotatePlugin();
  const { RotateForwardButton, RotateBackwardButton } = rotatePluginInstance;

  const [selectedZoomLevel, setSelectedZoomLevel] = useState(defaultZoom);
  const { showSnackbar } = useSnackbar();

  const [fileisTooLarge, setIsFileTooLarge] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isUrlExpired, setIsUrlExpired] = useState(false);
  const scrollHandlerRef = useRef<(() => void) | null>(null);

  const zonesByPage = useMemo(() => {
    const map = new Map<number, VersionPageModel['coordinatesJson']>();
    pages.forEach((page) => map.set(page.pageNumber, page.coordinatesJson || []));
    return map;
  }, [pages]);

  const extractionModeByPage = useMemo(() => {
    const map = new Map<number, PageExtractionMode | undefined>();
    pages.forEach((page) => map.set(page.pageNumber, page.extractionMode));
    return map;
  }, [pages]);

  // Reset zoom level when file changes
  useEffect(() => {
    setSelectedZoomLevel(defaultZoom);
  }, [file, defaultZoom]);

  // Simple scroll plugin - stable object
  const scrollPlugin: Plugin = {
    install: (pluginFunctions) => {
      const { getPagesContainer } = pluginFunctions;
      const pagesContainer = getPagesContainer();
      if (pagesContainer && !scrollHandlerRef.current) {
        scrollHandlerRef.current = onScroll;
        pagesContainer.addEventListener('scroll', scrollHandlerRef.current, { passive: true });
        // Reset scroll position for new document
        pagesContainer.scrollTop = 0;
      }
    },
    uninstall: (pluginFunctions) => {
      const { getPagesContainer } = pluginFunctions;
      const pagesContainer = getPagesContainer();
      if (pagesContainer && scrollHandlerRef.current) {
        pagesContainer.removeEventListener('scroll', scrollHandlerRef.current);
        scrollHandlerRef.current = null;
      }
    },
  };

  // Clear cache and reset state when file changes
  useEffect(() => {
    setIsLoading(true);
    setIsUrlExpired(false);
    setIsFileTooLarge(false);
    setNumPages(null);
    setCurrentPage(1);

    // Clear any cached viewer state
    return () => {
      // Cleanup on unmount or file change
      setIsLoading(false);
      setIsUrlExpired(false);
      setIsFileTooLarge(false);
    };
  }, [file, setNumPages, setCurrentPage]);

  const renderPage = (props: RenderPageProps) => {
    const pageNumber = props.pageIndex + 1;
    const zones = zonesByPage.get(pageNumber) || [];
    const mode = extractionModeByPage.get(pageNumber);

    return (
      <>
        {props.canvasLayer.children}
        {props.textLayer.children}
        {props.annotationLayer.children}

        <Box
          sx={{
            position: 'absolute',
            top: 6,
            left: 6,
            zIndex: 3,
            backgroundColor: alpha('#000', 0.65),
            color: '#fff',
            fontSize: 11,
            fontWeight: 600,
            lineHeight: 1.4,
            px: 0.75,
            py: 0.25,
            borderRadius: 0.5,
            pointerEvents: 'none',
          }}
        >
          {mode && mode !== 'normal_flow' ? EXTRACTION_MODE_LABELS[mode] : 'Normal Flow'}
        </Box>

        {zones.map((zone, index) => {
          const color = getZoneColor(index);
          const padded = getPaddedZoneFraction(zone);
          return (
            <Box
              key={index}
              sx={{
                position: 'absolute',
                left: `${padded.x * 100}%`,
                top: `${padded.y * 100}%`,
                width: `${padded.width * 100}%`,
                height: `${padded.height * 100}%`,
                border: '2px solid',
                borderColor: color,
                backgroundColor: alpha(color, 0.14),
                pointerEvents: 'none',
                zIndex: 2,
              }}
            >
              <Box
                sx={{
                  position: 'absolute',
                  top: -20,
                  left: 0,
                  backgroundColor: color,
                  color: 'white',
                  fontSize: 11,
                  px: 0.5,
                  borderRadius: '2px',
                  whiteSpace: 'nowrap',
                }}
              >
                Region {index + 1}
              </Box>
            </Box>
          );
        })}
      </>
    );
  };

  const downloadPdf = async () => {
    try {
      const response = await fetch(file);
      if (!response.ok) {
        throw new Error('Failed to fetch the PDF.');
      }

      const arrayBuffer = await response.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      // Create a Blob from the PDF bytes
      const blob = new Blob([bytes], { type: 'application/pdf' });

      // Create an anchor element and trigger the download
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${documentMetadata?.documentName}.pdf`;
      link.click();
      showSnackbar('PDF downloaded successfully', 'success');
    } catch (error) {
      console.error('Error downloading PDF:', error);
      showSnackbar('Error downloading PDF', 'error');
    }
  };

  const renderToolbar = (Toolbar: (props: any) => React.ReactElement) => (
    <Toolbar>
      {(slots: any) => {
        const { CurrentPageInput, GoToFirstPage, GoToLastPage, GoToNextPage, GoToPreviousPage, NumberOfPages, Zoom, SwitchTheme, Open, Print } = slots;

        return (
          <div
            style={{
              display: 'flex',
              width: '100%',
              alignItems: 'center',
              padding: 4,
            }}
          >
            {showNavigation && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  marginRight: 16,
                }}
              >
                <GoToFirstPage />
                <GoToPreviousPage />
                <CurrentPageInput />
                <span style={{ margin: '0 4px' }}>/</span>
                <NumberOfPages />
                <GoToNextPage />
                <GoToLastPage />
              </div>
            )}

            {showSearch}

            <div
              style={{
                marginLeft: 'auto',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {showOpenFile && <Open />}
              {showPrint && <Print />}
              {showTheme && <SwitchTheme />}
              {documentMetadata && (
                <IconButton onClick={downloadPdf}>
                  <Download />
                </IconButton>
              )}

              {showZoom && (
                <Zoom>
                  {(props: any) => {
                    const zoomValues = customZoomLevels
                      .map((level) => level.value)
                      .filter((val): val is number => typeof val === 'number')
                      .sort((a, b) => a - b);

                    const handleZoomIn = () => {
                      const current = typeof selectedZoomLevel === 'number' ? selectedZoomLevel : 1;
                      const nextZoom = zoomValues.find((z) => z > current);
                      if (nextZoom !== undefined) {
                        props.onZoom(nextZoom);
                        setSelectedZoomLevel(nextZoom);
                      }
                    };

                    const handleZoomOut = () => {
                      const current = typeof selectedZoomLevel === 'number' ? selectedZoomLevel : 1;
                      const prevZoom = [...zoomValues].reverse().find((z) => z < current);
                      if (prevZoom !== undefined) {
                        props.onZoom(prevZoom);
                        setSelectedZoomLevel(prevZoom);
                      }
                    };

                    return (
                      <>
                        <IconButton onClick={handleZoomOut} title="Zoom Out" size="small">
                          <ZoomOutIcon />
                        </IconButton>

                        <select
                          style={{
                            border: '1px solid #ccc',
                            borderRadius: '4px',
                            fontSize: '14px',
                            margin: '0 4px',
                            padding: '4px 8px',
                            minWidth: '120px',
                          }}
                          value={selectedZoomLevel}
                          onChange={(e) => {
                            const val = e.target.value;
                            const parsed = parseFloat(val);
                            if (!isNaN(parsed)) {
                              props.onZoom(parsed);
                              setSelectedZoomLevel(parsed);
                            } else {
                              props.onZoom(val as SpecialZoomLevel);
                              setSelectedZoomLevel(val as SpecialZoomLevel);
                            }
                          }}
                        >
                          {customZoomLevels.map((level, idx) => (
                            <option key={idx} value={level.value}>
                              {level.label}
                            </option>
                          ))}
                        </select>

                        <IconButton onClick={handleZoomIn} title="Zoom In" size="small">
                          <ZoomInIcon />
                        </IconButton>
                        <RotateBackwardButton />
                        <RotateForwardButton />
                      </>
                    );
                  }}
                </Zoom>
              )}

              <IconButton onClick={() => window.open(file, '_blank')} title="Open in New Tab" size="small">
                <OpenInNewIcon />
              </IconButton>
            </div>
          </div>
        );
      }}
    </Toolbar>
  );

  return (
    <Box
      ref={pdfRef}
      sx={
        {
          height: '100%',
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          '--scale-factor': typeof selectedZoomLevel === 'number' ? selectedZoomLevel : 1,
        } as any
      }
    >
      <Box>
        {isLoading && (
          <Box sx={{ width: '100%', padding: '8px' }}>
            <LinearProgress />
          </Box>
        )}
      </Box>
      <Paper elevation={1} sx={{ borderRadius: 0, borderBottom: '1px solid #e0e0e0' }}>
        <MuiToolbar variant="dense" sx={{ minHeight: '48px', padding: '0 8px' }}>
          {renderToolbar(Toolbar)}
        </MuiToolbar>
      </Paper>

      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        {fileisTooLarge ? (
          <Box
            sx={{
              height: 'calc(100vh - 180px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#b71c1c',
              fontWeight: 'bold',
              fontSize: '1.1rem',
              background: '#fff3f3',
            }}
          >
            File is too large, please download and review it.
          </Box>
        ) : isUrlExpired ? (
          <Box
            sx={{
              height: 'calc(100vh - 180px)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#b71c1c',
              fontWeight: 'bold',
              fontSize: '1.1rem',
              background: '#fff3f3',
              textAlign: 'center',
              padding: '20px',
            }}
          >
            <Box sx={{ mb: 2 }}>PDF URL has expired. Please refresh the page to reload the document.</Box>
            <Box
              component="button"
              onClick={() => window.location.reload()}
              sx={{
                padding: '8px 16px',
                backgroundColor: '#1976d2',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '14px',
                '&:hover': {
                  backgroundColor: '#1565c0',
                },
              }}
            >
              Refresh Page
            </Box>
          </Box>
        ) : (
          <Worker workerUrl={WORKER_URL}>
            <Viewer
              key={file} // Force remount when file changes
              fileUrl={file}
              plugins={[toolbarPluginInstance, rotatePluginInstance, scrollPlugin]}
              defaultScale={defaultZoom}
              renderPage={renderPage}
              onPageChange={(e) => {
                const nextPage = e.currentPage + 1;
                if (numPages) {
                  setCurrentPage(Math.min(nextPage, numPages));
                } else {
                  setCurrentPage(nextPage);
                }
              }}
              onDocumentLoad={(e) => {
                try {
                  setNumPages(e.doc.numPages);
                  setIsLoading(false);
                  if (e.doc.numPages > 50) {
                    setIsFileTooLarge(true);
                  }
                } catch (error) {
                  console.error('Error loading PDF:', error);
                  setIsLoading(false);
                  setIsUrlExpired(true);
                }
              }}
              theme="light"
              renderLoader={(percentages: number) => (
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    height: '100%',
                    flexDirection: 'column',
                    gap: 2,
                  }}
                >
                  <LinearProgress variant="determinate" value={Math.round(percentages)} sx={{ width: '50%' }} />
                  <Box sx={{ color: 'text.secondary' }}>Loading PDF... {Math.round(percentages)}%</Box>
                </Box>
              )}
              renderError={() => {
                setIsUrlExpired(true);
                setIsLoading(false);
                return <></>;
              }}
            />
          </Worker>
        )}
      </Box>
    </Box>
  );
};

export default PdfDocContainer;
