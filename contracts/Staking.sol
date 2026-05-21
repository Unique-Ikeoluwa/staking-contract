// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

interface IRewardToken {
    function mint(address to, uint256 amount) external;
}

contract Staking {
    IERC20 public immutable stakingToken;
    IRewardToken public immutable rewardToken;

    uint256 public constant MONTH_IN_SECONDS = 30 days;
    uint256 public constant MIN_STAKING_TIME = 90 days;

    mapping(address => uint256) public stakedBalance;
    mapping(address => uint256) public lastStakeTimestamp;

    bool private locked;

    event Staked(address indexed user, uint256 amount);
    event Unstaked(address indexed user, uint256 amount);
    event RewardClaimed(address indexed user, uint256 amount);

    constructor(address _stakingToken, address _rewardToken) {
        stakingToken = IERC20(_stakingToken);
        rewardToken = IRewardToken(_rewardToken);
    }

    modifier nonReentrant() {
        require(!locked, "Reentrant call");
        locked = true;
        _;
        locked = false;
    }

    function calculateReward(address user) public view returns (uint256) {
        if (stakedBalance[user] == 0) return 0;
        uint256 timeStaked = block.timestamp - lastStakeTimestamp[user];
        uint256 monthsPassed = timeStaked / MONTH_IN_SECONDS;
        return (stakedBalance[user] * monthsPassed * 1) / 100;
    }

    function stake(uint256 amount) external nonReentrant {
        require(amount > 0, "Cannot stake zero");
        if (stakedBalance[msg.sender] > 0) {
            _claimReward(msg.sender);
        }
        require(stakingToken.transferFrom(msg.sender, address(this), amount), "Transfer failed");
        stakedBalance[msg.sender] += amount;
        lastStakeTimestamp[msg.sender] = block.timestamp;
        emit Staked(msg.sender, amount);
    }

    function unstake() external nonReentrant {
        uint256 balance = stakedBalance[msg.sender];
        require(balance > 0, "No staked balance");
        require(block.timestamp >= lastStakeTimestamp[msg.sender] + MIN_STAKING_TIME, "3 months to unstake");
        _claimReward(msg.sender);
        stakedBalance[msg.sender] = 0;
        lastStakeTimestamp[msg.sender] = 0;
        require(stakingToken.transfer(msg.sender, balance), "Transfer failed");
        emit Unstaked(msg.sender, balance);
    }

    function claimReward() external nonReentrant {
        _claimReward(msg.sender);
    }

    function _claimReward(address user) internal {
        uint256 reward = calculateReward(user);
        if (reward > 0) {
            uint256 timeStaked = block.timestamp - lastStakeTimestamp[user];
            uint256 monthsPassed = timeStaked / MONTH_IN_SECONDS;
            lastStakeTimestamp[user] += (monthsPassed * MONTH_IN_SECONDS);
            rewardToken.mint(user, reward);
            emit RewardClaimed(user, reward);
        }
    }
}
