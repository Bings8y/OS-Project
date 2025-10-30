/**
 * Virtual File System with indexed and linked allocation
 */
class VirtualFileSystem {
  constructor(diskSize = 1024, blockSize = 64) {
    this.diskSize = diskSize; // Total disk size in KB
    this.blockSize = blockSize; // Block size in KB
    this.totalBlocks = Math.floor(diskSize / blockSize);
    this.freeBlocks = new Set();
    this.files = new Map(); // filename -> file metadata
    this.directories = new Map(); // dirname -> directory metadata
    this.allocationMethod = 'INDEXED'; // INDEXED or LINKED
    this.fat = new Map(); // File Allocation Table for linked allocation
    this.indexBlocks = new Map(); // filename -> index block for indexed allocation
    
    // Initialize free blocks
    for (let i = 0; i < this.totalBlocks; i++) {
      this.freeBlocks.add(i);
    }
    
    // Create root directory
    this.directories.set('/', {
      name: '/',
      parent: null,
      children: new Set(),
      created: Date.now(),
      modified: Date.now()
    });
    
    this.currentDirectory = '/';
  }

  /**
   * Create a new file
   */
  createFile(filename, size, content = '') {
    if (this.files.has(filename)) {
      throw new Error(`File '${filename}' already exists`);
    }

    const blocksNeeded = Math.ceil(size / this.blockSize);
    if (this.freeBlocks.size < blocksNeeded) {
      throw new Error(`Not enough free space. Needed: ${blocksNeeded} blocks, Available: ${this.freeBlocks.size}`);
    }

    let allocatedBlocks = [];
    
    if (this.allocationMethod === 'INDEXED') {
      allocatedBlocks = this.allocateIndexed(filename, blocksNeeded);
    } else {
      allocatedBlocks = this.allocateLinked(filename, blocksNeeded);
    }

    const file = {
      name: filename,
      size: size,
      blocks: allocatedBlocks,
      content: content,
      created: Date.now(),
      modified: Date.now(),
      directory: this.currentDirectory,
      allocationMethod: this.allocationMethod
    };

    this.files.set(filename, file);
    
    // Add to current directory
    const dir = this.directories.get(this.currentDirectory);
    if (dir) {
      dir.children.add(filename);
      dir.modified = Date.now();
    }

    return file;
  }

  /**
   * Indexed allocation - uses an index block to store block pointers
   */
  allocateIndexed(filename, blocksNeeded) {
    // Need one extra block for the index
    if (this.freeBlocks.size < blocksNeeded + 1) {
      throw new Error('Not enough space for indexed allocation');
    }

    const freeBlockArray = Array.from(this.freeBlocks);
    const indexBlock = freeBlockArray[0];
    const dataBlocks = freeBlockArray.slice(1, blocksNeeded + 1);

    // Remove allocated blocks from free list
    this.freeBlocks.delete(indexBlock);
    dataBlocks.forEach(block => this.freeBlocks.delete(block));

    // Store index block mapping
    this.indexBlocks.set(filename, {
      indexBlock: indexBlock,
      dataBlocks: dataBlocks
    });

    return [indexBlock, ...dataBlocks];
  }

  /**
   * Linked allocation - blocks are linked together
   */
  allocateLinked(filename, blocksNeeded) {
    const freeBlockArray = Array.from(this.freeBlocks);
    const allocatedBlocks = freeBlockArray.slice(0, blocksNeeded);

    // Remove allocated blocks from free list
    allocatedBlocks.forEach(block => this.freeBlocks.delete(block));

    // Create linked list in FAT
    for (let i = 0; i < allocatedBlocks.length - 1; i++) {
      this.fat.set(allocatedBlocks[i], allocatedBlocks[i + 1]);
    }
    // Last block points to EOF
    this.fat.set(allocatedBlocks[allocatedBlocks.length - 1], -1);

    return allocatedBlocks;
  }

  /**
   * Delete a file
   */
  deleteFile(filename) {
    const file = this.files.get(filename);
    if (!file) {
      throw new Error(`File '${filename}' not found`);
    }

    // Free allocated blocks
    if (file.allocationMethod === 'INDEXED') {
      const indexInfo = this.indexBlocks.get(filename);
      if (indexInfo) {
        this.freeBlocks.add(indexInfo.indexBlock);
        indexInfo.dataBlocks.forEach(block => this.freeBlocks.add(block));
        this.indexBlocks.delete(filename);
      }
    } else {
      // Linked allocation
      file.blocks.forEach(block => {
        this.freeBlocks.add(block);
        this.fat.delete(block);
      });
    }

    // Remove from directory
    const dir = this.directories.get(file.directory);
    if (dir) {
      dir.children.delete(filename);
      dir.modified = Date.now();
    }

    this.files.delete(filename);
    return true;
  }

  /**
   * Read file content
   */
  readFile(filename) {
    const file = this.files.get(filename);
    if (!file) {
      throw new Error(`File '${filename}' not found`);
    }

    // Simulate reading from blocks
    return {
      name: file.name,
      content: file.content,
      size: file.size,
      blocks: file.blocks,
      allocationMethod: file.allocationMethod
    };
  }

  /**
   * Write to file
   */
  writeFile(filename, content) {
    const file = this.files.get(filename);
    if (!file) {
      throw new Error(`File '${filename}' not found`);
    }

    const newSize = content.length;
    const blocksNeeded = Math.ceil(newSize / this.blockSize);
    const currentBlocks = file.blocks.length;

    if (blocksNeeded > currentBlocks) {
      // Need more blocks
      const additionalBlocks = blocksNeeded - currentBlocks;
      if (this.freeBlocks.size < additionalBlocks) {
        throw new Error('Not enough space to expand file');
      }

      // Allocate additional blocks
      const freeBlockArray = Array.from(this.freeBlocks);
      const newBlocks = freeBlockArray.slice(0, additionalBlocks);
      newBlocks.forEach(block => this.freeBlocks.delete(block));
      
      file.blocks.push(...newBlocks);
    } else if (blocksNeeded < currentBlocks) {
      // Free unused blocks
      const blocksToFree = file.blocks.slice(blocksNeeded);
      blocksToFree.forEach(block => this.freeBlocks.add(block));
      file.blocks = file.blocks.slice(0, blocksNeeded);
    }

    file.content = content;
    file.size = newSize;
    file.modified = Date.now();

    return file;
  }

  /**
   * Create directory
   */
  createDirectory(dirname) {
    if (this.directories.has(dirname)) {
      throw new Error(`Directory '${dirname}' already exists`);
    }

    const dir = {
      name: dirname,
      parent: this.currentDirectory,
      children: new Set(),
      created: Date.now(),
      modified: Date.now()
    };

    this.directories.set(dirname, dir);
    
    // Add to parent directory
    const parentDir = this.directories.get(this.currentDirectory);
    if (parentDir) {
      parentDir.children.add(dirname);
      parentDir.modified = Date.now();
    }

    return dir;
  }

  /**
   * Change directory
   */
  changeDirectory(dirname) {
    if (dirname === '..') {
      const currentDir = this.directories.get(this.currentDirectory);
      if (currentDir && currentDir.parent) {
        this.currentDirectory = currentDir.parent;
        return true;
      }
      return false;
    }

    if (this.directories.has(dirname)) {
      this.currentDirectory = dirname;
      return true;
    }

    throw new Error(`Directory '${dirname}' not found`);
  }

  /**
   * List directory contents
   */
  listDirectory(dirname = null) {
    const targetDir = dirname || this.currentDirectory;
    const dir = this.directories.get(targetDir);
    
    if (!dir) {
      throw new Error(`Directory '${targetDir}' not found`);
    }

    const contents = {
      directories: [],
      files: []
    };

    // Add subdirectories
    for (const child of dir.children) {
      if (this.directories.has(child)) {
        const childDir = this.directories.get(child);
        contents.directories.push({
          name: child,
          created: childDir.created,
          modified: childDir.modified
        });
      }
    }

    // Add files
    for (const child of dir.children) {
      if (this.files.has(child)) {
        const file = this.files.get(child);
        contents.files.push({
          name: child,
          size: file.size,
          blocks: file.blocks.length,
          created: file.created,
          modified: file.modified,
          allocationMethod: file.allocationMethod
        });
      }
    }

    return contents;
  }

  /**
   * Get file system status
   */
  getStatus() {
    const usedBlocks = this.totalBlocks - this.freeBlocks.size;
    const utilization = (usedBlocks / this.totalBlocks) * 100;
    
    return {
      diskSize: this.diskSize,
      blockSize: this.blockSize,
      totalBlocks: this.totalBlocks,
      usedBlocks: usedBlocks,
      freeBlocks: this.freeBlocks.size,
      utilization: utilization.toFixed(2),
      allocationMethod: this.allocationMethod,
      totalFiles: this.files.size,
      totalDirectories: this.directories.size,
      currentDirectory: this.currentDirectory
    };
  }

  /**
   * Display file system status
   */
  displayStatus() {
    const status = this.getStatus();
    console.log('\n=== Virtual File System Status ===');
    console.log(`Disk Size: ${status.diskSize}KB`);
    console.log(`Block Size: ${status.blockSize}KB`);
    console.log(`Total Blocks: ${status.totalBlocks}`);
    console.log(`Used Blocks: ${status.usedBlocks}`);
    console.log(`Free Blocks: ${status.freeBlocks}`);
    console.log(`Utilization: ${status.utilization}%`);
    console.log(`Allocation Method: ${status.allocationMethod}`);
    console.log(`Total Files: ${status.totalFiles}`);
    console.log(`Total Directories: ${status.totalDirectories}`);
    console.log(`Current Directory: ${status.currentDirectory}`);
    
    return status;
  }

  /**
   * Set allocation method
   */
  setAllocationMethod(method) {
    if (['INDEXED', 'LINKED'].includes(method)) {
      this.allocationMethod = method;
      return true;
    }
    return false;
  }
}

module.exports = VirtualFileSystem;