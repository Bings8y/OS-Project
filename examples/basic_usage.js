const OSSimulator = require('../src/core/OSSimulator');

/**
 * Basic usage example of AOVS
 */
async function basicExample() {
  console.log('=== AOVS Basic Usage Example ===\n');

  // Create OS simulator
  const os = new OSSimulator({
    memorySize: 512,   // 512KB memory
    pageSize: 32,      // 32KB pages
    diskSize: 1024,    // 1MB disk
    timeQuantum: 3     // 3ms time quantum
  });

  os.start();

  try {
    // 1. Process Management Example
    console.log('1. Creating processes...');
    const p1 = os.createProcessWithMemory('Calculator', 8, 1, 64);
    const p2 = os.createProcessWithMemory('TextEditor', 12, 2, 96);
    const p3 = os.createProcessWithMemory('Browser', 15, 0, 128);

    console.log(`Created ${os.pcb.getAllProcesses().length} processes\n`);

    // 2. Memory Management Example
    console.log('2. Memory allocation...');
    const allocation1 = os.memoryManager.allocateMemory(100, 'FIRST_FIT');
    const allocation2 = os.memoryManager.allocateMemory(50, 'BEST_FIT');
    
    console.log(`Allocated memory at addresses: ${allocation1.start}, ${allocation2.start}\n`);

    // 3. File System Example
    console.log('3. File system operations...');
    os.fileSystem.createDirectory('/documents');
    os.fileSystem.changeDirectory('/documents');
    os.fileSystem.createFile('readme.txt', 64, 'Welcome to AOVS file system!');
    os.fileSystem.createFile('data.bin', 128, 'Binary data content');

    const contents = os.fileSystem.listDirectory();
    console.log(`Created directory with ${contents.files.length} files\n`);

    // 4. Process Scheduling Example
    console.log('4. Running process scheduling...');
    os.scheduler.algorithm = 'RR'; // Round Robin
    const stats = await os.scheduler.run();

    console.log(`Scheduling completed:`);
    console.log(`  Average Waiting Time: ${stats.avgWaitingTime.toFixed(2)}ms`);
    console.log(`  Average Turnaround Time: ${stats.avgTurnaroundTime.toFixed(2)}ms\n`);

    // 5. System Status
    console.log('5. Final system status:');
    os.displaySystemStatus();

  } catch (error) {
    console.error('Example failed:', error.message);
  } finally {
    os.stop();
  }
}

// Run the example
if (require.main === module) {
  basicExample();
}

module.exports = basicExample;