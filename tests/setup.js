// Jest setup file for AOVS tests

// Increase timeout for longer running tests
jest.setTimeout(10000);

// Mock console methods to reduce noise during testing
const originalConsoleLog = console.log;
const originalConsoleError = console.error;

beforeAll(() => {
  // Suppress console output during tests unless explicitly needed
  console.log = jest.fn();
  console.error = jest.fn();
});

afterAll(() => {
  // Restore console methods
  console.log = originalConsoleLog;
  console.error = originalConsoleError;
});

// Global test utilities
global.testUtils = {
  // Helper to create test processes
  createTestProcess: (name = 'TestProcess', burstTime = 10, priority = 0) => {
    const Process = require('../src/process/Process');
    return new Process(1, name, burstTime, priority);
  },

  // Helper to create test PCB with processes
  createTestPCB: (processConfigs = []) => {
    const PCB = require('../src/process/PCB');
    const pcb = new PCB();
    
    processConfigs.forEach(config => {
      pcb.createProcess(
        config.name || 'TestProcess',
        config.burstTime || 10,
        config.priority || 0
      );
    });
    
    return pcb;
  },

  // Helper to wait for async operations
  wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

  // Helper to suppress console output for specific tests
  suppressConsole: () => {
    const originalLog = console.log;
    const originalError = console.error;
    
    console.log = jest.fn();
    console.error = jest.fn();
    
    return () => {
      console.log = originalLog;
      console.error = originalError;
    };
  }
};