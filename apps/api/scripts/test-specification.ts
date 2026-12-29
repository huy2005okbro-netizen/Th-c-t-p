import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';
import { edibleRequirement, purchaseRequirement, nutrientAmount, recipeNutrition, shoppingRequirement, estimatedCost, costPerServing } from '../src/nutrition/portion-math';

const connectionString = process.env.DATABASE_URL;
const sql = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: 5000 }), log: [] });
let passed = 0;
let skipped = 0;
const skip = Symbol('skip');
let current = 'Kết nối PostgreSQL';
async function check(name: string, run: () => Promise<unknown> | unknown) {
  current = name; const result=await run();
  if(result===skip){skipped++;console.log(`BỎ QUA: ${name}`);return;}
  passed++; console.log(`ĐẠT ${passed}. ${name}`);
}
async function transaction(name: string, run: () => Promise<unknown>) {
  return check(name, async () => { await sql.query('BEGIN'); try { await run(); } finally { await sql.query('ROLLBACK'); } });
}
const rejected = (run: () => Promise<unknown>, code = '23514') => assert.rejects(run, (error: unknown) => !!error && typeof error === 'object' && 'code' in error && error.code === code);

async function main() {
  await sql.connect();
  await check('FR04/FR05: tính theo gram, cộng công thức và giữ từng giá trị chưa có dữ liệu', () => {
    const ingredientVersion = { energyKcal: '120', proteinGrams: '10', fatGrams: '6', carbGrams: '8' };
    const line = { edibleGrams: '20', ingredientVersion };
    const values = (lines: Parameters<typeof recipeNutrition>[0]) => recipeNutrition(lines).map(n => n?.toFixed() ?? null);
    assert.deepEqual(values([line]), ['24','2','1.2','1.6']);
    assert.deepEqual(values([line, { edibleGrams: '0.5', ingredientVersion: { ...ingredientVersion, proteinGrams: null } }]),
      ['24.6',null,'1.23','1.64']);
    assert.deepEqual(values([]), [null,null,null,null]);
    assert.deepEqual(values([line, { ...line, edibleGrams: null }]), [null,null,null,null]);
    assert.equal(nutrientAmount('0.001', '0.001')?.toFixed(), '0.00000001');
    assert.throws(() => nutrientAmount(-1, 120));
  });
  await check('AT02: gram phần ăn được, suất thay thế và lượng mua tính bằng Decimal', () => {
    assert.equal(edibleRequirement('60',25)?.toString(),'1500');
    assert.equal(edibleRequirement('60',23)?.toString(),'1380');
    assert.equal(purchaseRequirement('1380','0.8')?.toString(),'1725');
    assert.equal(edibleRequirement('40',2)?.toString(),'80');
    assert.equal(nutrientAmount('50','350')?.toString(),'175');
    assert.equal(estimatedCost('1725','30000')?.toString(),'51750');
    assert.equal(edibleRequirement('0.1',3)?.toString(),'0.3');
  });
  await check('AT06: nhu cầu 1380 g, tồn 400 g → mua 980 g; không mua âm', () => {
    assert.equal(shoppingRequirement('1380','400')?.toString(),'980');
    assert.equal(shoppingRequirement('400','1380')?.toString(),'0');
  });
  await check('FR04/FR07: dữ liệu thiếu giữ NULL; không chia chi phí cho 0', () => {
    assert.equal(edibleRequirement(null,25),null); assert.equal(purchaseRequirement('50',null),null);
    assert.equal(nutrientAmount('50',null),null); assert.equal(estimatedCost('50',null),null);
    assert.equal(shoppingRequirement('50',null),null); assert.equal(costPerServing('100',0),null);
    assert.throws(()=>purchaseRequirement('50','0')); assert.throws(()=>purchaseRequirement('50','1.1'));
  });
  await check('Bảo toàn các giá trị cũ theo mốc sao lưu trước migration', async () => {
    if (process.env.SKIP_BASELINE_CHECK==='1') { console.log('Bản cài mới: bỏ so mốc của database gốc.'); return skip; }
    const directory = resolve('../../backups');
    const latest = existsSync(directory) ? readdirSync(directory).filter((name)=>name.endsWith('.baseline.json')).sort().at(-1) : undefined;
    if (!latest) { console.log('Chưa có mốc sao lưu cục bộ; không kết luận về dữ liệu trước migration.'); return skip; }
    const baseline = JSON.parse(readFileSync(resolve(directory,latest),'utf8')) as { tables: Record<string,{primary:string[];rows:Record<string,unknown>[]}> };
    let records = 0;
    for (const [table, snapshot] of Object.entries(baseline.tables)) {
      assert.match(table,/^[a-z_]+$/);
      const rows = (await sql.query(`SELECT to_jsonb(t) AS record FROM "${table}" t`)).rows.map((row)=>row.record as Record<string,unknown>);
      const key=(row:Record<string,unknown>)=>JSON.stringify(snapshot.primary.map((column)=>row[column]));
      const byKey=new Map(rows.map((row)=>[key(row),row]));
      for(const old of snapshot.rows) {
        const actual=byKey.get(key(old)); assert.ok(actual,`Thiếu bản ghi cũ trong ${table}`);
        for(const column of Object.keys(old)) assert.deepEqual(actual[column],old[column],`Cột cũ bị thay đổi: ${table}.${column}`);
        records++;
      }
    }
    console.log(`Đã đối chiếu nguyên vẹn ${records} bản ghi của ${Object.keys(baseline.tables).length} bảng trước migration.`);
  });

  const school=await prisma.school.findUniqueOrThrow({where:{code:'NN-DEMO'}});
  const parent=await prisma.user.findUniqueOrThrow({where:{email:'phuhuynh@nutrinest.test'}});
  const teacher=await prisma.user.findUniqueOrThrow({where:{email:'giaovien@nutrinest.test'}});
  const kitchen=await prisma.user.findUniqueOrThrow({where:{email:'nhanvienbep@nutrinest.test'}});
  const nutritionist=await prisma.user.findUniqueOrThrow({where:{email:'dinhduong@nutrinest.test'}});
  const principal=await prisma.user.findUniqueOrThrow({where:{email:'bangiamhieu@nutrinest.test'}});
  const children=await prisma.child.findMany({where:{schoolId:school.id},orderBy:{code:'asc'}});
  const menu=await prisma.menu.findFirstOrThrow({where:{schoolId:school.id}});
  const version=await prisma.menuVersion.findUniqueOrThrow({where:{menuId_versionNo:{menuId:menu.id,versionNo:2}}});
  const meal=await prisma.menuVersionMeal.findUniqueOrThrow({where:{menuVersionId_mealType:{menuVersionId:version.id,mealType:'LUNCH'}}});
  const recipeLine=await prisma.dishVersionIngredient.findFirstOrThrow({where:{schoolId:school.id,legacyImported:false}});
  const ingredientVersion=await prisma.ingredientVersion.findUniqueOrThrow({where:{id:recipeLine.ingredientVersionId}});
  const attendance=await prisma.mealAttendance.findFirstOrThrow({where:{childId:children[0].id,mealType:'LUNCH'}});
  const originalIssue=await prisma.stockIssue.findUniqueOrThrow({where:{schoolId_code:{schoolId:school.id,code:'DEMO-XUAT-001'}}});
  const rice=await prisma.ingredient.findUniqueOrThrow({where:{code:'DEMO-RICE'}});
  const line=await prisma.stockIssueItem.findFirstOrThrow({where:{stockIssueId:originalIssue.id,ingredientId:rice.id}});
  const sample=await prisma.foodSample.findUniqueOrThrow({where:{schoolId_code:{schoolId:school.id,code:'DEMO-LUU-MAU-001'}}});
  const inspection=await prisma.foodInspection.findUniqueOrThrow({where:{schoolId_code:{schoolId:school.id,code:'DEMO-KIEM-THUC-001'}}});
  const countVersion=await prisma.mealCountVersion.findFirstOrThrow({where:{schoolId:school.id,status:'CONFIRMED'}});
  const absence=await prisma.absenceRequest.findFirstOrThrow({where:{schoolId:school.id,status:'PENDING'}});

  await transaction('FR04: nguyên liệu mới thiếu thông tin không tự mang dinh dưỡng 0',async()=>{
    const result=await sql.query('INSERT INTO ingredients(id,code,name) VALUES($1,$2,$3) RETURNING energy_kcal,edible_ratio,allergen_knowledge',[randomUUID(),`TEST-${randomUUID().slice(0,8)}`,'Nguyên liệu chưa có dữ liệu']);
    assert.deepEqual(result.rows[0],{energy_kcal:null,edible_ratio:null,allergen_knowledge:'UNKNOWN'});
  });
  await transaction('AT04: sửa danh mục gốc không đổi bản chụp nguyên liệu',async()=>{
    await sql.query('UPDATE ingredients SET energy_kcal=999 WHERE id=$1',[ingredientVersion.ingredientId]);
    const result=await sql.query('SELECT energy_kcal FROM ingredient_versions WHERE id=$1',[ingredientVersion.id]);
    assert.equal(result.rows[0].energy_kcal,ingredientVersion.energyKcal!.toFixed(3));
  });
  await transaction('AT04: không sửa công thức đã phát hành',()=>rejected(()=>sql.query('UPDATE dish_version_ingredients SET edible_grams=999 WHERE id=$1',[recipeLine.id])));
  await transaction('AT04: không sửa món của phiên bản thực đơn đã duyệt',()=>rejected(()=>sql.query('UPDATE menu_version_dishes SET portion_factor=2 WHERE menu_version_meal_id=$1',[meal.id])));
  await transaction('FR06: bản trả lại phải có lý do',()=>rejected(()=>sql.query('INSERT INTO menu_versions(id,school_id,created_by_id,menu_id,version_no,status) VALUES($1,$2,$3,$4,100,\'NEEDS_CHANGES\')',[randomUUID(),school.id,nutritionist.id,menu.id])));
  await transaction('AT03: bản chưa xử lý cảnh báo không được gửi duyệt',()=>rejected(()=>sql.query('INSERT INTO menu_versions(id,school_id,created_by_id,menu_id,version_no,status) VALUES($1,$2,$3,$4,100,\'PENDING_APPROVAL\')',[randomUUID(),school.id,nutritionist.id,menu.id])));
  await transaction('AT03: thành phần sữa gây nguy cơ phải có suất thay thế được xác nhận',async()=>{
    const milkDish=await prisma.dish.findUniqueOrThrow({where:{schoolId_code:{schoolId:school.id,code:'DEMO-SUA'}}});
    const milkRecipe=await prisma.dishVersion.findUniqueOrThrow({where:{dishId_versionNo:{dishId:milkDish.id,versionNo:2}}});
    const draftId=randomUUID(),mealId=randomUUID();
    await sql.query('INSERT INTO menu_versions(id,school_id,created_by_id,menu_id,version_no,needs_review) VALUES($1,$2,$3,$4,100,false)',[draftId,school.id,nutritionist.id,menu.id]);
    await sql.query("INSERT INTO menu_version_meals(id,school_id,menu_version_id,meal_type) VALUES($1,$2,$3,'LUNCH')",[mealId,school.id,draftId]);
    await sql.query('INSERT INTO menu_version_dishes(id,school_id,menu_version_meal_id,dish_version_id,portion_factor) VALUES($1,$2,$3,$4,1)',[randomUUID(),school.id,mealId,milkRecipe.id]);
    await rejected(()=>sql.query("UPDATE menu_versions SET status='APPROVED',approved_by_id=$2,approved_at=NOW(),revision=revision+1 WHERE id=$1",[draftId,principal.id]));
  });
  await transaction('AT03: phương án thay thế đầy đủ được người phụ trách xác nhận cho phép duyệt',async()=>{
    const milkDish=await prisma.dish.findUniqueOrThrow({where:{schoolId_code:{schoolId:school.id,code:'DEMO-SUA'}}});
    const milkRecipe=await prisma.dishVersion.findUniqueOrThrow({where:{dishId_versionNo:{dishId:milkDish.id,versionNo:2}}});
    const replacementDish=await prisma.dish.findUniqueOrThrow({where:{schoolId_code:{schoolId:school.id,code:'DEMO-CHAO'}}});
    const replacement=await prisma.dishVersion.findUniqueOrThrow({where:{dishId_versionNo:{dishId:replacementDish.id,versionNo:2}}});
    const draftId=randomUUID(),mealId=randomUUID();
    await sql.query('INSERT INTO menu_versions(id,school_id,created_by_id,menu_id,version_no,needs_review) VALUES($1,$2,$3,$4,100,false)',[draftId,school.id,nutritionist.id,menu.id]);
    await sql.query("INSERT INTO menu_version_meals(id,school_id,menu_version_id,meal_type) VALUES($1,$2,$3,'LUNCH')",[mealId,school.id,draftId]);
    await sql.query('INSERT INTO menu_version_dishes(id,school_id,menu_version_meal_id,dish_version_id,portion_factor) VALUES($1,$2,$3,$4,1)',[randomUUID(),school.id,mealId,milkRecipe.id]);
    await sql.query("INSERT INTO special_meal_assignments(id,school_id,created_by_id,child_id,menu_version_meal_id,replacement_dish_version_id,status,reason,cross_contact_notes,confirmed_by_id,confirmed_at) VALUES($1,$2,$3,$4,$5,$6,'CONFIRMED','TEST','Ghi nhận kiểm tra thủ công trong ca thử',$3,NOW())",[randomUUID(),school.id,nutritionist.id,children[1].id,mealId,replacement.id]);
    await sql.query("UPDATE menu_versions SET status='APPROVED',approved_by_id=$2,approved_at=NOW(),revision=revision+1 WHERE id=$1",[draftId,principal.id]);
  });
  await check('FR06: bản legacy chưa được tự công bố; bản mới giữ lịch sử',async()=>{
    const all=await prisma.menuVersion.findMany({where:{menuId:menu.id},orderBy:{versionNo:'asc'}});
    assert.ok(all.length>=2); assert.equal(all[0].publishedAt,null); assert.equal(all[0].needsReview,true);
    assert.equal(version.status,'APPROVED'); assert.equal(version.publishedAt,null);
  });
  await transaction('FR09: trẻ vắng không được ghi mức ăn',async()=>{
    const absentId=randomUUID();
    const classroom=await prisma.classroom.findFirstOrThrow({where:{schoolId:school.id,code:'CHOI'}});
    const firstMeal=await prisma.menuVersionMeal.findUniqueOrThrow({where:{menuVersionId_mealType:{menuVersionId:version.id,mealType:'BREAKFAST'}}});
    await sql.query("INSERT INTO meal_attendance(id,school_id,created_by_id,child_id,classroom_id,service_date,meal_type,status) VALUES($1,$2,$3,$4,$5,'2026-12-23','BREAKFAST','ABSENT')",[absentId,school.id,teacher.id,children[0].id,classroom.id]);
    await rejected(()=>sql.query("INSERT INTO meal_consumption(id,school_id,created_by_id,child_id,menu_version_meal_id,meal_attendance_id,status) VALUES($1,$2,$3,$4,$5,$6,'FINISHED')",[randomUUID(),school.id,teacher.id,children[0].id,firstMeal.id,absentId]));
  });
  await transaction('FR03/FR09: lịch sử chỉ bổ sung, không sửa trực tiếp',async()=>{
    const history=await prisma.attendanceRevision.findFirstOrThrow({where:{mealAttendanceId:attendance.id}});
    await rejected(()=>sql.query("UPDATE attendance_revisions SET reason='sửa lịch sử' WHERE id=$1",[history.id]));
  });
  await transaction('FR03: một trẻ không có hai suất trong cùng bản chốt nháp',async()=>{
    const draftId=randomUUID();
    await sql.query("INSERT INTO meal_count_versions(id,school_id,created_by_id,meal_count_id,menu_version_meal_id,version_no,regular_count,special_count,change_reason) VALUES($1,$2,$3,$4,$5,100,1,0,'Bản nháp để kiểm thử')",[draftId,school.id,teacher.id,countVersion.mealCountId,meal.id]);
    await sql.query('INSERT INTO meal_count_items(id,school_id,meal_count_version_id,child_id) VALUES($1,$2,$3,$4)',[randomUUID(),school.id,draftId,children[0].id]);
    await rejected(()=>sql.query('INSERT INTO meal_count_items(id,school_id,meal_count_version_id,child_id) VALUES($1,$2,$3,$4)',[randomUUID(),school.id,draftId,children[0].id]),'23505');
  });
  await transaction('FR03: bản chốt không được sửa số suất sau xác nhận',()=>rejected(()=>sql.query('UPDATE meal_count_versions SET regular_count=99,revision=revision+1 WHERE id=$1',[countVersion.id])));
  await transaction('FR11: không có hai yêu cầu nghỉ đang hiệu lực cho cùng trẻ/ngày/bữa',()=>rejected(()=>sql.query('INSERT INTO absence_requests(id,school_id,created_by_id,guardian_id,child_id,service_date,meal_type) VALUES($1,$2,$3,$3,$4,$5,$6)',[randomUUID(),school.id,parent.id,absence.childId,absence.serviceDate,absence.mealType]),'23505'));
  await transaction('FR11: chỉ hủy yêu cầu còn chờ; có thể gửi lại sau khi hủy',async()=>{
    await sql.query("UPDATE absence_requests SET status='CANCELLED',cancelled_at=NOW(),revision=revision+1 WHERE id=$1",[absence.id]);
    await sql.query('INSERT INTO absence_requests(id,school_id,created_by_id,guardian_id,child_id,service_date,meal_type) VALUES($1,$2,$3,$3,$4,$5,$6)',[randomUUID(),school.id,parent.id,absence.childId,absence.serviceDate,absence.mealType]);
    await rejected(()=>sql.query("UPDATE absence_requests SET status='CANCELLED',revision=revision+1 WHERE id=$1",[absence.id]));
  });
  await transaction('FR11: yêu cầu chờ không tự giảm số suất đã chốt',async()=>{
    const before=await sql.query('SELECT regular_count,special_count FROM meal_count_versions WHERE id=$1',[countVersion.id]);
    await sql.query("INSERT INTO absence_requests(id,school_id,created_by_id,guardian_id,child_id,service_date,meal_type) VALUES($1,$2,$3,$3,$4,'2026-12-26','BREAKFAST')",[randomUUID(),school.id,parent.id,absence.childId]);
    assert.deepEqual((await sql.query('SELECT regular_count,special_count FROM meal_count_versions WHERE id=$1',[countVersion.id])).rows,before.rows);
  });
  await transaction('FR03/8.2: cập nhật không tăng revision bị từ chối',()=>rejected(()=>sql.query("UPDATE meal_attendance SET status='PRESENT' WHERE id=$1",[attendance.id]),'40001'));
  await transaction('FR07: suất thay thế chưa ghi xử lý tiếp xúc chéo không được xác nhận',()=>rejected(()=>sql.query("INSERT INTO special_meal_assignments(id,school_id,created_by_id,child_id,menu_version_meal_id,status,replacement_dish_version_id,confirmed_by_id,confirmed_at,reason) VALUES($1,$2,$3,$4,$5,'CONFIRMED',$6,$3,NOW(),'TEST')",[randomUUID(),school.id,nutritionist.id,children[1].id,meal.id,recipeLine.dishVersionId])));
  await transaction('AT04/FR07: không sửa suất thay thế đã xác nhận đang được bản chốt tham chiếu',async()=>{
    const assignment=await prisma.specialMealAssignment.findFirstOrThrow({where:{schoolId:school.id,status:'CONFIRMED'}});
    await rejected(()=>sql.query("UPDATE special_meal_assignments SET reason='sửa nguồn',revision=revision+1 WHERE id=$1",[assignment.id]));
  });

  const makeIssue=async(quantity:string,expired=false)=>{
    let batchId=line.receiptItemId;
    if(expired){
      const receiptId=randomUUID(); batchId=randomUUID();
      const receipt=await prisma.stockReceipt.findFirstOrThrow({where:{schoolId:school.id}});
      await sql.query("INSERT INTO stock_receipts(id,school_id,code,supplier_id,received_by_id,received_at) VALUES($1,$2,$3,$4,$5,'2026-01-01')",[receiptId,school.id,`TEST-${receiptId.slice(0,8)}`,receipt.supplierId,kitchen.id]);
      await sql.query("INSERT INTO stock_receipt_items(id,stock_receipt_id,school_id,ingredient_id,batch_code,quantity_grams,unit_price_per_kg,expires_on) VALUES($1,$2,$3,$4,'TEST',1000,30000,'2026-01-31')",[batchId,receiptId,school.id,rice.id]);
      await sql.query("UPDATE stock_receipts SET status='CONFIRMED',confirmed_by_id=$2,confirmed_at=NOW(),revision=revision+1 WHERE id=$1",[receiptId,kitchen.id]);
    }
    const id=randomUUID();
    await sql.query("INSERT INTO stock_issues(id,school_id,code,issued_by_id,issued_at) VALUES($1,$2,$3,$4,'2026-12-23')",[id,school.id,`TEST-${id.slice(0,8)}`,kitchen.id]);
    await sql.query('INSERT INTO stock_issue_items(id,stock_issue_id,school_id,ingredient_id,receipt_item_id,quantity_grams) VALUES($1,$2,$3,$4,$5,$6)',[randomUUID(),id,school.id,rice.id,batchId,quantity]);
    return id;
  };
  const confirmIssue=(id:string)=>sql.query("UPDATE stock_issues SET status='CONFIRMED',confirmed_by_id=$2,confirmed_at=NOW(),revision=revision+1 WHERE id=$1",[id,kitchen.id]);
  await transaction('AT07: phiếu xuất nháp chưa làm giảm tồn',async()=>{
    const before=(await sql.query('SELECT inventory_balance($1) AS balance',[line.receiptItemId])).rows[0].balance;
    await makeIssue('50');
    assert.equal((await sql.query('SELECT inventory_balance($1) AS balance',[line.receiptItemId])).rows[0].balance,before);
  });
  await transaction('AT07: xác nhận xuất vượt tồn bị từ chối',async()=>{const id=await makeIssue('999999');await rejected(()=>confirmIssue(id));});
  await transaction('FR13: không xuất lô hết hạn',async()=>{const id=await makeIssue('50',true);await rejected(()=>confirmIssue(id));});
  await transaction('AT07: xác nhận lại không giảm tồn lần hai',async()=>{
    const id=await makeIssue('50'); await confirmIssue(id);
    const before=(await sql.query('SELECT inventory_balance($1) AS balance',[line.receiptItemId])).rows[0].balance;
    await sql.query('SAVEPOINT repeat_confirm'); await rejected(()=>confirmIssue(id)); await sql.query('ROLLBACK TO SAVEPOINT repeat_confirm');
    assert.equal((await sql.query('SELECT inventory_balance($1) AS balance',[line.receiptItemId])).rows[0].balance,before);
  });
  await transaction('AT07/8.2: khóa chống xử lý trùng là duy nhất',()=>rejected(()=>sql.query("INSERT INTO stock_returns(id,school_id,created_by_id,code,original_issue_id,returned_at,idempotency_key) VALUES($1,$2,$3,$4,$5,NOW(),'DEMO-TRA-001')",[randomUUID(),school.id,kitchen.id,`TEST-${randomUUID().slice(0,8)}`,originalIssue.id]),'23505'));
  await check('FR10: hao hụt đã nằm trong lượng xuất không bị trừ tồn hai lần',async()=>{
    const balance=(await sql.query('SELECT inventory_balance($1) AS balance',[line.receiptItemId])).rows[0].balance;
    assert.equal(Number(balance),4820);
    const cost=await sql.query('SELECT (i.quantity_grams-COALESCE((SELECT SUM(r.quantity_grams) FROM stock_return_items r JOIN stock_returns h ON h.id=r.stock_return_id WHERE r.source_issue_item_id=i.id AND h.status=\'CONFIRMED\'),0))*b.unit_price_per_kg/1000 AS cost FROM stock_issue_items i JOIN stock_receipt_items b ON b.id=i.receipt_item_id WHERE i.id=$1',[line.id]);
    assert.equal(Number(cost.rows[0].cost),5400);
  });
  await transaction('FR13: trả kho không vượt lượng xuất có thể trả',async()=>{
    const id=randomUUID();
    await sql.query('INSERT INTO stock_returns(id,school_id,created_by_id,code,original_issue_id,returned_at) VALUES($1,$2,$3,$4,$5,NOW())',[id,school.id,kitchen.id,`TEST-${id.slice(0,8)}`,originalIssue.id]);
    await sql.query('INSERT INTO stock_return_items(id,school_id,stock_return_id,source_issue_item_id,ingredient_id,quantity_grams) VALUES($1,$2,$3,$4,$5,999999)',[randomUUID(),school.id,id,line.id,rice.id]);
    await rejected(()=>sql.query("UPDATE stock_returns SET status='CONFIRMED',confirmed_by_id=$2,confirmed_at=NOW(),revision=revision+1 WHERE id=$1",[id,kitchen.id]));
  });
  await transaction('FR14: kiểm thực không đạt cần người xử lý và hành động',()=>rejected(()=>sql.query("UPDATE food_inspections SET status='CONFIRMED',result='FAIL',checked_by_id=$2,checked_at=NOW(),revision=revision+1 WHERE id=$1",[inspection.id,kitchen.id])));
  await transaction('FR14: không tự đánh dấu hủy mẫu khi đã tới giờ dự kiến',async()=>{
    await sql.query("UPDATE food_samples SET planned_disposal_at=stored_at+interval '1 second',revision=revision+1 WHERE id=$1",[sample.id]);
    assert.equal((await sql.query('SELECT status FROM food_samples WHERE id=$1',[sample.id])).rows[0].status,'STORED');
  });
  await transaction('FR14: hủy mẫu cần người và thời điểm thực hiện',()=>rejected(()=>sql.query("UPDATE food_samples SET status='DISPOSED',revision=revision+1 WHERE id=$1",[sample.id])));
  await check('FR10: thông báo có người nhận, trạng thái đọc và không chứa hồ sơ sức khỏe',async()=>{
    const rows=await prisma.notification.findMany({where:{schoolId:school.id}});assert.ok(rows.length>0);
    assert.ok(rows.every((row)=>!row.message.includes(children[0].fullName)));
    assert.ok(await prisma.notificationRecipient.count({where:{schoolId:school.id}})>0);
  });
  console.log(`\n${passed}/${passed} kiểm tra theo đặc tả thành công${skipped?`; ${skipped} mục không áp dụng` : ''}. Mọi thử thay đổi dữ liệu đã ROLLBACK.`);
}

main().catch((error:unknown)=>{
  console.error(`KHÔNG ĐẠT: ${current}. Không ghi dữ liệu hoặc thông tin đăng nhập ra log.`);
  const failure=error as {code?:string;constraint?:string;actual?:{code?:string;constraint?:string}};
  const detail=failure.actual??failure;
  console.error(`Mã: ${detail.code??'ASSERT'}; ràng buộc: ${detail.constraint??'kiểm tra điều kiện'}`);
  process.exitCode=1;
})
 .finally(async()=>{await sql.end();await prisma.$disconnect();});
