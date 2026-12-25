import { Injectable } from '@nestjs/common';
import { randomBytes, scrypt } from 'node:crypto';
import { promisify } from 'node:util';
import { AuthError } from '../auth/auth.error';
import type { Account } from '../auth/auth.types';
import { PrismaService } from '../database/prisma.service';
import { missing, today, currentEnrollment } from '../dashboard/scope';
import { choice, code, conflict, date, field, id, input, invalid, kinds, parentRole, schoolFor, type Tx } from './profile-input';

type Form = Record<string,string>;
const operations = ['them','sua','ngung','khoi-phuc'] as const;
const fields: Record<string,string[]> = {
  'lop-hoc':['code','name','ageGroup','academicYearId','capacity','teacherIds'],
  'tre-em':['code','fullName','gender','dateOfBirth','classroomId','startsOn','medicalNotes'],
  'phu-huynh':['fullName','email','phone','verified'],
  'lien-ket':['relationship','verified','primary'],
  'di-ung':['severity','source','notes','confirmed'],
};

@Injectable()
export class ProfilesService {
  constructor(private readonly db:PrismaService) {}

  async save(account:Account,kind:string,operation:string,body:unknown) {
    if (!kinds.includes(kind)) throw missing();
    const op=choice(operation,operations);
    const create=op==='them', edit=op==='sua', active=op==='khoi-phuc';
    const pair=kind==='lien-ket'||kind==='di-ung';
    if (pair && active) throw invalid();
    const keys=pair?['childId',kind==='di-ung'?'allergenId':'guardianId']:create?[]:['id'];
    const allowed=['schoolId',...keys,...(create||edit?fields[kind]:[])];
    if (create && kind==='phu-huynh') allowed.push('password');
    if (create && kind==='tre-em') allowed.push('guardianId','relationship','verified');
    if (kind==='di-ung' && op==='ngung') allowed.push('reason');
    const data=input(body,allowed);
    const school=id(data.schoolId);
    const recordId=create||pair?'':id(data.id);
    let passwordHash='';
    if (kind==='phu-huynh' && create) {
      const password=data.password;
      if (!password || password.trim().length<10 || Buffer.byteLength(password)>1024) throw invalid('Mật khẩu cần ít nhất 10 ký tự và tối đa 1024 byte.');
      const salt=randomBytes(16).toString('hex');
      const digest=await promisify(scrypt)(password,salt,64) as Buffer;
      passwordHash='scrypt$'+salt+'$'+digest.toString('hex');
    }
    try {
      return await this.db.$transaction(async tx=>{
        const {schoolId}=await schoolFor(tx,account,school);
        let entityId=recordId;
        if (kind==='lop-hoc') entityId=await this.classroom(tx,schoolId,recordId,data,create||edit,active);
        if (kind==='tre-em') {
          entityId=await this.child(tx,schoolId,recordId,data,create||edit,active);
          if (create && data.guardianId) await this.link(tx,schoolId,account.id,{...data,childId:entityId,primary:'1'},'them');
        }
        if (kind==='phu-huynh') entityId=await this.parent(tx,schoolId,recordId,data,create||edit,active,passwordHash);
        if (pair) {
          entityId=id(data.childId);
          if (!await tx.child.findFirst({where:{schoolId,id:entityId,isActive:true},select:{id:true}})) throw missing();
          if (kind==='lien-ket') await this.link(tx,schoolId,account.id,data,op);
          else await this.allergy(tx,account.id,data,op);
        }
        await tx.auditLog.create({data:{schoolId,actorId:account.id,entityId,entityType:kind,
          action:create?'CREATE':edit?'UPDATE':active?'RESTORE':kind==='di-ung'?'DELETE':'DEACTIVATE'}});
        return {id:entityId};
      },{isolationLevel:'Serializable'});
    } catch (error) {
      if (error instanceof AuthError) throw error;
      const code=(error as {code?:string}).code;
      if (code==='P2002') throw conflict('Mã, email hoặc quan hệ đã tồn tại. Vui lòng kiểm tra lại.');
      if (code==='P2003') throw conflict('Hồ sơ đang được tham chiếu. Không thể thay đổi thông tin này.');
      if (code==='P2025'||code==='P2034') throw conflict();
      throw error;
    }
  }

  private async classroom(tx:Tx,schoolId:string,key:string,f:Form,write:boolean,active:boolean) {
    const row=key?await tx.classroom.findFirst({where:{id:key,schoolId}}):null;
    if (key&&!row) throw missing();
    const occupied=key?await tx.enrollment.count({where:{schoolId,classroomId:key,child:{isActive:true},
      OR:[{endsOn:null},{endsOn:{gte:today()}}]}}):0;
    if (!write) {
      if (!active && occupied) throw conflict('Cần chuyển hoặc ngừng các hồ sơ trẻ trước khi ngừng lớp.');
      await tx.classroom.update({where:{id:key,schoolId},data:{isActive:active,inactiveFrom:active?null:today()}});
      return key;
    }
    const academicYearId=id(f.academicYearId);
    if (!await tx.academicYear.findFirst({where:{id:academicYearId,schoolId}})) throw missing();
    const capacity=Number(f.capacity);
    if (!Number.isSafeInteger(capacity)||capacity<1||capacity>2147483647) throw invalid('Sức chứa phải là số nguyên dương.');
    if (capacity<occupied) throw conflict('Sức chứa thấp hơn số trẻ đã nhận.');
    const ageGroup=choice(f.ageGroup,['NURSERY','KINDERGARTEN_3_4','KINDERGARTEN_4_5','KINDERGARTEN_5_6'] as const);
    if (row && (ageGroup!==row.ageGroup||academicYearId!==row.academicYearId) &&
      await tx.enrollment.count({where:{classroomId:key}})) throw conflict('Lớp đã có lịch sử nhận trẻ. Giữ nguyên năm học và nhóm tuổi.');
    const teacherIds=[...new Set((f.teacherIds||'').split(',').filter(Boolean).map(id))];
    const count=await tx.user.count({where:{schoolId,id:{in:teacherIds},isActive:true,deactivatedAt:null,roles:{some:{roleCode:'TEACHER'}}}});
    if (count!==teacherIds.length) throw invalid('Giáo viên chưa hoạt động hoặc không thuộc trường.');
    const data={academicYearId,capacity,ageGroup,code:code(f.code),name:field(f.name,100,'Tên lớp')};
    const result=row?await tx.classroom.update({where:{id:key,schoolId},data}):await tx.classroom.create({data:{...data,schoolId}});
    const classroomId=result.id;
    // Chỉ gỡ phân công đã bỏ chọn. Bảo toàn giáo viên chủ nhiệm nếu vẫn phụ trách.
    await tx.classroomTeacher.deleteMany({where:{schoolId,classroomId,teacherId:{notIn:teacherIds}}});
    await tx.classroomTeacher.createMany({data:teacherIds.map(teacherId=>({schoolId,classroomId,teacherId})),skipDuplicates:true});
    return classroomId;
  }

  private async room(tx:Tx,schoolId:string,classroomId:string,childId:string,startsOn:Date) {
    const room=await tx.classroom.findFirst({where:{schoolId,id:classroomId,isActive:true},include:{academicYear:true}});
    if (!room) throw invalid('Lớp đã ngừng hoạt động hoặc không thuộc trường.');
    if (startsOn<room.academicYear.startsOn || startsOn>room.academicYear.endsOn) throw invalid('Ngày vào lớp phải nằm trong năm học đã chọn.');
    const enrolled=await tx.enrollment.count({where:{schoolId,classroomId,childId:{not:childId},child:{isActive:true},
      OR:[{endsOn:null},{endsOn:{gte:startsOn}}]}});
    if (enrolled>=room.capacity) throw conflict('Lớp đã đủ số trẻ theo sức chứa.');
  }

  private async child(tx:Tx,schoolId:string,key:string,f:Form,write:boolean,active:boolean) {
    const row=key?await tx.child.findFirst({where:{id:key,schoolId},select:{id:true,isActive:true,
      enrollments:{orderBy:{startsOn:'desc'},take:1}}}):null;
    if (key&&!row) throw missing();
    const previous=row?.enrollments[0];
    if (!write) {
      if (active && previous && !previous.endsOn) await this.room(tx,schoolId,previous.classroomId,key,previous.startsOn>today()?previous.startsOn:today());
      await tx.child.update({where:{id:key,schoolId},data:{isActive:active,inactiveFrom:active?null:today()}});
      return key;
    }
    const dateOfBirth=date(f.dateOfBirth);
    if (dateOfBirth>today()) throw invalid('Ngày sinh không được ở tương lai.');
    if (row&&!row.isActive) throw conflict('Hãy khôi phục hồ sơ trẻ trước khi sửa.');
    if (key && await tx.enrollment.count({where:{childId:key,startsOn:{lt:dateOfBirth}}})) throw invalid('Ngày sinh phải trước ngày nhập học.');
    const data={code:code(f.code),fullName:field(f.fullName,150,'Họ tên trẻ'),dateOfBirth,
      gender:choice(f.gender,['MALE','FEMALE','OTHER'] as const),medicalNotes:field(f.medicalNotes,1000,'Lưu ý ăn riêng',true)||null};
    const child=row?await tx.child.update({where:{id:key,schoolId},data}):await tx.child.create({data:{...data,schoolId}});
    const classroomId=id(f.classroomId);
    if (!previous || previous.endsOn || previous.classroomId!==classroomId) {
      const startsOn=date(f.startsOn);
      if (startsOn<dateOfBirth) throw invalid('Ngày vào lớp phải sau ngày sinh.');
      if (previous && (startsOn<today() || startsOn<previous.startsOn || (previous.endsOn && startsOn<=previous.endsOn))) {
        throw conflict('Ngày chuyển lớp trùng lịch sử hoặc nằm trong quá khứ.');
      }
      await this.room(tx,schoolId,classroomId,child.id,startsOn);
      if (previous && !previous.endsOn) {
        if (await tx.mealAttendance.count({where:{schoolId,childId:key,serviceDate:{gte:startsOn}}}) ||
          await tx.attendance.count({where:{schoolId,childId:key,attendanceDate:{gte:startsOn}}})) {
          throw conflict('Đã có điểm danh từ ngày này. Hãy chọn ngày hiệu lực sau lần điểm danh cuối.');
        }
        if (+previous.startsOn===+startsOn) {
          await tx.enrollment.update({where:{id:previous.id},data:{classroomId}});
          return child.id;
        }
        await tx.enrollment.update({where:{id:previous.id},data:{endsOn:new Date(+startsOn-86400000)}});
      }
      await tx.enrollment.create({data:{schoolId,childId:child.id,classroomId,startsOn}});
    }
    return child.id;
  }

  private async parent(tx:Tx,schoolId:string,key:string,f:Form,write:boolean,active:boolean,passwordHash:string) {
    const row=key?await tx.user.findFirst({where:{id:key,schoolId,roles:{...parentRole,every:{roleCode:'PARENT'}}},
      select:{id:true,email:true,verifiedAt:true}}):null;
    if (key&&!row) throw missing();
    const email=write?field(f.email,254,'Email').toLowerCase():'';
    if (write && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw invalid('Email phụ huynh không hợp lệ.');
    const phone=field(f.phone,30,'Điện thoại',true)||null;
    if (phone&&!/^\+?[\d .()-]{7,30}$/.test(phone)) throw invalid('Số điện thoại không hợp lệ.');
    const verifiedAt=f.verified==='1'?(row?.email===email&&row.verifiedAt?row.verifiedAt:new Date()):null;
    if (row && ((!write&&!active)||(write&&(!verifiedAt||row.email!==email)))) {
      await tx.userSession.updateMany({where:{userId:key,revokedAt:null},data:{revokedAt:new Date()}});
      await tx.guardianChild.updateMany({where:{guardianId:key,schoolId},data:{verifiedAt:null,verifiedById:null,isPrimary:false}});
    }
    if (!write) {
      await tx.user.update({where:{id:key,schoolId},data:{isActive:active,deactivatedAt:active?null:new Date()}});
      return key;
    }
    const data={email,phone,verifiedAt,fullName:field(f.fullName,150,'Họ tên phụ huynh')};
    if (row) {
      await tx.user.update({where:{id:key,schoolId},data});
      return key;
    }
    const user=await tx.user.create({data:{schoolId,...data,passwordHash,roles:{create:{roleCode:'PARENT'}}},select:{id:true}});
    return user.id;
  }

  private async link(tx:Tx,schoolId:string,actorId:string,f:Form,op:string) {
    const guardianId=id(f.guardianId), childId=id(f.childId);
    const where={guardianId_childId:{guardianId,childId}};
    const current=await tx.guardianChild.findUnique({where});
    if (op==='them' && current) throw conflict('Liên kết đã tồn tại. Chọn chỉnh sửa để xác minh lại.');
    if (op!=='them' && (!current || current.schoolId!==schoolId)) throw missing();
    if (op==='ngung') {
      await tx.guardianChild.update({where,data:{verifiedAt:null,verifiedById:null,isPrimary:false}});
      return;
    }
    if (f.verified!=='1' || !await tx.user.count({where:{id:guardianId,schoolId,isActive:true,deactivatedAt:null,
      verifiedAt:{not:null},roles:parentRole}})) throw invalid('Cần xác minh phụ huynh và mối quan hệ với trẻ.');
    const isPrimary=f.primary==='1';
    if (isPrimary) await tx.guardianChild.updateMany({where:{childId,schoolId,isPrimary:true},data:{isPrimary:false}});
    const data={relationship:field(f.relationship,50,'Quan hệ'),isPrimary,verifiedById:actorId,verifiedAt:new Date()};
    if (current) await tx.guardianChild.update({where,data});
    else await tx.guardianChild.create({data:{...data,schoolId,guardianId,childId}});
  }

  private async allergy(tx:Tx,actorId:string,f:Form,op:string) {
    const childId=id(f.childId),allergenId=id(f.allergenId);
    const where={childId_allergenId:{childId,allergenId}};
    const current=await tx.childAllergen.findUnique({where});
    if (op==='them' && current) throw conflict('Trẻ đã có hồ sơ dị ứng với tác nhân này.');
    if (op!=='them' && !current) throw missing();
    if (current) {
      await tx.allergyRevision.create({data:{...current,actorId,action:op==='ngung'?'DELETE':'UPDATE',
        reason:op==='ngung'?field(f.reason,500,'Lý do gỡ dị ứng'):null}});
      if (op==='ngung') {
        await tx.childAllergen.delete({where});
        return;
      }
    }
    if (f.confirmed!=='1') throw invalid('Hãy xác nhận đã đối chiếu thông tin với người phụ trách.');
    const data={severity:choice(f.severity,['MILD','MODERATE','SEVERE'] as const),source:field(f.source,500,'Nguồn xác nhận'),
      notes:field(f.notes,1000,'Ghi chú',true)||null,confirmedAt:new Date(),confirmedById:actorId};
    if (current) await tx.childAllergen.update({where,data});
    else await tx.childAllergen.create({data:{...data,childId,allergenId}});
  }
}
