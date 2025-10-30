const PCB = require('../process/PCB');
const Scheduler = require('../scheduler/Scheduler');
const MemoryManager = require('../memory/MemoryManager');
const VirtualFileSystem = require('../filesystem/VirtualFileSystem');

/**
 * Main OS Simulator class that coordinates all components
 */
class OSSimulator {
  constructor(config = {}) {
    this.config = {
      memorySize: config.memorySize || 1024, // KB
      pageSize: config.pageSize || 64, // KB
      diskSize: config.diskSize || 2048, // KB
      blockSize: config.blockSize || 64, // KB
      timeQuantum: config.timeQuantum || 4, // ms
      ...config
    };

    // Initialize core components
    this.pcb = new PCB();
    this.memoryManager = new MemoryManager(this.config.memorySize, this.config.pageSize);
    this.fileSystem = new VirtualFileSystem(this.config.diskSize, this.config.blockSize);
    this.scheduler = new Scheduler(this.pcb);
    this.scheduler.setTimeQuantum(this.config.timeQuantum);

    // System state
    this.isRunning = false;
    this.startTime = null;
    this.statistics = {
      processesCreated: 0,
      processesCompleted: 0,
      memoryAllocations: 0,
      filesCreated: 0
    };

    console.log('OS Simulator initialized with configuration:', this.config);
  }

  /**
   * Start the OS simulator
   */
  start() {
    this.isRunning = true;
    this.startTime = Date.now();
    console.log('OS Simulator started');
    return true;
  }

  /**
   * Stop the OS simulator
   */
  stop() {
    this.isRunning = false;
    this.scheduler.stop();
    console.log('OS Simulator stopped');
    return true;
  }

  /**
   * Create a new process with automatic memory allocation
   */
  createProcessWithMemory(name, burstTime, priority = 0, memorySize = 64) {
    try {
      // Create process
      const process = this.pcb.createProcess(name, burstTime, priority);
      
      // Allocate memory pages
      const pagesNeeded = Math.ceil(memorySize / this.config.pageSize);
      const allocatedPages = this.memoryManager.allocatePages(process.pid, pagesNeeded);
      process.memoryPages = allocatedPages;
      
      this.statistics.processesCreated++;
      
      console.log(`Process '${name}' created with ${pagesNeeded} memory pages`);
      return process;
    } catch (error) {
      throw new Error(`Failed to create process with memory: ${error.message}`);
    }
  }

  /**
   * Terminate process and free its resources
   */
  terminateProcess(processId) {
    const process = typeof processId === 'string' 
      ? this.pcb.getProcessByName(processId)
      : this.pcb.getProcess(processId);
    
    if (!process) {
      throw new Error('Process not found');
    }

    // Free memory pages
    if (process.memoryPages.length > 0) {
      this.memoryManager.deallocatePages(process.pid);
    }

    // Set process state to terminated
    process.setState('TERMINATED');
    
    this.statistics.processesCompleted++;
    
    console.log(`Process '${process.name}' terminated and resources freed`);
    return true;
  }

  /**
   * Run a complete simulation scenario
   */
  async runSimulation(scenario = 'default') {
    console.log(`\nRunning simulation scenario: ${scenario}`);
    
    switch (scenario) {
      case 'process_scheduling':
        await this.processSchedulingDemo();
        break;
      case 'memory_management':
        await this.memoryManagementDemo();
        break;
      case 'file_system':
        await this.fileSystemDemo();
        break;
      case 'comprehensive':
        await this.comprehensiveDemo();
        break;
      default:
        await this.defaultDemo();
    }
  }

  /**
   * Process scheduling demonstration
   */
  async processSchedulingDemo() {
    console.log('\n=== Process Scheduling Demo ===');
    
    // Create test processes
    this.createProcessWithMemory('Process_A', 10, 1);
    this.createProcessWithMemory('Process_B', 5, 2);
    this.createProcessWithMemory('Process_C', 8, 0);
    this.createProcessWithMemory('Process_D', 3, 3);

    // Test different scheduling algorithms
    const algorithms = ['FCFS', 'SJF', 'PRIORITY', 'RR'];
    
    for (const algorithm of algorithms) {
      console.log(`\n--- Testing ${algorithm} Scheduling ---`);
      
      // Reset process states
      const processes = this.pcb.getAllProcesses();
      processes.forEach(p => {
        p.setState('NEW');
        p.remainingTime = p.burstTime;
      });
      
      this.scheduler.algorithm = algorithm;
      const stats = await this.scheduler.run();
      
      console.log(`Results for ${algorithm}:`);
      console.log(`  Avg Waiting Time: ${stats.avgWaitingTime.toFixed(2)}ms`);
      console.log(`  Avg Turnaround Time: ${stats.avgTurnaroundTime.toFixed(2)}ms`);
    }
  }

  /**
   * Memory management demonstration
   */
  async memoryManagementDemo() {
    console.log('\n=== Memory Management Demo ===');
    
    // Test different allocation strategies
    const strategies = ['FIRST_FIT', 'BEST_FIT', 'WORST_FIT'];
    
    for (const strategy of strategies) {
      console.log(`\n--- Testing ${strategy} Allocation ---`);
      
      this.memoryManager.allocationStrategy = strategy;
      
      try {
        // Allocate various sized blocks
        const alloc1 = this.memoryManager.allocateMemory(100);
        console.log(`Allocated 100KB at address ${alloc1.start}`);
        
        const alloc2 = this.memoryManager.allocateMemory(200);
        console.log(`Allocated 200KB at address ${alloc2.start}`);
        
        const alloc3 = this.memoryManager.allocateMemory(50);
        console.log(`Allocated 50KB at address ${alloc3.start}`);
        
        // Free middle block
        this.memoryManager.freeMemory(alloc2.start);
        console.log(`Freed 200KB at address ${alloc2.start}`);
        
        // Try to allocate in freed space
        const alloc4 = this.memoryManager.allocateMemory(150);
        console.log(`Allocated 150KB at address ${alloc4.start}`);
        
        this.memoryManager.displayStatus();
        
      } catch (error) {
        console.log(`Allocation failed: ${error.message}`);
      }
    }
  }

  /**
   * File system demonstration
   */
  async fileSystemDemo() {
    console.log('\n=== File System Demo ===');
    
    // Test both allocation methods
    const methods = ['INDEXED', 'LINKED'];
    
    for (const method of methods) {
      console.log(`\n--- Testing ${method} Allocation ---`);
      
      this.fileSystem.setAllocationMethod(method);
      
      try {
        // Create directory structure
        this.fileSystem.createDirectory('/home');
        this.fileSystem.changeDirectory('/home');
        this.fileSystem.createDirectory('user1');
        this.fileSystem.changeDirectory('user1');
        
        // Create files
        this.fileSystem.createFile('document.txt', 128, 'This is a test document');
        this.fileSystem.createFile('data.bin', 256, 'Binary data content');
        this.fileSystem.createFile('config.cfg', 64, 'Configuration settings');
        
        // List directory
        const contents = this.fileSystem.listDirectory();
        console.log('Directory contents:', contents);
        
        // Read and modify file
        const file = this.fileSystem.readFile('document.txt');
        console.log('File content:', file.content);
        
        this.fileSystem.writeFile('document.txt', 'Updated document content');
        console.log('File updated successfully');
        
        this.fileSystem.displayStatus();
        
      } catch (error) {
        console.log(`File system operation failed: ${error.message}`);
      }
    }
  }

  /**
   * Comprehensive demonstration
   */
  async comprehensiveDemo() {
    console.log('\n=== Comprehensive System Demo ===');
    
    // Create processes with different characteristics
    this.createProcessWithMemory('WebServer', 15, 1, 128);
    this.createProcessWithMemory('Database', 20, 0, 256);
    this.createProcessWithMemory('Logger', 5, 3, 64);
    
    // Create file system structure
    this.fileSystem.createDirectory('/var');
    this.fileSystem.createDirectory('/var/log');
    this.fileSystem.changeDirectory('/var/log');
    this.fileSystem.createFile('system.log', 100, 'System log entries');
    this.fileSystem.createFile('error.log', 50, 'Error log entries');
    
    // Run scheduling
    console.log('\nRunning Round Robin scheduling...');
    this.scheduler.algorithm = 'RR';
    await this.scheduler.run();
    
    // Show final system state
    this.displaySystemStatus();
  }

  /**
   * Default demonstration
   */
  async defaultDemo() {
    console.log('\n=== Default Demo ===');
    
    // Create a few processes
    this.createProcessWithMemory('Task1', 8, 1);
    this.createProcessWithMemory('Task2', 12, 2);
    
    // Create some files
    this.fileSystem.createFile('readme.txt', 32, 'Welcome to AOVS');
    
    // Run FCFS scheduling
    this.scheduler.algorithm = 'FCFS';
    await this.scheduler.run();
    
    this.displaySystemStatus();
  }

  /**
   * Display comprehensive system status
   */
  displaySystemStatus() {
    console.log('\n' + '='.repeat(50));
    console.log('           SYSTEM STATUS REPORT');
    console.log('='.repeat(50));
    
    // Process statistics
    this.pcb.displayStatus();
    
    // Memory statistics
    this.memoryManager.displayStatus();
    
    // File system statistics
    this.fileSystem.displayStatus();
    
    // Overall statistics
    console.log('\n=== Overall Statistics ===');
    console.log(`Processes Created: ${this.statistics.processesCreated}`);
    console.log(`Processes Completed: ${this.statistics.processesCompleted}`);
    console.log(`Uptime: ${this.startTime ? Date.now() - this.startTime : 0}ms`);
    console.log(`Status: ${this.isRunning ? 'Running' : 'Stopped'}`);
  }

  /**
   * Get system configuration
   */
  getConfiguration() {
    return { ...this.config };
  }

  /**
   * Update system configuration
   */
  updateConfiguration(newConfig) {
    this.config = { ...this.config, ...newConfig };
    
    // Update scheduler time quantum if changed
    if (newConfig.timeQuantum) {
      this.scheduler.setTimeQuantum(newConfig.timeQuantum);
    }
    
    return this.config;
  }
}

module.exports = OSSimulator;