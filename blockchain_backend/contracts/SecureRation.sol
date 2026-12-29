// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract SecureRation {
    address public govtAdmin;

    struct Shop {
        bool isRegistered;
        uint256 inventory;
    }

    struct Citizen {
        bool isRegistered;
        uint256 monthlyQuota;
        uint256 lastClaimTime;
    }

    mapping(address => Shop) public shops;
    mapping(address => Citizen) public citizens;
    
    // NEW: Tracks pending requests (Citizen Address => Shop Address)
    mapping(address => address) public pendingClaims;

    event ShopAdded(address shop);
    event CitizenAdded(address citizen, uint256 quota);
    event StockAdded(address shop, uint256 amount);
    // NEW: Event for when a citizen asks for food
    event ClaimRequested(address citizen, address shop); 
    event RationClaimed(address citizen, address shop, uint256 amount, uint256 time);

    constructor() {
        govtAdmin = msg.sender;
    }

    modifier onlyAdmin() {
        require(msg.sender == govtAdmin, "FRAUD ALERT: Only Govt Admin allowed!");
        _;
    }

    function registerShop(address _shop) public onlyAdmin {
        require(!shops[_shop].isRegistered, "Shop already registered");
        shops[_shop] = Shop(true, 0);
        emit ShopAdded(_shop);
    }

    function registerCitizen(address _citizen, uint256 _quota) public onlyAdmin {
        require(!citizens[_citizen].isRegistered, "Citizen already registered");
        citizens[_citizen] = Citizen(true, _quota, 0);
        emit CitizenAdded(_citizen, _quota);
    }

    function addStockToShop(address _shop, uint256 _amount) public onlyAdmin {
        require(shops[_shop].isRegistered, "FRAUD ALERT: Unregistered Shop!");
        shops[_shop].inventory += _amount;
        emit StockAdded(_shop, _amount);
    }

    // -----------------------------------------------------------
    // NEW TWO-STEP VERIFICATION PROCESS
    // -----------------------------------------------------------

    // Step 1: Citizen initiates the request
    function requestRation(address _shop) public {
        Citizen storage citizen = citizens[msg.sender];
        require(citizen.isRegistered, "FRAUD ALERT: Unregistered Citizen!");
        require(shops[_shop].isRegistered, "FRAUD ALERT: Invalid Shop!");
        require(block.timestamp >= citizen.lastClaimTime + 5 minutes, "FRAUD ALERT: Already claimed this period!");
        
        // Log the pending request
        pendingClaims[msg.sender] = _shop;
        emit ClaimRequested(msg.sender, _shop);
    }

    // Step 2: Shop Owner logs in and approves the specific citizen's request
    function approveRation(address _citizen) public {
        require(shops[msg.sender].isRegistered, "FRAUD ALERT: Only registered shops can approve!");
        require(pendingClaims[_citizen] == msg.sender, "No pending claim for your shop from this citizen!");
        
        Citizen storage citizen = citizens[_citizen];
        require(shops[msg.sender].inventory >= citizen.monthlyQuota, "Shop out of stock!");

        // Execute the transfer
        shops[msg.sender].inventory -= citizen.monthlyQuota;
        citizen.lastClaimTime = block.timestamp;
        
        // Clear the pending claim so it can't be used again
        delete pendingClaims[_citizen];

        emit RationClaimed(_citizen, msg.sender, citizen.monthlyQuota, block.timestamp);
    }

    // Check functions for the Frontend
    function getShopInventory(address _shop) public view returns (uint256) {
        return shops[_shop].inventory;
    }

    function getCitizenDetails(address _citizen) public view returns (bool, uint256, uint256) {
        return (citizens[_citizen].isRegistered, citizens[_citizen].monthlyQuota, citizens[_citizen].lastClaimTime);
    }
}