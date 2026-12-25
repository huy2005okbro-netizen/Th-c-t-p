import { Injectable } from '@nestjs/common';
import type { Account } from '../auth/auth.types';
import { PrismaService } from '../database/prisma.service';
import { day, label } from '../dashboard/dashboard.config';
import { currentEnrollment, missing, today } from '../dashboard/scope';
import { choice, field, id, input, invalid, iso, kinds, levels, parentRole, schoolFor } from './profile-input';

const state = (active:boolean) => active?'Hoạt động':'Đã ngừng';
const nameOrder = { name:'asc' as const };
const personOrder = { fullName:'asc' as const };
const option = {id:true,name:true} as const;

@Injectable()
export class ProfilesQuery {
  constructor(private readonly db:PrismaService) {}

  async list(account:Account,kind:string,raw:Record<string,unknown>) {
    if (!kinds.includes(kind)) throw missing();
    const query=input(raw,['q','page','schoolId','status','classroomId','childId']);
    const page=Number(query.page??1);
    if (!Number.isSafeInteger(page)||page<1||page>100000) throw invalid();
    const pageSize=20, paging={take:pageSize,skip:(page-1)*pageSize};
    const q=field(query.q,100,'Từ khóa',true);
    const search={contains:q,mode:'insensitive' as const};
    const status=query.status?choice(query.status,['active','inactive']):'';
    const isActive=status?status==='active':undefined;
    const classroomId=query.classroomId?id(query.classroomId):undefined;
    const childId=query.childId?id(query.childId):undefined;
    if ((classroomId && kind!=='tre-em') || (childId && !['tre-em','lien-ket','di-ung'].includes(kind))) throw invalid();
    const db=this.db;
    const {schoolId,schools}=await schoolFor(db,account,query.schoolId);
    const base={schoolId,schools,page,pageSize,today:iso(today())};
    const childSearch={schoolId,id:childId,OR:[{code:search},{fullName:search}]};
    const children=()=>db.child.findMany({where:{schoolId,isActive:true},orderBy:personOrder,select:{id:true,code:true,fullName:true}})
      .then(list=>list.map(c=>({id:c.id,name:c.code+' · '+c.fullName})));
    const parents=()=>db.user.findMany({where:{schoolId,roles:parentRole,isActive:true,deactivatedAt:null,verifiedAt:{not:null}},
      orderBy:personOrder,select:{id:true,fullName:true,email:true}}).then(list=>list.map(p=>({id:p.id,name:p.fullName+' · '+p.email})));

    if (kind==='lop-hoc') {
      const where={schoolId,isActive,OR:[{code:search},{name:search}]};
      const [total,rooms,years,teachers]=await Promise.all([
        db.classroom.count({where}),
        db.classroom.findMany({where,...paging,orderBy:[nameOrder,{id:'asc'}],include:{
          academicYear:{select:option},teachers:{orderBy:{teacher:{fullName:'asc'}},select:{teacher:{select:{id:true,fullName:true}}}},
          _count:{select:{enrollments:{where:{...currentEnrollment(),child:{isActive:true}}}}},
        }}),
        db.academicYear.findMany({where:{schoolId},orderBy:{startsOn:'desc'},select:option}),
        db.user.findMany({where:{schoolId,isActive:true,deactivatedAt:null,roles:{some:{roleCode:'TEACHER'}}},
          select:{id:true,fullName:true},orderBy:personOrder}),
      ]);
      return {...base,total,options:{years,teachers:teachers.map(t=>({id:t.id,name:t.fullName}))},
        columns:['Mã lớp','Tên lớp','Năm học','Nhóm tuổi','Giáo viên','Sĩ số','Trạng thái'],
        rows:rooms.map(r=>({active:r.isActive,fields:{id:r.id,name:r.name,code:r.code,ageGroup:r.ageGroup,capacity:String(r.capacity),
          academicYearId:r.academicYearId,teacherIds:r.teachers.map(t=>t.teacher.id).join(',')},
          values:[r.code,r.name,r.academicYear.name,label(r.ageGroup),r.teachers.map(t=>t.teacher.fullName).join(', ')||'Chưa phân công',
            r._count.enrollments+' / '+r.capacity,state(r.isActive)]}))};
    }
    if (kind==='tre-em') {
      const where={...childSearch,isActive,...(classroomId?{enrollments:{some:{classroomId,...currentEnrollment()}}}:{})};
      const [total,list,rooms,guardians]=await Promise.all([
        db.child.count({where}),
        db.child.findMany({where,...paging,orderBy:[personOrder,{id:'asc'}],include:{
          enrollments:{orderBy:{startsOn:'desc'},include:{classroom:{select:option}}},
          guardians:{select:{guardian:{select:{fullName:true}},verifiedAt:true,relationship:true}},
          allergies:{include:{allergen:{select:option}}},
          allergyRevisions:{orderBy:{recordedAt:'desc'},include:{allergen:{select:option},actor:{select:{fullName:true}}}},
          childDiet_child_links:{select:{description:true,status:true,effectiveFrom:true,effectiveTo:true}},
        }}),
        db.classroom.findMany({where:{schoolId,isActive:true},select:{...option,code:true,academicYear:{select:{name:true}}},orderBy:nameOrder}),
        parents(),
      ]);
      return {...base,total,options:{rooms:rooms.map(r=>({id:r.id,name:r.code+' · '+r.name+' ('+r.academicYear.name+')'})),parents:guardians},
        columns:['Mã trẻ','Họ và tên','Ngày sinh','Giới tính','Lớp hiện tại','Dị ứng đã ghi','Trạng thái'],
        rows:list.map(c=>{
          const now=today();
          const room=c.enrollments.find(e=>e.startsOn<=now&&(!e.endsOn||e.endsOn>=now));
          const latest=c.enrollments[0];
          return {active:c.isActive,fields:{id:c.id,code:c.code,fullName:c.fullName,dateOfBirth:iso(c.dateOfBirth),gender:c.gender,
            classroomId:latest&&!latest.endsOn?latest.classroomId:'',medicalNotes:c.medicalNotes??''},
            values:[c.code,c.fullName,day(c.dateOfBirth),label(c.gender),c.isActive?room?.classroom.name??'Chưa vào lớp':'—',
              c.allergies.map(a=>a.allergen.name).join(', ')||'Chưa ghi nhận',state(c.isActive)],
            details:{
              'Lịch sử lớp':c.enrollments.map(e=>e.classroom.name+' · '+day(e.startsOn)+(e.endsOn?' – '+day(e.endsOn):'')),
              'Người giám hộ':c.guardians.map(g=>g.guardian.fullName+' · '+g.relationship+(g.verifiedAt?' · Đã xác minh':' · Chưa xác minh')),
              'Dị ứng':c.allergies.map(a=>[a.allergen.name,levels[a.severity],a.notes,a.source,a.confirmedAt?day(a.confirmedAt):'Chưa xác nhận'].filter(Boolean).join(' · ')),
              'Chế độ ăn':c.childDiet_child_links.map(d=>[d.description,label(d.status),day(d.effectiveFrom),d.effectiveTo&&day(d.effectiveTo)].filter(Boolean).join(' · ')),
              'Lưu ý ăn riêng':c.medicalNotes?[c.medicalNotes]:[],
              'Lịch sử dị ứng':c.allergyRevisions.map(r=>[day(r.recordedAt),r.actor.fullName,r.action==='DELETE'?'Đã gỡ':'Trước khi sửa',r.allergen.name,levels[r.severity],r.source,r.notes,r.reason].filter(Boolean).join(' · ')),
            }};
        })};
    }
    if (kind==='phu-huynh') {
      const where={schoolId,isActive,roles:parentRole,OR:[{fullName:search},{email:search},{phone:search}]};
      const [total,list]=await Promise.all([db.user.count({where}),db.user.findMany({where,...paging,orderBy:[personOrder,{id:'asc'}],
        select:{id:true,fullName:true,email:true,phone:true,isActive:true,verifiedAt:true,roles:{select:{roleCode:true}},
          _count:{select:{guardianLinks:{where:{verifiedAt:{not:null},child:{isActive:true}}}}}}})]);
      return {...base,total,options:{},columns:['Họ tên phụ huynh','Email','Điện thoại','Xác minh','Trẻ liên kết','Trạng thái'],
        rows:list.map(p=>({active:p.isActive,locked:p.roles.length>1,fields:{id:p.id,fullName:p.fullName,email:p.email,phone:p.phone??'',verified:p.verifiedAt?'1':''},
          values:[p.fullName,p.email,p.phone||'—',p.verifiedAt?day(p.verifiedAt):'Chưa xác minh',String(p._count.guardianLinks),state(p.isActive)]}))};
    }
    if (kind==='lien-ket') {
      const where={schoolId,childId,OR:[{child:childSearch},{guardian:{fullName:search}}]};
      const [total,list,kids,guardians]=await Promise.all([db.guardianChild.count({where}),
        db.guardianChild.findMany({where,...paging,orderBy:[{childId:'asc'},{guardianId:'asc'}],
          include:{guardian:{select:{fullName:true}},child:{select:{code:true,fullName:true,isActive:true}}}}),children(),parents()]);
      return {...base,total,options:{children:kids,parents:guardians},columns:['Phụ huynh','Mã trẻ','Họ tên trẻ','Quan hệ','Liên hệ chính','Xác minh liên kết'],
        rows:list.map(g=>({active:!!g.verifiedAt,locked:!g.child.isActive,
          fields:{childId:g.childId,guardianId:g.guardianId,relationship:g.relationship,primary:g.isPrimary?'1':''},
          values:[g.guardian.fullName,g.child.code,g.child.fullName,g.relationship,g.isPrimary?'Có':'Không',g.verifiedAt?day(g.verifiedAt):'Chưa xác minh']}))};
    }
    const where={child:{schoolId},childId,OR:[{child:childSearch},{allergen:{name:search}}]};
    const [total,list,kids,allergens]=await Promise.all([db.childAllergen.count({where}),
      db.childAllergen.findMany({where,...paging,orderBy:[{childId:'asc'},{allergenId:'asc'}],include:{
        child:{select:{code:true,fullName:true,isActive:true}},allergen:{select:option},confirmedBy:{select:{fullName:true}}}}),
      children(),db.allergen.findMany({orderBy:nameOrder,select:option})]);
    return {...base,total,options:{children:kids,allergens},columns:['Mã trẻ','Họ tên trẻ','Tác nhân','Mức độ','Nguồn','Người ghi nhận','Ngày xác nhận'],
      rows:list.map(a=>({active:true,locked:!a.child.isActive,fields:{childId:a.childId,allergenId:a.allergenId,severity:a.severity,
        source:a.source??'',notes:a.notes??''},values:[a.child.code,a.child.fullName,a.allergen.name,levels[a.severity],a.source||'—',
          a.confirmedBy?.fullName||'—',a.confirmedAt?day(a.confirmedAt):'Chưa xác nhận']}))};
  }
}
