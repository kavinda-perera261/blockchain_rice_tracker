const { create } = require('ipfs-http-client');
const logger = require('../config/logger');

/**
 * IPFS Service for file upload and retrieval
 */
class IPFSService {
  constructor() {
    // Initialize IPFS client
    this.client = create({
      host: process.env.IPFS_HOST || 'localhost',
      port: process.env.IPFS_PORT || 5001,
      protocol: process.env.IPFS_PROTOCOL || 'http'
    });

    // Alternative: Use Pinata or Infura IPFS gateway
    if (process.env.PINATA_API_KEY && process.env.PINATA_SECRET_KEY) {
      this.usePinata = true;
      this.pinataApiKey = process.env.PINATA_API_KEY;
      this.pinataSecretKey = process.env.PINATA_SECRET_KEY;
    }
  }

  /**
   * Upload file to IPFS
   * @param {Buffer} file - File buffer
   * @param {Object} metadata - File metadata
   * @returns {Promise<Object>} IPFS hash and metadata
   */
  async uploadDocument(file, metadata = {}) {
    try {
      logger.info('Uploading document to IPFS...');

      // Add file to IPFS
      const result = await this.client.add(file, {
        progress: (prog) => logger.info(`Upload progress: ${prog}`)
      });

      const ipfsHash = result.path;

      logger.info(`Document uploaded successfully. Hash: ${ipfsHash}`);

      // Generate metadata
      const docMetadata = this.generateMetadata({
        ipfsHash,
        fileName: metadata.fileName,
        fileType: metadata.fileType,
        uploadDate: new Date().toISOString(),
        stakeholder: metadata.stakeholder,
        batchId: metadata.batchId,
        description: metadata.description
      });

      // Upload metadata to IPFS
      const metadataResult = await this.client.add(JSON.stringify(docMetadata));
      const metadataHash = metadataResult.path;

      // Pin the important files
      await this.pinDocument(ipfsHash);
      await this.pinDocument(metadataHash);

      return {
        success: true,
        ipfsHash,
        metadataHash,
        url: `https://ipfs.io/ipfs/${ipfsHash}`,
        metadata: docMetadata
      };
    } catch (error) {
      logger.error('Error uploading to IPFS:', error);
      throw new Error(`IPFS upload failed: ${error.message}`);
    }
  }

  /**
   * Upload JSON data to IPFS
   * @param {Object} data - JSON data to upload
   * @returns {Promise<string>} IPFS hash
   */
  async uploadJSON(data) {
    try {
      const result = await this.client.add(JSON.stringify(data));
      await this.pinDocument(result.path);

      logger.info(`JSON uploaded to IPFS: ${result.path}`);
      return result.path;
    } catch (error) {
      logger.error('Error uploading JSON to IPFS:', error);
      throw new Error(`IPFS JSON upload failed: ${error.message}`);
    }
  }

  /**
   * Retrieve document from IPFS
   * @param {string} ipfsHash - IPFS hash
   * @returns {Promise<Buffer>} File buffer
   */
  async retrieveDocument(ipfsHash) {
    try {
      logger.info(`Retrieving document from IPFS: ${ipfsHash}`);

      const chunks = [];
      for await (const chunk of this.client.cat(ipfsHash)) {
        chunks.push(chunk);
      }

      const data = Buffer.concat(chunks);
      logger.info(`Document retrieved successfully: ${ipfsHash}`);

      return data;
    } catch (error) {
      logger.error('Error retrieving from IPFS:', error);
      throw new Error(`IPFS retrieval failed: ${error.message}`);
    }
  }

  /**
   * Pin a document on IPFS to prevent garbage collection
   * @param {string} ipfsHash - IPFS hash to pin
   * @returns {Promise<void>}
   */
  async pinDocument(ipfsHash) {
    try {
      await this.client.pin.add(ipfsHash);
      logger.info(`Document pinned: ${ipfsHash}`);
    } catch (error) {
      logger.warn(`Failed to pin document ${ipfsHash}:`, error.message);
      // Don't throw error as pinning is not critical
    }
  }

  /**
   * Unpin a document from IPFS
   * @param {string} ipfsHash - IPFS hash to unpin
   * @returns {Promise<void>}
   */
  async unpinDocument(ipfsHash) {
    try {
      await this.client.pin.rm(ipfsHash);
      logger.info(`Document unpinned: ${ipfsHash}`);
    } catch (error) {
      logger.warn(`Failed to unpin document ${ipfsHash}:`, error.message);
    }
  }

  /**
   * Generate metadata for uploaded file
   * @param {Object} fileData - File data
   * @returns {Object} Formatted metadata
   */
  generateMetadata(fileData) {
    return {
      ipfsHash: fileData.ipfsHash,
      fileName: fileData.fileName || 'unknown',
      fileType: fileData.fileType || 'application/octet-stream',
      uploadDate: fileData.uploadDate || new Date().toISOString(),
      stakeholder: fileData.stakeholder || 'unknown',
      batchId: fileData.batchId || null,
      description: fileData.description || '',
      version: '1.0',
      blockchain: {
        network: process.env.NETWORK || 'localhost',
        timestamp: Date.now()
      }
    };
  }

  /**
   * Get IPFS gateway URL for a hash
   * @param {string} ipfsHash - IPFS hash
   * @param {string} gateway - Gateway URL (optional)
   * @returns {string} Full gateway URL
   */
  getGatewayUrl(ipfsHash, gateway = 'https://ipfs.io') {
    return `${gateway}/ipfs/${ipfsHash}`;
  }

  /**
   * Upload multiple files to IPFS
   * @param {Array} files - Array of file buffers
   * @param {Object} metadata - Common metadata
   * @returns {Promise<Array>} Array of IPFS hashes
   */
  async uploadMultiple(files, metadata = {}) {
    try {
      const results = [];

      for (const file of files) {
        const result = await this.uploadDocument(file, {
          ...metadata,
          fileName: file.originalname || `file-${Date.now()}`
        });
        results.push(result);
      }

      return results;
    } catch (error) {
      logger.error('Error uploading multiple files:', error);
      throw new Error(`Multiple upload failed: ${error.message}`);
    }
  }

  /**
   * Check if IPFS is running and accessible
   * @returns {Promise<boolean>} True if IPFS is accessible
   */
  async checkConnection() {
    try {
      const version = await this.client.version();
      logger.info(`IPFS connection successful. Version: ${version.version}`);
      return true;
    } catch (error) {
      logger.error('IPFS connection failed:', error);
      return false;
    }
  }
}

// Create singleton instance
const ipfsService = new IPFSService();

module.exports = ipfsService;
