// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./SupplyChainRegistry.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title QualityVerification
 * @dev Manages quality inspections and certifications for rice and paddy batches
 * @notice Allows authorized inspectors to add quality checks and certifications
 */
contract QualityVerification is Ownable {

    // Reference to the SupplyChainRegistry contract
    SupplyChainRegistry public registry;

    // Enum for quality grades
    enum Grade {
        A,  // Premium quality
        B,  // Standard quality
        C,  // Basic quality
        Failed  // Does not meet minimum standards
    }

    // Struct for Quality Inspection
    struct QualityInspection {
        string inspectionId;
        string batchId;             // Can be paddy or rice batch ID
        address inspector;
        uint256 inspectionDate;
        Grade grade;
        uint256 moistureContent;    // Moisture percentage (multiplied by 100, e.g., 1450 = 14.50%)
        uint256 defectsPercentage;  // Defects percentage (multiplied by 100)
        string[] certifications;    // Array of certification names
        string ipfsHash;            // IPFS hash for detailed inspection report
        bool passed;                // Whether the batch passed quality standards
        string remarks;
        bool exists;
    }

    // Struct for Certification
    struct Certification {
        string certificationId;
        string name;                // e.g., "Organic", "SLS Standard", "ISO 22000"
        string issuingAuthority;
        uint256 issueDate;
        uint256 expiryDate;
        string ipfsHash;            // Certificate document hash
        bool isActive;
    }

    // Mappings
    mapping(string => QualityInspection) public inspections;
    mapping(string => QualityInspection[]) public batchInspections; // All inspections for a batch
    mapping(string => Certification) public certifications;
    mapping(address => bool) public authorizedInspectors;
    mapping(string => string[]) public batchCertifications; // Certifications linked to batches

    // Arrays
    string[] public inspectionIds;
    string[] public certificationIds;

    // Quality standards configuration
    uint256 public maxMoistureContent = 1400;      // 14.00% max moisture
    uint256 public maxDefectsPercentage = 500;     // 5.00% max defects

    // Events
    event InspectorAuthorized(address indexed inspector, uint256 timestamp);
    event InspectorRevoked(address indexed inspector, uint256 timestamp);

    event QualityInspectionAdded(
        string indexed inspectionId,
        string indexed batchId,
        address indexed inspector,
        Grade grade,
        bool passed
    );

    event CertificationAdded(
        string indexed certificationId,
        string name,
        string issuingAuthority,
        uint256 issueDate
    );

    event CertificationLinkedToBatch(
        string indexed batchId,
        string indexed certificationId,
        uint256 timestamp
    );

    event QualityStandardsUpdated(
        uint256 maxMoistureContent,
        uint256 maxDefectsPercentage,
        uint256 timestamp
    );

    /**
     * @dev Constructor
     * @param _registryAddress Address of SupplyChainRegistry contract
     */
    constructor(address _registryAddress) Ownable(msg.sender) {
        require(_registryAddress != address(0), "Invalid registry address");
        registry = SupplyChainRegistry(_registryAddress);
    }

    /**
     * @dev Modifier to check if caller is an authorized inspector or miller
     */
    modifier onlyAuthorizedInspector() {
        require(
            authorizedInspectors[msg.sender] || registry.isMiller(msg.sender),
            "Not authorized to perform inspections"
        );
        _;
    }

    /**
     * @dev Authorize a quality inspector (owner only)
     * @param _inspector Address of the inspector to authorize
     */
    function authorizeInspector(address _inspector) external onlyOwner {
        require(_inspector != address(0), "Invalid inspector address");
        require(!authorizedInspectors[_inspector], "Inspector already authorized");

        authorizedInspectors[_inspector] = true;
        emit InspectorAuthorized(_inspector, block.timestamp);
    }

    /**
     * @dev Revoke inspector authorization (owner only)
     * @param _inspector Address of the inspector to revoke
     */
    function revokeInspector(address _inspector) external onlyOwner {
        require(authorizedInspectors[_inspector], "Inspector not authorized");

        authorizedInspectors[_inspector] = false;
        emit InspectorRevoked(_inspector, block.timestamp);
    }

    /**
     * @dev Add a quality inspection for a batch
     * @param _inspectionId Unique inspection ID
     * @param _batchId Batch ID being inspected
     * @param _grade Quality grade assigned
     * @param _moistureContent Moisture content percentage (x100)
     * @param _defectsPercentage Defects percentage (x100)
     * @param _ipfsHash IPFS hash for detailed inspection report
     * @param _remarks Additional remarks
     */
    function addQualityInspection(
        string memory _inspectionId,
        string memory _batchId,
        Grade _grade,
        uint256 _moistureContent,
        uint256 _defectsPercentage,
        string memory _ipfsHash,
        string memory _remarks
    ) external onlyAuthorizedInspector {
        require(bytes(_inspectionId).length > 0, "Inspection ID cannot be empty");
        require(bytes(_batchId).length > 0, "Batch ID cannot be empty");
        require(!inspections[_inspectionId].exists, "Inspection ID already exists");
        require(_moistureContent <= 10000, "Invalid moisture content"); // Max 100%
        require(_defectsPercentage <= 10000, "Invalid defects percentage"); // Max 100%

        // Determine if batch passed quality standards
        bool passed = _checkQualityStandards(_grade, _moistureContent, _defectsPercentage);

        QualityInspection memory inspection = QualityInspection({
            inspectionId: _inspectionId,
            batchId: _batchId,
            inspector: msg.sender,
            inspectionDate: block.timestamp,
            grade: _grade,
            moistureContent: _moistureContent,
            defectsPercentage: _defectsPercentage,
            certifications: new string[](0),
            ipfsHash: _ipfsHash,
            passed: passed,
            remarks: _remarks,
            exists: true
        });

        inspections[_inspectionId] = inspection;
        batchInspections[_batchId].push(inspection);
        inspectionIds.push(_inspectionId);

        emit QualityInspectionAdded(_inspectionId, _batchId, msg.sender, _grade, passed);
    }

    /**
     * @dev Add a certification
     * @param _certificationId Unique certification ID
     * @param _name Certification name
     * @param _issuingAuthority Authority that issued the certification
     * @param _issueDate Issue date
     * @param _expiryDate Expiry date
     * @param _ipfsHash IPFS hash for certificate document
     */
    function addCertification(
        string memory _certificationId,
        string memory _name,
        string memory _issuingAuthority,
        uint256 _issueDate,
        uint256 _expiryDate,
        string memory _ipfsHash
    ) external onlyAuthorizedInspector {
        require(bytes(_certificationId).length > 0, "Certification ID cannot be empty");
        require(bytes(_name).length > 0, "Certification name cannot be empty");
        require(!certifications[_certificationId].isActive, "Certification already exists");
        require(_expiryDate > _issueDate, "Expiry date must be after issue date");

        certifications[_certificationId] = Certification({
            certificationId: _certificationId,
            name: _name,
            issuingAuthority: _issuingAuthority,
            issueDate: _issueDate,
            expiryDate: _expiryDate,
            ipfsHash: _ipfsHash,
            isActive: true
        });

        certificationIds.push(_certificationId);

        emit CertificationAdded(_certificationId, _name, _issuingAuthority, _issueDate);
    }

    /**
     * @dev Link a certification to a batch
     * @param _batchId Batch ID
     * @param _certificationId Certification ID to link
     */
    function linkCertificationToBatch(
        string memory _batchId,
        string memory _certificationId
    ) external onlyAuthorizedInspector {
        require(bytes(_batchId).length > 0, "Batch ID cannot be empty");
        require(certifications[_certificationId].isActive, "Certification does not exist");
        require(
            block.timestamp <= certifications[_certificationId].expiryDate,
            "Certification has expired"
        );

        // Add certification to batch
        batchCertifications[_batchId].push(_certificationId);

        emit CertificationLinkedToBatch(_batchId, _certificationId, block.timestamp);
    }

    /**
     * @dev Get all inspections for a specific batch
     * @param _batchId Batch ID
     * @return Array of QualityInspection structs
     */
    function getBatchInspections(string memory _batchId)
        external
        view
        returns (QualityInspection[] memory)
    {
        return batchInspections[_batchId];
    }

    /**
     * @dev Get all certifications linked to a batch
     * @param _batchId Batch ID
     * @return Array of certification IDs
     */
    function getBatchCertifications(string memory _batchId)
        external
        view
        returns (string[] memory)
    {
        return batchCertifications[_batchId];
    }

    /**
     * @dev Get certification details
     * @param _certificationId Certification ID
     * @return Certification struct
     */
    function getCertification(string memory _certificationId)
        external
        view
        returns (Certification memory)
    {
        require(certifications[_certificationId].isActive, "Certification does not exist");
        return certifications[_certificationId];
    }

    /**
     * @dev Get inspection details
     * @param _inspectionId Inspection ID
     * @return QualityInspection struct
     */
    function getInspection(string memory _inspectionId)
        external
        view
        returns (QualityInspection memory)
    {
        require(inspections[_inspectionId].exists, "Inspection does not exist");
        return inspections[_inspectionId];
    }

    /**
     * @dev Verify if a batch has passed quality standards
     * @param _batchId Batch ID
     * @return bool True if batch has at least one passing inspection
     */
    function hasBatchPassedQuality(string memory _batchId)
        external
        view
        returns (bool)
    {
        QualityInspection[] memory batchInspectionsList = batchInspections[_batchId];

        if (batchInspectionsList.length == 0) {
            return false;
        }

        // Check if the most recent inspection passed
        return batchInspectionsList[batchInspectionsList.length - 1].passed;
    }

    /**
     * @dev Get the latest inspection for a batch
     * @param _batchId Batch ID
     * @return QualityInspection struct of the most recent inspection
     */
    function getLatestInspection(string memory _batchId)
        external
        view
        returns (QualityInspection memory)
    {
        QualityInspection[] memory batchInspectionsList = batchInspections[_batchId];
        require(batchInspectionsList.length > 0, "No inspections found for this batch");

        return batchInspectionsList[batchInspectionsList.length - 1];
    }

    /**
     * @dev Update quality standards (owner only)
     * @param _maxMoistureContent Maximum allowed moisture content (x100)
     * @param _maxDefectsPercentage Maximum allowed defects percentage (x100)
     */
    function updateQualityStandards(
        uint256 _maxMoistureContent,
        uint256 _maxDefectsPercentage
    ) external onlyOwner {
        require(_maxMoistureContent <= 10000, "Invalid moisture content");
        require(_maxDefectsPercentage <= 10000, "Invalid defects percentage");

        maxMoistureContent = _maxMoistureContent;
        maxDefectsPercentage = _maxDefectsPercentage;

        emit QualityStandardsUpdated(
            _maxMoistureContent,
            _maxDefectsPercentage,
            block.timestamp
        );
    }

    /**
     * @dev Check if inspection meets quality standards
     * @param _grade Quality grade
     * @param _moistureContent Moisture content
     * @param _defectsPercentage Defects percentage
     * @return bool True if meets standards
     */
    function _checkQualityStandards(
        Grade _grade,
        uint256 _moistureContent,
        uint256 _defectsPercentage
    ) internal view returns (bool) {
        if (_grade == Grade.Failed) {
            return false;
        }

        if (_moistureContent > maxMoistureContent) {
            return false;
        }

        if (_defectsPercentage > maxDefectsPercentage) {
            return false;
        }

        return true;
    }

    /**
     * @dev Get total number of inspections
     * @return Total inspection count
     */
    function getInspectionCount() external view returns (uint256) {
        return inspectionIds.length;
    }

    /**
     * @dev Get total number of certifications
     * @return Total certification count
     */
    function getCertificationCount() external view returns (uint256) {
        return certificationIds.length;
    }

    /**
     * @dev Check if an address is an authorized inspector
     * @param _address Address to check
     * @return bool True if authorized
     */
    function isAuthorizedInspector(address _address) external view returns (bool) {
        return authorizedInspectors[_address] || registry.isMiller(_address);
    }

    /**
     * @dev Get all inspection IDs
     * @return Array of all inspection IDs
     */
    function getAllInspectionIds() external view returns (string[] memory) {
        return inspectionIds;
    }

    /**
     * @dev Get all certification IDs
     * @return Array of all certification IDs
     */
    function getAllCertificationIds() external view returns (string[] memory) {
        return certificationIds;
    }
}
