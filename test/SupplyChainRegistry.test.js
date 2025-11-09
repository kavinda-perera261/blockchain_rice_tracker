const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SupplyChainRegistry", function () {
  let registry;
  let owner, farmer, collector, miller, wholesaler, retailer, unauthorized;

  // Enum values
  const StakeholderRole = {
    None: 0,
    Farmer: 1,
    Collector: 2,
    Miller: 3,
    Wholesaler: 4,
    Retailer: 5
  };

  const RegistrationStatus = {
    Pending: 0,
    Approved: 1,
    Revoked: 2
  };

  beforeEach(async function () {
    // Get signers
    [owner, farmer, collector, miller, wholesaler, retailer, unauthorized] =
      await ethers.getSigners();

    // Deploy contract
    const SupplyChainRegistry = await ethers.getContractFactory("SupplyChainRegistry");
    registry = await SupplyChainRegistry.deploy();
    await registry.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the right owner", async function () {
      expect(await registry.owner()).to.equal(owner.address);
    });

    it("Should grant DEFAULT_ADMIN_ROLE to owner", async function () {
      const DEFAULT_ADMIN_ROLE = await registry.DEFAULT_ADMIN_ROLE();
      expect(await registry.hasRole(DEFAULT_ADMIN_ROLE, owner.address)).to.be.true;
    });
  });

  describe("Stakeholder Registration", function () {
    it("Should allow self-registration of a farmer", async function () {
      await expect(
        registry.connect(farmer).registerStakeholder(
          "Farmer John",
          StakeholderRole.Farmer,
          "Colombo District",
          "+94771234567"
        )
      ).to.emit(registry, "StakeholderRegistered")
        .withArgs(farmer.address, "Farmer John", StakeholderRole.Farmer, await getBlockTimestamp());

      const stakeholder = await registry.getStakeholderDetails(farmer.address);
      expect(stakeholder.name).to.equal("Farmer John");
      expect(stakeholder.role).to.equal(StakeholderRole.Farmer);
      expect(stakeholder.status).to.equal(RegistrationStatus.Pending);
    });

    it("Should allow registration of all stakeholder types", async function () {
      await registry.connect(farmer).registerStakeholder(
        "Farmer", StakeholderRole.Farmer, "Location", "Contact"
      );
      await registry.connect(collector).registerStakeholder(
        "Collector", StakeholderRole.Collector, "Location", "Contact"
      );
      await registry.connect(miller).registerStakeholder(
        "Miller", StakeholderRole.Miller, "Location", "Contact"
      );
      await registry.connect(wholesaler).registerStakeholder(
        "Wholesaler", StakeholderRole.Wholesaler, "Location", "Contact"
      );
      await registry.connect(retailer).registerStakeholder(
        "Retailer", StakeholderRole.Retailer, "Location", "Contact"
      );

      expect(await registry.getStakeholderCount()).to.equal(5);
    });

    it("Should reject registration with invalid role", async function () {
      await expect(
        registry.connect(farmer).registerStakeholder(
          "Invalid", StakeholderRole.None, "Location", "Contact"
        )
      ).to.be.revertedWith("Invalid role");
    });

    it("Should reject duplicate registration", async function () {
      await registry.connect(farmer).registerStakeholder(
        "Farmer", StakeholderRole.Farmer, "Location", "Contact"
      );

      await expect(
        registry.connect(farmer).registerStakeholder(
          "Farmer 2", StakeholderRole.Farmer, "Location 2", "Contact 2"
        )
      ).to.be.revertedWith("Stakeholder already registered");
    });

    it("Should reject registration with empty name", async function () {
      await expect(
        registry.connect(farmer).registerStakeholder(
          "", StakeholderRole.Farmer, "Location", "Contact"
        )
      ).to.be.revertedWith("Name cannot be empty");
    });

    it("Should reject registration with empty location", async function () {
      await expect(
        registry.connect(farmer).registerStakeholder(
          "Farmer", StakeholderRole.Farmer, "", "Contact"
        )
      ).to.be.revertedWith("Location cannot be empty");
    });
  });

  describe("Stakeholder Approval", function () {
    beforeEach(async function () {
      await registry.connect(farmer).registerStakeholder(
        "Farmer", StakeholderRole.Farmer, "Location", "Contact"
      );
    });

    it("Should allow owner to approve stakeholder", async function () {
      await expect(registry.approveStakeholder(farmer.address))
        .to.emit(registry, "StakeholderApproved")
        .withArgs(farmer.address, StakeholderRole.Farmer, await getBlockTimestamp());

      const stakeholder = await registry.getStakeholderDetails(farmer.address);
      expect(stakeholder.status).to.equal(RegistrationStatus.Approved);
      expect(await registry.isFarmer(farmer.address)).to.be.true;
    });

    it("Should grant appropriate role on approval", async function () {
      await registry.approveStakeholder(farmer.address);
      const FARMER_ROLE = await registry.FARMER_ROLE();
      expect(await registry.hasRole(FARMER_ROLE, farmer.address)).to.be.true;
    });

    it("Should reject approval by non-owner", async function () {
      await expect(
        registry.connect(unauthorized).approveStakeholder(farmer.address)
      ).to.be.revertedWithCustomError(registry, "OwnableUnauthorizedAccount");
    });

    it("Should reject approval of non-existent stakeholder", async function () {
      await expect(
        registry.approveStakeholder(unauthorized.address)
      ).to.be.revertedWith("Stakeholder not found");
    });

    it("Should reject approval of already approved stakeholder", async function () {
      await registry.approveStakeholder(farmer.address);
      await expect(
        registry.approveStakeholder(farmer.address)
      ).to.be.revertedWith("Stakeholder not in pending status");
    });
  });

  describe("Stakeholder Revocation", function () {
    beforeEach(async function () {
      await registry.connect(farmer).registerStakeholder(
        "Farmer", StakeholderRole.Farmer, "Location", "Contact"
      );
      await registry.approveStakeholder(farmer.address);
    });

    it("Should allow owner to revoke stakeholder", async function () {
      await expect(registry.revokeStakeholder(farmer.address))
        .to.emit(registry, "StakeholderRevoked")
        .withArgs(farmer.address, StakeholderRole.Farmer, await getBlockTimestamp());

      const stakeholder = await registry.getStakeholderDetails(farmer.address);
      expect(stakeholder.status).to.equal(RegistrationStatus.Revoked);
      expect(await registry.isFarmer(farmer.address)).to.be.false;
    });

    it("Should revoke role on revocation", async function () {
      await registry.revokeStakeholder(farmer.address);
      const FARMER_ROLE = await registry.FARMER_ROLE();
      expect(await registry.hasRole(FARMER_ROLE, farmer.address)).to.be.false;
    });

    it("Should reject revocation by non-owner", async function () {
      await expect(
        registry.connect(unauthorized).revokeStakeholder(farmer.address)
      ).to.be.revertedWithCustomError(registry, "OwnableUnauthorizedAccount");
    });
  });

  describe("Update Stakeholder Details", function () {
    beforeEach(async function () {
      await registry.connect(farmer).registerStakeholder(
        "Farmer", StakeholderRole.Farmer, "Location", "Contact"
      );
    });

    it("Should allow stakeholder to update own details", async function () {
      await expect(
        registry.connect(farmer).updateStakeholderDetails(
          "Updated Name", "Updated Location", "Updated Contact"
        )
      ).to.emit(registry, "StakeholderUpdated");

      const stakeholder = await registry.getStakeholderDetails(farmer.address);
      expect(stakeholder.name).to.equal("Updated Name");
      expect(stakeholder.location).to.equal("Updated Location");
      expect(stakeholder.contactDetails).to.equal("Updated Contact");
    });

    it("Should not allow updating non-existent stakeholder", async function () {
      await expect(
        registry.connect(unauthorized).updateStakeholderDetails(
          "Name", "Location", "Contact"
        )
      ).to.be.revertedWith("Stakeholder not found");
    });
  });

  describe("View Functions", function () {
    beforeEach(async function () {
      await registry.connect(farmer).registerStakeholder(
        "Farmer", StakeholderRole.Farmer, "Colombo", "123"
      );
      await registry.connect(miller).registerStakeholder(
        "Miller", StakeholderRole.Miller, "Kandy", "456"
      );
      await registry.approveStakeholder(farmer.address);
      await registry.approveStakeholder(miller.address);
    });

    it("Should verify registered stakeholder", async function () {
      expect(await registry.isRegisteredStakeholder(farmer.address)).to.be.true;
      expect(await registry.isRegisteredStakeholder(unauthorized.address)).to.be.false;
    });

    it("Should check stakeholder role correctly", async function () {
      expect(await registry.hasStakeholderRole(farmer.address, StakeholderRole.Farmer)).to.be.true;
      expect(await registry.hasStakeholderRole(farmer.address, StakeholderRole.Miller)).to.be.false;
    });

    it("Should return correct stakeholder details", async function () {
      const details = await registry.getStakeholderDetails(farmer.address);
      expect(details.name).to.equal("Farmer");
      expect(details.location).to.equal("Colombo");
      expect(details.role).to.equal(StakeholderRole.Farmer);
    });

    it("Should return all stakeholders", async function () {
      const allStakeholders = await registry.getAllStakeholders();
      expect(allStakeholders.length).to.equal(2);
      expect(allStakeholders).to.include(farmer.address);
      expect(allStakeholders).to.include(miller.address);
    });

    it("Should check specific role helpers", async function () {
      expect(await registry.isFarmer(farmer.address)).to.be.true;
      expect(await registry.isMiller(miller.address)).to.be.true;
      expect(await registry.isFarmer(miller.address)).to.be.false;
    });
  });

  // Helper function to get block timestamp
  async function getBlockTimestamp() {
    const blockNumber = await ethers.provider.getBlockNumber();
    const block = await ethers.provider.getBlock(blockNumber);
    return block.timestamp;
  }
});
