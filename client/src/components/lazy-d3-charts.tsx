import { lazy, Suspense } from 'react';
import { LoadingSpinner } from './loading-spinner';
import { ErrorBoundary } from './error-boundary';

// Lazy load D3.js charts for optimal performance
const D3Charts = lazy(() => import('./d3-charts').then(module => ({
  default: module
})));

// Individual chart lazy loading for granular optimization
export const LazyYieldTrendChart = lazy(() => 
  import('./d3-charts').then(module => ({
    default: module.YieldTrendChart
  }))
);

export const LazyHealthHeatmap = lazy(() => 
  import('./d3-charts').then(module => ({
    default: module.HealthHeatmap
  }))
);

export const LazyNDVITimeSeries = lazy(() => 
  import('./d3-charts').then(module => ({
    default: module.NDVITimeSeries
  }))
);

// Higher-order component for wrapping charts with performance optimizations
interface LazyChartWrapperProps {
  children: React.ReactNode;
  fallbackText?: string;
  className?: string;
}

export function LazyChartWrapper({ 
  children, 
  fallbackText = "Loading chart...", 
  className = "" 
}: LazyChartWrapperProps) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingSpinner text={fallbackText} className={className} />}>
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}

// Optimized chart components with lazy loading and error boundaries
interface ChartComponentProps {
  data: any[];
  width?: number;
  height?: number;
  containerRef?: React.RefObject<HTMLDivElement>;
}

export function OptimizedYieldTrendChart(props: ChartComponentProps) {
  return (
    <LazyChartWrapper fallbackText="Loading yield prediction chart...">
      <LazyYieldTrendChart {...props} />
    </LazyChartWrapper>
  );
}

export function OptimizedHealthHeatmap(props: ChartComponentProps) {
  return (
    <LazyChartWrapper fallbackText="Loading farm health heatmap...">
      <LazyHealthHeatmap {...props} />
    </LazyChartWrapper>
  );
}

export function OptimizedNDVITimeSeries(props: ChartComponentProps) {
  return (
    <LazyChartWrapper fallbackText="Loading NDVI sensor data...">
      <LazyNDVITimeSeries {...props} />
    </LazyChartWrapper>
  );
}

// Performance-optimized chart loader with intersection observer
export function useChartLazyLoading() {
  const observers = new Map<Element, IntersectionObserver>();
  
  const observeChart = (element: Element, callback: () => void) => {
    if (observers.has(element)) return;
    
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            callback();
            observer.unobserve(element);
            observers.delete(element);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '50px',
      }
    );
    
    observer.observe(element);
    observers.set(element, observer);
  };
  
  const unobserveAll = () => {
    observers.forEach((observer) => observer.disconnect());
    observers.clear();
  };
  
  return { observeChart, unobserveAll };
}