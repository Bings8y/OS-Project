const MemoryManager = require('../src/memory/MemoryManager');

describe('Memory Management Tests', () => {
  let memoryManager;

  beforeEach(() => {
    memoryManager = new MemoryManager(1024, 64); // 1024KB total, 64KB pages
  });

  describe('Page Management', () => {
    test('should allocate pages correctly', () => {
      const pages = memoryManager.allocatePages(1, 3);
      
      expect(pages).toHaveLength(3);
      expect(memoryManager.freePages.size).toBe(16 - 3); // 16 total pages - 3 allocated
      expect(memoryManager.allocatedPages.get(1)).toEqual(pages);
    });

    test('should fail allocation when not enough pages', () => {
      expect(() => {
        memoryManager.allocatePages(1, 20); // More than available
      }).toThrow('Not enough free pages');
    });

    test('should deallocate pages correctly', () => {
      const pages = memoryManager.allocatePages(1, 3);
      const initialFreePages = memoryManager.freePages.size;
      
      memoryManager.deallocatePages(1);
      
      expect(memoryManager.freePages.size).toBe(initialFreePages + 3);
      expect(memoryManager.allocatedPages.has(1)).toBe(false);
    });

    test('should update page table correctly', () => {
      memoryManager.allocatePages(1, 2);
      
      expect(memoryManager.pageTable.has('1:0')).toBe(true);
      expect(memoryManager.pageTable.has('1:1')).toBe(true);
    });
  });

  describe('Dynamic Memory Allocation', () => {
    test('should allocate memory using First Fit', () => {
      memoryManager.allocationStrategy = 'FIRST_FIT';
      const allocation = memoryManager.allocateMemory(100);
      
      expect(allocation.start).toBe(0);
      expect(allocation.size).toBe(100);
    });

    test('should allocate memory using Best Fit', () => {
      memoryManager.allocationStrategy = 'BEST_FIT';
      
      // Create fragmented memory
      const alloc1 = memoryManager.allocateMemory(200);
      const alloc2 = memoryManager.allocateMemory(100);
      const alloc3 = memoryManager.allocateMemory(300);
      
      // Free middle block
      memoryManager.freeMemory(alloc2.start);
      
      // Allocate 50KB - should use the 100KB freed block (best fit)
      const alloc4 = memoryManager.allocateMemory(50);
      expect(alloc4.start).toBe(alloc2.start);
    });

    test('should allocate memory using Worst Fit', () => {
      memoryManager.allocationStrategy = 'WORST_FIT';
      
      // Create fragmented memory
      const alloc1 = memoryManager.allocateMemory(100);
      const alloc2 = memoryManager.allocateMemory(200);
      
      // Free first block
      memoryManager.freeMemory(alloc1.start);
      
      // The largest free block should be at the end (after allocated blocks)
      const alloc3 = memoryManager.allocateMemory(50);
      expect(alloc3.start).toBeGreaterThanOrEqual(300); // Should be in the large free block at end
    });

    test('should free memory correctly', () => {
      const allocation = memoryManager.allocateMemory(100);
      const freed = memoryManager.freeMemory(allocation.start);
      
      expect(freed).toBe(true);
      
      // Should be able to allocate the same size again
      const newAllocation = memoryManager.allocateMemory(100);
      expect(newAllocation.start).toBe(allocation.start);
    });

    test('should merge adjacent free blocks', () => {
      const alloc1 = memoryManager.allocateMemory(100);
      const alloc2 = memoryManager.allocateMemory(100);
      const alloc3 = memoryManager.allocateMemory(100);
      
      // Free first and third blocks
      memoryManager.freeMemory(alloc1.start);
      memoryManager.freeMemory(alloc3.start);
      
      // Free middle block - should merge all three
      memoryManager.freeMemory(alloc2.start);
      
      // Should be able to allocate 300KB in one block
      const largeAlloc = memoryManager.allocateMemory(300);
      expect(largeAlloc.start).toBe(0);
    });

    test('should fail allocation when not enough space', () => {
      expect(() => {
        memoryManager.allocateMemory(2000); // More than total memory
      }).toThrow('Cannot allocate');
    });
  });

  describe('Page Replacement', () => {
    test('should track page access for LRU', () => {
      memoryManager.accessPage(1);
      memoryManager.accessPage(2);
      memoryManager.accessPage(1); // Access page 1 again
      
      expect(memoryManager.accessHistory).toContain(1);
      expect(memoryManager.accessHistory).toContain(2);
      expect(memoryManager.accessHistory.indexOf(1)).toBeGreaterThan(
        memoryManager.accessHistory.indexOf(2)
      ); // Page 1 should be more recent
    });

    test('should replace page using LRU', () => {
      memoryManager.allocatePages(1, 2);
      memoryManager.accessPage(0);
      memoryManager.accessPage(1);
      memoryManager.accessPage(0); // Make page 0 more recent
      
      const replacedPage = memoryManager.replacePageLRU();
      expect(replacedPage).toBe(1); // Page 1 should be LRU
    });
  });

  describe('Memory Status', () => {
    test('should report correct memory status', () => {
      memoryManager.allocatePages(1, 4);
      const status = memoryManager.getStatus();
      
      expect(status.totalMemory).toBe(1024);
      expect(status.totalPages).toBe(16);
      expect(status.usedPages).toBe(4);
      expect(status.freePages).toBe(12);
      expect(parseFloat(status.memoryUtilization)).toBe(25.0);
    });
  });
});

module.exports = {};