import { expect } from "chai";
import hre from "hardhat";

describe("Staking Contract", function () {
  let owner;
  let user;
  let c4;
  let rewards;
  let staking;
  let ethers;
  let STAKE_AMOUNT;
  let time;

  const ONE_MONTH = 30 * 24 * 60 * 60;
  const THREE_MONTHS = 90 * 24 * 60 * 60;

  beforeEach(async function () {
    const connection = await hre.network.getOrCreate();
    ethers = connection.ethers;
    time = connection.networkHelpers.time; 

    STAKE_AMOUNT = ethers.parseEther("100");
    [owner, user] = await ethers.getSigners();

    const C4 = await ethers.getContractFactory("C4Token");
    c4 = await C4.deploy(ethers.parseEther("1000000"));
    await c4.waitForDeployment();

    const Rewards = await ethers.getContractFactory("C4Rewards");
    rewards = await Rewards.deploy();
    await rewards.waitForDeployment();

    const Staking = await ethers.getContractFactory("Staking");
    staking = await Staking.deploy(
        await c4.getAddress(),
        await rewards.getAddress()
    );

    await staking.waitForDeployment();
    await rewards.setStakingContract(
        await staking.getAddress()
    );
    await c4.transfer(
        user.address,
        ethers.parseEther("1000")
    );
});

  it("should allow user to stake tokens", async function () {
    await c4.connect(user).approve(await staking.getAddress(), STAKE_AMOUNT);
    await staking.connect(user).stake(STAKE_AMOUNT);
    expect(await staking.stakedBalance(user.address)).to.equal(STAKE_AMOUNT);
  });

  it("should calculate 0 rewards immediately after staking", async function () {
    await c4.connect(user).approve(await staking.getAddress(), STAKE_AMOUNT);
    await staking.connect(user).stake(STAKE_AMOUNT);
    expect(await staking.calculateReward(user.address)).to.equal(0);
  });

  it("should generate 1% reward after 1 month", async function () {
    await c4.connect(user).approve(await staking.getAddress(), STAKE_AMOUNT);
    await staking.connect(user).stake(STAKE_AMOUNT);
    await time.increase(ONE_MONTH);
    const expectedReward = ethers.parseEther("1");
    expect(await staking.calculateReward(user.address)).to.equal(expectedReward);
  });

  it("should fail to unstake before 3 months lockup", async function () {
    await c4.connect(user).approve(await staking.getAddress(), STAKE_AMOUNT);
    await staking.connect(user).stake(STAKE_AMOUNT);
    await time.increase(ONE_MONTH * 2);
    await expect(
      staking.connect(user).unstake()
    ).to.be.revertedWith("3 months to unstake");
  });

  it("should allow unstake and auto-claim rewards after 3 months", async function () {
    await c4.connect(user).approve(await staking.getAddress(), STAKE_AMOUNT);
    await staking.connect(user).stake(STAKE_AMOUNT);
    await time.increase(THREE_MONTHS);
    await staking.connect(user).unstake();
    expect(await staking.stakedBalance(user.address)).to.equal(0);
    const expectedReward = ethers.parseEther("3");
    expect(await rewards.balanceOf(user.address)).to.equal(expectedReward);
  });

  it("should update timeline properly on a manual reward claim", async function () {
    await c4.connect(user).approve(await staking.getAddress(), STAKE_AMOUNT);
    await staking.connect(user).stake(STAKE_AMOUNT);
    await time.increase(ONE_MONTH * 4);
    await staking.connect(user).claimReward();
    expect(await rewards.balanceOf(user.address)).to.equal(ethers.parseEther("4"));
    expect(await staking.calculateReward(user.address)).to.equal(0);
  });
});
