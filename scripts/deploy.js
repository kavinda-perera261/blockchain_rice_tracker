const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

/**
 * Main deployment function
 * Deploys all smart contracts in the correct order
 */
async function main() {
  console.log("🚀 Starting deployment of Rice Supply Chain contracts...\n");

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("📝 Deploying contracts with account:", deployer.address);

  // Check deployer balance
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("💰 Account balance:", hre.ethers.formatEther(balance), "ETH\n");

  // Deployment configuration
  const deploymentData = {
    network: hre.network.name,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    contracts: {}
  };

  try {
    // ==========================================
    // 1. Deploy SupplyChainRegistry
    // ==========================================
    console.log("📦 Deploying SupplyChainRegistry...");
    const SupplyChainRegistry = await hre.ethers.getContractFactory("SupplyChainRegistry");
    const registry = await SupplyChainRegistry.deploy();
    await registry.waitForDeployment();
    const registryAddress = await registry.getAddress();

    console.log("✅ SupplyChainRegistry deployed to:", registryAddress);
    deploymentData.contracts.SupplyChainRegistry = {
      address: registryAddress,
      deployer: deployer.address
    };

    // Wait for block confirmations on testnets/mainnet
    if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
      console.log("⏳ Waiting for block confirmations...");
      await registry.deploymentTransaction().wait(5);
      console.log("✅ Confirmed!\n");
    }

    // ==========================================
    // 2. Deploy ProductTraceability
    // ==========================================
    console.log("📦 Deploying ProductTraceability...");
    const ProductTraceability = await hre.ethers.getContractFactory("ProductTraceability");
    const traceability = await ProductTraceability.deploy(registryAddress);
    await traceability.waitForDeployment();
    const traceabilityAddress = await traceability.getAddress();

    console.log("✅ ProductTraceability deployed to:", traceabilityAddress);
    deploymentData.contracts.ProductTraceability = {
      address: traceabilityAddress,
      registryAddress: registryAddress,
      deployer: deployer.address
    };

    if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
      console.log("⏳ Waiting for block confirmations...");
      await traceability.deploymentTransaction().wait(5);
      console.log("✅ Confirmed!\n");
    }

    // ==========================================
    // 3. Deploy QualityVerification
    // ==========================================
    console.log("📦 Deploying QualityVerification...");
    const QualityVerification = await hre.ethers.getContractFactory("QualityVerification");
    const quality = await QualityVerification.deploy(registryAddress);
    await quality.waitForDeployment();
    const qualityAddress = await quality.getAddress();

    console.log("✅ QualityVerification deployed to:", qualityAddress);
    deploymentData.contracts.QualityVerification = {
      address: qualityAddress,
      registryAddress: registryAddress,
      deployer: deployer.address
    };

    if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
      console.log("⏳ Waiting for block confirmations...");
      await quality.deploymentTransaction().wait(5);
      console.log("✅ Confirmed!\n");
    }

    // ==========================================
    // Save deployment information
    // ==========================================
    const deploymentsDir = path.join(__dirname, "..", "deployments");
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir, { recursive: true });
    }

    const deploymentFile = path.join(
      deploymentsDir,
      `deployment-${hre.network.name}-${Date.now()}.json`
    );
    fs.writeFileSync(deploymentFile, JSON.stringify(deploymentData, null, 2));

    // Also save to a standard file for easy reference
    const latestFile = path.join(deploymentsDir, `latest-${hre.network.name}.json`);
    fs.writeFileSync(latestFile, JSON.stringify(deploymentData, null, 2));

    console.log("\n📄 Deployment info saved to:", deploymentFile);
    console.log("📄 Latest deployment saved to:", latestFile);

    // ==========================================
    // Create contract addresses config for frontend
    // ==========================================
    const frontendConfig = {
      REGISTRY_CONTRACT_ADDRESS: registryAddress,
      TRACEABILITY_CONTRACT_ADDRESS: traceabilityAddress,
      QUALITY_CONTRACT_ADDRESS: qualityAddress,
      NETWORK: hre.network.name,
      CHAIN_ID: hre.network.config.chainId
    };

    const configDir = path.join(__dirname, "..", "frontend", "src", "config");
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }

    const contractConfigFile = path.join(configDir, "contracts.json");
    fs.writeFileSync(contractConfigFile, JSON.stringify(frontendConfig, null, 2));
    console.log("📄 Frontend config saved to:", contractConfigFile);

    // ==========================================
    // Display summary
    // ==========================================
    console.log("\n" + "=".repeat(60));
    console.log("✅ DEPLOYMENT SUCCESSFUL!");
    console.log("=".repeat(60));
    console.log("\n📋 Contract Addresses:");
    console.log("   SupplyChainRegistry:  ", registryAddress);
    console.log("   ProductTraceability:  ", traceabilityAddress);
    console.log("   QualityVerification:  ", qualityAddress);
    console.log("\n🌐 Network:             ", hre.network.name);
    console.log("🔗 Chain ID:            ", hre.network.config.chainId);
    console.log("👤 Deployer:            ", deployer.address);
    console.log("\n" + "=".repeat(60));

    // ==========================================
    // Verification instructions (for testnets/mainnet)
    // ==========================================
    if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
      console.log("\n📝 To verify contracts on Etherscan, run:");
      console.log(`\n   npx hardhat verify --network ${hre.network.name} ${registryAddress}`);
      console.log(`   npx hardhat verify --network ${hre.network.name} ${traceabilityAddress} ${registryAddress}`);
      console.log(`   npx hardhat verify --network ${hre.network.name} ${qualityAddress} ${registryAddress}`);
    }

    console.log("\n✅ Deployment complete!");

  } catch (error) {
    console.error("\n❌ Deployment failed!");
    console.error(error);
    process.exit(1);
  }
}

// Execute deployment
main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
