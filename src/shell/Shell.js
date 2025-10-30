const readline = require('readline');
const chalk = require('chalk');

/**
 * Interactive Shell Interface for AOVS
 */
class Shell {
  constructor(osSimulator) {
    this.os = osSimulator;
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: chalk.green('AOVS> ')
    });
    
    this.commands = {
      'help': this.showHelp.bind(this),
      'create': this.createProcess.bind(this),
      'run': this.runScheduler.bind(this),
      'kill': this.killProcess.bind(this),
      'ps': this.listProcesses.bind(this),
      'mem': this.memoryCommand.bind(this),
      'files': this.filesCommand.bind(this),
      'cd': this.changeDirectory.bind(this),
      'mkdir': this.makeDirectory.bind(this),
      'touch': this.createFile.bind(this),
      'cat': this.readFile.bind(this),
      'rm': this.removeFile.bind(this),
      'ls': this.listFiles.bind(this),
      'status': this.systemStatus.bind(this),
      'clear': this.clearScreen.bind(this),
      'exit': this.exit.bind(this)
    };
    
    this.isRunning = false;
  }

  /**
   * Start the shell
   */
  start() {
    this.isRunning = true;
    console.log(chalk.cyan('\nWelcome to AOVS Interactive Shell!'));
    console.log(chalk.yellow('Type "help" for available commands.\n'));
    
    this.rl.prompt();
    
    this.rl.on('line', (input) => {
      this.processCommand(input.trim());
      if (this.isRunning) {
        this.rl.prompt();
      }
    });

    this.rl.on('close', () => {
      this.exit();
    });
  }

  /**
   * Process user command
   */
  processCommand(input) {
    if (!input) return;

    const parts = input.split(' ');
    const command = parts[0].toLowerCase();
    const args = parts.slice(1);

    if (this.commands[command]) {
      try {
        this.commands[command](args);
      } catch (error) {
        console.log(chalk.red(`Error: ${error.message}`));
      }
    } else {
      console.log(chalk.red(`Unknown command: ${command}. Type "help" for available commands.`));
    }
  }

  /**
   * Show help
   */
  showHelp(args) {
    console.log(chalk.cyan('\n=== AOVS Shell Commands ==='));
    console.log(chalk.white('Process Management:'));
    console.log('  create <name> <burst_time> [priority]  - Create a new process');
    console.log('  run <algorithm>                        - Run scheduler (fcfs|sjf|rr|priority)');
    console.log('  kill <name>                           - Terminate a process');
    console.log('  ps                                    - List all processes');
    
    console.log(chalk.white('\nMemory Management:'));
    console.log('  mem status                            - Show memory status');
    console.log('  mem alloc <size> [strategy]           - Allocate memory (first|best|worst)');
    console.log('  mem free <address>                    - Free memory at address');
    
    console.log(chalk.white('\nFile System:'));
    console.log('  files status                          - Show file system status');
    console.log('  ls [directory]                        - List directory contents');
    console.log('  cd <directory>                        - Change directory');
    console.log('  mkdir <name>                          - Create directory');
    console.log('  touch <filename> <size>               - Create file');
    console.log('  cat <filename>                        - Read file content');
    console.log('  rm <filename>                         - Remove file');
    
    console.log(chalk.white('\nSystem:'));
    console.log('  status                                - Show overall system status');
    console.log('  clear                                 - Clear screen');
    console.log('  help                                  - Show this help');
    console.log('  exit                                  - Exit AOVS');
    console.log('');
  }

  /**
   * Create a new process
   */
  createProcess(args) {
    if (args.length < 2) {
      console.log(chalk.red('Usage: create <name> <burst_time> [priority]'));
      return;
    }

    const name = args[0];
    const burstTime = parseInt(args[1]);
    const priority = args[2] ? parseInt(args[2]) : 0;

    if (isNaN(burstTime) || burstTime <= 0) {
      console.log(chalk.red('Burst time must be a positive number'));
      return;
    }

    try {
      const process = this.os.pcb.createProcess(name, burstTime, priority);
      console.log(chalk.green(`Process '${name}' created with PID ${process.pid}`));
      console.log(`  Burst Time: ${burstTime}ms`);
      console.log(`  Priority: ${priority}`);
      console.log(`  State: ${process.state}`);
    } catch (error) {
      console.log(chalk.red(`Failed to create process: ${error.message}`));
    }
  }

  /**
   * Run scheduler
   */
  async runScheduler(args) {
    if (args.length < 1) {
      console.log(chalk.red('Usage: run <algorithm> (fcfs|sjf|rr|priority)'));
      return;
    }

    const algorithm = args[0].toUpperCase();
    const validAlgorithms = ['FCFS', 'SJF', 'RR', 'PRIORITY'];
    
    if (!validAlgorithms.includes(algorithm)) {
      console.log(chalk.red(`Invalid algorithm. Use: ${validAlgorithms.join(', ')}`));
      return;
    }

    try {
      this.os.scheduler.algorithm = algorithm;
      console.log(chalk.yellow(`Starting ${algorithm} scheduling...`));
      
      const stats = await this.os.scheduler.run();
      
      console.log(chalk.green('\nScheduling Results:'));
      console.log(`Average Waiting Time: ${stats.avgWaitingTime.toFixed(2)}ms`);
      console.log(`Average Turnaround Time: ${stats.avgTurnaroundTime.toFixed(2)}ms`);
      console.log(`Throughput: ${stats.throughput} processes`);
    } catch (error) {
      console.log(chalk.red(`Scheduling failed: ${error.message}`));
    }
  }

  /**
   * Kill a process
   */
  killProcess(args) {
    if (args.length < 1) {
      console.log(chalk.red('Usage: kill <process_name>'));
      return;
    }

    const processName = args[0];
    const process = this.os.pcb.getProcessByName(processName);
    
    if (!process) {
      console.log(chalk.red(`Process '${processName}' not found`));
      return;
    }

    process.setState('TERMINATED');
    console.log(chalk.green(`Process '${processName}' terminated`));
  }

  /**
   * List processes
   */
  listProcesses(args) {
    const processes = this.os.pcb.getAllProcesses();
    
    if (processes.length === 0) {
      console.log(chalk.yellow('No processes found'));
      return;
    }

    console.log(chalk.cyan('\n=== Process List ==='));
    console.log('PID\tName\t\tState\t\tBurst\tRemaining\tPriority');
    console.log('---\t----\t\t-----\t\t-----\t---------\t--------');
    
    processes.forEach(p => {
      const info = p.getInfo();
      console.log(`${info.pid}\t${info.name.padEnd(12)}\t${info.state.padEnd(12)}\t${info.burstTime}\t${info.remainingTime}\t\t${info.priority}`);
    });
  }

  /**
   * Memory commands
   */
  memoryCommand(args) {
    if (args.length < 1) {
      console.log(chalk.red('Usage: mem <status|alloc|free>'));
      return;
    }

    const subcommand = args[0].toLowerCase();
    
    switch (subcommand) {
      case 'status':
        this.os.memoryManager.displayStatus();
        break;
        
      case 'alloc':
        if (args.length < 2) {
          console.log(chalk.red('Usage: mem alloc <size> [strategy]'));
          return;
        }
        
        const size = parseInt(args[1]);
        const strategy = args[2] ? args[2].toUpperCase() + '_FIT' : null;
        
        try {
          const allocation = this.os.memoryManager.allocateMemory(size, strategy);
          console.log(chalk.green(`Memory allocated: ${size}KB at address ${allocation.start}`));
        } catch (error) {
          console.log(chalk.red(`Allocation failed: ${error.message}`));
        }
        break;
        
      case 'free':
        if (args.length < 2) {
          console.log(chalk.red('Usage: mem free <address>'));
          return;
        }
        
        const address = parseInt(args[1]);
        const freed = this.os.memoryManager.freeMemory(address);
        
        if (freed) {
          console.log(chalk.green(`Memory freed at address ${address}`));
        } else {
          console.log(chalk.red(`No allocated memory found at address ${address}`));
        }
        break;
        
      default:
        console.log(chalk.red('Invalid memory command. Use: status, alloc, or free'));
    }
  }

  /**
   * File system commands
   */
  filesCommand(args) {
    if (args.length < 1) {
      console.log(chalk.red('Usage: files <status|method>'));
      return;
    }

    const subcommand = args[0].toLowerCase();
    
    switch (subcommand) {
      case 'status':
        this.os.fileSystem.displayStatus();
        break;
        
      case 'method':
        if (args.length < 2) {
          console.log(chalk.red('Usage: files method <indexed|linked>'));
          return;
        }
        
        const method = args[1].toUpperCase();
        if (this.os.fileSystem.setAllocationMethod(method)) {
          console.log(chalk.green(`File allocation method set to ${method}`));
        } else {
          console.log(chalk.red('Invalid method. Use: indexed or linked'));
        }
        break;
        
      default:
        console.log(chalk.red('Invalid files command. Use: status or method'));
    }
  }

  /**
   * Change directory
   */
  changeDirectory(args) {
    if (args.length < 1) {
      console.log(chalk.red('Usage: cd <directory>'));
      return;
    }

    try {
      this.os.fileSystem.changeDirectory(args[0]);
      console.log(chalk.green(`Changed to directory: ${this.os.fileSystem.currentDirectory}`));
    } catch (error) {
      console.log(chalk.red(`cd failed: ${error.message}`));
    }
  }

  /**
   * Make directory
   */
  makeDirectory(args) {
    if (args.length < 1) {
      console.log(chalk.red('Usage: mkdir <directory_name>'));
      return;
    }

    try {
      this.os.fileSystem.createDirectory(args[0]);
      console.log(chalk.green(`Directory '${args[0]}' created`));
    } catch (error) {
      console.log(chalk.red(`mkdir failed: ${error.message}`));
    }
  }

  /**
   * Create file
   */
  createFile(args) {
    if (args.length < 2) {
      console.log(chalk.red('Usage: touch <filename> <size>'));
      return;
    }

    const filename = args[0];
    const size = parseInt(args[1]);

    if (isNaN(size) || size <= 0) {
      console.log(chalk.red('Size must be a positive number'));
      return;
    }

    try {
      this.os.fileSystem.createFile(filename, size, `Content of ${filename}`);
      console.log(chalk.green(`File '${filename}' created (${size}KB)`));
    } catch (error) {
      console.log(chalk.red(`touch failed: ${error.message}`));
    }
  }

  /**
   * Read file
   */
  readFile(args) {
    if (args.length < 1) {
      console.log(chalk.red('Usage: cat <filename>'));
      return;
    }

    try {
      const file = this.os.fileSystem.readFile(args[0]);
      console.log(chalk.cyan(`\n=== ${file.name} ===`));
      console.log(`Size: ${file.size}KB`);
      console.log(`Blocks: ${file.blocks.length}`);
      console.log(`Allocation: ${file.allocationMethod}`);
      console.log(`Content: ${file.content}`);
    } catch (error) {
      console.log(chalk.red(`cat failed: ${error.message}`));
    }
  }

  /**
   * Remove file
   */
  removeFile(args) {
    if (args.length < 1) {
      console.log(chalk.red('Usage: rm <filename>'));
      return;
    }

    try {
      this.os.fileSystem.deleteFile(args[0]);
      console.log(chalk.green(`File '${args[0]}' removed`));
    } catch (error) {
      console.log(chalk.red(`rm failed: ${error.message}`));
    }
  }

  /**
   * List files
   */
  listFiles(args) {
    try {
      const contents = this.os.fileSystem.listDirectory(args[0]);
      
      console.log(chalk.cyan(`\n=== Directory: ${this.os.fileSystem.currentDirectory} ===`));
      
      if (contents.directories.length > 0) {
        console.log(chalk.yellow('Directories:'));
        contents.directories.forEach(dir => {
          console.log(`  ${dir.name}/`);
        });
      }
      
      if (contents.files.length > 0) {
        console.log(chalk.white('Files:'));
        contents.files.forEach(file => {
          console.log(`  ${file.name} (${file.size}KB, ${file.blocks} blocks, ${file.allocationMethod})`);
        });
      }
      
      if (contents.directories.length === 0 && contents.files.length === 0) {
        console.log(chalk.gray('Directory is empty'));
      }
    } catch (error) {
      console.log(chalk.red(`ls failed: ${error.message}`));
    }
  }

  /**
   * Show system status
   */
  systemStatus(args) {
    console.log(chalk.cyan('\n=== AOVS System Status ==='));
    
    // Process status
    const processStats = this.os.pcb.getStatistics();
    console.log(chalk.yellow('\nProcess Management:'));
    console.log(`  Total Processes: ${processStats.totalProcesses}`);
    console.log(`  Completed: ${processStats.throughput}`);
    console.log(`  Avg Waiting Time: ${processStats.avgWaitingTime.toFixed(2)}ms`);
    
    // Memory status
    const memStatus = this.os.memoryManager.getStatus();
    console.log(chalk.yellow('\nMemory Management:'));
    console.log(`  Total Memory: ${memStatus.totalMemory}KB`);
    console.log(`  Utilization: ${memStatus.memoryUtilization}%`);
    console.log(`  Free Pages: ${memStatus.freePages}`);
    
    // File system status
    const fsStatus = this.os.fileSystem.getStatus();
    console.log(chalk.yellow('\nFile System:'));
    console.log(`  Disk Size: ${fsStatus.diskSize}KB`);
    console.log(`  Utilization: ${fsStatus.utilization}%`);
    console.log(`  Total Files: ${fsStatus.totalFiles}`);
    console.log(`  Allocation Method: ${fsStatus.allocationMethod}`);
  }

  /**
   * Clear screen
   */
  clearScreen(args) {
    console.clear();
    console.log(chalk.cyan('AOVS - Advanced OS Virtualization Simulator'));
  }

  /**
   * Exit shell
   */
  exit(args) {
    console.log(chalk.yellow('\nGoodbye! Thanks for using AOVS.'));
    this.isRunning = false;
    this.rl.close();
    process.exit(0);
  }
}

module.exports = Shell;