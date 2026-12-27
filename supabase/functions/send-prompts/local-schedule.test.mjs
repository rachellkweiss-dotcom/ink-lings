import { localSchedule } from './local-schedule.mjs';
function assert(ok, message) { if (!ok) throw Error(message); }
const checks = [
 ['Chicago winter 06:00','2026-12-27T12:00:00Z','America/Chicago','6:00 AM',['sunday'],true,'2026-12-27'],
 ['Chicago winter old 05:00','2026-12-27T11:00:00Z','America/Chicago','6:00 AM',['sunday'],false,'2026-12-27'],
 ['Chicago summer 06:00','2027-07-04T11:00:00Z','America/Chicago','6:00 AM',['sunday'],true,'2027-07-04'],
 ['Chicago spring DST','2027-03-14T11:00:00Z','America/Chicago','6:00 AM',['sunday'],true,'2027-03-14'],
 ['Chicago preceding day','2026-12-27T04:00:00Z','America/Chicago','10:00 PM',['saturday'],true,'2026-12-26'],
 ['New York after midnight UTC','2026-12-27T03:00:00Z','America/New_York','10:00 PM',['saturday'],true,'2026-12-26'],
 ['London summer','2027-07-04T05:00:00Z','Europe/London','6:00 AM',['sunday'],true,'2027-07-04'],
 ['Sydney summer','2026-12-26T19:00:00Z','Australia/Sydney','6:00 AM',['sunday'],true,'2026-12-27'],
 ['Paris summer noon','2027-07-04T10:00:00Z','Europe/Paris','12:00 PM',['sunday'],true,'2027-07-04'],
 ['Tokyo next local day','2026-12-26T21:00:00Z','Asia/Tokyo','6:00 AM',['sunday'],true,'2026-12-27'],
 ['Repeated fall hour first','2027-11-07T06:00:00Z','America/Chicago','1:00 AM',['sunday'],true,'2027-11-07'],
 ['Repeated fall hour second','2027-11-07T07:00:00Z','America/Chicago','1:00 AM',['sunday'],true,'2027-11-07'],
];
for (const [label,instant,zone,time,days,expected,date] of checks) {
 const r=localSchedule(new Date(instant),zone,time,days);
 assert(r.due===expected && r.localDate===date,label+': '+JSON.stringify(r));
 console.log('PASS '+label);
}
let thrown=false;try{localSchedule(new Date(),'Not/AZone','6:00 AM',['sunday']);}catch{thrown=true;}assert(thrown,'invalid zone must fail closed');
console.log('PASS invalid zone');
