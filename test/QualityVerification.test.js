const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("QualityVerification", function () {
  let registry, quality;
  let owner, farmer, miller, inspector, unauthorized;

  const StakeholderRole = {
    Farmer: 1,
    Miller: 3
  };

  const Grade = {
    A: 0,
    B: 1,
    C: 2,
    Failed: 3
  };

  beforeEach(async function () {
    [owner, farmer, miller, inspector, unauthorized] = await ethers.getSigners();

    // Deploy Registry
    const SupplyChainRegistry = await ethers.getContractFactory("SupplyChainRegistry");
    registry = await SupplyChainRegistry.deploy();
    await registry.waitForDeployment();

    // Deploy Quality Verification
    const QualityVerification = await ethers.getContractFactory("QualityVerification");
    quality = await QualityVerification.deploy(await registry.getAddress());
    await quality.waitForDeployment();

    // Register and approve miller
    await registry.connect(miller).registerStakeholder(
      "Miller", StakeholderRole.Miller, "Kandy", "123"
    );
    await registry.approveStakeholder(miller.address);
  });

  describe("Inspector Authorization", function () {
    it("Should allow owner to authorize inspector", async function () {
      await expect(quality.authorizeInspector(inspector.address))
        .to.emit(quality, "InspectorAuthorized")
        .withArgs(inspector.address, await getBlockTimestamp());

      expect(await quality.authorizedInspectors(inspector.address)).to.be.true;
    });

    it("Should reject authorization by non-owner", async function () {
      await expect(
        quality.connect(unauthorized).authorizeInspector(inspector.address)
      ).to.be.revertedWithCustomError(quality, "OwnableUnauthorizedAccount");
    });

    it("Should reject duplicate authorization", async function () {
      await quality.authorizeInspector(inspector.address);
      await expect(
        quality.authorizeInspector(inspector.address)
      ).to.be.revertedWith("Inspector already authorized");
    });

    it("Should allow owner to revoke inspector", async function () {
      await quality.authorizeInspector(inspector.address);

      await expect(quality.revokeInspector(inspector.address))
        .to.emit(quality, "InspectorRevoked")
        .withArgs(inspector.address, await getBlockTimestamp());

      expect(await quality.authorizedInspectors(inspector.address)).to.be.false;
    });

    it("Should recognize millers as authorized inspectors", async function () {
      expect(await quality.isAuthorizedInspector(miller.address)).to.be.true;
    });
  });

  describe("Quality Inspection", function () {
    beforeEach(async function () {
      await quality.authorizeInspector(inspector.address);
    });

    it("Should allow authorized inspector to add inspection", async function () {
      const inspectionId = "INS001";
      const batchId = "PB001";

      await expect(
        quality.connect(inspector).addQualityInspection(
          inspectionId,
          batchId,
          Grade.A,
          1200,  // 12% moisture
          300,   // 3% defects
          "QmInspectionHash",
          "Good quality"
        )
      ).to.emit(quality, "QualityInspectionAdded")
        .withArgs(inspectionId, batchId, inspector.address, Grade.A, true);

      const inspection = await quality.getInspection(inspectionId);
      expect(inspection.batchId).to.equal(batchId);
      expect(inspection.grade).to.equal(Grade.A);
      expect(inspection.passed).to.be.true;
    });

    it("Should allow miller to add inspection", async function () {
      await quality.connect(miller).addQualityInspection(
        "INS002",
        "PB002",
        Grade.B,
        1300,
        400,
        "QmHash",
        "Standard quality"
      );

      const inspection = await quality.getInspection("INS002");
      expect(inspection.inspector).to.equal(miller.address);
    });

    it("Should reject inspection by unauthorized user", async function () {
      await expect(
        quality.connect(unauthorized).addQualityInspection(
          "INS003",
          "PB003",
          Grade.A,
          1200,
          300,
          "QmHash",
          "Test"
        )
      ).to.be.revertedWith("Not authorized to perform inspections");
    });

    it("Should mark as failed if grade is Failed", async function () {
      await quality.connect(inspector).addQualityInspection(
        "INS004",
        "PB004",
        Grade.Failed,
        1200,
        300,
        "QmHash",
        "Failed quality"
      );

      const inspection = await quality.getInspection("INS004");
      expect(inspection.passed).to.be.false;
    });

    it("Should mark as failed if moisture content exceeds limit", async function () {
      await quality.connect(inspector).addQualityInspection(
        "INS005",
        "PB005",
        Grade.A,
        1500,  // 15% moisture (exceeds 14% limit)
        300,
        "QmHash",
        "High moisture"
      );

      const inspection = await quality.getInspection("INS005");
      expect(inspection.passed).to.be.false;
    });

    it("Should mark as failed if defects exceed limit", async function () {
      await quality.connect(inspector).addQualityInspection(
        "INS006",
        "PB006",
        Grade.A,
        1200,
        600,  // 6% defects (exceeds 5% limit)
        "QmHash",
        "High defects"
      );

      const inspection = await quality.getInspection("INS006");
      expect(inspection.passed).to.be.false;
    });

    it("Should reject duplicate inspection ID", async function () {
      await quality.connect(inspector).addQualityInspection(
        "INS007",
        "PB007",
        Grade.A,
        1200,
        300,
        "QmHash",
        "Test"
      );

      await expect(
        quality.connect(inspector).addQualityInspection(
          "INS007",
          "PB008",
          Grade.B,
          1300,
          400,
          "QmHash2",
          "Test2"
        )
      ).to.be.revertedWith("Inspection ID already exists");
    });

    it("Should reject invalid moisture content", async function () {
      await expect(
        quality.connect(inspector).addQualityInspection(
          "INS008",
          "PB008",
          Grade.A,
          10001,  // Over 100%
          300,
          "QmHash",
          "Test"
        )
      ).to.be.revertedWith("Invalid moisture content");
    });

    it("Should reject invalid defects percentage", async function () {
      await expect(
        quality.connect(inspector).addQualityInspection(
          "INS009",
          "PB009",
          Grade.A,
          1200,
          10001,  // Over 100%
          "QmHash",
          "Test"
        )
      ).to.be.revertedWith("Invalid defects percentage");
    });
  });

  describe("Batch Inspections", function () {
    beforeEach(async function () {
      await quality.authorizeInspector(inspector.address);
    });

    it("Should store multiple inspections for same batch", async function () {
      const batchId = "PB100";

      await quality.connect(inspector).addQualityInspection(
        "INS101", batchId, Grade.A, 1200, 300, "QmHash1", "First inspection"
      );
      await quality.connect(inspector).addQualityInspection(
        "INS102", batchId, Grade.B, 1250, 350, "QmHash2", "Second inspection"
      );

      const inspections = await quality.getBatchInspections(batchId);
      expect(inspections.length).to.equal(2);
    });

    it("Should return latest inspection correctly", async function () {
      const batchId = "PB101";

      await quality.connect(inspector).addQualityInspection(
        "INS103", batchId, Grade.A, 1200, 300, "QmHash1", "First"
      );
      await quality.connect(inspector).addQualityInspection(
        "INS104", batchId, Grade.B, 1250, 350, "QmHash2", "Latest"
      );

      const latest = await quality.getLatestInspection(batchId);
      expect(latest.inspectionId).to.equal("INS104");
      expect(latest.grade).to.equal(Grade.B);
    });

    it("Should check if batch passed quality", async function () {
      const batchId = "PB102";

      await quality.connect(inspector).addQualityInspection(
        "INS105", batchId, Grade.A, 1200, 300, "QmHash", "Passed"
      );

      expect(await quality.hasBatchPassedQuality(batchId)).to.be.true;
    });

    it("Should return false for batch that failed quality", async function () {
      const batchId = "PB103";

      await quality.connect(inspector).addQualityInspection(
        "INS106", batchId, Grade.Failed, 1200, 300, "QmHash", "Failed"
      );

      expect(await quality.hasBatchPassedQuality(batchId)).to.be.false;
    });

    it("Should return false for batch with no inspections", async function () {
      expect(await quality.hasBatchPassedQuality("PB999")).to.be.false;
    });
  });

  describe("Certifications", function () {
    beforeEach(async function () {
      await quality.authorizeInspector(inspector.address);
    });

    it("Should allow adding certification", async function () {
      const certId = "CERT001";
      const issueDate = Math.floor(Date.now() / 1000);
      const expiryDate = issueDate + (365 * 24 * 60 * 60); // 1 year later

      await expect(
        quality.connect(inspector).addCertification(
          certId,
          "Organic Certification",
          "Sri Lanka Organic Authority",
          issueDate,
          expiryDate,
          "QmCertHash"
        )
      ).to.emit(quality, "CertificationAdded")
        .withArgs(certId, "Organic Certification", "Sri Lanka Organic Authority", issueDate);

      const cert = await quality.getCertification(certId);
      expect(cert.name).to.equal("Organic Certification");
      expect(cert.isActive).to.be.true;
    });

    it("Should reject certification with expiry before issue date", async function () {
      const issueDate = Math.floor(Date.now() / 1000);
      const expiryDate = issueDate - 1000;

      await expect(
        quality.connect(inspector).addCertification(
          "CERT002",
          "Invalid Cert",
          "Authority",
          issueDate,
          expiryDate,
          "QmHash"
        )
      ).to.be.revertedWith("Expiry date must be after issue date");
    });

    it("Should link certification to batch", async function () {
      const batchId = "PB200";
      const certId = "CERT003";
      const issueDate = Math.floor(Date.now() / 1000);
      const expiryDate = issueDate + (365 * 24 * 60 * 60);

      await quality.connect(inspector).addCertification(
        certId, "SLS Standard", "SLSI", issueDate, expiryDate, "QmHash"
      );

      await expect(
        quality.connect(inspector).linkCertificationToBatch(batchId, certId)
      ).to.emit(quality, "CertificationLinkedToBatch")
        .withArgs(batchId, certId, await getBlockTimestamp());

      const batchCerts = await quality.getBatchCertifications(batchId);
      expect(batchCerts.length).to.equal(1);
      expect(batchCerts[0]).to.equal(certId);
    });

    it("Should reject linking expired certification", async function () {
      const certId = "CERT004";
      const issueDate = Math.floor(Date.now() / 1000) - (400 * 24 * 60 * 60);
      const expiryDate = Math.floor(Date.now() / 1000) - (10 * 24 * 60 * 60); // Expired

      await quality.connect(inspector).addCertification(
        certId, "Expired Cert", "Authority", issueDate, expiryDate, "QmHash"
      );

      await expect(
        quality.connect(inspector).linkCertificationToBatch("PB201", certId)
      ).to.be.revertedWith("Certification has expired");
    });
  });

  describe("Quality Standards Update", function () {
    it("Should allow owner to update quality standards", async function () {
      const newMaxMoisture = 1300;  // 13%
      const newMaxDefects = 400;    // 4%

      await expect(
        quality.updateQualityStandards(newMaxMoisture, newMaxDefects)
      ).to.emit(quality, "QualityStandardsUpdated")
        .withArgs(newMaxMoisture, newMaxDefects, await getBlockTimestamp());

      expect(await quality.maxMoistureContent()).to.equal(newMaxMoisture);
      expect(await quality.maxDefectsPercentage()).to.equal(newMaxDefects);
    });

    it("Should reject update by non-owner", async function () {
      await expect(
        quality.connect(unauthorized).updateQualityStandards(1300, 400)
      ).to.be.revertedWithCustomError(quality, "OwnableUnauthorizedAccount");
    });

    it("Should reject invalid moisture content", async function () {
      await expect(
        quality.updateQualityStandards(10001, 400)
      ).to.be.revertedWith("Invalid moisture content");
    });

    it("Should reject invalid defects percentage", async function () {
      await expect(
        quality.updateQualityStandards(1300, 10001)
      ).to.be.revertedWith("Invalid defects percentage");
    });
  });

  describe("View Functions", function () {
    beforeEach(async function () {
      await quality.authorizeInspector(inspector.address);
      await quality.connect(inspector).addQualityInspection(
        "INS301", "PB301", Grade.A, 1200, 300, "QmHash1", "Test 1"
      );
      await quality.connect(inspector).addQualityInspection(
        "INS302", "PB302", Grade.B, 1250, 350, "QmHash2", "Test 2"
      );
    });

    it("Should return correct inspection count", async function () {
      expect(await quality.getInspectionCount()).to.equal(2);
    });

    it("Should return all inspection IDs", async function () {
      const ids = await quality.getAllInspectionIds();
      expect(ids.length).to.equal(2);
      expect(ids).to.include("INS301");
      expect(ids).to.include("INS302");
    });

    it("Should check if address is authorized inspector", async function () {
      expect(await quality.isAuthorizedInspector(inspector.address)).to.be.true;
      expect(await quality.isAuthorizedInspector(miller.address)).to.be.true;
      expect(await quality.isAuthorizedInspector(unauthorized.address)).to.be.false;
    });
  });

  async function getBlockTimestamp() {
    const blockNumber = await ethers.provider.getBlockNumber();
    const block = await ethers.provider.getBlock(blockNumber);
    return block.timestamp;
  }
});
