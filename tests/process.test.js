const Process = require('../src/process/Process');
const PCB = require('../src/process/PCB');

describe('Process Management Tests', () => {
  
  describe('Process Class', () => {
    test('should create a process with correct initial state', () => {
      const process = new Process(1, 'TestProcess', 10, 2);
      
      expect(process.pid).toBe(1);
      expect(process.name).toBe('TestProcess');
      expect(process.burstTime).toBe(10);
      expect(process.remainingTime).toBe(10);
      expect(process.priority).toBe(2);
      expect(process.state).toBe('NEW');
    });

    test('should transition states correctly', () => {
      const process = new Process(1, 'TestProcess', 10);
      
      expect(process.setState('READY')).toBe(true);
      expect(process.state).toBe('READY');
      
      expect(process.setState('RUNNING')).toBe(true);
      expect(process.state).toBe('RUNNING');
      
      expect(process.setState('TERMINATED')).toBe(true);
      expect(process.state).toBe('TERMINATED');
    });

    test('should reject invalid state transitions', () => {
      const process = new Process(1, 'TestProcess', 10);
      
      expect(process.setState('RUNNING')).toBe(false); // NEW -> RUNNING is invalid
      expect(process.state).toBe('NEW');
    });

    test('should execute correctly', () => {
      const process = new Process(1, 'TestProcess', 10);
      process.setState('READY');
      process.setState('RUNNING');
      
      const executedTime = process.execute(3);
      expect(executedTime).toBe(3);
      expect(process.remainingTime).toBe(7);
      expect(process.state).toBe('RUNNING');
    });

    test('should complete when remaining time reaches zero', () => {
      const process = new Process(1, 'TestProcess', 5);
      process.setState('READY');
      process.setState('RUNNING');
      
      process.execute(5);
      expect(process.isCompleted()).toBe(true);
      expect(process.state).toBe('TERMINATED');
    });
  });

  describe('PCB Class', () => {
    let pcb;

    beforeEach(() => {
      pcb = new PCB();
    });

    test('should create and track processes', () => {
      const process = pcb.createProcess('TestProcess', 10, 1);
      
      expect(process.pid).toBe(1);
      expect(process.name).toBe('TestProcess');
      expect(pcb.getAllProcesses()).toHaveLength(1);
    });

    test('should assign unique PIDs', () => {
      const p1 = pcb.createProcess('Process1', 10);
      const p2 = pcb.createProcess('Process2', 15);
      
      expect(p1.pid).toBe(1);
      expect(p2.pid).toBe(2);
      expect(p1.pid).not.toBe(p2.pid);
    });

    test('should find processes by name', () => {
      pcb.createProcess('TestProcess', 10);
      const found = pcb.getProcessByName('TestProcess');
      
      expect(found).not.toBeNull();
      expect(found.name).toBe('TestProcess');
    });

    test('should filter processes by state', () => {
      const p1 = pcb.createProcess('Process1', 10);
      const p2 = pcb.createProcess('Process2', 15);
      
      p1.setState('READY');
      p2.setState('READY');
      p2.setState('RUNNING');
      
      const readyProcesses = pcb.getProcessesByState('READY');
      const runningProcesses = pcb.getProcessesByState('RUNNING');
      
      expect(readyProcesses).toHaveLength(1);
      expect(runningProcesses).toHaveLength(1);
      expect(readyProcesses[0].name).toBe('Process1');
      expect(runningProcesses[0].name).toBe('Process2');
    });

    test('should remove processes', () => {
      const process = pcb.createProcess('TestProcess', 10);
      expect(pcb.getAllProcesses()).toHaveLength(1);
      
      pcb.removeProcess(process.pid);
      expect(pcb.getAllProcesses()).toHaveLength(0);
    });

    test('should calculate statistics', () => {
      const p1 = pcb.createProcess('Process1', 10);
      const p2 = pcb.createProcess('Process2', 15);
      
      p1.setState('READY');
      p1.setState('RUNNING');
      p1.setState('TERMINATED');
      p1.completionTime = p1.createdAt + 100;
      
      p2.setState('READY');
      p2.setState('RUNNING');
      p2.setState('TERMINATED');
      p2.completionTime = p2.createdAt + 150;
      
      pcb.updateStatistics();
      const stats = pcb.getStatistics();
      expect(stats.throughput).toBe(2);
      expect(stats.totalProcesses).toBe(2);
    });
  });
});

module.exports = {};