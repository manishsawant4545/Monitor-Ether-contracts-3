import fs from 'fs';
import { ethers } from 'ethers';
import axios from 'axios';
import TelegramBot from 'node-telegram-bot-api';
import chalk from 'chalk'
import express from 'express';

// === config ===
const ETHERSCAN_API_KEY = process.env.ETHERSCAN_API_KEY;
const ALCHEMY_URL = process.env.ALCHEMY_URL;
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;
const BASE_FILE = 'BaseToken.sol';
const SIMILARITY_THRESHOLD = 90;// percentage
const MAX_RETRIES = 5;
const INITIAL_DELAY_MS = 10000;


const BASE_DEPLOY_BYTECODE = "0x608060405234801561000f575f5ffd5b50600436106100f0575f3560e01c806370a0823111610093578063a457c2d711610063578063a457c2d7146101e3578063a9059cbb146101f6578063dd62ed3e14610209578063f2fde38b14610241575f5ffd5b806370a0823114610191578063715018a6146101b95780638da5cb5b146101c157806395d89b41146101db575f5ffd5b806323b872dd116100ce57806323b872dd14610147578063313ce5671461015a578063395093511461016957806342966c681461017c575f5ffd5b806306fdde03146100f4578063095ea7b31461011257806318160ddd14610135575b5f5ffd5b6100fc610254565b6040516101099190610a56565b60405180910390f35b610125610120366004610aa6565b6102e4565b6040519015158152602001610109565b6003545b604051908152602001610109565b610125610155366004610ace565b6102fa565b60405160128152602001610109565b610125610177366004610aa6565b6103a7565b61018f61018a366004610b08565b6103e2565b005b61013961019f366004610b1f565b6001600160a01b03165f9081526001602052604090205490565b61018f6103ef565b5f546040516001600160a01b039091168152602001610109565b6100fc610402565b6101256101f1366004610aa6565b610411565b610125610204366004610aa6565b6104a9565b610139610217366004610b3f565b6001600160a01b039182165f90815260026020908152604080832093909416825291909152205490565b61018f61024f366004610b1f565b6104b5565b60606004805461026390610b70565b80601f016020809104026020016040519081016040528092919081815260200182805461028f90610b70565b80156102da5780601f106102b1576101008083540402835291602001916102da565b820191905f5260205f20905b8154815290600101906020018083116102bd57829003601f168201915b5050505050905090565b5f6102f033848461052b565b5060015b92915050565b5f61030684848461064f565b6001600160a01b0384165f9081526002602090815260408083203384529091529020548281101561038f5760405162461bcd60e51b815260206004820152602860248201527f45524332303a207472616e7366657220616d6f756e74206578636565647320616044820152676c6c6f77616e636560c01b60648201526084015b60405180910390fd5b61039c853385840361052b565b506001949350505050565b335f8181526002602090815260408083206001600160a01b038716845290915281205490916102f09185906103dd908690610bbc565b61052b565b6103ec338261086b565b50565b6103f76109ae565b6104005f610a07565b565b60606005805461026390610b70565b335f9081526002602090815260408083206001600160a01b0386168452909152812054828110156104925760405162461bcd60e51b815260206004820152602560248201527f45524332303a2064656372656173656420616c6c6f77616e63652062656c6f77604482015264207a65726f60d81b6064820152608401610386565b61049f338585840361052b565b5060019392505050565b5f6102f033848461064f565b6104bd6109ae565b6001600160a01b0381166105225760405162461bcd60e51b815260206004820152602660248201527f4f776e61626c653a206e6577206f776e657220697320746865207a65726f206160448201526564647265737360d01b6064820152608401610386565b6103ec81610a07565b6001600160a01b03831661058d5760405162461bcd60e51b8152602060048201526024808201527f45524332303a20617070726f76652066726f6d20746865207a65726f206164646044820152637265737360e01b6064820152608401610386565b6001600160a01b0382166105ee5760405162461bcd60e51b815260206004820152602260248201527f45524332303a20617070726f766520746f20746865207a65726f206164647265604482015261737360f01b6064820152608401610386565b6001600160a01b038381165f8181526002602090815260408083209487168084529482529182902085905590518481527f8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b92591015b60405180910390a3505050565b5f811161069e5760405162461bcd60e51b815260206004820152601b60248201527f45524332303a207472616e7366657220616d6f756e74207a65726f00000000006044820152606401610386565b6001600160a01b0383166107025760405162461bcd60e51b815260206004820152602560248201527f45524332303a207472616e736665722066726f6d20746865207a65726f206164604482015264647265737360d81b6064820152608401610386565b6001600160a01b0382166107645760405162461bcd60e51b815260206004820152602360248201527f45524332303a207472616e7366657220746f20746865207a65726f206164647260448201526265737360e81b6064820152608401610386565b6001600160a01b0383165f90815260016020526040902054818110156107db5760405162461bcd60e51b815260206004820152602660248201527f45524332303a207472616e7366657220616d6f756e7420657863656564732062604482015265616c616e636560d01b6064820152608401610386565b6001600160a01b038085165f90815260016020526040808220858503905591851681529081208054849290610811908490610bbc565b92505081905550826001600160a01b0316846001600160a01b03167fddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef8460405161085d91815260200190565b60405180910390a350505050565b6001600160a01b0382166108cb5760405162461bcd60e51b815260206004820152602160248201527f45524332303a206275726e2066726f6d20746865207a65726f206164647265736044820152607360f81b6064820152608401610386565b6001600160a01b0382165f908152600160205260409020548181101561093e5760405162461bcd60e51b815260206004820152602260248201527f45524332303a206275726e20616d6f756e7420657863656564732062616c616e604482015261636560f01b6064820152608401610386565b6001600160a01b0383165f90815260016020526040812083830390556003805484929061096c908490610bcf565b90915550506040518281525f906001600160a01b038516907fddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef90602001610642565b5f546001600160a01b031633146104005760405162461bcd60e51b815260206004820181905260248201527f4f776e61626c653a2063616c6c6572206973206e6f7420746865206f776e65726044820152606401610386565b5f80546001600160a01b038381166001600160a01b0319831681178455604051919092169283917f8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e09190a35050565b602081525f82518060208401528060208501604085015e5f604082850101526040601f19601f83011684010191505092915050565b80356001600160a01b0381168114610aa1575f5ffd5b919050565b5f5f60408385031215610ab7575f5ffd5b610ac083610a8b565b946020939093013593505050565b5f5f5f60608486031215610ae0575f5ffd5b610ae984610a8b565b9250610af760208501610a8b565b929592945050506040919091013590565b5f60208284031215610b18575f5ffd5b5035919050565b5f60208284031215610b2f575f5ffd5b610b3882610a8b565b9392505050565b5f5f60408385031215610b50575f5ffd5b610b5983610a8b565b9150610b6760208401610a8b565b90509250929050565b600181811c90821680610b8457607f821691505b602082108103610ba257634e487b7160e01b5f52602260045260245ffd5b50919050565b634e487b7160e01b5f52601160045260245ffd5b808201808211156102f4576102f4610ba8565b818103818111156102f4576102f4610ba856fea2646970667358221220c161e7506f47a3116400086a155a774cc43e2bf1b4a27caf6ac2e1470b77fa2664736f6c634300081b0033";


const bot = new TelegramBot(TELEGRAM_BOT_TOKEN, { polling: true });
const BASE_CODE = fs.readFileSync(BASE_FILE, 'utf8');


// === Minimal HTTP Server  ===
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.send('Ethereum Moniter is running');
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});


function calculateSimilaritypercent(basecode, targetcode){
  const clean = (str) =>
    str.split('\n')
    .map((line) => line.trim())
    .filter((line) => line && ! line.startsWith('//*') && ! line.startsWith('/*') && ! line.startsWith('*'));
const baseLines = clean(basecode);
const targetLines = clean(targetcode);

let matchCount = 0;
baseLines.forEach((line) => {
  if (targetLines.includes(line))
    matchCount++;
});

return Number(((matchCount / baseLines.length)*100).toFixed(2));
}


function sendTelegramAlert(address, type, percent = null){
let msg = '';
if (type === 'bytecode-exact'){
  msg = `BYTECODE MATCH ALERT \n\nContract: ${address}\nThe deployed bytecode matches your base contract exactly!\nCheck on Etherscan: https://etherscan.io/address/${address}`;
  } else if (type === 'source-similarity'){
    msg = `HIGH SIMILARITY ALERT \n\nContract:${address}\nSimilarity:${percent}%\nCheck on Etherscan:https://etherscan.io/address/${address}`;
}
bot
.sendMessage(TELEGRAM_CHAT_ID,msg)
.then(()=> console.log(chalk.green('Telegram alert sent!')))
.catch((err) => console.error('Telegram error:',err.message));
}


function extractSourcesFromJSON(sourceCode){
  try{
    const parsed = JSON.parse(sourceCode);
    if (parsed.sources){
      return Object.values(parsed.sources)
        .map(obj => obj.content)
        .filter(Boolean)
        .join('\n\n');
} 
   return sourceCode;
} catch (error){
  return sourceCode; // Not JSON
 }
}



async function robustFetchVerifiedSource(address, apiKey, maxRetries = MAX_RETRIES, initialDelay = INITIAL_DELAY_MS) {
  const url = `https://api.etherscan.io/api?module=contract&action=getsourcecode&address=${address}&chainId=1&apikey=${apiKey}`;
let delay = initialDelay;

for (let attempt = 1; attempt <= maxRetries; attempt++){
  try{
    const res = await axios.get(url);
    console.log(`Etherscan API attempt ${attempt} for ${address}: status=${res.status}, message=${res.data.message}`);
//  API v1 and v2 have similar result structure but better to check keys
      if (res.data.status === "1" && res.data.result && res.data.result[0]) {
        let sourceCode = res.data.result[0].SourceCode;
        if (sourceCode && sourceCode.trim().length > 0) {
          if (sourceCode.trim().startsWith('{')) {
            sourceCode = extractSourcesFromJSON(sourceCode.trim());
          }
          return sourceCode;
        }
      }
    if (attempt < maxRetries) {
        console.log(`Source code not found yet, retrying in ${delay / 1000}s...`);
        await new Promise(r => setTimeout(r, delay));
        delay *= 2;  // Exponential backoff
    }
  } catch (err){
    console.error(`Error fetching Etherscan source on attempt ${attempt} for ${address}:`, err);
    if (attempt < maxRetries){
      await new Promise(r => setTimeout(r, delay));
      delay *=2
    }
  }
}
return null;
}


async function monitorBlocks(){
const provider = new ethers.JsonRpcProvider(process.env.ALCHEMY_URL);
let latestBlock = await provider.getBlockNumber()

console.log(chalk.blue('Monitoring Ethereum for new contract deployments...'));

provider.on('block', async (blockNumber) => {
  if (blockNumber <= latestBlock) return;
  latestBlock = blockNumber;
console.log(chalk.yellow(`Checking block #${blockNumber}`));

try{
  const block = await provider.getBlock(blockNumber, true);
  const transactions = block.prefetchedTransactions;

  for (const tx of transactions){
  if (!tx.to) {// contract creation transaction
     const receipt = await provider.getTransactionReceipt(tx.hash);
     const contractAddress = receipt.contractAddress;
     console.log(chalk.cyan(`New contract deployed at: ${contractAddress}`));

  // Step 1: Fetch and compare deploy bytecode first
  const deployedBytecode = await provider.getCode(contractAddress);
    console.log(`Fetched bytecode (truncated): ${deployedBytecode.substring(0, 40)}...`);
  
    if (deployedBytecode === BASE_DEPLOY_BYTECODE){
      console.log(chalk.green(`Bytecode exact match! Alerting Telegram.`));
    sendTelegramAlert(contractAddress, 'bytecode-exact');
    } else {
      console.log(`Bytecode differs, moving to source code check.`);
    

  // --- Step 2: Fetch verified source with retries if bytecode mismatch
  const source = await robustFetchVerifiedSource(contractAddress, ETHERSCAN_API_KEY);
  if (source){
    const similarity = calculateSimilaritypercent(BASE_CODE, source);
    console.log(chalk.magenta(`Source Similarity: ${similarity}%`));
    if (similarity >= SIMILARITY_THRESHOLD){
      console.log(chalk.green(`Similarity threshold met, alerting Telegram.`));
      sendTelegramAlert(contractAddress, 'source-similarity', similarity);
    } else {
      console.log(`Similarity below threshold, no alert sent.`);
    }
    } else{
      console.log(chalk.red(`No verified source available for this contract ${contractAddress} after ${MAX_RETRIES} attempts.`));
     }
    } 
  }
}
}catch (err){
      console.error(chalk.red(' Error in processing contract deployment:'),err);
      }
     });
    }

monitorBlocks();