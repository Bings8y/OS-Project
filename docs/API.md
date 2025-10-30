# AOVS API Documentation

## Overview

The Advanced OS Virtualization Simulator (AOVS) provides a comprehensive simulation of operating system concepts including process scheduling, memory management, and file systems.

## Core Components

### OSSimulator

Main coordinator class that manages all OS components.

```javascript
const OSSimulator = require('./src/core/OSSimulator');

const os = new OSSimulator({
  memorySize: 1024,    // Total memory in KB
  pageSize: 64,        // Page size in KB
  diskSize: 2048,      // Disk size in KB
  blockSize: 64,       // Block size in KB
  timeQuantum: 4       // Time quantum for RR scheduling in ms
});
```

#### Methods

- `start()` - Start the OS simulator
- `stop()` - Stop the OS simulator
- `createProcessWithMemory(name, burstTime, priority, memorySize)` - Create process with memory allocation
- `terminateProcess(processId)` - Terminate process and free resources
- `runSimulation(scenario)` - Run predefined simulation scenarios
- `displaySystemStatus()` - Show comprehensive system status

### Process Management

#### Process Class

Represents individual processes in the system.

```javascript
const Process = require('./src/process/Process');

const process = new Process(pid, name, burstTime, priority, arrivalTime);
```

**States**: NEW → READY → RUNNING → WAITING → TERMINATED

**Methods**:
- `setState(newState)` - Transition to new state
- `execute(timeQuantum)` - Execute for given time
- `isCompleted()` - Check if process is finished
- `getInfo()` - Get process information

#### PCB (Process Control Block)

Manages all processes in the system.

```javascript
const PCB = require('./src/process/PCB');

const pcb = new PCB();
const process = pcb.createProcess(name, burstTime, priority);
```

**Methods**:
- `createProcess(name, burstTime, priority)` - Create new process
- `getProcess(pid)` - Get process by PID
- `getProcessByName(name)` - Get process by name
- `getProcessesByState(state)` - Filter processes by state
- `getAllProcesses()` - Get all processes
- `getStatistics()` - Get scheduling statistics

### Scheduling Algorithms

#### Scheduler Class

Implements various CPU scheduling algorithms.

```javascript
const Scheduler = require('./src/scheduler/Scheduler');

const scheduler = new Scheduler(pcb, algorithm);
```

**Supported Algorithms**:
- **FCFS** (First Come First Serve) - Processes executed in arrival order
- **SJF** (Shortest Job First) - Shortest burst time first
- **PRIORITY** - Based on process priority (lower number = higher priority)
- **RR** (Round Robin) - Time-sliced execution with configurable quantum

**Methods**:
- `run()` - Execute scheduling algorithm
- `addToReadyQueue(process)` - Add process to ready queue
- `setTimeQuantum(quantum)` - Set time quantum for RR
- `getStatus()` - Get scheduler status

### Memory Management

#### MemoryManager Class

Handles paging and dynamic memory allocation.

```javascript
const MemoryManager = require('./src/memory/MemoryManager');

const memManager = new MemoryManager(totalMemory, pageSize);
```

**Features**:
- **Paging System** with page tables
- **Page Replacement**: FIFO, LRU, Optimal
- **Dynamic Allocation**: First Fit, Best Fit, Worst Fit

**Methods**:
- `allocatePages(pid, numPages)` - Allocate pages for process
- `deallocatePages(pid)` - Free process pages
- `allocateMemory(size, strategy)` - Dynamic memory allocation
- `freeMemory(startAddress)` - Free allocated memory
- `replacePageFIFO()` - FIFO page replacement
- `replacePageLRU()` - LRU page replacement
- `getStatus()` - Get memory status

### File System

#### VirtualFileSystem Class

Complete virtual file system with multiple allocation methods.

```javascript
const VFS = require('./src/filesystem/VirtualFileSystem');

const vfs = new VFS(diskSize, blockSize);
```

**Features**:
- **Allocation Methods**: Indexed and Linked
- **Directory Structure** with hierarchical organization
- **File Operations**: Create, read, write, delete

**Methods**:
- `createFile(filename, size, content)` - Create new file
- `readFile(filename)` - Read file content
- `writeFile(filename, content)` - Write to file
- `deleteFile(filename)` - Delete file
- `createDirectory(dirname)` - Create directory
- `changeDirectory(dirname)` - Change current directory
- `listDirectory(dirname)` - List directory contents
- `setAllocationMethod(method)` - Set INDEXED or LINKED allocation

### Shell Interface

#### Shell Class

Interactive command-line interface for system interaction.

```javascript
const Shell = require('./src/shell/Shell');

const shell = new Shell(osSimulator);
shell.start();
```

**Available Commands**:

**Process Management**:
- `create <name> <burst_time> [priority]` - Create process
- `run <algorithm>` - Run scheduler (fcfs|sjf|rr|priority)
- `kill <name>` - Terminate process
- `ps` - List all processes

**Memory Management**:
- `mem status` - Show memory status
- `mem alloc <size> [strategy]` - Allocate memory
- `mem free <address>` - Free memory

**File System**:
- `files status` - Show file system status
- `ls [directory]` - List directory contents
- `cd <directory>` - Change directory
- `mkdir <name>` - Create directory
- `touch <filename> <size>` - Create file
- `cat <filename>` - Read file
- `rm <filename>` - Remove file

**System**:
- `status` - Show overall system status
- `clear` - Clear screen
- `help` - Show help
- `exit` - Exit simulator

## Usage Examples

### Basic Process Scheduling

```javascript
const os = new OSSimulator();
os.start();

// Create processes
os.createProcessWithMemory('Process1', 10, 1);
os.createProcessWithMemory('Process2', 5, 2);

// Run FCFS scheduling
os.scheduler.algorithm = 'FCFS';
const stats = await os.scheduler.run();

console.log(`Average Waiting Time: ${stats.avgWaitingTime}ms`);
```

### Memory Allocation

```javascript
// Set allocation strategy
os.memoryManager.allocationStrategy = 'BEST_FIT';

// Allocate memory
const allocation = os.memoryManager.allocateMemory(256);
console.log(`Allocated at address: ${allocation.start}`);

// Free memory
os.memoryManager.freeMemory(allocation.start);
```

### File System Operations

```javascript
// Set allocation method
os.fileSystem.setAllocationMethod('INDEXED');

// Create directory and files
os.fileSystem.createDirectory('/home');
os.fileSystem.changeDirectory('/home');
os.fileSystem.createFile('document.txt', 128, 'File content');

// Read file
const file = os.fileSystem.readFile('document.txt');
console.log(file.content);
```

### Running Simulations

```javascript
// Run comprehensive demo
await os.runSimulation('comprehensive');

// Run specific component demos
await os.runSimulation('process_scheduling');
await os.runSimulation('memory_management');
await os.runSimulation('file_system');
```

## Performance Metrics

The simulator tracks various performance metrics:

- **Average Waiting Time** - Time processes wait in ready queue
- **Average Turnaround Time** - Total time from arrival to completion
- **Throughput** - Number of processes completed
- **Memory Utilization** - Percentage of memory in use
- **Disk Utilization** - Percentage of disk space used

## Error Handling

All components include comprehensive error handling:

- Invalid state transitions are rejected
- Memory allocation failures are handled gracefully
- File system operations validate inputs
- Scheduler handles empty queues appropriately

## Testing

Run the test suite:

```bash
npm test                    # Run all tests
npm run test:watch         # Run tests in watch mode
```

Test coverage includes:
- Process state transitions
- Scheduling algorithm correctness
- Memory allocation strategies
- File system operations
- Error conditions

## Configuration

Default configuration can be overridden:

```javascript
const config = {
  memorySize: 2048,      // 2MB memory
  pageSize: 128,         // 128KB pages
  diskSize: 4096,        // 4MB disk
  blockSize: 128,        // 128KB blocks
  timeQuantum: 8         // 8ms time quantum
};

const os = new OSSimulator(config);
```