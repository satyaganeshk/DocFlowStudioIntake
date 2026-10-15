import { useEffect } from 'react';
import { Skeleton } from '@mui/material';

const SKELETON_DARKER_STYLE_ID = 'docflow-skeleton-darker-overrides';

// Make skeleton colors slightly darker (scoped via `.skeleton-darker` wrapper)
const skeletonDarkerCss = `
  .skeleton-darker .bg-gray-50 { background-color: rgb(243 244 246) !important; }
  .skeleton-darker .bg-gray-100 { background-color: rgb(229 231 235) !important; }
  .skeleton-darker .bg-gray-200 { background-color: rgb(209 213 219) !important; }

  /* Tailwind gradients rely on CSS variables; override stops to darker shades */
  .skeleton-darker .from-gray-100 {
    --tw-gradient-from: rgb(229 231 235) !important;
    --tw-gradient-to: rgb(229 231 235 / 0) !important;
    --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to) !important;
  }
  .skeleton-darker .from-gray-200 {
    --tw-gradient-from: rgb(209 213 219) !important;
    --tw-gradient-to: rgb(209 213 219 / 0) !important;
    --tw-gradient-stops: var(--tw-gradient-from), var(--tw-gradient-to) !important;
  }
  .skeleton-darker .to-gray-200 { --tw-gradient-to: rgb(209 213 219) !important; }

  .skeleton-darker .via-gray-50 {
    --tw-gradient-stops: var(--tw-gradient-from), rgb(243 244 246), var(--tw-gradient-to) !important;
  }
  .skeleton-darker .via-gray-100 {
    --tw-gradient-stops: var(--tw-gradient-from), rgb(229 231 235), var(--tw-gradient-to) !important;
  }
  .skeleton-darker .via-gray-200 {
    --tw-gradient-stops: var(--tw-gradient-from), rgb(209 213 219), var(--tw-gradient-to) !important;
  }

  /* MUI Skeleton default background */
  .skeleton-darker .MuiSkeleton-root { background-color: rgb(209 213 219) !important; }
`;

const SkeletonDarkerStyleInjector = () => {
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const existing = document.getElementById(SKELETON_DARKER_STYLE_ID);
    if (existing) return;

    const style = document.createElement('style');
    style.id = SKELETON_DARKER_STYLE_ID;
    style.textContent = skeletonDarkerCss;
    document.head.appendChild(style);
  }, []);

  return null;
};

// Skeleton component for metrics loading (used in StatesList)
export const MetricsSkeleton: React.FC = () => <Skeleton variant="text" width={20} height={20} sx={{ display: 'inline-block', bgcolor: 'grey.300' }} />;

// Skeleton for table cell metrics (used in StatesList)
export const TableMetricsSkeleton: React.FC = () => <Skeleton variant="text" width={30} height={24} sx={{ bgcolor: 'grey.300' }} />;

const SkeletonCard = ({ delay = 0 }: { delay?: number }) => (
  <div className="bg-white border border-gray-300 rounded-lg p-5 animate-pulse relative" style={{ animationDelay: `${delay}s`, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
    <div className="absolute top-4 right-4">
      <div className="h-6 w-12 bg-gray-200 rounded-full"></div>
    </div>
    <div className="h-7 bg-gray-200 rounded w-3/4 mb-2 pr-16"></div>
    <div className="h-4 bg-gray-200 rounded w-24 mb-4"></div>
    <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-4">
      <div className="flex justify-between items-center">
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="h-4 bg-gray-200 rounded w-6"></div>
      </div>
      <div className="flex justify-between items-center">
        <div className="h-4 bg-gray-200 rounded w-20"></div>
        <div className="h-4 bg-gray-200 rounded w-6"></div>
      </div>
      <div className="flex justify-between items-center">
        <div className="h-4 bg-gray-200 rounded w-12"></div>
        <div className="h-4 bg-gray-200 rounded w-6"></div>
      </div>
      <div className="flex justify-between items-center">
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="h-4 bg-gray-200 rounded w-6"></div>
      </div>
    </div>

    <div className="border-t border-gray-100 pt-2">
      <div className="flex justify-between items-center">
        <div className="h-4 bg-gray-200 rounded w-20"></div>
        <div className="h-4 bg-gray-200 rounded w-6"></div>
      </div>
    </div>
  </div>
);

const SkeletonHeader = () => (
  <div className="flex justify-between items-center mb-8 animate-pulse">
    <div className="flex items-center gap-3">
      <div className="h-8 w-8 bg-gray-200 rounded"></div>
      <div className="h-6 bg-gray-200 rounded w-32"></div>
    </div>
    <div className="flex items-center gap-4">
      <div className="h-9 bg-gray-200 rounded w-24"></div>
      <div className="h-10 w-10 bg-gray-200 rounded-full"></div>
    </div>
  </div>
);

// State Table Row Skeleton
const StateTableRowSkeleton = ({ delay = 0 }: { delay?: number }) => (
  <tr className="border-b border-gray-100 animate-pulse" style={{ animationDelay: `${delay}s` }}>
    <td className="py-4 px-4">
      <div className="h-5 bg-gray-200 rounded w-32"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
  </tr>
);

export const LoadingPagePage = ({ viewMode = 'grid' }: { viewMode?: 'grid' | 'table' }) => {
  // Load view mode from localStorage or use provided/default
  const getViewMode = (): 'grid' | 'table' => {
    if (viewMode) return viewMode;
    const savedViewMode = localStorage.getItem('statesViewMode');
    return savedViewMode === 'grid' || savedViewMode === 'table' ? savedViewMode : 'grid';
  };
  const currentViewMode = getViewMode();

  return (
    <div className="min-h-screen bg-gray-50 p-4 skeleton-darker">
      <SkeletonDarkerStyleInjector />
      <div className="mx-auto">
        {/* Header skeleton - Updated to match new layout */}
        <div className="px-6 pt-4">
          <div className="mb-4 animate-pulse">
            {/* Page Title */}
            <div className="h-7 bg-gray-200 rounded w-24 mb-4"></div>

            {/* Controls row: Tabs | Search | View Toggle */}
            <div className="flex items-center justify-between">
              {/* Tabs skeleton */}
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                <div className="h-8 bg-gray-200 rounded w-12"></div>
                <div className="h-8 bg-white rounded w-10"></div>
                <div className="h-8 bg-gray-200 rounded w-10"></div>
              </div>

              {/* Right side: Search + View Toggle */}
              <div className="flex items-center gap-4">
                {/* Search input skeleton */}
                <div className="h-10 bg-white border border-gray-200 rounded-lg w-64 flex items-center px-3 gap-2">
                  <div className="h-4 w-4 bg-gray-200 rounded"></div>
                  <div className="h-4 bg-gray-200 rounded flex-1"></div>
                </div>

                {/* View toggle skeleton */}
                <div className="flex border border-gray-200 rounded-lg overflow-hidden">
                  <div className="h-9 w-10 bg-gray-100"></div>
                  <div className="h-9 w-10 bg-white"></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {currentViewMode === 'grid' ? (
          <>
            {/* Cards grid skeleton */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 py-3 px-6">
              {[...Array(6)].map((_, index) => (
                <SkeletonCard key={index} delay={index * 0.1} />
              ))}
            </div>

            {/* Additional skeleton cards with staggered animation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 py-3 px-6">
              {[...Array(3)].map((_, index) => (
                <SkeletonCard key={index + 6} delay={(index + 6) * 0.1} />
              ))}
            </div>
          </>
        ) : (
          /* Table skeleton */
          <div className="mx-3 mt-2">
            <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
              {/* Table Header */}
              <div className="bg-gray-50 border-b border-gray-200 animate-pulse">
                <div className="grid grid-cols-8 gap-4 px-4 py-3">
                  <div className="h-4 bg-gray-200 rounded w-16"></div>
                  <div className="h-4 bg-gray-200 rounded w-12"></div>
                  <div className="h-4 bg-gray-200 rounded w-16"></div>
                  <div className="h-4 bg-gray-200 rounded w-16"></div>
                  <div className="h-4 bg-gray-200 rounded w-16"></div>
                  <div className="h-4 bg-gray-200 rounded w-12"></div>
                  <div className="h-4 bg-gray-200 rounded w-20"></div>
                  <div className="h-4 bg-gray-200 rounded w-12"></div>
                </div>
              </div>

              {/* Table Body */}
              <div className="divide-y divide-gray-100">
                <table className="w-full">
                  <tbody>
                    {[...Array(8)].map((_, index) => (
                      <StateTableRowSkeleton key={index} delay={index * 0.05} />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
        
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};
const TableRowSkeleton = ({ delay = 0 }) => (
  <tr className="border-b border-gray-100 animate-pulse" style={{ animationDelay: `${delay}s` }}>
    <td className="py-4 px-4">
      <div className="flex items-center gap-2">
        <div className="h-4 w-4 bg-gray-200 rounded"></div>
        <div className="h-4 bg-gray-200 rounded w-64"></div>
      </div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-8"></div>
    </td>
    <td className="py-4 px-4">
      <div className="flex items-center gap-2">
        <div className="h-6 w-12 bg-gray-200 rounded"></div>
        <div className="h-6 w-6 bg-gray-200 rounded"></div>
        <div className="h-6 w-6 bg-gray-200 rounded"></div>
      </div>
    </td>
  </tr>
);

const BreadcrumbSkeleton = () => (
  <div className="flex items-center gap-2 mb-6 animate-pulse">
    <div className="h-4 bg-gray-200 rounded w-12"></div>
    <div className="h-4 bg-gray-200 rounded w-2"></div>
    <div className="h-4 bg-gray-200 rounded w-16"></div>
  </div>
);

const TitleBarSkeleton = () => (
  <div className="flex justify-between items-center mb-6 animate-pulse">
    <div className="h-7 bg-gray-200 rounded w-32"></div>
    <div className="flex items-center gap-3">
      <div className="h-9 bg-gray-200 rounded w-40"></div>
      <div className="flex items-center gap-2">
        <div className="h-9 bg-gray-200 rounded w-20"></div>
        <div className="h-9 bg-gray-200 rounded w-16"></div>
      </div>
    </div>
  </div>
);

const PaginationSkeleton = () => (
  <div className="flex justify-between items-center mt-6 animate-pulse">
    <div className="h-4 bg-gray-200 rounded w-32"></div>
    <div className="flex items-center gap-2">
      <div className="h-8 w-16 bg-gray-200 rounded"></div>
      <div className="flex gap-1">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="h-8 w-8 bg-gray-200 rounded"></div>
        ))}
      </div>
      <div className="h-8 w-16 bg-gray-200 rounded"></div>
      <div className="flex items-center gap-2 ml-4">
        <div className="h-4 bg-gray-200 rounded w-16"></div>
        <div className="h-8 w-12 bg-gray-200 rounded"></div>
      </div>
    </div>
  </div>
);

export const LoadingPageDocuments = () => {
  return (
    <div className="min-h-screen bg-white skeleton-darker">
      <SkeletonDarkerStyleInjector />
      {/* Header */}
      <div className="border-b border-gray-200 px-6 py-4">
        <SkeletonHeader />
      </div>
      <div className="px-6 py-6">
        {/* Breadcrumb */}
        <BreadcrumbSkeleton />

        {/* Title and Actions */}
        <TitleBarSkeleton />

        {/* Table */}
        <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
          {/* Table Header */}
          <div className="bg-gray-50 border-b border-gray-200 animate-pulse">
            <div className="grid grid-cols-7 gap-4 px-4 py-3">
              <div className="h-4 bg-gray-200 rounded w-24"></div>
              <div className="h-4 bg-gray-200 rounded w-20"></div>
              <div className="h-4 bg-gray-200 rounded w-20"></div>
              <div className="h-4 bg-gray-200 rounded w-20"></div>
              <div className="h-4 bg-gray-200 rounded w-20"></div>
              <div className="h-4 bg-gray-200 rounded w-16"></div>
              <div className="h-4 bg-gray-200 rounded w-16"></div>
            </div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-gray-100">
            <table className="w-full">
              <tbody>
                {[...Array(10)].map((_, index) => (
                  <TableRowSkeleton key={index} delay={index * 0.05} />
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pagination */}
        <PaginationSkeleton />
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.4;
          }
        }
        
        .animate-pulse {
          animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};

const PageCardSkeleton = ({ delay = 0 }) => (
  <div className="bg-white border border-gray-200 rounded-lg overflow-hidden animate-pulse" style={{ animationDelay: `${delay}s` }}>
    {/* Document preview area */}
    <div className="relative bg-gray-100 aspect-[3/4] flex items-center justify-center">
      <div className="w-full h-full bg-gray-200"></div>
      {/* Complete badge skeleton */}
      <div className="absolute top-3 right-3 flex items-center gap-1 bg-gray-300 rounded-full px-2 py-1">
        <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
        <div className="w-12 h-3 bg-gray-400 rounded"></div>
      </div>
    </div>

    {/* Page info */}
    <div className="p-4">
      <div className="flex justify-between items-center mb-2">
        <div className="h-5 bg-gray-200 rounded w-16"></div>
        <div className="h-4 bg-gray-200 rounded-full px-2 py-1 w-12"></div>
      </div>
      <div className="h-3 bg-gray-200 rounded w-24"></div>
    </div>
  </div>
);

const ActionButtonSkeleton = () => (
  <div className="mb-6 animate-pulse">
    <div className="h-9 bg-gray-200 rounded w-48"></div>
  </div>
);

export const LoadingPageList = () => {
  return (
    <div className="min-h-screen bg-gray-50 skeleton-darker">
      <SkeletonDarkerStyleInjector />
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <SkeletonHeader />
      </div>

      <div className="px-6 py-6">
        {/* Breadcrumb */}
        <BreadcrumbSkeleton />

        {/* Title and Actions */}
        <TitleBarSkeleton />

        {/* Action Button */}
        <ActionButtonSkeleton />

        {/* Pages Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6">
          {[...Array(6)].map((_, index) => (
            <PageCardSkeleton key={index} delay={index * 0.1} />
          ))}
        </div>

        {/* Additional pages with staggered loading */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 mt-6">
          {[...Array(2)].map((_, index) => (
            <PageCardSkeleton key={index + 6} delay={(index + 6) * 0.1} />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.4;
          }
        }
        
        .animate-pulse {
          animation: pulse 1.8s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};
const HeaderSkeleton = () => (
  <div className="flex justify-between items-center mb-6 animate-pulse">
    <div className="flex items-center gap-3">
      <div className="h-8 w-8 bg-gray-200 rounded"></div>
      <div className="h-6 bg-gray-200 rounded w-32"></div>
    </div>
    <div className="flex items-center gap-4">
      <div className="h-9 bg-gray-200 rounded w-24"></div>
      <div className="h-10 w-10 bg-red-200 rounded-full"></div>
    </div>
  </div>
);

const PageTitleSkeleton = () => (
  <div className="flex items-center justify-between mb-6 animate-pulse">
    <div className="flex items-center gap-3">
      <div className="h-6 w-6 bg-gray-200 rounded"></div>
      <div className="h-6 bg-gray-200 rounded w-64"></div>
    </div>
    <div className="flex items-center gap-2">
      <div className="h-8 bg-gray-200 rounded w-16"></div>
      <div className="h-8 bg-gray-200 rounded w-8"></div>
      <div className="h-8 bg-gray-200 rounded w-20"></div>
      <div className="h-8 bg-gray-200 rounded w-20"></div>
      <div className="h-8 bg-gray-200 rounded w-32"></div>
      <div className="h-8 bg-gray-200 rounded w-28"></div>
      <div className="h-8 bg-gray-200 rounded w-32"></div>
    </div>
  </div>
);

const DocumentImageSkeleton = () => (
  <div className="bg-white border border-gray-200 rounded-lg p-4 h-full">
    <div className="flex justify-between items-center mb-4 animate-pulse">
      <div className="h-5 bg-gray-200 rounded w-20"></div>
      <div className="flex items-center gap-2">
        <div className="h-8 w-8 bg-gray-200 rounded"></div>
        <div className="h-6 bg-gray-200 rounded w-12"></div>
        <div className="h-8 w-8 bg-gray-200 rounded"></div>
      </div>
    </div>

    {/* Document preview */}
    <div className="bg-gray-100 rounded-lg animate-pulse" style={{ height: '800px' }}>
      <div className="w-full h-full bg-gray-200 rounded-lg flex items-center justify-center">
        <div className="text-center">
          <div className="h-8 w-8 bg-gray-300 rounded mx-auto mb-2"></div>
          <div className="h-4 bg-gray-300 rounded w-32 mx-auto"></div>
        </div>
      </div>
    </div>
  </div>
);

const JSONEditorSkeleton = () => (
  <div className="bg-white border border-gray-200 rounded-lg p-4 h-full">
    {/* Search bar */}
    <div className="mb-4 animate-pulse">
      <div className="h-10 bg-gray-200 rounded w-full"></div>
    </div>

    {/* JSON Editor Section */}
    <div className="mb-6">
      <div className="flex justify-between items-center mb-3 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-24"></div>
        <div className="h-4 w-4 bg-gray-200 rounded"></div>
      </div>
    </div>

    {/* Validation Rules Section */}
    <div className="mb-4">
      <div className="flex justify-between items-center mb-4 animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-32"></div>
        <div className="flex items-center gap-2">
          <div className="h-6 w-6 bg-gray-200 rounded"></div>
          <div className="h-6 w-6 bg-gray-200 rounded"></div>
          <div className="h-8 bg-gray-200 rounded w-20"></div>
          <div className="h-8 bg-gray-200 rounded w-16"></div>
          <div className="h-8 bg-gray-200 rounded w-20"></div>
          <div className="h-8 bg-gray-200 rounded w-20"></div>
          <div className="h-8 bg-gray-200 rounded w-16"></div>
        </div>
      </div>

      {/* Table header */}
      <div className="border border-gray-200 rounded-lg overflow-hidden">
        <div className="bg-gray-50 border-b border-gray-200 animate-pulse">
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-4 bg-gray-200 rounded w-16"></div>
            <div className="h-4 bg-gray-200 rounded w-16"></div>
            <div className="h-4 bg-gray-200 rounded w-20"></div>
            <div className="h-4 bg-gray-200 rounded w-20"></div>
            <div className="h-4 bg-gray-200 rounded w-20"></div>
            <div className="h-4 bg-gray-200 rounded w-16"></div>
          </div>
        </div>

        {/* Empty state */}
        <div className="p-8 text-center animate-pulse">
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
          <div className="grid grid-cols-6 gap-4 px-4 py-3">
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-20"></div>
            <div className="h-8 bg-gray-200 rounded w-16"></div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const LoadingPage = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <HeaderSkeleton />
      </div>

      <div className="px-6 py-6">
        <BreadcrumbSkeleton />
        <PageTitleSkeleton />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <DocumentImageSkeleton />
          </div>
          <div>
            <JSONEditorSkeleton />
          </div>
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.4;
          }
        }
        
        .animate-pulse {
          animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};

const EscalationCardSkeleton = ({ delay = 0 }: { delay?: number }) => (
  <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm animate-pulse" style={{ animationDelay: `${delay}s` }}>
    {/* Document name and state */}
    <div className="flex items-start justify-start mb-3">
      <div className="h-4 bg-gray-200 rounded w-3/4 mr-2"></div>
      <div className="flex items-center">
        <div className="h-3 w-3 bg-gray-200 rounded mr-1"></div>
        <div className="h-3 bg-gray-200 rounded w-16"></div>
      </div>
    </div>

    {/* Status chip */}
    <div className="flex items-center justify-between mb-2">
      <div className="h-5 bg-gray-200 rounded-full w-20"></div>
    </div>

    {/* Escalated/Assigned/Resolved info */}
    <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
      <div>
        <div className="flex items-center mb-1">
          <div className="h-3 w-3 bg-gray-200 rounded mr-1"></div>
          <div className="h-3 bg-gray-200 rounded w-24"></div>
        </div>
        <div className="flex items-center">
          <div className="h-3 w-3 bg-gray-200 rounded mr-1"></div>
          <div className="h-3 bg-gray-200 rounded w-16"></div>
        </div>
      </div>
      <div>
        <div className="h-3 bg-gray-200 rounded w-20 mb-1"></div>
        <div className="h-3 bg-gray-200 rounded w-16"></div>
      </div>
      <div>
        <div className="h-3 bg-gray-200 rounded w-20 mb-1"></div>
        <div className="h-3 bg-gray-200 rounded w-16"></div>
      </div>
    </div>

    {/* Action button */}
    <div className="mt-3 pt-3 border-t border-gray-100">
      <div className="h-8 bg-gray-200 rounded w-24"></div>
    </div>
  </div>
);

// Escalation Table Row Skeleton
const EscalationTableRowSkeleton = ({ delay = 0 }) => (
  <tr className="border-b border-gray-100 animate-pulse" style={{ animationDelay: `${delay}s` }}>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-20"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-48"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-6 bg-gray-200 rounded-full w-20"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-32"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-20"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-28"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-20"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-20"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-28"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-4 bg-gray-200 rounded w-20"></div>
    </td>
    <td className="py-4 px-4">
      <div className="h-8 w-8 bg-gray-200 rounded"></div>
    </td>
  </tr>
);

export const LoadingEscalationsPage = ({ viewMode = 'grid' }: { viewMode?: 'grid' | 'table' }) => {
  const columns = [
    { id: 'Escalated', title: 'Escalated', color: 'bg-red-50', borderColor: 'border-red-200' },
    { id: 'InProgress', title: 'In Progress', color: 'bg-yellow-50', borderColor: 'border-yellow-200' },
    { id: 'Resolved', title: 'Resolved', color: 'bg-green-50', borderColor: 'border-green-200' },
  ];

  return (
    <div className="flex flex-col skeleton-darker">
      <SkeletonDarkerStyleInjector />
      {/* Header skeleton - Updated to match new layout */}
      <div className="px-6 mb-4 animate-pulse">
        {/* Page Title */}
        <div className="h-7 bg-gray-200 rounded w-32 mb-4"></div>

        {/* Controls row: Search | View Toggle */}
        <div className="flex items-center justify-between mt-4">
          {/* Search input skeleton */}
          <div className="h-10 bg-white border border-gray-200 rounded-lg w-80 flex items-center px-3 gap-2">
            <div className="h-4 w-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded flex-1"></div>
          </div>

          {/* View toggle skeleton */}
          <div className="flex border border-gray-200 rounded-lg overflow-hidden">
            <div className="h-9 w-10 bg-gray-100"></div>
            <div className="h-9 w-10 bg-white"></div>
          </div>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-3 gap-4 px-6 pb-6 max-w-[2000px]">
          {columns.map((column, colIndex) => (
            <div key={column.id} className="flex flex-col p-2 bg-white border-2 border-gray-200 rounded-lg max-h-[calc(100vh-250px)]">
              {/* Column header */}
              <div className={`${column.color} ${column.borderColor} border-2 rounded-lg p-3 m-2 animate-pulse`}>
                <div className="flex items-center justify-between">
                  <div className="h-5 bg-gray-200 rounded w-24"></div>
                  <div className="h-5 bg-white rounded w-8"></div>
                </div>
              </div>

              {/* Cards container */}
              <div className="bg-white p-8 min-h-[600px] space-y-3 max-h-full overflow-y-auto">
                {[...Array(3)].map((_, index) => (
                  <EscalationCardSkeleton key={`${column.id}-${index}`} delay={(colIndex * 3 + index) * 0.1} />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mx-3 mt-2">
          <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
            <div className="bg-gray-50 border-b border-gray-200 animate-pulse">
              <div className="grid grid-cols-11 gap-4 px-4 py-3">
                <div className="h-4 bg-gray-200 rounded w-16"></div>
                <div className="h-4 bg-gray-200 rounded w-24"></div>
                <div className="h-4 bg-gray-200 rounded w-16"></div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 bg-gray-200 rounded w-20"></div>
                <div className="h-4 bg-gray-200 rounded w-16"></div>
              </div>
            </div>

            <div className="divide-y divide-gray-100">
              <table className="w-full">
                <tbody>
                  {[...Array(8)].map((_, index) => (
                    <EscalationTableRowSkeleton key={index} delay={index * 0.05} />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }
        
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}</style>
    </div>
  );
};

export const ManagePropmtsTableRowSkeleton = ({ delay = 0 }: { delay?: number }) => (
  <tr className="border-b border-gray-100 transaction-fields-shimmer" style={{ animationDelay: `${delay}s` }}>
    {/* Field Name column */}
    <td className="py-4 px-4" style={{ minWidth: 200 }}>
      <div className="flex items-center gap-2">
        <div className="h-5 w-5 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer"></div>
        <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer" style={{ width: '140px' }}></div>
      </div>
    </td>

    {/* Description column */}
    <td className="py-4 px-4" style={{ minWidth: 250 }}>
      <div className="space-y-1.5">
        <div className="h-3.5 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer" style={{ width: '100%' }}></div>
        <div className="h-3.5 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer" style={{ width: '70%' }}></div>
      </div>
    </td>

    {/* Icon column */}
    <td className="py-4 px-4" style={{ minWidth: 100 }}>
      <div className="h-6 bg-gradient-to-r from-blue-100 via-blue-50 to-blue-100 rounded-full border border-blue-200 skeleton-shimmer" style={{ width: '60px' }}></div>
    </td>
  </tr>
);

// Transaction Fields Table Row Skeleton - Enhanced with shimmer
export const TransactionFieldsTableRowSkeleton = ({ delay = 0 }: { delay?: number }) => (
  <tr className="border-b border-gray-100 transaction-fields-shimmer" style={{ animationDelay: `${delay}s` }}>
    {/* Checkbox column */}
    <td className="py-3 px-4" style={{ width: 50 }}>
      <div className="h-4 w-4 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer"></div>
    </td>
    {/* Field Name column with description */}
    <td className="py-3 px-4" style={{ width: 120 }}>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer" style={{ width: '120px' }}></div>
        </div>
        <div className="h-3 bg-gradient-to-r from-gray-100 via-gray-50 to-gray-100 rounded skeleton-shimmer" style={{ width: '180px' }}></div>
      </div>
    </td>
    {/* Format column */}
    <td className="py-4 px-4" style={{ minWidth: 120 }}>
      <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer" style={{ width: '80px' }}></div>
    </td>
    {/* Data Type column - chip style */}
    <td className="py-4 px-4" style={{ minWidth: 100 }}>
      <div className="h-6 bg-gradient-to-r from-gray-100 via-gray-50 to-gray-100 rounded border border-gray-200 skeleton-shimmer" style={{ width: '60px' }}></div>
    </td>
    {/* Field Type column - chip style */}
    <td className="py-4 px-4" style={{ minWidth: 120 }}>
      <div className="h-6 bg-gradient-to-r from-green-50 via-white to-green-50 rounded border border-green-200 skeleton-shimmer" style={{ width: '75px' }}></div>
    </td>
    {/* Group column */}
    <td className="py-3 px-4" style={{ width: 120 }}>
      <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer" style={{ width: '80px' }}></div>
    </td>
    {/* Encryption column */}
    <td className="py-3 px-4" style={{ width: 100 }}>
      <div className="h-4 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 rounded skeleton-shimmer" style={{ width: '36px' }}></div>
    </td>
    {/* Sync Status column - pill style */}
    <td className="py-3 px-4" style={{ width: 120 }}>
      <div className="h-6 bg-gradient-to-r from-emerald-50 via-white to-emerald-50 rounded border border-emerald-200 skeleton-shimmer" style={{ width: '70px' }}></div>
    </td>
    {/* Actions column */}
    <td className="py-3 px-4" style={{ width: 80 }}>
      <div className="flex items-center gap-1 justify-center">
        <div className="h-6 w-6 bg-gradient-to-r from-gray-100 via-white to-gray-100 rounded border border-gray-200 skeleton-shimmer"></div>
        <div className="h-6 w-6 bg-gradient-to-r from-gray-100 via-white to-gray-100 rounded border border-gray-200 skeleton-shimmer"></div>
      </div>
    </td>
  </tr>
);

// Transaction Fields Loading Page - Enhanced with full page structure (matches new UI)
export const LoadingTransactionFieldsPage = ({ rowCount = 10 }: { rowCount?: number }) => {
  return (
    <div className="transaction-fields-skeleton-container skeleton-darker">
      <SkeletonDarkerStyleInjector />
      {/* Table Container */}
      <div className="bg-white rounded-lg overflow-hidden">
        {/* Table Header - styled to match actual table */}
        <div className="bg-gray-50 border-b border-gray-200">
          <div className="flex items-center px-4 py-3">
            <div className="flex items-center gap-4" style={{ minWidth: 1000 }}>
              <div className="h-4 w-4 bg-gray-300 rounded skeleton-shimmer" style={{ width: 50 }}></div>
              <div className="h-3 bg-gray-300 rounded skeleton-shimmer" style={{ width: '80px' }}></div>
              <div className="h-3 bg-gray-300 rounded skeleton-shimmer" style={{ width: '70px' }}></div>
              <div className="h-3 bg-gray-300 rounded skeleton-shimmer" style={{ width: '70px' }}></div>
              <div className="h-3 bg-gray-300 rounded skeleton-shimmer" style={{ width: '50px' }}></div>
              <div className="h-3 bg-gray-300 rounded skeleton-shimmer" style={{ width: '70px' }}></div>
              <div className="h-3 bg-gray-300 rounded skeleton-shimmer" style={{ width: '80px' }}></div>
              <div className="h-3 bg-gray-300 rounded skeleton-shimmer" style={{ width: '55px' }}></div>
            </div>
          </div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-gray-100">
          <table className="w-full" style={{ minWidth: 1000 }}>
            <tbody>
              {[...Array(rowCount)].map((_, index) => (
                <TransactionFieldsTableRowSkeleton key={index} delay={index * 0.08} />
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination skeleton */}
        <div className="border-t border-gray-200 px-4 py-2.5 flex items-center justify-end gap-4">
          <div className="h-4 bg-gray-200 rounded skeleton-shimmer" style={{ width: '100px' }}></div>
          <div className="h-8 bg-gray-200 rounded skeleton-shimmer" style={{ width: '50px' }}></div>
          <div className="flex items-center gap-1">
            <div className="h-8 w-8 bg-gray-200 rounded skeleton-shimmer"></div>
            <div className="h-8 w-8 bg-gray-200 rounded skeleton-shimmer"></div>
          </div>
          <div className="h-4 bg-gray-200 rounded skeleton-shimmer" style={{ width: '70px' }}></div>
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
        
        @keyframes fadeInRow {
          0% {
            opacity: 0;
            transform: translateY(4px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .skeleton-shimmer {
          background-size: 200% 100%;
          animation: shimmer 1.5s ease-in-out infinite;
        }
        
        .transaction-fields-shimmer {
          animation: fadeInRow 0.3s ease-out forwards;
          opacity: 0;
        }
        
        .transaction-fields-skeleton-container {
          position: relative;
          overflow: hidden;
        }
        
        .transaction-fields-skeleton-container::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 50%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.4),
            transparent
          );
          animation: containerShimmer 2s infinite;
          pointer-events: none;
          z-index: 10;
        }
        
        @keyframes containerShimmer {
          0% {
            left: -100%;
          }
          100% {
            left: 200%;
          }
        }
      `}</style>
    </div>
  );
};

export const ManagePropmtsSkeleton = ({ rowCount = 10 }: { rowCount?: number }) => {
  return (
    <div className="transaction-fields-skeleton-container skeleton-darker">
      <SkeletonDarkerStyleInjector />
      {/* Table Container */}
      <div className="bg-white rounded-lg overflow-hidden">
        {/* Table Header - styled to match actual table */}
        <div className="bg-gray-50 border-b border-gray-200">
          <div className="flex items-center px-4 py-3.5">
            <div className="flex-1 flex items-center gap-6" style={{ minWidth: 900 }}>
              <div className="h-4 bg-gray-300 rounded skeleton-shimmer" style={{ width: '90px', minWidth: 200 }}></div>
              <div className="h-4 bg-gray-300 rounded skeleton-shimmer" style={{ width: '55px', minWidth: 120 }}></div>
              <div className="h-4 bg-gray-300 rounded skeleton-shimmer" style={{ width: '70px', minWidth: 100 }}></div>
            </div>
          </div>
        </div>

        {/* Table Body */}
        <div className="divide-y divide-gray-100">
          <table className="w-full" style={{ minWidth: 900 }}>
            <tbody>
              {[...Array(rowCount)].map((_, index) => (
                <ManagePropmtsTableRowSkeleton key={index} delay={index * 0.12} />
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
        
        @keyframes fadeInRow {
          0% {
            opacity: 0;
            transform: translateY(8px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .skeleton-shimmer {
          background-size: 200% 100%;
          animation: shimmer 1.8s ease-in-out infinite;
        }
        
        .transaction-fields-shimmer {
          animation: fadeInRow 0.4s ease-out forwards;
          opacity: 0;
        }
        
        .transaction-fields-skeleton-container {
          position: relative;
          overflow: hidden;
        }
        
        .transaction-fields-skeleton-container::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 50%;
          height: 100%;
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.4),
            transparent
          );
          animation: containerShimmer 2.5s infinite;
          pointer-events: none;
          z-index: 10;
        }
        
        @keyframes containerShimmer {
          0% {
            left: -100%;
          }
          100% {
            left: 200%;
          }
        }
      `}</style>
    </div>
  );
};

// Sync Task Card Skeleton for PublishSyncDashboard
export const SyncTaskCardSkeleton = ({ delay = 0 }: { delay?: number }) => (
  <div className="bg-white border border-gray-200 rounded-lg p-4 mb-3 animate-pulse" style={{ animationDelay: `${delay}s`, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
    {/* Header with document name and action */}
    <div className="flex items-start justify-between gap-2 mb-2">
      <div className="flex items-start gap-2 flex-1">
        <div className="h-4 w-4 bg-gray-200 rounded mt-1"></div>
        <div className="flex-1">
          <div className="h-4 bg-gray-200 rounded w-4/5 mb-2"></div>
          {/* State chip and version */}
          <div className="flex items-center gap-2 mb-2 ml-0">
            <div className="h-5 bg-gray-200 rounded-full w-16"></div>
            <div className="h-3 bg-gray-200 rounded w-10"></div>
          </div>
          {/* Change type badges */}
          <div className="flex gap-1">
            <div className="h-6 bg-gray-200 rounded w-20"></div>
            <div className="h-6 bg-gray-200 rounded w-24"></div>
          </div>
        </div>
      </div>
      <div className="h-8 w-8 bg-gray-200 rounded"></div>
    </div>
    {/* Footer with changed by and date */}
    <div className="flex justify-between items-center mt-3">
      <div className="h-3 bg-gray-200 rounded w-24"></div>
      <div className="h-3 bg-gray-200 rounded w-32"></div>
    </div>
  </div>
);

// Multiple skeleton cards for loading more in column
export const SyncColumnLoadingMore: React.FC<{ count?: number }> = ({ count = 2 }) => (
  <>
    {[...Array(count)].map((_, index) => (
      <SyncTaskCardSkeleton key={index} delay={index * 0.1} />
    ))}
  </>
);

// Active Users Table Row Skeleton
const ActiveUsersTableRowSkeleton = ({ delay = 0 }: { delay?: number }) => (
  <tr
    className="border-b border-gray-100 active-users-shimmer"
    style={{
      animationDelay: `${delay}s`,
      opacity: 0,
    }}
  >
    <td className="py-4 px-4">
      <div className="flex items-center">
        <div className="relative h-10 w-10 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full mr-3 overflow-hidden skeleton-shimmer-item"></div>
        <div className="flex-1">
          <div className="relative h-4 bg-gradient-to-r from-gray-200 to-gray-300 rounded w-24 mb-2 overflow-hidden skeleton-shimmer-item"></div>
          <div className="relative h-3 bg-gradient-to-r from-gray-200 to-gray-300 rounded w-32 overflow-hidden skeleton-shimmer-item"></div>
        </div>
      </div>
    </td>
    <td className="py-4 px-4">
      <div className="relative h-7 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full w-16 overflow-hidden skeleton-shimmer-item"></div>
    </td>
    <td className="py-4 px-4">
      <div className="flex gap-2">
        <div className="relative h-7 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full w-20 overflow-hidden skeleton-shimmer-item"></div>
        <div className="relative h-7 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full w-20 overflow-hidden skeleton-shimmer-item"></div>
      </div>
    </td>
    <td className="py-4 px-4">
      <div className="flex gap-2">
        <div className="relative h-7 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full w-24 overflow-hidden skeleton-shimmer-item"></div>
        <div className="relative h-7 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full w-24 overflow-hidden skeleton-shimmer-item"></div>
        <div className="relative h-7 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full w-16 overflow-hidden skeleton-shimmer-item"></div>
      </div>
    </td>
    <td className="py-4 px-4">
      <div className="flex justify-end gap-2">
        <div className="relative h-8 w-8 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full overflow-hidden skeleton-shimmer-item"></div>
        <div className="relative h-8 w-8 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full overflow-hidden skeleton-shimmer-item"></div>
      </div>
    </td>
  </tr>
);

export const ActiveUsersSkeleton = () => (
  <div className="active-users-skeleton-container bg-white border border-gray-200 rounded-lg overflow-hidden shadow-sm skeleton-darker">
    <SkeletonDarkerStyleInjector />
    <style>{`
      @keyframes shimmerSlide {
        0% {
          transform: translateX(-100%);
        }
        100% {
          transform: translateX(100%);
        }
      }
      
      @keyframes fadeInRow {
        from {
          opacity: 0;
          transform: translateY(10px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }
      
      .skeleton-shimmer-item::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(
          90deg,
          transparent,
          rgba(255, 255, 255, 0.6),
          transparent
        );
        animation: shimmerSlide 2s infinite;
      }
      
      .active-users-shimmer {
        animation: fadeInRow 0.5s ease-out forwards;
      }
      
      .active-users-skeleton-container {
        position: relative;
        overflow: hidden;
      }
      
      .active-users-skeleton-container::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 50%;
        height: 100%;
        background: linear-gradient(
          90deg,
          transparent,
          rgba(255, 255, 255, 0.4),
          transparent
        );
        animation: containerShimmer 2.5s infinite;
        pointer-events: none;
        z-index: 10;
      }
      
      @keyframes containerShimmer {
        0% {
          left: -100%;
        }
        100% {
          left: 200%;
        }
      }
    `}</style>

    <table className="w-full">
      <thead className="bg-gray-50 border-b border-gray-200">
        <tr>
          <th className="py-3 px-4 text-left h-10 w-[23%]">
            <div className="relative h-4 bg-gradient-to-r from-gray-200 to-gray-300 rounded w-16 overflow-hidden skeleton-shimmer-item"></div>
          </th>
          <th className="py-3 px-4 text-left h-10 w-[8%]">
            <div className="relative h-4 bg-gradient-to-r from-gray-200 to-gray-300 rounded w-12 overflow-hidden skeleton-shimmer-item"></div>
          </th>
          <th className="py-3 px-4 text-left h-10 w-[22%]">
            <div className="relative h-4 bg-gradient-to-r from-gray-200 to-gray-300 rounded w-12 overflow-hidden skeleton-shimmer-item"></div>
          </th>
          <th className="py-3 px-4 text-left h-10 w-[37%]">
            <div className="relative h-4 bg-gradient-to-r from-gray-200 to-gray-300 rounded w-16 overflow-hidden skeleton-shimmer-item"></div>
          </th>
          <th className="py-3 px-4 text-right h-10 w-[10%]">
            <div className="relative h-4 bg-gradient-to-r from-gray-200 to-gray-300 rounded w-16 ml-auto overflow-hidden skeleton-shimmer-item"></div>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-100">
        {[...Array(8)].map((_, index) => (
          <ActiveUsersTableRowSkeleton key={index} delay={index * 0.08} />
        ))}
      </tbody>
    </table>
  </div>
);

// Full column skeleton for initial loading
const SyncColumnSkeleton = ({ delay = 0 }: { delay?: number }) => (
  <div className="flex-1 min-w-[300px] flex flex-col h-full bg-white rounded-lg border-2 border-gray-200 overflow-hidden animate-pulse" style={{ animationDelay: `${delay}s` }}>
    {/* Column header skeleton */}
    <div className="bg-gray-100 p-4 m-2 rounded-lg border-2 border-gray-200">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 bg-gray-300 rounded"></div>
          <div className="h-5 bg-gray-300 rounded w-20"></div>
        </div>
        <div className="h-6 w-8 bg-white rounded border border-gray-200"></div>
      </div>
    </div>
    {/* Cards skeleton */}
    <div className="flex-1 p-4 space-y-3">
      <SyncTaskCardSkeleton delay={0.1} />
      <SyncTaskCardSkeleton delay={0.2} />
      <SyncTaskCardSkeleton delay={0.3} />
    </div>
  </div>
);

// Full dashboard skeleton for initial loading
export const PublishSyncDashboardSkeleton: React.FC = () => (
  <div className="p-4 h-[calc(100vh-80px)] flex flex-col overflow-hidden skeleton-darker">
    <SkeletonDarkerStyleInjector />
    {/* Header skeleton */}
    <div className="mb-4 animate-pulse">
      <div className="h-7 bg-gray-200 rounded w-36 mb-1"></div>
      <div className="h-4 bg-gray-200 rounded w-64"></div>
    </div>

    {/* Filter bar skeleton */}
    <div className="bg-white border border-gray-200 rounded-lg p-4 mb-4 animate-pulse">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="h-10 bg-gray-200 rounded w-56"></div>
        <div className="h-10 bg-gray-200 rounded w-36"></div>
        <div className="h-10 bg-gray-200 rounded w-40"></div>
        <div className="flex-1"></div>
        <div className="h-8 w-8 bg-gray-200 rounded"></div>
        <div className="h-9 bg-gray-200 rounded w-24"></div>
        <div className="h-9 bg-gray-200 rounded w-36"></div>
        <div className="h-9 bg-gray-200 rounded w-20"></div>
      </div>
    </div>

    {/* Columns skeleton */}
    <div className="flex gap-4 flex-1 overflow-hidden">
      <SyncColumnSkeleton delay={0} />
      <SyncColumnSkeleton delay={0.1} />
      <SyncColumnSkeleton delay={0.2} />
      {/* Collapsed column skeleton */}
      <div className="w-14 min-w-[56px] h-full bg-gray-100 rounded-lg border-2 border-gray-200 animate-pulse">
        <div className="p-2 flex flex-col items-center gap-2">
          <div className="h-6 w-6 bg-gray-300 rounded"></div>
          <div className="h-5 w-5 bg-gray-300 rounded"></div>
          <div className="h-6 w-6 bg-white rounded border border-gray-200"></div>
        </div>
      </div>
    </div>

    <style>{`
      @keyframes pulse {
        0%, 100% {
          opacity: 1;
        }
        50% {
          opacity: 0.5;
        }
      }
      
      .animate-pulse {
        animation: pulse 1.5s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      }
    `}</style>
  </div>
);

export const LoadingMoreSkeleton = () => (
  <div className="skeleton-darker">
    <SkeletonDarkerStyleInjector />
    {[...Array(2)].map((_, index) => (
      <div key={`skeleton-${index}`} className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm animate-pulse" style={{ animationDelay: `${index * 0.1}s` }}>
        <div className="flex items-start justify-start mb-3">
          <div className="h-4 bg-gray-200 rounded w-3/4 mr-2"></div>
          <div className="flex items-center">
            <div className="h-3 w-3 bg-gray-200 rounded mr-1"></div>
            <div className="h-3 bg-gray-200 rounded w-16"></div>
          </div>
        </div>
        <div className="flex items-center justify-between mb-2">
          <div className="h-5 bg-gray-200 rounded-full w-20"></div>
        </div>
        <div className="pt-2 border-t border-gray-100 flex justify-between items-center">
          <div>
            <div className="flex items-center mb-1">
              <div className="h-3 w-3 bg-gray-200 rounded mr-1"></div>
              <div className="h-3 bg-gray-200 rounded w-24"></div>
            </div>
            <div className="flex items-center">
              <div className="h-3 w-3 bg-gray-200 rounded mr-1"></div>
              <div className="h-3 bg-gray-200 rounded w-16"></div>
            </div>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="h-8 bg-gray-200 rounded w-24"></div>
        </div>
      </div>
    ))}
  </div>
);

export default LoadingPage;
