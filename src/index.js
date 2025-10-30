#!/usr/bin/env node

const { program } = require('commander');
const chalk = require('chalk');
const OSSimulator = require('./core/OSSimulator');
const Shell = require('./shell/Shell');

console.log(chalk.blue.bold(`
╔═══════════════════════════════════════════════════════════╗
║           Advanced OS Virtualization Simulator           ║
║                        (AOVS)                             ║
║                                                           ║
║  Process Scheduling • Memory Management • File System     ║
╚═══════════════════════════════════════════════════════════╝
`));

program
  .name('aovs')
  .description('Advanced OS Virtualization Simulator with Process Scheduling, Memory Management, and File System')
  .version('1.0.0');

program
  .command('shell')
  .description('Start the AOVS interactive shell')
  .action(() => {
    const osSimulator = new OSSimulator();
    osSimulator.start();
    
    const shell = new Shell(osSimulator);
    shell.start();
  });

program
  .command('demo')
  .description('Run a demonstration of AOVS capabilities')
  .option('-s, --scenario <type>', 'Demo scenario (process_scheduling|memory_management|file_system|comprehensive)', 'comprehensive')
  .action((options) => {
    console.log(chalk.green('Starting AOVS demonstration...'));
    runDemo(options.scenario);
  });

program
  .command('test')
  .description('Run specific component tests')
  .option('-c, --component <type>', 'Component to test (scheduler|memory|filesystem|all)', 'all')
  .action((options) => {
    runTests(options.component);
  });

async function runDemo(scenario = 'comprehensive') {
  try {
    const osSimulator = new OSSimulator({
      memorySize: 1024,  // 1MB
      pageSize: 64,      // 64KB pages
      diskSize: 2048,    // 2MB disk
      blockSize: 64,     // 64KB blocks
      timeQuantum: 4     // 4ms time quantum
    });

    osSimulator.start();
    console.log(chalk.yellow('OS Simulator initialized successfully!'));

    await osSimulator.runSimulation(scenario);

  } catch (error) {
    console.error(chalk.red('Demo failed:'), error.message);
  }
}

async function runTests(component) {
  console.log(chalk.cyan(`Running ${component} tests...`));
  
  const osSimulator = new OSSimulator();
  osSimulator.start();

  try {
    switch (component) {
      case 'scheduler':
        await testScheduler(osSimulator);
        break;
      case 'memory':
        await testMemory(osSimulator);
        break;
      case 'filesystem':
        await testFileSystem(osSimulator);
        break;
      case 'all':
        await testScheduler(osSimulator);
        await testMemory(osSimulator);
        await testFileSystem(osSimulator);
        break;
      default:
        console.log(chalk.red('Invalid component. Use: scheduler, memory, filesystem, or all'));
    }
  } catch (error) {
    console.error(chalk.red('Test failed:'), error.message);
  }
}

async function testScheduler(os) {
  console.log(chalk.yellow('\n=== Scheduler Tests ==='));
  
  // Create test processes
  os.createProcessWithMemory('P1', 10, 1);
  os.createProcessWithMemory('P2', 5, 2);
  os.createProcessWithMemory('P3', 8, 0);
  
  const algorithms = ['FCFS', 'SJF', 'PRIORITY', 'RR'];
  
  for (const algorithm of algorithms) {
    console.log(`\nTesting ${algorithm}...`);
    
    // Reset processes
    const processes = os.pcb.getAllProcesses();
    processes.forEach(p => {
      p.setState('NEW');
      p.remainingTime = p.burstTime;
    });
    
    os.scheduler.algorithm = algorithm;
    const stats = await os.scheduler.run();
    console.log(`✓ ${algorithm}: Avg WT=${stats.avgWaitingTime.toFixed(2)}ms, Avg TAT=${stats.avgTurnaroundTime.toFixed(2)}ms`);
  }
}

async function testMemory(os) {
  console.log(chalk.yellow('\n=== Memory Management Tests ==='));
  
  const strategies = ['FIRST_FIT', 'BEST_FIT', 'WORST_FIT'];
  
  for (const strategy of strategies) {
    console.log(`\nTesting ${strategy}...`);
    os.memoryManager.allocationStrategy = strategy;
    
    try {
      const alloc1 = os.memoryManager.allocateMemory(100);
      const alloc2 = os.memoryManager.allocateMemory(200);
      os.memoryManager.freeMemory(alloc1.start);
      const alloc3 = os.memoryManager.allocateMemory(50);
      
      console.log(`✓ ${strategy}: Successfully allocated and freed memory`);
    } catch (error) {
      console.log(`✗ ${strategy}: ${error.message}`);
    }
  }
  
  // Test paging
  console.log('\nTesting paging...');
  try {
    const pages = os.memoryManager.allocatePages(1, 5);
    console.log(`✓ Paging: Allocated ${pages.length} pages`);
    
    os.memoryManager.deallocatePages(1);
    console.log('✓ Paging: Successfully deallocated pages');
  } catch (error) {
    console.log(`✗ Paging: ${error.message}`);
  }
}

async function testFileSystem(os) {
  console.log(chalk.yellow('\n=== File System Tests ==='));
  
  const methods = ['INDEXED', 'LINKED'];
  
  for (const method of methods) {
    console.log(`\nTesting ${method} allocation...`);
    os.fileSystem.setAllocationMethod(method);
    
    try {
      // Test directory operations
      os.fileSystem.createDirectory('/test');
      os.fileSystem.changeDirectory('/test');
      
      // Test file operations
      os.fileSystem.createFile('test.txt', 128, 'Test content');
      const file = os.fileSystem.readFile('test.txt');
      os.fileSystem.writeFile('test.txt', 'Updated content');
      os.fileSystem.deleteFile('test.txt');
      
      console.log(`✓ ${method}: All file operations successful`);
    } catch (error) {
      console.log(`✗ ${method}: ${error.message}`);
    }
  }
}

// Default action
if (process.argv.length === 2) {
  console.log(chalk.cyan('\nWelcome to AOVS! Use one of these commands:'));
  console.log(chalk.white('  aovs shell    - Start interactive shell'));
  console.log(chalk.white('  aovs demo     - Run demonstration'));
  console.log(chalk.white('  aovs test     - Run component tests'));
  console.log(chalk.white('  aovs --help   - Show all options\n'));
}

if (require.main === module) {
  program.parse();
}

module.exports = { program, OSSimulator, Shell };