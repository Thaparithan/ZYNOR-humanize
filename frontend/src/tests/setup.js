import '@testing-library/jest-dom';

// Mock ResizeObserver for Recharts inside jsdom
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver = ResizeObserverMock;
