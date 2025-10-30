/**
 * Memory Manager - handles paging and dynamic memory allocation
 */
class MemoryManager {
  constructor(totalMemory = 1024, pageSize = 64) {
    this.totalMemory = totalMemory; // Total memory in KB
    this.pageSize = pageSize; // Page size in KB
    this.totalPages = Math.floor(totalMemory / pageSize);
    this.freePages = new Set();
    this.allocatedPages = new Map(); // pid -> pages
    this.pageTable = new Map(); // virtual page -> physical page
    this.accessHistory = []; // For LRU
    this.allocationStrategy = 'FIRST_FIT';
    
    // Initialize free pages
    for (let i = 0; i < this.totalPages; i++) {
      this.freePages.add(i);
    }
    
    // Memory blocks for dynamic allocation
    this.memoryBlocks = [{
      start: 0,
      size: totalMemory,
      free: true,
      process: null
    }];
  }

  /**
   * Allocate pages for a process
   */
  allocatePages(pid, numPages) {
    if (this.freePages.size < numPages) {
      throw new Error(`Not enough free pages. Requested: ${numPages}, Available: ${this.freePages.size}`);
    }

    const allocatedPages = [];
    const freePageArray = Array.from(this.freePages);
    
    for (let i = 0; i < numPages; i++) {
      const pageNum = freePageArray[i];
      allocatedPages.push(pageNum);
      this.freePages.delete(pageNum);
    }

    this.allocatedPages.set(pid, allocatedPages);
    
    // Update page table
    for (let i = 0; i < allocatedPages.length; i++) {
      this.pageTable.set(`${pid}:${i}`, allocatedPages[i]);
    }

    return allocatedPages;
  }

  /**
   * Deallocate pages for a process
   */
  deallocatePages(pid) {
    const pages = this.allocatedPages.get(pid);
    if (!pages) return false;

    pages.forEach(page => {
      this.freePages.add(page);
      // Remove from page table
      for (let [key, value] of this.pageTable.entries()) {
        if (value === page && key.startsWith(`${pid}:`)) {
          this.pageTable.delete(key);
        }
      }
    });

    this.allocatedPages.delete(pid);
    return true;
  }

  /**
   * Page replacement algorithms
   */
  replacePageFIFO() {
    // Simple FIFO - replace oldest allocated page
    let oldestTime = Infinity;
    let oldestPage = null;
    
    for (let [pid, pages] of this.allocatedPages.entries()) {
      if (pages.length > 0 && pages[0] < oldestTime) {
        oldestTime = pages[0];
        oldestPage = { pid, page: pages[0] };
      }
    }
    
    if (oldestPage) {
      this.deallocatePages(oldestPage.pid);
      return oldestPage.page;
    }
    return null;
  }

  replacePageLRU() {
    // Least Recently Used
    if (this.accessHistory.length === 0) return null;
    
    const lruPage = this.accessHistory.shift();
    this.freePages.add(lruPage);
    return lruPage;
  }

  replacePageOptimal(futureAccesses) {
    // Optimal page replacement (requires future knowledge)
    let farthestPage = null;
    let farthestDistance = -1;
    
    for (let page of this.allocatedPages.values()) {
      for (let p of page) {
        const nextAccess = futureAccesses.indexOf(p);
        const distance = nextAccess === -1 ? Infinity : nextAccess;
        
        if (distance > farthestDistance) {
          farthestDistance = distance;
          farthestPage = p;
        }
      }
    }
    
    if (farthestPage !== null) {
      this.freePages.add(farthestPage);
      return farthestPage;
    }
    return null;
  }

  /**
   * Dynamic memory allocation strategies
   */
  allocateMemory(size, strategy = null) {
    const allocStrategy = strategy || this.allocationStrategy;
    let selectedBlock = null;

    switch (allocStrategy) {
      case 'FIRST_FIT':
        selectedBlock = this.memoryBlocks.find(block => block.free && block.size >= size);
        break;
        
      case 'BEST_FIT':
        const freeBlocks = this.memoryBlocks.filter(block => block.free && block.size >= size);
        selectedBlock = freeBlocks.reduce((best, current) => 
          !best || current.size < best.size ? current : best, null);
        break;
        
      case 'WORST_FIT':
        const freeBlocskWorst = this.memoryBlocks.filter(block => block.free && block.size >= size);
        selectedBlock = freeBlocskWorst.reduce((worst, current) => 
          !worst || current.size > worst.size ? current : worst, null);
        break;
    }

    if (!selectedBlock) {
      throw new Error(`Cannot allocate ${size}KB using ${allocStrategy} strategy`);
    }

    // Split block if necessary
    if (selectedBlock.size > size) {
      const newBlock = {
        start: selectedBlock.start + size,
        size: selectedBlock.size - size,
        free: true,
        process: null
      };
      
      const index = this.memoryBlocks.indexOf(selectedBlock);
      this.memoryBlocks.splice(index + 1, 0, newBlock);
    }

    selectedBlock.size = size;
    selectedBlock.free = false;
    
    return {
      start: selectedBlock.start,
      size: size,
      block: selectedBlock
    };
  }

  /**
   * Free allocated memory
   */
  freeMemory(startAddress) {
    const block = this.memoryBlocks.find(b => b.start === startAddress && !b.free);
    if (!block) return false;

    block.free = true;
    block.process = null;

    // Merge adjacent free blocks
    this.mergeAdjacentBlocks();
    return true;
  }

  /**
   * Merge adjacent free blocks
   */
  mergeAdjacentBlocks() {
    for (let i = 0; i < this.memoryBlocks.length - 1; i++) {
      const current = this.memoryBlocks[i];
      const next = this.memoryBlocks[i + 1];
      
      if (current.free && next.free && current.start + current.size === next.start) {
        current.size += next.size;
        this.memoryBlocks.splice(i + 1, 1);
        i--; // Check the same position again
      }
    }
  }

  /**
   * Access a page (for LRU tracking)
   */
  accessPage(page) {
    // Remove from history if exists
    const index = this.accessHistory.indexOf(page);
    if (index > -1) {
      this.accessHistory.splice(index, 1);
    }
    
    // Add to end (most recently used)
    this.accessHistory.push(page);
    
    // Keep history size manageable
    if (this.accessHistory.length > 100) {
      this.accessHistory.shift();
    }
  }

  /**
   * Get memory status
   */
  getStatus() {
    const usedPages = this.totalPages - this.freePages.size;
    const memoryUtilization = (usedPages / this.totalPages) * 100;
    
    const totalFreeMemory = this.memoryBlocks
      .filter(block => block.free)
      .reduce((sum, block) => sum + block.size, 0);
    
    return {
      totalMemory: this.totalMemory,
      totalPages: this.totalPages,
      usedPages: usedPages,
      freePages: this.freePages.size,
      memoryUtilization: memoryUtilization.toFixed(2),
      allocationStrategy: this.allocationStrategy,
      totalFreeMemory: totalFreeMemory,
      memoryBlocks: this.memoryBlocks.length,
      pageTable: this.pageTable.size
    };
  }

  /**
   * Display memory status
   */
  displayStatus() {
    const status = this.getStatus();
    console.log('\n=== Memory Manager Status ===');
    console.log(`Total Memory: ${status.totalMemory}KB`);
    console.log(`Total Pages: ${status.totalPages}`);
    console.log(`Used Pages: ${status.usedPages}`);
    console.log(`Free Pages: ${status.freePages}`);
    console.log(`Memory Utilization: ${status.memoryUtilization}%`);
    console.log(`Allocation Strategy: ${status.allocationStrategy}`);
    console.log(`Free Memory: ${status.totalFreeMemory}KB`);
    
    return status;
  }
}

module.exports = MemoryManager;