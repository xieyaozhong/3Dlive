// Integrated in v152: see worker/src/ledger.js (recycle). Kept for reference only; not deployed.
// v146 recycling transaction helper. Integrate ONLY in the authenticated Worker transaction.
// Do not deploy as an independent public endpoint. The caller must authenticate and lock the
// player's authoritative record, check home/visitor state, persist next player plus receipt atomically.
export const RECYCLE_RATES=Object.freeze({raise:1,path:1,grass:1,water:1,rice:1,tree:1,bamboo:1,flower:1,lamp:2,rock:1,torii:2,basin:2,jizo:2,fox:2,firefly:2,pier:2,city:3,cybercity:5,shop:3,cybershop:5});
export function recycleInventory(player,body,previousReceipt=null){
 if(!player?.generated)throw Error('請先生成神社');
 const {tool,count,requestId}=body||{};
 if(!Object.hasOwn(RECYCLE_RATES,tool)||!Number.isSafeInteger(count)||count<1||typeof requestId!=='string'||!/^[A-Za-z0-9-]{12,80}$/.test(requestId))throw Error('回收參數不符');
 if(previousReceipt){
  if(previousReceipt.requestId!==requestId||previousReceipt.tool!==tool||previousReceipt.count!==count)throw Error('交易識別碼重複');
  return {next:player,receipt:previousReceipt,replayed:true};
 }
 const stock=player.inventory?.[tool],balance=player.faith,faith=count*RECYCLE_RATES[tool];
 if(!Number.isSafeInteger(stock)||stock<count)throw Error('背包數量不足');
 if(!Number.isSafeInteger(balance)||balance<0||!Number.isSafeInteger(faith)||!Number.isSafeInteger(balance+faith))throw Error('信仰值格式不符');
 const next={...player,inventory:{...player.inventory,[tool]:stock-count},faith:balance+faith};
 return {next,receipt:{requestId,tool,count,faith},replayed:false};
}
// Include recycleRates: RECYCLE_RATES in the public player projection only after the route is deployed.
// Recycle receipt MUST be stored per authenticated UID + requestId in the same transaction.
// Successful response: {player: publicPlayer, recycle: receipt}. The public player contains the current balance and inventory.
// Never trust client-provided rates, balances, inventory, ownership or uid.
