import { network } from "hardhat";

const { ethers } = await network.create();

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying contracts with:", deployer.address);

  const initialSupply = ethers.parseEther("1000000");

  const C4Token = await ethers.getContractFactory("C4Token");
  const c4Token = await C4Token.deploy(initialSupply);
  await c4Token.waitForDeployment();
  const c4TokenAddress = await c4Token.getAddress();

  console.log("C4Token deployed to:", c4TokenAddress);

  const C4Rewards = await ethers.getContractFactory("C4Rewards");
  const c4Rewards = await C4Rewards.deploy();
  await c4Rewards.waitForDeployment();
  const c4RewardsAddress = await c4Rewards.getAddress();

  console.log("C4Rewards deployed to:", c4RewardsAddress);

  const Staking = await ethers.getContractFactory("Staking");
  const staking = await Staking.deploy(
    c4TokenAddress,
    c4RewardsAddress
  );
  await staking.waitForDeployment();
  const stakingAddress = await staking.getAddress();

  console.log("Staking deployed to:", stakingAddress);

  const tx = await c4Rewards.setStakingContract(
    stakingAddress
  );
  await tx.wait();

  console.log("Staking contract set in rewards token");
  console.log("\n========== DEPLOYMENT SUMMARY ==========");
  console.log("C4 Token:", c4TokenAddress);
  console.log("C4 Rewards:", c4RewardsAddress);
  console.log("Staking:", stakingAddress);
  console.log("========================================");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});