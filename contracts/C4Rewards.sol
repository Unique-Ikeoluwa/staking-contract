// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract C4Rewards {
    string public name = "C4Rewards";
    string public symbol = "C4R";
    uint8 public decimals = 18;
    uint256 public totalSupply;
    address public stakingContract;

    mapping(address => uint256) public balanceOf;

    event Transfer(address indexed from, address indexed to, uint256 value);

    constructor() {
        stakingContract = msg.sender;
    }

    modifier onlyStaking() {
        require(msg.sender == stakingContract, "Only staking contract");
        _;
    }

    function setStakingContract(address _staking) external {
        require(msg.sender == stakingContract, "Not authorized");
        stakingContract = _staking;
    }

    function mint(address to, uint256 amount) external onlyStaking {
        totalSupply += amount;
        balanceOf[to] += amount;
        emit Transfer(address(0), to, amount);
    }
}