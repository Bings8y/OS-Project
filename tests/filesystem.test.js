const VirtualFileSystem = require('../src/filesystem/VirtualFileSystem');

describe('Virtual File System Tests', () => {
  let vfs;

  beforeEach(() => {
    vfs = new VirtualFileSystem(1024, 64); // 1024KB disk, 64KB blocks
  });

  describe('File Operations', () => {
    test('should create file with indexed allocation', () => {
      vfs.setAllocationMethod('INDEXED');
      const file = vfs.createFile('test.txt', 128, 'Test content');
      
      expect(file.name).toBe('test.txt');
      expect(file.size).toBe(128);
      expect(file.content).toBe('Test content');
      expect(file.allocationMethod).toBe('INDEXED');
      expect(file.blocks.length).toBeGreaterThan(0);
    });

    test('should create file with linked allocation', () => {
      vfs.setAllocationMethod('LINKED');
      const file = vfs.createFile('test.txt', 128, 'Test content');
      
      expect(file.allocationMethod).toBe('LINKED');
      expect(vfs.fat.size).toBeGreaterThan(0); // FAT should have entries
    });

    test('should read file content', () => {
      vfs.createFile('test.txt', 64, 'Hello World');
      const fileContent = vfs.readFile('test.txt');
      
      expect(fileContent.name).toBe('test.txt');
      expect(fileContent.content).toBe('Hello World');
      expect(fileContent.size).toBe(64);
    });

    test('should write to existing file', () => {
      vfs.createFile('test.txt', 64, 'Original content');
      vfs.writeFile('test.txt', 'Updated content');
      
      const file = vfs.readFile('test.txt');
      expect(file.content).toBe('Updated content');
    });

    test('should delete file and free blocks', () => {
      vfs.createFile('test.txt', 128, 'Test content');
      const initialFreeBlocks = vfs.freeBlocks.size;
      
      vfs.deleteFile('test.txt');
      
      expect(vfs.files.has('test.txt')).toBe(false);
      expect(vfs.freeBlocks.size).toBeGreaterThan(initialFreeBlocks);
    });

    test('should fail to create duplicate file', () => {
      vfs.createFile('test.txt', 64, 'Content');
      
      expect(() => {
        vfs.createFile('test.txt', 64, 'Duplicate');
      }).toThrow("File 'test.txt' already exists");
    });

    test('should fail to read non-existent file', () => {
      expect(() => {
        vfs.readFile('nonexistent.txt');
      }).toThrow("File 'nonexistent.txt' not found");
    });
  });

  describe('Directory Operations', () => {
    test('should create directory', () => {
      const dir = vfs.createDirectory('/home');
      
      expect(dir.name).toBe('/home');
      expect(dir.parent).toBe('/');
      expect(vfs.directories.has('/home')).toBe(true);
    });

    test('should change directory', () => {
      vfs.createDirectory('/home');
      vfs.changeDirectory('/home');
      
      expect(vfs.currentDirectory).toBe('/home');
    });

    test('should change to parent directory', () => {
      vfs.createDirectory('/home');
      vfs.changeDirectory('/home');
      vfs.changeDirectory('..');
      
      expect(vfs.currentDirectory).toBe('/');
    });

    test('should list directory contents', () => {
      vfs.createDirectory('/test');
      vfs.changeDirectory('/test');
      vfs.createFile('file1.txt', 64, 'Content 1');
      vfs.createFile('file2.txt', 128, 'Content 2');
      vfs.createDirectory('subdir');
      
      const contents = vfs.listDirectory();
      
      expect(contents.files).toHaveLength(2);
      expect(contents.directories).toHaveLength(1);
      expect(contents.files.find(f => f.name === 'file1.txt')).toBeDefined();
      expect(contents.directories.find(d => d.name === 'subdir')).toBeDefined();
    });

    test('should fail to change to non-existent directory', () => {
      expect(() => {
        vfs.changeDirectory('/nonexistent');
      }).toThrow("Directory '/nonexistent' not found");
    });
  });

  describe('Allocation Methods', () => {
    test('should use indexed allocation correctly', () => {
      vfs.setAllocationMethod('INDEXED');
      vfs.createFile('test.txt', 192, 'Test content'); // Needs 3 data blocks + 1 index block
      
      const indexInfo = vfs.indexBlocks.get('test.txt');
      expect(indexInfo).toBeDefined();
      expect(indexInfo.dataBlocks).toHaveLength(3);
      expect(typeof indexInfo.indexBlock).toBe('number');
    });

    test('should use linked allocation correctly', () => {
      vfs.setAllocationMethod('LINKED');
      vfs.createFile('test.txt', 192, 'Test content'); // Needs 3 blocks
      
      const file = vfs.files.get('test.txt');
      expect(file.blocks).toHaveLength(3);
      
      // Check FAT entries
      expect(vfs.fat.get(file.blocks[0])).toBe(file.blocks[1]);
      expect(vfs.fat.get(file.blocks[1])).toBe(file.blocks[2]);
      expect(vfs.fat.get(file.blocks[2])).toBe(-1); // EOF
    });

    test('should handle file expansion', () => {
      // Create a file with minimal content
      vfs.createFile('test.txt', 10, 'Short');
      const file = vfs.files.get('test.txt');
      const originalSize = file.size;
      
      // Expand file with longer content
      const longerContent = 'This is a much longer content string that should expand the file size';
      vfs.writeFile('test.txt', longerContent);
      
      const updatedFile = vfs.files.get('test.txt');
      expect(updatedFile.size).toBeGreaterThan(originalSize);
      expect(updatedFile.content).toBe(longerContent);
    });

    test('should handle file shrinking', () => {
      vfs.createFile('test.txt', 200, 'Very long content that takes multiple blocks');
      const originalBlocks = vfs.files.get('test.txt').blocks.length;
      
      // Shrink file
      vfs.writeFile('test.txt', 'Short');
      const newBlocks = vfs.files.get('test.txt').blocks.length;
      
      expect(newBlocks).toBeLessThanOrEqual(originalBlocks);
    });
  });

  describe('Disk Space Management', () => {
    test('should fail when disk is full', () => {
      // Fill up the disk
      const blockSize = vfs.blockSize;
      const totalBlocks = vfs.totalBlocks;
      
      // Create files to fill most of the disk (account for indexed allocation using extra blocks)
      const maxFiles = vfs.allocationMethod === 'INDEXED' ? Math.floor(totalBlocks / 2) - 1 : totalBlocks - 2;
      
      for (let i = 0; i < maxFiles; i++) {
        try {
          vfs.createFile(`file${i}.txt`, blockSize, `Content ${i}`);
        } catch (error) {
          // Stop when we can't create more files
          break;
        }
      }
      
      // This should fail due to insufficient space
      expect(() => {
        vfs.createFile('toolarge.txt', blockSize * 5, 'Too large');
      }).toThrow('Not enough free space');
    });

    test('should report correct disk utilization', () => {
      const initialFreeBlocks = vfs.freeBlocks.size;
      vfs.createFile('test.txt', 128, 'Test'); // Should use 2 data blocks + 1 index block for INDEXED allocation
      
      const status = vfs.getStatus();
      const expectedBlocksUsed = vfs.allocationMethod === 'INDEXED' ? 3 : 2; // Index block + data blocks
      expect(status.freeBlocks).toBe(initialFreeBlocks - expectedBlocksUsed);
      expect(parseFloat(status.utilization)).toBeGreaterThan(0);
    });
  });

  describe('File System Status', () => {
    test('should report correct status', () => {
      vfs.createFile('file1.txt', 64, 'Content 1');
      vfs.createFile('file2.txt', 128, 'Content 2');
      vfs.createDirectory('/test');
      
      const status = vfs.getStatus();
      
      expect(status.diskSize).toBe(1024);
      expect(status.blockSize).toBe(64);
      expect(status.totalFiles).toBe(2);
      expect(status.totalDirectories).toBe(2); // root + test
      expect(status.currentDirectory).toBe('/');
    });
  });
});

module.exports = {};