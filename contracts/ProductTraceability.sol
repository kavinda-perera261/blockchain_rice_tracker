// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./SupplyChainRegistry.sol";

/**
 * @title ProductTraceability
 * @dev Tracks paddy and rice batches through Sri Lanka's rice supply chain
 * @notice Manages batch creation, custody transfers, and conversion from paddy to rice
 */
contract ProductTraceability {

    // Reference to the SupplyChainRegistry contract
    SupplyChainRegistry public registry;

    // Enum for batch status
    enum BatchStatus {
        Harvested,      // Initial state - paddy harvested by farmer
        Collected,      // Collected by collector
        Milled,         // Processed by miller (for rice batches)
        Distributed,    // Distributed to wholesaler
        Sold            // Final state - sold to consumer
    }

    // Enum for quality grades
    enum QualityGrade {
        A,  // Premium quality
        B,  // Standard quality
        C   // Basic quality
    }

    // Struct for Paddy Batch
    struct PaddyBatch {
        string batchId;
        address farmerAddress;
        string variety;              // e.g., "Samba", "Nadu", "Keeri Samba"
        uint256 quantity;            // Quantity in kilograms
        string location;
        uint256 harvestDate;
        QualityGrade qualityGrade;
        string ipfsHash;             // IPFS hash for documents/certificates
        BatchStatus status;
        bool exists;
        bool convertedToRice;        // Flag to track if converted to rice
        string convertedRiceBatchId; // Reference to rice batch if converted
    }

    // Struct for Rice Batch (converted from paddy)
    struct RiceBatch {
        string batchId;
        string sourcePaddyBatchId;   // Reference to original paddy batch
        address millerAddress;
        string riceType;             // e.g., "White Rice", "Red Rice", "Parboiled"
        uint256 quantity;            // Quantity in kilograms
        uint256 millingDate;
        QualityGrade qualityGrade;
        string ipfsHash;
        BatchStatus status;
        bool exists;
    }

    // Struct for custody transfer history
    struct CustodyTransfer {
        address from;
        address to;
        uint256 timestamp;
        string location;
        string remarks;
    }

    // Mappings
    mapping(string => PaddyBatch) public paddyBatches;
    mapping(string => RiceBatch) public riceBatches;
    mapping(string => CustodyTransfer[]) public paddyCustodyHistory;
    mapping(string => CustodyTransfer[]) public riceCustodyHistory;
    mapping(string => address) public currentPaddyCustodian;
    mapping(string => address) public currentRiceCustodian;

    // Arrays to store all batch IDs
    string[] public paddyBatchIds;
    string[] public riceBatchIds;

    // Events
    event PaddyBatchCreated(
        string indexed batchId,
        address indexed farmer,
        string variety,
        uint256 quantity,
        uint256 harvestDate
    );

    event RiceBatchCreated(
        string indexed riceBatchId,
        string indexed paddyBatchId,
        address indexed miller,
        string riceType,
        uint256 quantity
    );

    event PaddyCustodyTransferred(
        string indexed batchId,
        address indexed from,
        address indexed to,
        uint256 timestamp
    );

    event RiceCustodyTransferred(
        string indexed batchId,
        address indexed from,
        address indexed to,
        uint256 timestamp
    );

    event BatchStatusUpdated(
        string indexed batchId,
        BatchStatus newStatus,
        uint256 timestamp
    );

    event PaddyConvertedToRice(
        string indexed paddyBatchId,
        string indexed riceBatchId,
        address indexed miller,
        uint256 timestamp
    );

    /**
     * @dev Constructor - sets the registry contract address
     * @param _registryAddress Address of the SupplyChainRegistry contract
     */
    constructor(address _registryAddress) {
        require(_registryAddress != address(0), "Invalid registry address");
        registry = SupplyChainRegistry(_registryAddress);
    }

    /**
     * @dev Modifier to check if caller is an approved farmer
     */
    modifier onlyFarmer() {
        require(registry.isFarmer(msg.sender), "Only farmers can perform this action");
        _;
    }

    /**
     * @dev Modifier to check if caller is an approved miller
     */
    modifier onlyMiller() {
        require(registry.isMiller(msg.sender), "Only millers can perform this action");
        _;
    }

    /**
     * @dev Modifier to check if caller is a registered stakeholder
     */
    modifier onlyRegisteredStakeholder() {
        require(
            registry.isRegisteredStakeholder(msg.sender),
            "Only registered stakeholders can perform this action"
        );
        _;
    }

    /**
     * @dev Create a new paddy batch (farmer only)
     * @param _batchId Unique identifier for the batch
     * @param _variety Paddy variety
     * @param _quantity Quantity in kilograms
     * @param _location Harvest location
     * @param _harvestDate Harvest date (Unix timestamp)
     * @param _qualityGrade Quality grade
     * @param _ipfsHash IPFS hash for related documents
     */
    function createPaddyBatch(
        string memory _batchId,
        string memory _variety,
        uint256 _quantity,
        string memory _location,
        uint256 _harvestDate,
        QualityGrade _qualityGrade,
        string memory _ipfsHash
    ) external onlyFarmer {
        require(bytes(_batchId).length > 0, "Batch ID cannot be empty");
        require(!paddyBatches[_batchId].exists, "Batch ID already exists");
        require(_quantity > 0, "Quantity must be greater than zero");
        require(bytes(_variety).length > 0, "Variety cannot be empty");
        require(_harvestDate <= block.timestamp, "Harvest date cannot be in the future");

        paddyBatches[_batchId] = PaddyBatch({
            batchId: _batchId,
            farmerAddress: msg.sender,
            variety: _variety,
            quantity: _quantity,
            location: _location,
            harvestDate: _harvestDate,
            qualityGrade: _qualityGrade,
            ipfsHash: _ipfsHash,
            status: BatchStatus.Harvested,
            exists: true,
            convertedToRice: false,
            convertedRiceBatchId: ""
        });

        // Set initial custodian as the farmer
        currentPaddyCustodian[_batchId] = msg.sender;

        // Add initial custody record
        paddyCustodyHistory[_batchId].push(CustodyTransfer({
            from: address(0),
            to: msg.sender,
            timestamp: block.timestamp,
            location: _location,
            remarks: "Initial harvest"
        }));

        paddyBatchIds.push(_batchId);

        emit PaddyBatchCreated(_batchId, msg.sender, _variety, _quantity, _harvestDate);
    }

    /**
     * @dev Transfer paddy batch custody to another stakeholder
     * @param _batchId Batch ID to transfer
     * @param _to Address of the new custodian
     * @param _location Current location
     * @param _remarks Additional notes about the transfer
     */
    function transferPaddyCustody(
        string memory _batchId,
        address _to,
        string memory _location,
        string memory _remarks
    ) external onlyRegisteredStakeholder {
        require(paddyBatches[_batchId].exists, "Batch does not exist");
        require(!paddyBatches[_batchId].convertedToRice, "Batch already converted to rice");
        require(
            currentPaddyCustodian[_batchId] == msg.sender,
            "Only current custodian can transfer"
        );
        require(registry.isRegisteredStakeholder(_to), "Recipient not registered");
        require(_to != msg.sender, "Cannot transfer to yourself");

        // Update custodian
        currentPaddyCustodian[_batchId] = _to;

        // Add custody record
        paddyCustodyHistory[_batchId].push(CustodyTransfer({
            from: msg.sender,
            to: _to,
            timestamp: block.timestamp,
            location: _location,
            remarks: _remarks
        }));

        // Update status based on recipient's role
        _updatePaddyStatusBasedOnRole(_batchId, _to);

        emit PaddyCustodyTransferred(_batchId, msg.sender, _to, block.timestamp);
    }

    /**
     * @dev Convert paddy batch to rice batch (miller only)
     * @param _paddyBatchId Source paddy batch ID
     * @param _riceBatchId New rice batch ID
     * @param _riceType Type of rice produced
     * @param _riceQuantity Quantity of rice produced (in kg)
     * @param _qualityGrade Quality grade of rice
     * @param _ipfsHash IPFS hash for milling documents
     */
    function convertPaddyToRice(
        string memory _paddyBatchId,
        string memory _riceBatchId,
        string memory _riceType,
        uint256 _riceQuantity,
        QualityGrade _qualityGrade,
        string memory _ipfsHash
    ) external onlyMiller {
        require(paddyBatches[_paddyBatchId].exists, "Paddy batch does not exist");
        require(!paddyBatches[_paddyBatchId].convertedToRice, "Paddy already converted");
        require(
            currentPaddyCustodian[_paddyBatchId] == msg.sender,
            "Miller must have custody of paddy"
        );
        require(!riceBatches[_riceBatchId].exists, "Rice batch ID already exists");
        require(_riceQuantity > 0, "Rice quantity must be greater than zero");
        require(
            _riceQuantity <= paddyBatches[_paddyBatchId].quantity,
            "Rice quantity cannot exceed paddy quantity"
        );

        // Mark paddy as converted
        paddyBatches[_paddyBatchId].convertedToRice = true;
        paddyBatches[_paddyBatchId].convertedRiceBatchId = _riceBatchId;
        paddyBatches[_paddyBatchId].status = BatchStatus.Milled;

        // Create rice batch
        riceBatches[_riceBatchId] = RiceBatch({
            batchId: _riceBatchId,
            sourcePaddyBatchId: _paddyBatchId,
            millerAddress: msg.sender,
            riceType: _riceType,
            quantity: _riceQuantity,
            millingDate: block.timestamp,
            qualityGrade: _qualityGrade,
            ipfsHash: _ipfsHash,
            status: BatchStatus.Milled,
            exists: true
        });

        // Set miller as initial custodian of rice
        currentRiceCustodian[_riceBatchId] = msg.sender;

        // Add initial rice custody record
        riceCustodyHistory[_riceBatchId].push(CustodyTransfer({
            from: address(0),
            to: msg.sender,
            timestamp: block.timestamp,
            location: paddyBatches[_paddyBatchId].location,
            remarks: "Milled from paddy"
        }));

        riceBatchIds.push(_riceBatchId);

        emit RiceBatchCreated(_riceBatchId, _paddyBatchId, msg.sender, _riceType, _riceQuantity);
        emit PaddyConvertedToRice(_paddyBatchId, _riceBatchId, msg.sender, block.timestamp);
    }

    /**
     * @dev Transfer rice batch custody
     * @param _batchId Rice batch ID
     * @param _to New custodian address
     * @param _location Current location
     * @param _remarks Transfer remarks
     */
    function transferRiceCustody(
        string memory _batchId,
        address _to,
        string memory _location,
        string memory _remarks
    ) external onlyRegisteredStakeholder {
        require(riceBatches[_batchId].exists, "Rice batch does not exist");
        require(
            currentRiceCustodian[_batchId] == msg.sender,
            "Only current custodian can transfer"
        );
        require(registry.isRegisteredStakeholder(_to), "Recipient not registered");
        require(_to != msg.sender, "Cannot transfer to yourself");

        // Update custodian
        currentRiceCustodian[_batchId] = _to;

        // Add custody record
        riceCustodyHistory[_batchId].push(CustodyTransfer({
            from: msg.sender,
            to: _to,
            timestamp: block.timestamp,
            location: _location,
            remarks: _remarks
        }));

        // Update status based on recipient's role
        _updateRiceStatusBasedOnRole(_batchId, _to);

        emit RiceCustodyTransferred(_batchId, msg.sender, _to, block.timestamp);
    }

    /**
     * @dev Update paddy batch status
     * @param _batchId Batch ID
     * @param _newStatus New status
     */
    function updatePaddyBatchStatus(string memory _batchId, BatchStatus _newStatus)
        external
        onlyRegisteredStakeholder
    {
        require(paddyBatches[_batchId].exists, "Batch does not exist");
        require(
            currentPaddyCustodian[_batchId] == msg.sender,
            "Only current custodian can update status"
        );

        paddyBatches[_batchId].status = _newStatus;
        emit BatchStatusUpdated(_batchId, _newStatus, block.timestamp);
    }

    /**
     * @dev Update rice batch status
     * @param _batchId Batch ID
     * @param _newStatus New status
     */
    function updateRiceBatchStatus(string memory _batchId, BatchStatus _newStatus)
        external
        onlyRegisteredStakeholder
    {
        require(riceBatches[_batchId].exists, "Batch does not exist");
        require(
            currentRiceCustodian[_batchId] == msg.sender,
            "Only current custodian can update status"
        );

        riceBatches[_batchId].status = _newStatus;
        emit BatchStatusUpdated(_batchId, _newStatus, block.timestamp);
    }

    /**
     * @dev Get complete paddy batch custody history
     * @param _batchId Batch ID
     * @return Array of custody transfers
     */
    function getPaddyCustodyHistory(string memory _batchId)
        external
        view
        returns (CustodyTransfer[] memory)
    {
        require(paddyBatches[_batchId].exists, "Batch does not exist");
        return paddyCustodyHistory[_batchId];
    }

    /**
     * @dev Get complete rice batch custody history
     * @param _batchId Batch ID
     * @return Array of custody transfers
     */
    function getRiceCustodyHistory(string memory _batchId)
        external
        view
        returns (CustodyTransfer[] memory)
    {
        require(riceBatches[_batchId].exists, "Batch does not exist");
        return riceCustodyHistory[_batchId];
    }

    /**
     * @dev Get paddy batch details
     * @param _batchId Batch ID
     * @return PaddyBatch struct
     */
    function getPaddyBatch(string memory _batchId)
        external
        view
        returns (PaddyBatch memory)
    {
        require(paddyBatches[_batchId].exists, "Batch does not exist");
        return paddyBatches[_batchId];
    }

    /**
     * @dev Get rice batch details
     * @param _batchId Batch ID
     * @return RiceBatch struct
     */
    function getRiceBatch(string memory _batchId)
        external
        view
        returns (RiceBatch memory)
    {
        require(riceBatches[_batchId].exists, "Batch does not exist");
        return riceBatches[_batchId];
    }

    /**
     * @dev Get all paddy batch IDs
     * @return Array of batch IDs
     */
    function getAllPaddyBatchIds() external view returns (string[] memory) {
        return paddyBatchIds;
    }

    /**
     * @dev Get all rice batch IDs
     * @return Array of batch IDs
     */
    function getAllRiceBatchIds() external view returns (string[] memory) {
        return riceBatchIds;
    }

    /**
     * @dev Get current custodian of paddy batch
     * @param _batchId Batch ID
     * @return Address of current custodian
     */
    function getPaddyCustodian(string memory _batchId)
        external
        view
        returns (address)
    {
        require(paddyBatches[_batchId].exists, "Batch does not exist");
        return currentPaddyCustodian[_batchId];
    }

    /**
     * @dev Get current custodian of rice batch
     * @param _batchId Batch ID
     * @return Address of current custodian
     */
    function getRiceCustodian(string memory _batchId)
        external
        view
        returns (address)
    {
        require(riceBatches[_batchId].exists, "Batch does not exist");
        return currentRiceCustodian[_batchId];
    }

    /**
     * @dev Internal function to update paddy status based on recipient role
     * @param _batchId Batch ID
     * @param _recipient Recipient address
     */
    function _updatePaddyStatusBasedOnRole(string memory _batchId, address _recipient)
        internal
    {
        if (registry.isCollector(_recipient)) {
            paddyBatches[_batchId].status = BatchStatus.Collected;
        } else if (registry.isMiller(_recipient)) {
            // Status will be updated to Milled when converted to rice
        } else if (registry.isWholesaler(_recipient)) {
            paddyBatches[_batchId].status = BatchStatus.Distributed;
        } else if (registry.isRetailer(_recipient)) {
            paddyBatches[_batchId].status = BatchStatus.Sold;
        }
    }

    /**
     * @dev Internal function to update rice status based on recipient role
     * @param _batchId Batch ID
     * @param _recipient Recipient address
     */
    function _updateRiceStatusBasedOnRole(string memory _batchId, address _recipient)
        internal
    {
        if (registry.isWholesaler(_recipient)) {
            riceBatches[_batchId].status = BatchStatus.Distributed;
        } else if (registry.isRetailer(_recipient)) {
            riceBatches[_batchId].status = BatchStatus.Sold;
        }
    }
}
