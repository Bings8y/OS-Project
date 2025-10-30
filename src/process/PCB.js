/**
 * Process Control Block (PCB) - maintains process information
 */
class PCB {
  constructor() {
    this.processes = new Map();
    this.nextPID = 1;
  }

  /**
   * Create a new process and add to PCB
   */
  createProcess(name, burstTime, priority = 0) {
    const Process = require('./Process');
    const pid = this.nextPID++;
    const process = new Process(pid, name, burstTime, priority);
    
    this.processes.set(pid, process);
    return process;
  }

  /**
   * Get process by PID
   */
  getProcess(pid) {
    return this.processes.get(pid);
  }

  /**
   * Get process by name
   */
  getProcessByName(name) {
    for (const process of this.processes.values()) {
      if (process.name === name) {
        return process;
      }
    }
    return null;
  }

  /**
   * Remove process from PCB
   */
  removeProcess(pid) {
    return this.processes.delete(pid);
  }

  /**
   * Get all processes
   */
  getAllProcesses() {
    return Array.from(this.processes.values());
  }

  /**
   * Get processes by state
   */
  getProcessesByState(state) {
    return this.getAllProcesses().filter(p => p.state === state);
  }

  /**
   * Update process statistics
   */
  updateStatistics() {
    const currentTime = Date.now();
    
    for (const process of this.processes.values()) {
      if (process.state === 'TERMINATED' && process.completionTime) {
        process.turnaroundTime = process.completionTime - process.createdAt;
        process.waitingTime = process.turnaroundTime - process.burstTime;
      }
    }
  }

  /**
   * Get system statistics
   */
  getStatistics() {
    const processes = this.getAllProcesses();
    const completed = processes.filter(p => p.state === 'TERMINATED');
    
    if (completed.length === 0) {
      return { avgWaitingTime: 0, avgTurnaroundTime: 0, throughput: 0 };
    }

    const totalWaiting = completed.reduce((sum, p) => sum + p.waitingTime, 0);
    const totalTurnaround = completed.reduce((sum, p) => sum + p.turnaroundTime, 0);
    
    return {
      avgWaitingTime: totalWaiting / completed.length,
      avgTurnaroundTime: totalTurnaround / completed.length,
      throughput: completed.length,
      totalProcesses: processes.length
    };
  }

  /**
   * Display PCB status
   */
  displayStatus() {
    const processes = this.getAllProcesses();
    const stats = this.getStatistics();
    
    console.log('\n=== Process Control Block Status ===');
    console.log(`Total Processes: ${processes.length}`);
    console.log(`Running: ${this.getProcessesByState('RUNNING').length}`);
    console.log(`Ready: ${this.getProcessesByState('READY').length}`);
    console.log(`Waiting: ${this.getProcessesByState('WAITING').length}`);
    console.log(`Terminated: ${this.getProcessesByState('TERMINATED').length}`);
    console.log(`Average Waiting Time: ${stats.avgWaitingTime.toFixed(2)}ms`);
    console.log(`Average Turnaround Time: ${stats.avgTurnaroundTime.toFixed(2)}ms`);
    
    return {
      processes: processes.map(p => p.getInfo()),
      statistics: stats
    };
  }
}

module.exports = PCB;