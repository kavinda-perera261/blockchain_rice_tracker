const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ProductTraceability", function () {
  let registry, traceability;
  let owner, farmer, collector, miller, wholesaler, retailer, unauthorized;

  const StakeholderRole = {
    None: 0,
    Farmer: 1,
    Collector: 2,
    Miller: 3,
    Wholesaler: 4,
    Retailer: 5
  };

  const BatchStatus = {
    Harvested: 0,
    Collected: 1,
    Milled: 2,
    Distributed: 3,
    Sold: 4
  };

  const QualityGrade = {
    A: 0,
    B: 1,
    C: 2
  };

  beforeEach(async function () {
    [owner, farmer, collector, miller, wholesaler, retailer, unauthorized] =
      await ethers.getSigners();

    // Deploy Registry
    const SupplyChainRegistry = await ethers.getContractFactory("SupplyChainRegistry");
    registry = await SupplyChainRegistry.deploy();
    await registry.waitForDeployment();

    // Deploy Traceability
    const ProductTraceability = await ethers.getContractFactory("ProductTraceability");
    traceability = await ProductTraceability.deploy(await registry.getAddress());
    await traceability.waitForDeployment();

    // Register and approve stakeholders
    await registry.connect(farmer).registerStakeholder(
      "Farmer", StakeholderRole.Farmer, "Colombo", "123"
    );
    await registry.connect(collector).registerStakeholder(
      "Collector", StakeholderRole.Collector, "Gampaha", "456"
    );
    await registry.connect(miller).registerStakeholder(
      "Miller", StakeholderRole.Miller, "Kandy", "789"
    );
    await registry.connect(wholesaler).registerStakeholder(
      "Wholesaler", StakeholderRole.Wholesaler, "Matara", "101"
    );
    await registry.connect(retailer).registerStakeholder(
      "Retailer", StakeholderRole.Retailer, "Jaffna", "102"
    );

    await registry.approveStakeholder(farmer.address);
    await registry.approveStakeholder(collector.address);
    await registry.approveStakeholder(miller.address);
    await registry.approveStakeholder(wholesaler.address);
    await registry.approveStakeholder(retailer.address);
  });

  describe("Paddy Batch Creation", function () {
    it("Should allow farmer to create paddy batch", async function () {
      const batchId = "PB001";
      const currentTime = Math.floor(Date.now() / 1000);

      await expect(
        traceability.connect(farmer).createPaddyBatch(
          batchId,
          "Samba",
          1000,
          "Colombo Farm",
          currentTime,
          QualityGrade.A,
          "QmHash123"
        )
      ).to.emit(traceability, "PaddyBatchCreated")
        .withArgs(batchId, farmer.address, "Samba", 1000, currentTime);

      const batch = await traceability.getPaddyBatch(batchId);
      expect(batch.farmerAddress).to.equal(farmer.address);
      expect(batch.variety).to.equal("Samba");
      expect(batch.quantity).to.equal(1000);
      expect(batch.status).to.equal(BatchStatus.Harvested);
    });

    it("Should set farmer as initial custodian", async function () {
      const batchId = "PB002";
      await traceability.connect(farmer).createPaddyBatch(
        batchId, "Nadu", 500, "Location", Math.floor(Date.now() / 1000),
        QualityGrade.B, "QmHash"
      );

      const custodian = await traceability.getPaddyCustodian(batchId);
      expect(custodian).to.equal(farmer.address);
    });

    it("Should create custody history", async function () {
      const batchId = "PB003";
      await traceability.connect(farmer).createPaddyBatch(
        batchId, "Keeri Samba", 750, "Location", Math.floor(Date.now() / 1000),
        QualityGrade.A, "QmHash"
      );

      const history = await traceability.getPaddyCustodyHistory(batchId);
      expect(history.length).to.equal(1);
      expect(history[0].to).to.equal(farmer.address);
    });

    it("Should reject batch creation by non-farmer", async function () {
      await expect(
        traceability.connect(miller).createPaddyBatch(
          "PB004", "Samba", 1000, "Location", Math.floor(Date.now() / 1000),
          QualityGrade.A, "QmHash"
        )
      ).to.be.revertedWith("Only farmers can perform this action");
    });

    it("Should reject duplicate batch ID", async function () {
      const batchId = "PB005";
      const currentTime = Math.floor(Date.now() / 1000);

      await traceability.connect(farmer).createPaddyBatch(
        batchId, "Samba", 1000, "Location", currentTime, QualityGrade.A, "QmHash"
      );

      await expect(
        traceability.connect(farmer).createPaddyBatch(
          batchId, "Nadu", 500, "Location", currentTime, QualityGrade.B, "QmHash2"
        )
      ).to.be.revertedWith("Batch ID already exists");
    });

    it("Should reject zero quantity", async function () {
      await expect(
        traceability.connect(farmer).createPaddyBatch(
          "PB006", "Samba", 0, "Location", Math.floor(Date.now() / 1000),
          QualityGrade.A, "QmHash"
        )
      ).to.be.revertedWith("Quantity must be greater than zero");
    });
  });

  describe("Paddy Custody Transfer", function () {
    beforeEach(async function () {
      await traceability.connect(farmer).createPaddyBatch(
        "PB100", "Samba", 1000, "Farm", Math.floor(Date.now() / 1000),
        QualityGrade.A, "QmHash"
      );
    });

    it("Should allow farmer to transfer to collector", async function () {
      await expect(
        traceability.connect(farmer).transferPaddyCustody(
          "PB100", collector.address, "Collection Point", "First transfer"
        )
      ).to.emit(traceability, "PaddyCustodyTransferred")
        .withArgs("PB100", farmer.address, collector.address, await getBlockTimestamp());

      const custodian = await traceability.getPaddyCustodian("PB100");
      expect(custodian).to.equal(collector.address);
    });

    it("Should update status based on recipient role", async function () {
      await traceability.connect(farmer).transferPaddyCustody(
        "PB100", collector.address, "Location", "Transfer"
      );

      const batch = await traceability.getPaddyBatch("PB100");
      expect(batch.status).to.equal(BatchStatus.Collected);
    });

    it("Should update custody history", async function () {
      await traceability.connect(farmer).transferPaddyCustody(
        "PB100", collector.address, "Location", "Transfer to collector"
      );

      const history = await traceability.getPaddyCustodyHistory("PB100");
      expect(history.length).to.equal(2);
      expect(history[1].from).to.equal(farmer.address);
      expect(history[1].to).to.equal(collector.address);
    });

    it("Should reject transfer by non-custodian", async function () {
      await expect(
        traceability.connect(miller).transferPaddyCustody(
          "PB100", collector.address, "Location", "Transfer"
        )
      ).to.be.revertedWith("Only current custodian can transfer");
    });

    it("Should reject transfer to unregistered stakeholder", async function () {
      await expect(
        traceability.connect(farmer).transferPaddyCustody(
          "PB100", unauthorized.address, "Location", "Transfer"
        )
      ).to.be.revertedWith("Recipient not registered");
    });

    it("Should reject transfer to self", async function () {
      await expect(
        traceability.connect(farmer).transferPaddyCustody(
          "PB100", farmer.address, "Location", "Transfer"
        )
      ).to.be.revertedWith("Cannot transfer to yourself");
    });
  });

  describe("Paddy to Rice Conversion", function () {
    beforeEach(async function () {
      await traceability.connect(farmer).createPaddyBatch(
        "PB200", "Samba", 1000, "Farm", Math.floor(Date.now() / 1000),
        QualityGrade.A, "QmHash"
      );
      await traceability.connect(farmer).transferPaddyCustody(
        "PB200", miller.address, "Mill", "To miller"
      );
    });

    it("Should allow miller to convert paddy to rice", async function () {
      await expect(
        traceability.connect(miller).convertPaddyToRice(
          "PB200", "RB200", "White Rice", 650, QualityGrade.A, "QmRiceHash"
        )
      ).to.emit(traceability, "RiceBatchCreated")
        .withArgs("RB200", "PB200", miller.address, "White Rice", 650);

      const riceBatch = await traceability.getRiceBatch("RB200");
      expect(riceBatch.sourcePaddyBatchId).to.equal("PB200");
      expect(riceBatch.millerAddress).to.equal(miller.address);
      expect(riceBatch.quantity).to.equal(650);
    });

    it("Should mark paddy as converted", async function () {
      await traceability.connect(miller).convertPaddyToRice(
        "PB200", "RB200", "White Rice", 650, QualityGrade.A, "QmHash"
      );

      const paddyBatch = await traceability.getPaddyBatch("PB200");
      expect(paddyBatch.convertedToRice).to.be.true;
      expect(paddyBatch.convertedRiceBatchId).to.equal("RB200");
      expect(paddyBatch.status).to.equal(BatchStatus.Milled);
    });

    it("Should set miller as rice custodian", async function () {
      await traceability.connect(miller).convertPaddyToRice(
        "PB200", "RB200", "White Rice", 650, QualityGrade.A, "QmHash"
      );

      const custodian = await traceability.getRiceCustodian("RB200");
      expect(custodian).to.equal(miller.address);
    });

    it("Should reject conversion by non-miller", async function () {
      await expect(
        traceability.connect(farmer).convertPaddyToRice(
          "PB200", "RB200", "White Rice", 650, QualityGrade.A, "QmHash"
        )
      ).to.be.revertedWith("Only millers can perform this action");
    });

    it("Should reject conversion without custody", async function () {
      await traceability.connect(farmer).createPaddyBatch(
        "PB201", "Nadu", 500, "Farm", Math.floor(Date.now() / 1000),
        QualityGrade.B, "QmHash"
      );

      await expect(
        traceability.connect(miller).convertPaddyToRice(
          "PB201", "RB201", "Red Rice", 300, QualityGrade.B, "QmHash"
        )
      ).to.be.revertedWith("Miller must have custody of paddy");
    });

    it("Should reject double conversion", async function () {
      await traceability.connect(miller).convertPaddyToRice(
        "PB200", "RB200", "White Rice", 650, QualityGrade.A, "QmHash"
      );

      await expect(
        traceability.connect(miller).convertPaddyToRice(
          "PB200", "RB201", "Red Rice", 600, QualityGrade.A, "QmHash2"
        )
      ).to.be.revertedWith("Paddy already converted");
    });
  });

  describe("Rice Custody Transfer", function () {
    beforeEach(async function () {
      await traceability.connect(farmer).createPaddyBatch(
        "PB300", "Samba", 1000, "Farm", Math.floor(Date.now() / 1000),
        QualityGrade.A, "QmHash"
      );
      await traceability.connect(farmer).transferPaddyCustody(
        "PB300", miller.address, "Mill", "To miller"
      );
      await traceability.connect(miller).convertPaddyToRice(
        "PB300", "RB300", "White Rice", 650, QualityGrade.A, "QmHash"
      );
    });

    it("Should allow rice custody transfer", async function () {
      await expect(
        traceability.connect(miller).transferRiceCustody(
          "RB300", wholesaler.address, "Warehouse", "To wholesaler"
        )
      ).to.emit(traceability, "RiceCustodyTransferred")
        .withArgs("RB300", miller.address, wholesaler.address, await getBlockTimestamp());

      const custodian = await traceability.getRiceCustodian("RB300");
      expect(custodian).to.equal(wholesaler.address);
    });

    it("Should update rice status based on recipient", async function () {
      await traceability.connect(miller).transferRiceCustody(
        "RB300", wholesaler.address, "Warehouse", "Transfer"
      );

      const batch = await traceability.getRiceBatch("RB300");
      expect(batch.status).to.equal(BatchStatus.Distributed);
    });

    it("Should allow wholesaler to transfer to retailer", async function () {
      await traceability.connect(miller).transferRiceCustody(
        "RB300", wholesaler.address, "Warehouse", "To wholesaler"
      );

      await traceability.connect(wholesaler).transferRiceCustody(
        "RB300", retailer.address, "Shop", "To retailer"
      );

      const batch = await traceability.getRiceBatch("RB300");
      expect(batch.status).to.equal(BatchStatus.Sold);
    });
  });

  describe("Batch Status Updates", function () {
    it("Should allow custodian to update paddy batch status", async function () {
      await traceability.connect(farmer).createPaddyBatch(
        "PB400", "Samba", 1000, "Farm", Math.floor(Date.now() / 1000),
        QualityGrade.A, "QmHash"
      );

      await expect(
        traceability.connect(farmer).updatePaddyBatchStatus("PB400", BatchStatus.Collected)
      ).to.emit(traceability, "BatchStatusUpdated")
        .withArgs("PB400", BatchStatus.Collected, await getBlockTimestamp());
    });

    it("Should reject status update by non-custodian", async function () {
      await traceability.connect(farmer).createPaddyBatch(
        "PB401", "Samba", 1000, "Farm", Math.floor(Date.now() / 1000),
        QualityGrade.A, "QmHash"
      );

      await expect(
        traceability.connect(miller).updatePaddyBatchStatus("PB401", BatchStatus.Collected)
      ).to.be.revertedWith("Only current custodian can update status");
    });
  });

  describe("View Functions", function () {
    beforeEach(async function () {
      await traceability.connect(farmer).createPaddyBatch(
        "PB500", "Samba", 1000, "Farm", Math.floor(Date.now() / 1000),
        QualityGrade.A, "QmHash1"
      );
      await traceability.connect(farmer).createPaddyBatch(
        "PB501", "Nadu", 800, "Farm2", Math.floor(Date.now() / 1000),
        QualityGrade.B, "QmHash2"
      );
    });

    it("Should return all paddy batch IDs", async function () {
      const batchIds = await traceability.getAllPaddyBatchIds();
      expect(batchIds.length).to.equal(2);
      expect(batchIds).to.include("PB500");
      expect(batchIds).to.include("PB501");
    });

    it("Should return custody history", async function () {
      await traceability.connect(farmer).transferPaddyCustody(
        "PB500", collector.address, "Location", "Transfer"
      );

      const history = await traceability.getPaddyCustodyHistory("PB500");
      expect(history.length).to.equal(2);
    });
  });

  async function getBlockTimestamp() {
    const blockNumber = await ethers.provider.getBlockNumber();
    const block = await ethers.provider.getBlock(blockNumber);
    return block.timestamp;
  }
});
