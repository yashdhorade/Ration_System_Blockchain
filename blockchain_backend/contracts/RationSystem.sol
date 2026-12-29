// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract RationSystem {
    address public admin;

    struct Shop {
        string name;
        uint256 inventory;
        bool isActive;
    }

    mapping(address => Shop) public shops;

    constructor() { admin = msg.sender; }

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can perform this action");
        _;
    }

    function registerShop(address _shopAddress, string memory _name) public onlyAdmin {
        shops[_shopAddress] = Shop(_name, 0, true);
    }

    function addStockToShop(address _shopAddress, uint256 _amount) public onlyAdmin {
        require(shops[_shopAddress].isActive, "Shop not registered");
        shops[_shopAddress].inventory += _amount;
    }

    function getShopInventory(address _shopAddress) public view returns (uint256) {
        return shops[_shopAddress].inventory;
    }
}