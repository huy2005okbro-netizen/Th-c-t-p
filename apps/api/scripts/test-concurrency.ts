import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const connectionString=process.env.DATABASE_URL;
let database='';
try { database=new URL(connectionString??'').pathname.slice(1); } catch { throw new Error('DATABASE_URL không hợp lệ; không hiển thị thông tin đăng nhập.'); }
if(!/^nutrinest_spec_verify_\d+$/.test(database)) throw new Error('Chỉ chạy kiểm thử commit đồng thời trên database kiểm thử riêng có tiền tố nutrinest_spec_verify_.');
const makeClient=()=>new pg.Client({connectionString,connectionTimeoutMillis:5000,query_timeout:15000});
const reader=makeClient();
let current='Khởi tạo dữ liệu kiểm thử';
async function main(){
  await reader.connect();
  const source=(await reader.query("SELECT i.id,i.school_id,i.ingredient_id,i.receipt_item_id,h.issued_by_id FROM stock_issue_items i JOIN stock_issues h ON h.id=i.stock_issue_id JOIN ingredients g ON g.id=i.ingredient_id WHERE h.code='DEMO-XUAT-001' AND g.code='DEMO-RICE' LIMIT 1")).rows[0];
  assert.ok(source);
  for(const [level,expected] of [['READ COMMITTED','23514'],['REPEATABLE READ','40001']] as const){
    current=level;
    const a=makeClient(),b=makeClient();await a.connect();await b.connect();
    try{
      const available=Number((await reader.query('SELECT inventory_balance($1) AS balance',[source.receipt_item_id])).rows[0].balance);
      const quantity=Math.ceil(available*0.6);assert.ok(quantity>0&&quantity<=available);
      const prepare=async(client:pg.Client)=>{
        const id=randomUUID();
        await client.query(`BEGIN ISOLATION LEVEL ${level}`);
        await client.query("INSERT INTO stock_issues(id,school_id,code,issued_by_id,issued_at) VALUES($1,$2,$3,$4,'2026-12-23')",[id,source.school_id,`RACE-${id.slice(0,20)}`,source.issued_by_id]);
        await client.query('INSERT INTO stock_issue_items(id,stock_issue_id,school_id,ingredient_id,receipt_item_id,quantity_grams) VALUES($1,$2,$3,$4,$5,$6)',[randomUUID(),id,source.school_id,source.ingredient_id,source.receipt_item_id,quantity]);
        return id;
      };
      const confirm=(client:pg.Client,id:string)=>client.query("UPDATE stock_issues SET status='CONFIRMED',confirmed_at=NOW(),confirmed_by_id=$2,revision=revision+1 WHERE id=$1",[id,source.issued_by_id]);
      const idA=await prepare(a);await confirm(a,idA);
      const idB=await prepare(b);let settled=false;
      const waiting=confirm(b,idB).then(()=>{settled=true;return null;},(error:unknown)=>{settled=true;return error as {code?:string};});
      await new Promise((done)=>setTimeout(done,150));assert.equal(settled,false,'Giao dịch thứ hai phải chờ khóa lô.');
      await a.query('COMMIT');const error=await waiting;
      assert.equal(error?.code,expected);await b.query('ROLLBACK');
      assert.equal(Number((await reader.query('SELECT inventory_balance($1) AS balance',[source.receipt_item_id])).rows[0].balance),available-quantity);
      console.log(`ĐẠT ${level}: giao dịch A commit, giao dịch B bị từ chối ${expected}; tồn không âm.`);
    }finally{
      await a.query('ROLLBACK').catch(()=>{});await b.query('ROLLBACK').catch(()=>{});await a.end();await b.end();
    }
  }
  console.log('2/2 kịch bản đồng thời đạt trên database kiểm thử độc lập.');
}
main().catch(()=>{console.error(`KHÔNG ĐẠT kiểm thử đồng thời ${current}; không dùng database gốc.`);process.exitCode=1;}).finally(()=>reader.end());
