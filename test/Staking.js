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

  beforeEach(async function () {
    const connection = await hre.network.create();
    ethers = connection.ethers;
    STAKE_AMOUNT = ethers.parseEther("10");
    [owner, user] = await ethers.getSigners();

    const C4 = await ethers.getContractFactory("C4Token");

    c4 = await C4.deploy(
      ethers.parseEther("1000000")
    );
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
      ethers.parseEther("100")
    );
  });

  it("should allow user stake tokens", async function () {
    await c4.connect(user).approve(
      await staking.getAddress(),
      STAKE_AMOUNT
    );
    await staking.connect(user).stake(STAKE_AMOUNT);
    expect(
      await staking.stakedBalance(user.address)
    ).to.equal(STAKE_AMOUNT);
  });

  it("should generate 1:1 rewards", async function () {
    await c4.connect(user).approve(
      await staking.getAddress(),
      STAKE_AMOUNT
    );
    await staking.connect(user).stake(STAKE_AMOUNT);
    expect(
      await staking.rewards(user.address)
    ).to.equal(STAKE_AMOUNT);
  });

  it("should allow reward claim", async function () {
    await c4.connect(user).approve(
      await staking.getAddress(),
      STAKE_AMOUNT
    );
    await staking.connect(user).stake(STAKE_AMOUNT);
    await staking.connect(user).claimReward();
    expect(
      await rewards.balanceOf(user.address)
    ).to.equal(STAKE_AMOUNT);
  });

  it("should allow unstake", async function () {
    await c4.connect(user).approve(
      await staking.getAddress(),
      STAKE_AMOUNT
    );
    await staking.connect(user).stake(STAKE_AMOUNT);
    await staking.connect(user).unstake(STAKE_AMOUNT);
    expect(
      await staking.stakedBalance(user.address)
    ).to.equal(0);
  });

  it("should fail if staking zero", async function () {
    await expect(
      staking.connect(user).stake(0)
    ).to.be.revertedWith("Cannot stake zero");
  });

  it("should fail if unstaking more than staked", async function () {
    await expect(
      staking.connect(user).unstake(STAKE_AMOUNT)
    ).to.be.revertedWith("Insufficient staked balance");
  });

  it("should fail if claiming without rewards", async function () {
    await expect(
      staking.connect(user).claimReward()
    ).to.be.revertedWith("No rewards");
  });
});