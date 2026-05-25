// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TimeCapsule {
    struct Capsule {
        address creator;
        string title;
        string message;
        address recipient;
        uint256 unlockAt;
        bool opened;
        uint256 createdAt;
    }

    Capsule[] public capsules;
    mapping(address => uint256[]) private myCreated;
    mapping(address => uint256[]) private myReceived;

    function create(string calldata title, string calldata message, address recipient, uint256 unlockAt) external returns (uint256) {
        require(unlockAt > block.timestamp, "Must be future");
        uint256 id = capsules.length;
        capsules.push(Capsule(msg.sender, title, message, recipient, unlockAt, false, block.timestamp));
        myCreated[msg.sender].push(id);
        if (recipient != address(0) && recipient != msg.sender) myReceived[recipient].push(id);
        return id;
    }

    function open(uint256 id) external {
        Capsule storage c = capsules[id];
        require(block.timestamp >= c.unlockAt, "Not yet unlocked");
        require(!c.opened, "Already opened");
        require(c.recipient == address(0) || c.recipient == msg.sender || c.creator == msg.sender, "Not for you");
        c.opened = true;
    }

    function getCapsule(uint256 id) external view returns (Capsule memory) { return capsules[id]; }
    function getMyCreated() external view returns (uint256[] memory) { return myCreated[msg.sender]; }
    function getMyReceived() external view returns (uint256[] memory) { return myReceived[msg.sender]; }
    function totalCapsules() external view returns (uint256) { return capsules.length; }
}
