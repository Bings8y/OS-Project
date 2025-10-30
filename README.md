# Advanced OS Virtualization Simulator (AOVS)

A comprehensive operating system virtualization simulator that demonstrates key concepts of hypervisors, virtual machines, and resource management.

## Features

### Process Management
- **Process Scheduling**: FCFS, SJF, Round Robin, Priority scheduling
- **Process State Transitions**: New → Ready → Running → Waiting → Terminated
- **Process Control Block (PCB)**: Complete process tracking and management

### Memory Management
- **Paging System**: Virtual memory with page tables
- **Page Replacement**: FIFO, LRU, Optimal algorithms
- **Dynamic Allocation**: First Fit, Best Fit, Worst Fit strategies

### File System
- **Virtual File System**: Complete VFS implementation
- **Allocation Methods**: Indexed and Linked allocation
- **File Operations**: Create, read, write, delete, directory management

### Shell Interface
- **Interactive Shell**: Built-in command-line interface
- **Commands**: `create`, `run`, `kill`, `mem`, `files`, `exit`, and more
- **Process Control**: Real-time process and system monitoring

## Architecture

```
AOVS/
├── src/
│   ├── process/             # Process management and PCB
│   ├── scheduler/           # CPU scheduling algorithms (FCFS, SJF, RR, Priority)
│   ├── memory/              # Memory management and paging
│   ├── filesystem/          # Virtual file system
│   ├── shell/               # Interactive shell interface
│   ├── core/                # Core OS simulation components
│   └── utils/               # Utility functions
├── examples/                # Usage examples and demos
├── tests/                   # Comprehensive test suites
└── docs/                    # Documentation
```

## Quick Start

```bash
# Install dependencies
npm install

# Run the simulator
npm start

# Run tests
npm test
```

## Usage

```bash
# Start the OS simulator
npm start

# Use shell commands
> create process1 10 5    # Create process with burst time 10, priority 5
> run fcfs               # Run FCFS scheduling
> mem status             # Check memory status
> files list             # List files in VFS
> kill process1          # Terminate process
> exit                   # Exit simulator
```