# Secure Escrow System Setup Guide

This guide will help you deploy and configure the secure escrow system for your freelancing marketplace on Avalanche C-Chain.

## Prerequisites

- Node.js 18+ installed
- MetaMask wallet extension
- AVAX tokens for gas fees (Fuji testnet or mainnet)
- Private key for deployment (keep secure!)

## Smart Contract Deployment

### 1. Install Dependencies

```bash
cd secure-gig-flow/contracts
npm install
```

### 2. Configure Environment

Create a `.env` file in the contracts directory:

```bash
# Avalanche Configuration
PRIVATE_KEY=your_private_key_here
AVALANCHE_FUJI_RPC_URL=https://api.avax-test.network/ext/bc/C/rpc
AVALANCHE_MAINNET_RPC_URL=https://api.avax.network/ext/bc/C/rpc
SNOWTRACE_API_KEY=your_snowtrace_api_key_here
```

### 3. Deploy Contracts

For Fuji Testnet:
```bash
npm run deploy:fuji
```

For Mainnet:
```bash
npm run deploy:mainnet
```

The deployment script will output contract addresses. Save these for frontend configuration.

## Frontend Configuration

### 1. Update Environment Variables

Copy the contract addresses from deployment to your frontend `.env` file:

```bash
# Avalanche Network Configuration
VITE_GIG_ESCROW_ADDRESS=0x_your_escrow_contract_address
VITE_DAO_TOKEN_ADDRESS=0x_your_dao_token_address
VITE_ESCROW_DAO_ADDRESS=0x_your_escrow_dao_address
VITE_CHAIN_ID=43113  # 43113 for Fuji, 43114 for Mainnet
```

### 2. Install Frontend Dependencies

```bash
cd secure-gig-flow
npm install
```

### 3. Start Development Server

```bash
npm run dev
```

## Escrow System Features

### For Clients

1. **Create Escrow**: When hiring a freelancer, click "Hire with Escrow" to lock funds
2. **Release Funds**: Mark work as completed to release payment to freelancer
3. **Refund Escrow**: Cancel gig and get refund if work hasn't started
4. **Track Status**: Monitor all escrow transactions in real-time

### For Freelancers

1. **View Escrows**: See all gigs with secured payments
2. **Start Work**: Mark escrow as active when beginning work
3. **Receive Payments**: Automatic payment when client releases funds
4. **Real-time Updates**: Get notifications for all escrow events

## Security Features

- **ReentrancyGuard**: Prevents reentrancy attacks
- **Access Control**: Only authorized parties can perform actions
- **Event Logging**: All transactions are logged on-chain
- **Platform Fees**: Configurable fee structure (default 2.5%)

## Smart Contract Functions

### Core Functions

```solidity
// Create escrow for a gig
function createEscrow(uint256 gigId, address freelancer, string gigTitle) payable

// Release funds to freelancer (client only)
function releaseEscrow(uint256 gigId)

// Refund client (client only)
function refundEscrow(uint256 gigId)

// Start work (freelancer only)
function startWork(uint256 gigId)

// Get escrow details
function getEscrow(uint256 gigId) view returns (EscrowData)
```

### Events

```solidity
event EscrowCreated(uint256 indexed gigId, address indexed client, address indexed freelancer, uint256 amount, string gigTitle)
event EscrowFunded(uint256 indexed gigId, address indexed client, uint256 amount)
event EscrowReleased(uint256 indexed gigId, address indexed freelancer, uint256 amount)
event EscrowRefunded(uint256 indexed gigId, address indexed client, uint256 amount)
```

## Testing

### 1. Compile Contracts

```bash
cd contracts
npm run compile
```

### 2. Run Tests

```bash
npm test
```

### 3. Frontend Testing

1. Connect MetaMask to Avalanche Fuji Testnet
2. Get test AVAX from [Avalanche Faucet](https://faucet.avax.network/)
3. Test escrow creation, release, and refund flows

## Troubleshooting

### Common Issues

1. **MetaMask Not Connected**
   - Ensure MetaMask is installed and connected to correct network
   - Check that wallet has sufficient AVAX for gas fees

2. **Contract Not Found**
   - Verify contract addresses in `.env` file
   - Ensure contracts are deployed to correct network

3. **Transaction Failures**
   - Check gas limits and prices
   - Verify user has sufficient permissions for action

### Network Configuration

Add Avalanche networks to MetaMask:

**Fuji Testnet:**
- Network Name: Avalanche Fuji C-Chain
- RPC URL: https://api.avax-test.network/ext/bc/C/rpc
- Chain ID: 43113
- Symbol: AVAX
- Explorer: https://testnet.snowtrace.io

**Mainnet:**
- Network Name: Avalanche Network C-Chain
- RPC URL: https://api.avax.network/ext/bc/C/rpc
- Chain ID: 43114
- Symbol: AVAX
- Explorer: https://snowtrace.io

## Production Deployment

### Security Checklist

- [ ] Smart contracts audited
- [ ] Private keys secured
- [ ] Environment variables configured
- [ ] Network settings verified
- [ ] Gas limits optimized
- [ ] Error handling tested
- [ ] Event monitoring setup

### Monitoring

- Monitor contract events using Snowtrace
- Set up alerts for large transactions
- Track gas usage and optimize
- Monitor platform fee collection

## Support

For technical support or questions:
1. Check contract events on Snowtrace
2. Review transaction logs
3. Verify network connectivity
4. Check MetaMask connection status

## Contract Addresses

After deployment, update this section with your actual contract addresses:

```
GigEscrow: 0x...
DAOToken: 0x...
EscrowDAO: 0x...
```
