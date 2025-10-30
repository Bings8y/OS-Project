/**
 * Process class representing a process in the OS
 */
class Process {
  constructor(pid, name, burstTime, priority = 0, arrivalTime = 0) {
    this.pid = pid;
    this.name = name;
    this.burstTime = burstTime;
    this.remainingTime = burstTime;
    this.priority = priority;
    this.arrivalTime = arrivalTime;
    this.state = 'NEW';
    this.waitingTime = 0;
    this.turnaroundTime = 0;
    this.startTime = null;
    this.completionTime = null;
    this.memoryPages = [];
    this.createdAt = Date.now();
  }

  /**
   * Transition process to a new state
   */
  setState(newState) {
    const validTransitions = {
      'NEW': ['READY'],
      'READY': ['RUNNING', 'TERMINATED'],
      'RUNNING': ['READY', 'WAITING', 'TERMINATED'],
      'WAITING': ['READY', 'TERMINATED'],
      'TERMINATED': []
    };

    if (validTransitions[this.state].includes(newState)) {
      this.state = newState;
      return true;
    }
    return false;
  }

  /**
   * Execute process for given time quantum
   */
  execute(timeQuantum) {
    if (this.state !== 'RUNNING') {
      return 0;
    }

    const executionTime = Math.min(timeQuantum, this.remainingTime);
    this.remainingTime -= executionTime;

    if (this.remainingTime === 0) {
      this.setState('TERMINATED');
      this.completionTime = Date.now();
    }

    return executionTime;
  }

  /**
   * Check if process is completed
   */
  isCompleted() {
    return this.remainingTime === 0;
  }

  /**
   * Get process information
   */
  getInfo() {
    return {
      pid: this.pid,
      name: this.name,
      state: this.state,
      burstTime: this.burstTime,
      remainingTime: this.remainingTime,
      priority: this.priority,
      waitingTime: this.waitingTime,
      turnaroundTime: this.turnaroundTime,
      memoryPages: this.memoryPages.length
    };
  }
}

module.exports = Process;