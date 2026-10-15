// Generated placeholder document imagery (no real/sample PDFs or scans exist anywhere in this
// repo or the sibling backend, so these are synthetic "blank form" page images and a tiny sample
// PDF, reused across the whole mock dataset). See scripts/generate-mock-assets.(cjs) for the
// generator; files live under public/mock-assets/.

export const MOCK_PAGE_IMAGE_COUNT = 8;

export const mockPageImagePath = (seed: number): string => `/mock-assets/pages/page-${(seed % MOCK_PAGE_IMAGE_COUNT) + 1}.svg`;

export const MOCK_SAMPLE_PDF_PATH = '/mock-assets/sample-document.pdf';
