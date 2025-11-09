const { ethers } = require('ethers');
const fs = require('fs');
const path = require('path');
const logger = require('../config/logger');

/**
 * Blockchain Service for interacting with smart contracts
 */
class BlockchainService {
  constructor() {
    this.provider = null;
    this.contracts = {};
    this.initialized = false;
  }

  /**
   * Initialize blockchain connection and contracts
   */
  async initialize() {
    try {
      // Connect to blockchain network
      const rpcUrl = process.env.RPC_URL || 'http://localhost:8545';
      this.provider = new ethers.JsonRpcProvider(rpcUrl);

      logger.info(`Connected to blockchain at ${rpcUrl}`);

      // Load contract addresses
      const deploymentPath = path.join(__dirname, '../../frontend/src/config/contracts.json');
      let contractAddresses;

      if (fs.existsSync(deploymentPath)) {
        contractAddresses = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
      } else {
        contractAddresses = {
          REGISTRY_CONTRACT_ADDRESS: process.env.REGISTRY_CONTRACT_ADDRESS,
          TRACEABILITY_CONTRACT_ADDRESS: process.env.TRACEABILITY_CONTRACT_ADDRESS,
          QUALITY_CONTRACT_ADDRESS: process.env.QUALITY_CONTRACT_ADDRESS
        };
      }

      // Load contract ABIs
      const registryABI = this.loadABI('SupplyChainRegistry');
      const traceabilityABI = this.loadABI('ProductTraceability');
      const qualityABI = this.loadABI('QualityVerification');

      // Initialize contract instances
      this.contracts.registry = new ethers.Contract(
        contractAddresses.REGISTRY_CONTRACT_ADDRESS,
        registryABI,
        this.provider
      );

      this.contracts.traceability = new ethers.Contract(
        contractAddresses.TRACEABILITY_CONTRACT_ADDRESS,
        traceabilityABI,
        this.provider
      );

      this.contracts.quality = new ethers.Contract(
        contractAddresses.QUALITY_CONTRACT_ADDRESS,
        qualityABI,
        this.provider
      );

      this.initialized = true;
      logger.info('Blockchain service initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize blockchain service:', error);
      throw error;
    }
  }

  /**
   * Load contract ABI from artifacts
   */
  loadABI(contractName) {
    const artifactPath = path.join(
      __dirname,
      '../../artifacts/contracts',
      `${contractName}.sol`,
      `${contractName}.json`
    );

    if (fs.existsSync(artifactPath)) {
      const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
      return artifact.abi;
    }

    throw new Error(`ABI not found for contract: ${contractName}`);
  }

  /**
   * Get signer for transactions
   */
  getSigner(privateKey) {
    return new ethers.Wallet(privateKey, this.provider);
  }

  /**
   * Register a stakeholder on blockchain
   */
  async registerStakeholder(stakeholderData, privateKey) {
    try {
      const signer = this.getSigner(privateKey);
      const contract = this.contracts.registry.connect(signer);

      const tx = await contract.registerStakeholder(
        stakeholderData.name,
        stakeholderData.role,
        stakeholderData.location,
        stakeholderData.contactDetails
      );

      const receipt = await tx.wait();
      logger.info(`Stakeholder registered. Tx: ${receipt.hash}`);

      return { success: true, txHash: receipt.hash, receipt };
    } catch (error) {
      logger.error('Error registering stakeholder:', error);
      throw error;
    }
  }

  /**
   * Create paddy batch on blockchain
   */
  async createPaddyBatch(batchData, privateKey) {
    try {
      const signer = this.getSigner(privateKey);
      const contract = this.contracts.traceability.connect(signer);

      const tx = await contract.createPaddyBatch(
        batchData.batchId,
        batchData.variety,
        batchData.quantity,
        batchData.location,
        Math.floor(new Date(batchData.harvestDate).getTime() / 1000),
        batchData.qualityGrade,
        batchData.ipfsHash
      );

      const receipt = await tx.wait();
      logger.info(`Paddy batch created. Tx: ${receipt.hash}`);

      return { success: true, txHash: receipt.hash, receipt };
    } catch (error) {
      logger.error('Error creating paddy batch:', error);
      throw error;
    }
  }

  /**
   * Transfer batch custody
   */
  async transferBatchCustody(batchId, toAddress, location, remarks, privateKey, isRice = false) {
    try {
      const signer = this.getSigner(privateKey);
      const contract = this.contracts.traceability.connect(signer);

      const tx = isRice
        ? await contract.transferRiceCustody(batchId, toAddress, location, remarks)
        : await contract.transferPaddyCustody(batchId, toAddress, location, remarks);

      const receipt = await tx.wait();
      logger.info(`Custody transferred. Tx: ${receipt.hash}`);

      return { success: true, txHash: receipt.hash, receipt };
    } catch (error) {
      logger.error('Error transferring custody:', error);
      throw error;
    }
  }

  /**
   * Convert paddy to rice
   */
  async convertPaddyToRice(conversionData, privateKey) {
    try {
      const signer = this.getSigner(privateKey);
      const contract = this.contracts.traceability.connect(signer);

      const tx = await contract.convertPaddyToRice(
        conversionData.paddyBatchId,
        conversionData.riceBatchId,
        conversionData.riceType,
        conversionData.quantity,
        conversionData.qualityGrade,
        conversionData.ipfsHash
      );

      const receipt = await tx.wait();
      logger.info(`Paddy converted to rice. Tx: ${receipt.hash}`);

      return { success: true, txHash: receipt.hash, receipt };
    } catch (error) {
      logger.error('Error converting paddy to rice:', error);
      throw error;
    }
  }

  /**
   * Add quality inspection
   */
  async addQualityInspection(inspectionData, privateKey) {
    try {
      const signer = this.getSigner(privateKey);
      const contract = this.contracts.quality.connect(signer);

      const tx = await contract.addQualityInspection(
        inspectionData.inspectionId,
        inspectionData.batchId,
        inspectionData.grade,
        inspectionData.moistureContent,
        inspectionData.defectsPercentage,
        inspectionData.ipfsHash,
        inspectionData.remarks
      );

      const receipt = await tx.wait();
      logger.info(`Quality inspection added. Tx: ${receipt.hash}`);

      return { success: true, txHash: receipt.hash, receipt };
    } catch (error) {
      logger.error('Error adding quality inspection:', error);
      throw error;
    }
  }

  /**
   * Get batch details from blockchain
   */
  async getBatchDetails(batchId, isRice = false) {
    try {
      const contract = this.contracts.traceability;

      const batch = isRice
        ? await contract.getRiceBatch(batchId)
        : await contract.getPaddyBatch(batchId);

      return this.formatBatchData(batch, isRice);
    } catch (error) {
      logger.error('Error getting batch details:', error);
      throw error;
    }
  }

  /**
   * Get custody history from blockchain
   */
  async getBatchHistory(batchId, isRice = false) {
    try {
      const contract = this.contracts.traceability;

      const history = isRice
        ? await contract.getRiceCustodyHistory(batchId)
        : await contract.getPaddyCustodyHistory(batchId);

      return history.map(h => ({
        from: h.from,
        to: h.to,
        timestamp: new Date(Number(h.timestamp) * 1000),
        location: h.location,
        remarks: h.remarks
      }));
    } catch (error) {
      logger.error('Error getting batch history:', error);
      throw error;
    }
  }

  /**
   * Get stakeholder details
   */
  async getStakeholderDetails(address) {
    try {
      const stakeholder = await this.contracts.registry.getStakeholderDetails(address);
      return this.formatStakeholderData(stakeholder);
    } catch (error) {
      logger.error('Error getting stakeholder details:', error);
      throw error;
    }
  }

  /**
   * Format batch data from blockchain
   */
  formatBatchData(batch, isRice) {
    if (isRice) {
      return {
        batchId: batch.batchId,
        sourcePaddyBatchId: batch.sourcePaddyBatchId,
        millerAddress: batch.millerAddress,
        riceType: batch.riceType,
        quantity: Number(batch.quantity),
        millingDate: new Date(Number(batch.millingDate) * 1000),
        qualityGrade: ['A', 'B', 'C'][batch.qualityGrade],
        ipfsHash: batch.ipfsHash,
        status: ['Harvested', 'Collected', 'Milled', 'Distributed', 'Sold'][batch.status]
      };
    } else {
      return {
        batchId: batch.batchId,
        farmerAddress: batch.farmerAddress,
        variety: batch.variety,
        quantity: Number(batch.quantity),
        location: batch.location,
        harvestDate: new Date(Number(batch.harvestDate) * 1000),
        qualityGrade: ['A', 'B', 'C'][batch.qualityGrade],
        ipfsHash: batch.ipfsHash,
        status: ['Harvested', 'Collected', 'Milled', 'Distributed', 'Sold'][batch.status],
        convertedToRice: batch.convertedToRice,
        convertedRiceBatchId: batch.convertedRiceBatchId
      };
    }
  }

  /**
   * Format stakeholder data
   */
  formatStakeholderData(stakeholder) {
    return {
      address: stakeholder.stakeholderAddress,
      name: stakeholder.name,
      role: ['None', 'Farmer', 'Collector', 'Miller', 'Wholesaler', 'Retailer'][stakeholder.role],
      location: stakeholder.location,
      contactDetails: stakeholder.contactDetails,
      status: ['Pending', 'Approved', 'Revoked'][stakeholder.status],
      registrationDate: new Date(Number(stakeholder.registrationDate) * 1000)
    };
  }

  /**
   * Estimate gas for transaction
   */
  async estimateGas(contract, method, ...args) {
    try {
      const gasEstimate = await contract[method].estimateGas(...args);
      return gasEstimate;
    } catch (error) {
      logger.error('Error estimating gas:', error);
      throw error;
    }
  }
}

// Create singleton instance
const blockchainService = new BlockchainService();

module.exports = blockchainService;
