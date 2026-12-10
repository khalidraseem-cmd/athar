// Prototype scope only. Real account authorization must be enforced by the server.
export const memberRoles=['مدير الشركة','مدير المشروع','مهندس الموقع','المالك'];
export function assignedOwnerProject(data,memberId){
  const member=data.team.find(u=>u.id===memberId&&u.role==='المالك'&&['نشط','دعوة تجريبية'].includes(u.status));
  if(!member||typeof member.projectId!=='string'||!member.projectId)return null;
  return data.projects.find(p=>p.id===member.projectId)||null;
}
export function scopedProjects(data,role,memberId){
  if(role!=='المالك')return data.projects;
  const project=assignedOwnerProject(data,memberId);
  return project?[project]:[];
}
export function validateMemberAssignment(values,projects){
  if(!memberRoles.includes(values.role))throw Error('اختر دورًا صحيحًا.');
  if(values.role==='المالك'){
    if(typeof values.projectId!=='string'||!projects.some(p=>p.id===values.projectId))throw Error('يجب تحديد مشروع واحد للمالك.');
    return values.projectId;
  }
  return '';
}
