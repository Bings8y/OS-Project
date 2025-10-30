/**
 * Base Scheduler class - implements common scheduling functionality
 */
class Scheduler {
  constructor(pcb, algorithm = 'FCFS') {
    this.pcb = pcb;
    this.algorithm = algorithm;
    this.readyQueue = [];
    this.currentProcess = null;
    this.timeQuantum = 4; // For Round Robin
    this.currentTime = 0;
    this.isRunning = false;
  }

  /**
   * Add process to ready queue
   */
  addToReadyQueue(process) {
    process.setState('READY');
    this.readyQueue.push(process);
    this.sortReadyQueue();
  }

  /**
   * Sort ready queue based on algorithm
   */
  sortReadyQueue() {
    switch (this.algorithm) {
      case 'FCFS':
        // First Come First Serve - no sorting needed (FIFO)
        break;
      case 'SJF':
        // Shortest Job First
        this.readyQueue.sort((a, b) => a.remainingTime - b.remainingTime);
        break;
      case 'PRIORITY':
        // Priority scheduling (lower number = higher priority)
        this.readyQueue.sort((a, b) => a.priority - b.priority);
        break;
      case 'RR':
        // Round Robin - FIFO order
        break;
    }
  }

  /**
   * Get next process from ready queue
   */
  getNextProcess() {
    return this.readyQueue.shift();
  }

  /**
   * Execute current process
   */
  executeProcess() {
    if (!this.currentProcess) {
      this.currentProcess = this.getNextProcess();
      if (this.currentProcess) {
        this.currentProcess.setState('RUNNING');
        if (this.currentProcess.startTime === null) {
          this.currentProcess.startTime = this.currentTime;
        }
      }
    }

    if (this.currentProcess) {
      const quantum = this.algorithm === 'RR' ? this.timeQuantum : this.currentProcess.remainingTime;
      const executedTime = this.currentProcess.execute(quantum);
      this.currentTime += executedTime;

      if (this.currentProcess.isCompleted()) {
        this.currentProcess.completionTime = this.currentTime;
        this.currentProcess = null;
      } else if (this.algorithm === 'RR' && executedTime === this.timeQuantum) {
        // Time quantum expired, move to ready queue
        this.currentProcess.setState('READY');
        this.addToReadyQueue(this.currentProcess);
        this.currentProcess = null;
      }

      return executedTime;
    }

    return 0;
  }

  /**
   * Run scheduling algorithm
   */
  async run() {
    console.log(`\nStarting ${this.algorithm} scheduling...`);
    this.isRunning = true;
    
    const processes = this.pcb.getProcessesByState('NEW');
    processes.forEach(p => this.addToReadyQueue(p));

    while (this.isRunning && (this.readyQueue.length > 0 || this.currentProcess)) {
      const executedTime = this.executeProcess();
      
      if (executedTime === 0) {
        break; // No more processes to execute
      }

      // Simulate execution delay
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Display current state
      this.displayCurrentState();
    }

    this.pcb.updateStatistics();
    console.log('\nScheduling completed!');
    return this.pcb.getStatistics();
  }

  /**
   * Display current scheduling state
   */
  displayCurrentState() {
    console.log(`\nTime: ${this.currentTime}`);
    console.log(`Current Process: ${this.currentProcess ? this.currentProcess.name : 'None'}`);
    console.log(`Ready Queue: [${this.readyQueue.map(p => p.name).join(', ')}]`);
  }

  /**
   * Stop scheduling
   */
  stop() {
    this.isRunning = false;
  }

  /**
   * Set time quantum for Round Robin
   */
  setTimeQuantum(quantum) {
    this.timeQuantum = quantum;
  }

  /**
   * Get scheduler status
   */
  getStatus() {
    return {
      algorithm: this.algorithm,
      currentTime: this.currentTime,
      currentProcess: this.currentProcess ? this.currentProcess.getInfo() : null,
      readyQueue: this.readyQueue.map(p => p.getInfo()),
      timeQuantum: this.timeQuantum,
      isRunning: this.isRunning
    };
  }
}

module.exports = Scheduler;