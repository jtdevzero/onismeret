// Shared by local games and the authoritative room server. Millisecond precision.
export function timeLimitMs(seconds=30){
 const value=Number(seconds);
 if(![15,30].includes(value))throw Error('15 vagy 30 másodperces válaszidőt válassz.');
 return value*1000;
}
export function timePoints(elapsed,duration){
 if(!Number.isFinite(elapsed)||!Number.isFinite(duration)||duration<=0||elapsed>=duration)return 0;
 return Math.round(1000*(1-Math.max(0,elapsed)/duration));
}
