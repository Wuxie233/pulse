# Pulse Contracts

Hardhat project for the Pulse `HealthReport` on-chain proof contract on Mantle.

## Setup

```bash
cd /root/CODE/hackathon/pulse/contracts
npm install
```

Copy `.env.example` to `.env` only on the machine that will deploy later. Never commit `.env`.

```bash
PULSE_DEPLOYER_KEY=
MANTLESCAN_API_KEY=
```

`PULSE_DEPLOYER_KEY` must be a private key for the Pulse deployer wallet. Fund that address with Mantle Sepolia test MNT before deploying.

## Compile

```bash
npm run compile
```

## Test

```bash
npm test
```

## Deploy Later To Mantle Sepolia

Do not deploy until the user explicitly approves and the deployer has Sepolia test MNT.

```bash
PULSE_DEPLOYER_KEY=0xYOUR_PRIVATE_KEY npm run deploy:sepolia
```

Equivalent Hardhat command:

```bash
PULSE_DEPLOYER_KEY=0xYOUR_PRIVATE_KEY npx hardhat run scripts/deploy.ts --network mantleSepolia
```

The deployed contract address will be printed as a standard EVM address in the format `0x` followed by 40 hexadecimal characters.

## Mantle Mainnet

Mainnet deployment is intentionally separate and must only happen after explicit user approval:

```bash
PULSE_DEPLOYER_KEY=0xYOUR_PRIVATE_KEY npm run deploy:mainnet
```

## Verify

After deployment, set the contract address and Mantlescan API key, then run verification on the same network used for deployment:

```bash
HEALTH_REPORT_ADDRESS=0xDEPLOYED_CONTRACT_ADDRESS MANTLESCAN_API_KEY=your_api_key npx hardhat run scripts/verify.ts --network mantleSepolia
```
