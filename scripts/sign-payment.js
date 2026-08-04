const { privateKeyToAccount } = require('viem/accounts');
const crypto = require('crypto');

// Inputs for the signature
const PRIVATE_KEY = process.env.TEST_PRIVATE_KEY || '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'; // Default anvil/test private key
const PAYEE_ADDRESS = process.env.X402_PAY_TO || '0x158E4AAb774Fb8331d6948584bb3E4E8c59c3F64'; // Target payee address (reads from env, defaults to your test wallet)
const USDC_ASSET = '0x036CbD53842c5426634e7929541eC2318f3dCF7e'; // Checksummed Base Sepolia USDC contract
const AMOUNT = 5000n; // $0.005 in 6-decimal atomic units

const account = privateKeyToAccount(PRIVATE_KEY);
const payerAddress = account.address;

// Domain parameters for EIP-712 (Base Sepolia, USDC v2)
const domain = {
  name: 'USDC',
  version: '2',
  chainId: 84532, // Base Sepolia
  verifyingContract: USDC_ASSET
};

// EIP-3009 TransferWithAuthorization Types
const types = {
  TransferWithAuthorization: [
    { name: 'from', type: 'address' },
    { name: 'to', type: 'address' },
    { name: 'value', type: 'uint256' },
    { name: 'validAfter', type: 'uint256' },
    { name: 'validBefore', type: 'uint256' },
    { name: 'nonce', type: 'bytes32' }
  ]
};

async function main() {
  const nonce = '0x' + crypto.randomBytes(32).toString('hex');
  const validAfter = 0n;
  const validBefore = BigInt(Math.floor(Date.now() / 1000) + 3600); // Valid for 1 hour

  const message = {
    from: payerAddress,
    to: PAYEE_ADDRESS,
    value: AMOUNT,
    validAfter,
    validBefore,
    nonce
  };

  // Sign EIP-712 Typed Data
  const signature = await account.signTypedData({
    domain,
    types,
    primaryType: 'TransferWithAuthorization',
    message
  });

  // Construct the full x402 compliant PAYMENT-SIGNATURE payload
  const payload = {
    x402Version: 2,
    accepted: {
      scheme: 'exact',
      network: 'eip155:84532',
      amount: String(AMOUNT),
      asset: USDC_ASSET,
      payTo: PAYEE_ADDRESS,
      maxTimeoutSeconds: 300,
      extra: {
        name: 'USDC',
        version: '2'
      }
    },
    payment: {
      payer: payerAddress,
      to: PAYEE_ADDRESS,
      amount: String(AMOUNT),
      validAfter: String(validAfter),
      validBefore: String(validBefore),
      nonce,
      signature
    }
  };

  let base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
  base64Payload = base64Payload.replace(/\s+/g, ''); // Strictly remove any wrapping/newlines/whitespace

  console.log('--- GENERATED CRYPTOGRAPHIC SIGNATURE DETAILS ---');
  console.log('Payer Address:', payerAddress);
  console.log('Payee Address (payTo):', PAYEE_ADDRESS);
  console.log('Nonce:', nonce);
  console.log('Signature:', signature);
  console.log('\n--- PAYMENT-SIGNATURE HEADER VALUE (SINGLE LINE) ---');
  console.log(base64Payload);
  console.log('\n--- COPY-PASTE READY CURL COMMAND ---');
  console.log(`curl -s -X POST https://onchain-risk-agent.onrender.com/task-x402 -H "Content-Type: application/json" -H "PAYMENT-SIGNATURE: ${base64Payload}" -d '{"task_type":"risk_scan","target":"0x71C7656EC7ab88b098defB751B7401B5f6d8976F"}'`);
}

main().catch(console.error);
