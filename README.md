# Sri Lanka Rice & Paddy Supply Chain Traceability System

A comprehensive blockchain-based traceability system for tracking rice and paddy through the entire supply chain in Sri Lanka, from farm to consumer.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Solidity](https://img.shields.io/badge/Solidity-0.8.20-blue)
![Node](https://img.shields.io/badge/Node-18+-green)
![React](https://img.shields.io/badge/React-18+-blue)

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Running the Application](#running-the-application)
- [Smart Contracts](#smart-contracts)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Deployment](#deployment)
- [Usage Guide](#usage-guide)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## 🌾 Overview

This decentralized application (DApp) provides complete transparency and traceability for Sri Lanka's rice supply chain. It tracks paddy batches from harvest through milling, distribution, and retail, ensuring authenticity, quality, and accountability at every step.

### Key Objectives

- **Transparency**: Complete visibility of rice journey from farm to table
- **Quality Assurance**: Blockchain-verified quality inspections and certifications
- **Authenticity**: Prevent fraud and ensure genuine products
- **Efficiency**: Streamline supply chain operations
- **Consumer Trust**: Enable consumers to verify product origin and quality

## ✨ Features

### For Farmers
- Register new paddy batches with harvest details
- Track batch status through the supply chain
- View custody history and quality inspections
- Generate QR codes for batch identification

### For Millers
- Convert paddy batches to rice
- Conduct and record quality inspections
- Manage milling records with IPFS document storage
- Track processing efficiency

### For Wholesalers & Retailers
- Receive and transfer batch custody
- Update batch status and location
- Access complete traceability history
- Verify product authenticity

### For Consumers
- Scan QR codes for complete product history
- View quality certifications and inspections
- Verify farm origin and supply chain journey
- Access IPFS-stored certificates

### For Administrators
- Approve/revoke stakeholder registrations
- Authorize quality inspectors
- Monitor supply chain analytics
- Manage system configurations

## 🛠 Technology Stack

### Blockchain & Smart Contracts
- **Solidity 0.8.20**: Smart contract development
- **Hardhat**: Development environment and testing
- **OpenZeppelin**: Secure contract libraries
- **Ethers.js**: Blockchain interaction

### Backend
- **Node.js 18+**: Server runtime
- **Express.js**: REST API framework
- **MongoDB**: Database for caching and user data
- **IPFS**: Decentralized document storage
- **JWT**: Authentication

### Frontend
- **React 18**: UI framework
- **Material-UI**: Component library
- **React Router**: Navigation
- **Recharts**: Data visualization
- **Ethers.js**: Web3 integration

### DevOps
- **Docker**: Containerization
- **Docker Compose**: Multi-container orchestration

## 🏗 Architecture

```
┌─────────────┐
│   Frontend  │  (React + MetaMask)
│   (Port 3000)│
└──────┬──────┘
       │
┌──────▼──────┐
│  Backend API│  (Node.js + Express)
│  (Port 5000)│
└──┬────┬─────┘
   │    │
   │    └─────┐
   │          │
┌──▼────┐  ┌─▼──────┐  ┌──────────┐
│MongoDB│  │  IPFS  │  │ Blockchain│
│ :27017│  │  :5001 │  │   :8545  │
└───────┘  └────────┘  └──────────┘
```

## 📦 Prerequisites

Before you begin, ensure you have the following installed:

- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher
- **Git**: Latest version
- **MetaMask**: Browser extension for wallet management
- **Docker & Docker Compose** (optional, for containerized setup)

## 🚀 Installation

### Option 1: Manual Installation

1. **Clone the repository**
```bash
git clone https://github.com/your-org/blockchain_rice_tracker.git
cd blockchain_rice_tracker
```

2. **Install root dependencies**
```bash
npm install
```

3. **Install backend dependencies**
```bash
cd backend
npm install
cd ..
```

4. **Install frontend dependencies**
```bash
cd frontend
npm install
cd ..
```

### Option 2: Docker Installation

1. **Clone the repository**
```bash
git clone https://github.com/your-org/blockchain_rice_tracker.git
cd blockchain_rice_tracker
```

2. **Build and start all services**
```bash
docker-compose up -d
```

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Blockchain Configuration
PRIVATE_KEY=your_private_key_here
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
MAINNET_RPC_URL=https://mainnet.infura.io/v3/YOUR_INFURA_KEY

# Backend Configuration
PORT=5000
MONGODB_URI=mongodb://localhost:27017/rice_supply_chain
JWT_SECRET=your_secure_jwt_secret_key
JWT_EXPIRES_IN=7d

# Contract Addresses (filled after deployment)
REGISTRY_CONTRACT_ADDRESS=
TRACEABILITY_CONTRACT_ADDRESS=
QUALITY_CONTRACT_ADDRESS=

# IPFS Configuration
IPFS_HOST=localhost
IPFS_PORT=5001
IPFS_PROTOCOL=http

# Frontend Configuration
REACT_APP_API_URL=http://localhost:5000
REACT_APP_CHAIN_ID=1337
REACT_APP_NETWORK_NAME=localhost
```

## 🏃 Running the Application

### Development Mode (Local)

1. **Start a local blockchain node**
```bash
npx hardhat node
```

2. **Deploy smart contracts** (in a new terminal)
```bash
npx hardhat run scripts/deploy.js --network localhost
```

3. **Start MongoDB** (if not using Docker)
```bash
# On macOS
brew services start mongodb-community

# On Ubuntu
sudo systemctl start mongod
```

4. **Start the backend server**
```bash
cd backend
npm run dev
```

5. **Start the frontend**
```bash
cd frontend
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- Blockchain RPC: http://localhost:8545

### Using Docker

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

## 📜 Smart Contracts

### SupplyChainRegistry.sol

Manages stakeholder registration and role-based access control.

**Key Functions:**
- `registerStakeholder()`: Self-register as a stakeholder
- `approveStakeholder()`: Admin approves registration
- `revokeStakeholder()`: Admin revokes approval
- `getStakeholderDetails()`: Get stakeholder information

### ProductTraceability.sol

Tracks paddy and rice batches through the supply chain.

**Key Functions:**
- `createPaddyBatch()`: Farmer creates new paddy batch
- `transferPaddyCustody()`: Transfer batch to next stakeholder
- `convertPaddyToRice()`: Miller converts paddy to rice
- `getPaddyCustodyHistory()`: Get complete traceability history

### QualityVerification.sol

Manages quality inspections and certifications.

**Key Functions:**
- `addQualityInspection()`: Add inspection record
- `addCertification()`: Add certification
- `linkCertificationToBatch()`: Link cert to batch
- `getBatchInspections()`: Get all inspections for a batch

## 📚 API Documentation

### Authentication

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "walletAddress": "0x...",
  "name": "John Doe",
  "role": "farmer",
  "location": "Colombo District",
  "contactDetails": {
    "phone": "+94771234567"
  }
}
```

#### Login
```http
POST /api/auth/login
Content-Type: application/json

{
  "walletAddress": "0x...",
  "signature": "0x..."
}
```

### Batches

#### Create Paddy Batch
```http
POST /api/batches/paddy
Authorization: Bearer <token>
Content-Type: application/json

{
  "batchId": "PB2024-001",
  "variety": "Samba",
  "quantity": 1000,
  "location": "Colombo",
  "harvestDate": "2024-01-15",
  "qualityGrade": "A",
  "ipfsHash": "Qm..."
}
```

#### Get Batch Details
```http
GET /api/batches/:batchId
```

#### Get Batch History
```http
GET /api/batches/:batchId/history
```

#### Transfer Custody
```http
PUT /api/batches/:batchId/transfer
Authorization: Bearer <token>
Content-Type: application/json

{
  "toAddress": "0x...",
  "location": "Kandy Mill",
  "remarks": "Transferred to miller"
}
```

### Quality

#### Add Inspection
```http
POST /api/quality/inspect
Authorization: Bearer <token>
Content-Type: application/json

{
  "inspectionId": "INS001",
  "batchId": "PB2024-001",
  "grade": "A",
  "moistureContent": 1200,
  "defectsPercentage": 300,
  "ipfsHash": "Qm...",
  "remarks": "Excellent quality"
}
```

## 🧪 Testing

### Run Smart Contract Tests
```bash
npx hardhat test
```

### Run Tests with Coverage
```bash
npx hardhat coverage
```

### Run Gas Reporter
```bash
REPORT_GAS=true npx hardhat test
```

### Test Specific Contract
```bash
npx hardhat test test/SupplyChainRegistry.test.js
```

## 🚢 Deployment

### Deploy to Sepolia Testnet

1. **Configure environment variables**
```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=your_private_key
ETHERSCAN_API_KEY=your_etherscan_key
```

2. **Deploy contracts**
```bash
npx hardhat run scripts/deploy.js --network sepolia
```

3. **Verify contracts on Etherscan**
```bash
npx hardhat verify --network sepolia <CONTRACT_ADDRESS>
```

### Deploy to Production

1. **Update environment for mainnet**
2. **Audit smart contracts** (Recommended: Use OpenZeppelin Defender)
3. **Deploy with extra confirmations**
4. **Verify on Etherscan**
5. **Update frontend config with new addresses**

## 📖 Usage Guide

### For Farmers

1. **Register**
   - Connect MetaMask wallet
   - Fill registration form
   - Wait for admin approval

2. **Register Paddy Batch**
   - Navigate to "Register Batch"
   - Enter batch details (variety, quantity, location)
   - Upload harvest certificates to IPFS
   - Submit transaction
   - Print QR code

3. **Transfer to Collector/Miller**
   - Go to batch details
   - Click "Transfer Custody"
   - Enter recipient address
   - Confirm transaction

### For Millers

1. **Receive Paddy Batch**
   - Check incoming batches
   - Verify quality

2. **Conduct Quality Inspection**
   - Navigate to "Quality Inspection"
   - Enter inspection details
   - Upload inspection report
   - Submit to blockchain

3. **Convert Paddy to Rice**
   - Select paddy batch
   - Enter rice details (type, quantity)
   - Submit conversion transaction

### For Consumers

1. **Scan QR Code**
   - Use mobile camera to scan batch QR code
   - View complete traceability

2. **View History**
   - See all custody transfers
   - Check quality inspections
   - Verify certifications

## 🐛 Troubleshooting

### MetaMask Connection Issues

**Problem**: MetaMask not connecting

**Solution**:
- Ensure MetaMask is installed
- Check network (should be localhost:8545 for development)
- Clear MetaMask cache and reload

### Transaction Failures

**Problem**: Transactions failing

**Solution**:
- Check account has sufficient ETH for gas
- Verify you have the required role
- Check if stakeholder is approved
- Review contract event logs

### IPFS Upload Failures

**Problem**: Cannot upload to IPFS

**Solution**:
- Verify IPFS daemon is running: `ipfs daemon`
- Check IPFS configuration in .env
- Try using Pinata instead (update .env with API keys)

### Contract Not Found

**Problem**: Contract interaction fails

**Solution**:
- Verify contracts are deployed: check `deployments/` folder
- Ensure frontend config has correct addresses
- Re-deploy contracts if needed

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Coding Standards

- Follow Solidity style guide for smart contracts
- Use ESLint for JavaScript/React code
- Write tests for all new features
- Update documentation

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👥 Authors

- **Sri Lanka Rice Supply Chain Team**

## 🙏 Acknowledgments

- OpenZeppelin for secure smart contract libraries
- Hardhat team for excellent development tools
- IPFS for decentralized storage
- Material-UI for beautiful components
- The Ethereum community

## 📞 Support

For issues and questions:
- GitHub Issues: [Create an issue](https://github.com/your-org/blockchain_rice_tracker/issues)
- Email: support@ricesupplychain.lk
- Documentation: [Wiki](https://github.com/your-org/blockchain_rice_tracker/wiki)

---

**Built with ❤️ for Sri Lanka's Agricultural Sector**
