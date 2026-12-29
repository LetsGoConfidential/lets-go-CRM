export const personal:Record<string,string>={
 fullName:'Full name',phone:'Contact number',address:'Residential address',blood:'Blood group',father:'Father’s name',emergency:'Family / emergency contact',relation:'Relationship',emergencyPhone:'Emergency phone',proofType:'Government identification',job:'Job title',responsibilities:'Roles and responsibilities',joining:'Joining date',term:'Contract term'
}
export const choices:Record<string,string[]>={
 blood:['A+','A−','B+','B−','O+','O−','AB+','AB−','Unknown','Prefer not to disclose'],
 proofType:['Masked Aadhaar','Driving licence','PAN card','Voter ID'],
 term:['6 months','1 year','2 years']
}
export const slots:Record<string,string>={proof:'Government ID',photo:'Employee photo',letter:'Signed joining letter',contract:'Signed contract'}
export function ends(start:string,term:string){
 const dt=new Date(start),m=dt.getUTCMonth()+({'6 months':6,'1 year':12,'2 years':24} as any)[term],y=dt.getUTCFullYear()
 return new Date(Date.UTC(y,m,Math.min(dt.getUTCDate()-1,new Date(Date.UTC(y,m+1,0)).getUTCDate()))).toISOString().slice(0,10)
}
