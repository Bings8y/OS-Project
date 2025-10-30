const OSSimulator = require('../src/core/OSSimulator');

/**
 * Compare different scheduling algorithms
 */
async function schedulingComparison() {
  console.log('=== Scheduling Algorithms Comparison ===\n');

  const os = new OSSimulator();
  os.start();

  // Create test processes with different characteristics
  const processConfigs = [
    { name: 'Short_Task', burstTime: 3, priority: 2 },
    { name: 'Medium_Task', burstTime: 8, priority: 1 },
    { name: 'Long_Task', burstTime: 15, priority: 3 },
    { name: 'High_Priority', burstTime: 6, priority: 0 },
    { name: 'Background', burstTime: 20, priority: 4 }
  ];

  const algorithms = ['FCFS', 'SJF', 'PRIORITY', 'RR'];
  const results = {};

  for (const algorithm of algorithms) {
    console.log(`\n--- Testing ${algorithm} Algorithm ---`);
    
    // Create fresh processes for each test
    processConfigs.forEach(config => {
      os.createProcessWithMemory(config.name, config.burstTime, config.priority, 32);
    });

    // Run scheduling
    os.scheduler.algorithm = algorithm;
    const stats = await os.scheduler.run();
    
    results[algorithm] = stats;
    
    console.log(`Results:`);
    console.log(`  Average Waiting Time: ${stats.avgWaitingTime.toFixed(2)}ms`);
    console.log(`  Average Turnaround Time: ${stats.avgTurnaroundTime.toFixed(2)}ms`);
    console.log(`  Throughput: ${stats.throughput} processes`);

    // Clear processes and free memory for next test
    const processes = os.pcb.getAllProcesses();
    processes.forEach(p => {
      if (p.memoryPages.length > 0) {
        os.memoryManager.deallocatePages(p.pid);
      }
      os.pcb.removeProcess(p.pid);
    });
  }

  // Summary comparison
  console.log('\n=== COMPARISON SUMMARY ===');
  console.log('Algorithm\t\tAvg WT\t\tAvg TAT\t\tThroughput');
  console.log('-'.repeat(60));
  
  for (const [algorithm, stats] of Object.entries(results)) {
    console.log(`${algorithm.padEnd(16)}\t${stats.avgWaitingTime.toFixed(2)}\t\t${stats.avgTurnaroundTime.toFixed(2)}\t\t${stats.throughput}`);
  }

  // Find best algorithm for each metric
  const bestWT = Object.entries(results).reduce((best, [alg, stats]) => 
    stats.avgWaitingTime < best.stats.avgWaitingTime ? { alg, stats } : best
  );
  
  const bestTAT = Object.entries(results).reduce((best, [alg, stats]) => 
    stats.avgTurnaroundTime < best.stats.avgTurnaroundTime ? { alg, stats } : best
  );

  console.log('\n=== BEST PERFORMERS ===');
  console.log(`Best Average Waiting Time: ${bestWT.alg} (${bestWT.stats.avgWaitingTime.toFixed(2)}ms)`);
  console.log(`Best Average Turnaround Time: ${bestTAT.alg} (${bestTAT.stats.avgTurnaroundTime.toFixed(2)}ms)`);

  os.stop();
}

if (require.main === module) {
  schedulingComparison();
}

module.exports = schedulingComparison;