// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title SupplyChainRegistry
 * @dev Manages stakeholder registration and role-based access control for Sri Lanka's rice supply chain
 * @notice This contract handles registration of farmers, collectors, millers, wholesalers, and retailers
 */
contract SupplyChainRegistry is AccessControl, Ownable {

    // Define role identifiers using keccak256 hash
    bytes32 public constant FARMER_ROLE = keccak256("FARMER_ROLE");
    bytes32 public constant COLLECTOR_ROLE = keccak256("COLLECTOR_ROLE");
    bytes32 public constant MILLER_ROLE = keccak256("MILLER_ROLE");
    bytes32 public constant WHOLESALER_ROLE = keccak256("WHOLESALER_ROLE");
    bytes32 public constant RETAILER_ROLE = keccak256("RETAILER_ROLE");

    // Enum for stakeholder roles
    enum StakeholderRole {
        None,
        Farmer,
        Collector,
        Miller,
        Wholesaler,
        Retailer
    }

    // Enum for registration status
    enum RegistrationStatus {
        Pending,
        Approved,
        Revoked
    }

    // Struct to store stakeholder information
    struct Stakeholder {
        address stakeholderAddress;
        string name;
        StakeholderRole role;
        string location;
        string contactDetails;
        RegistrationStatus status;
        uint256 registrationDate;
        bool exists;
    }

    // Mappings
    mapping(address => Stakeholder) private stakeholders;
    address[] private stakeholderAddresses;

    // Events
    event StakeholderRegistered(
        address indexed stakeholderAddress,
        string name,
        StakeholderRole role,
        uint256 registrationDate
    );

    event StakeholderApproved(
        address indexed stakeholderAddress,
        StakeholderRole role,
        uint256 approvalDate
    );

    event StakeholderRevoked(
        address indexed stakeholderAddress,
        StakeholderRole role,
        uint256 revocationDate
    );

    event StakeholderUpdated(
        address indexed stakeholderAddress,
        string name,
        string location,
        string contactDetails
    );

    /**
     * @dev Constructor sets the contract deployer as the default admin
     */
    constructor() Ownable(msg.sender) {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
    }

    /**
     * @dev Register a new stakeholder (self-registration, pending approval)
     * @param _name Name of the stakeholder
     * @param _role Role of the stakeholder
     * @param _location Physical location/address
     * @param _contactDetails Contact information (phone/email)
     */
    function registerStakeholder(
        string memory _name,
        StakeholderRole _role,
        string memory _location,
        string memory _contactDetails
    ) external {
        require(_role != StakeholderRole.None, "Invalid role");
        require(!stakeholders[msg.sender].exists, "Stakeholder already registered");
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(bytes(_location).length > 0, "Location cannot be empty");

        stakeholders[msg.sender] = Stakeholder({
            stakeholderAddress: msg.sender,
            name: _name,
            role: _role,
            location: _location,
            contactDetails: _contactDetails,
            status: RegistrationStatus.Pending,
            registrationDate: block.timestamp,
            exists: true
        });

        stakeholderAddresses.push(msg.sender);

        emit StakeholderRegistered(msg.sender, _name, _role, block.timestamp);
    }

    /**
     * @dev Approve a stakeholder registration (owner only)
     * @param _stakeholderAddress Address of the stakeholder to approve
     */
    function approveStakeholder(address _stakeholderAddress) external onlyOwner {
        require(stakeholders[_stakeholderAddress].exists, "Stakeholder not found");
        require(
            stakeholders[_stakeholderAddress].status == RegistrationStatus.Pending,
            "Stakeholder not in pending status"
        );

        stakeholders[_stakeholderAddress].status = RegistrationStatus.Approved;

        // Grant the appropriate role
        bytes32 role = _getRoleBytes(stakeholders[_stakeholderAddress].role);
        _grantRole(role, _stakeholderAddress);

        emit StakeholderApproved(
            _stakeholderAddress,
            stakeholders[_stakeholderAddress].role,
            block.timestamp
        );
    }

    /**
     * @dev Revoke a stakeholder registration (owner only)
     * @param _stakeholderAddress Address of the stakeholder to revoke
     */
    function revokeStakeholder(address _stakeholderAddress) external onlyOwner {
        require(stakeholders[_stakeholderAddress].exists, "Stakeholder not found");
        require(
            stakeholders[_stakeholderAddress].status == RegistrationStatus.Approved,
            "Stakeholder not approved"
        );

        stakeholders[_stakeholderAddress].status = RegistrationStatus.Revoked;

        // Revoke the role
        bytes32 role = _getRoleBytes(stakeholders[_stakeholderAddress].role);
        _revokeRole(role, _stakeholderAddress);

        emit StakeholderRevoked(
            _stakeholderAddress,
            stakeholders[_stakeholderAddress].role,
            block.timestamp
        );
    }

    /**
     * @dev Update stakeholder details (can only update own details)
     * @param _name Updated name
     * @param _location Updated location
     * @param _contactDetails Updated contact details
     */
    function updateStakeholderDetails(
        string memory _name,
        string memory _location,
        string memory _contactDetails
    ) external {
        require(stakeholders[msg.sender].exists, "Stakeholder not found");
        require(bytes(_name).length > 0, "Name cannot be empty");
        require(bytes(_location).length > 0, "Location cannot be empty");

        stakeholders[msg.sender].name = _name;
        stakeholders[msg.sender].location = _location;
        stakeholders[msg.sender].contactDetails = _contactDetails;

        emit StakeholderUpdated(msg.sender, _name, _location, _contactDetails);
    }

    /**
     * @dev Verify if an address is a registered and approved stakeholder
     * @param _address Address to verify
     * @return bool True if stakeholder is registered and approved
     */
    function isRegisteredStakeholder(address _address) external view returns (bool) {
        return stakeholders[_address].exists &&
               stakeholders[_address].status == RegistrationStatus.Approved;
    }

    /**
     * @dev Check if an address has a specific role
     * @param _address Address to check
     * @param _role Role to verify
     * @return bool True if address has the specified role
     */
    function hasStakeholderRole(address _address, StakeholderRole _role)
        external
        view
        returns (bool)
    {
        return stakeholders[_address].exists &&
               stakeholders[_address].status == RegistrationStatus.Approved &&
               stakeholders[_address].role == _role;
    }

    /**
     * @dev Get stakeholder details by address
     * @param _address Address of the stakeholder
     * @return Stakeholder struct containing all details
     */
    function getStakeholderDetails(address _address)
        external
        view
        returns (Stakeholder memory)
    {
        require(stakeholders[_address].exists, "Stakeholder not found");
        return stakeholders[_address];
    }

    /**
     * @dev Get the role of a stakeholder
     * @param _address Address of the stakeholder
     * @return StakeholderRole enum value
     */
    function getStakeholderRole(address _address)
        external
        view
        returns (StakeholderRole)
    {
        require(stakeholders[_address].exists, "Stakeholder not found");
        return stakeholders[_address].role;
    }

    /**
     * @dev Get registration status of a stakeholder
     * @param _address Address of the stakeholder
     * @return RegistrationStatus enum value
     */
    function getRegistrationStatus(address _address)
        external
        view
        returns (RegistrationStatus)
    {
        require(stakeholders[_address].exists, "Stakeholder not found");
        return stakeholders[_address].status;
    }

    /**
     * @dev Get all stakeholder addresses
     * @return Array of all registered stakeholder addresses
     */
    function getAllStakeholders() external view returns (address[] memory) {
        return stakeholderAddresses;
    }

    /**
     * @dev Get count of all stakeholders
     * @return Total number of registered stakeholders
     */
    function getStakeholderCount() external view returns (uint256) {
        return stakeholderAddresses.length;
    }

    /**
     * @dev Internal function to get role bytes from enum
     * @param _role StakeholderRole enum value
     * @return bytes32 role identifier
     */
    function _getRoleBytes(StakeholderRole _role) internal pure returns (bytes32) {
        if (_role == StakeholderRole.Farmer) return FARMER_ROLE;
        if (_role == StakeholderRole.Collector) return COLLECTOR_ROLE;
        if (_role == StakeholderRole.Miller) return MILLER_ROLE;
        if (_role == StakeholderRole.Wholesaler) return WHOLESALER_ROLE;
        if (_role == StakeholderRole.Retailer) return RETAILER_ROLE;
        revert("Invalid role");
    }

    /**
     * @dev Check if address has farmer role
     * @param _address Address to check
     * @return bool True if address is an approved farmer
     */
    function isFarmer(address _address) external view returns (bool) {
        return hasRole(FARMER_ROLE, _address);
    }

    /**
     * @dev Check if address has collector role
     * @param _address Address to check
     * @return bool True if address is an approved collector
     */
    function isCollector(address _address) external view returns (bool) {
        return hasRole(COLLECTOR_ROLE, _address);
    }

    /**
     * @dev Check if address has miller role
     * @param _address Address to check
     * @return bool True if address is an approved miller
     */
    function isMiller(address _address) external view returns (bool) {
        return hasRole(MILLER_ROLE, _address);
    }

    /**
     * @dev Check if address has wholesaler role
     * @param _address Address to check
     * @return bool True if address is an approved wholesaler
     */
    function isWholesaler(address _address) external view returns (bool) {
        return hasRole(WHOLESALER_ROLE, _address);
    }

    /**
     * @dev Check if address has retailer role
     * @param _address Address to check
     * @return bool True if address is an approved retailer
     */
    function isRetailer(address _address) external view returns (bool) {
        return hasRole(RETAILER_ROLE, _address);
    }
}
