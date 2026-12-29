// Gujarat holiday notifications, with India-wide observances cross-checked at
// https://www.timeanddate.com/holidays/india/2026 (also 2027, 2028).
// Observances inform content planning; this does not change employee leave.
const annual:Record<string,string>={
 '01-01':'New Year’s Day','01-13':'Lohri','01-26':'Republic Day','02-19':'Shivaji Jayanti','04-14':'Ambedkar Jayanti',
 '05-01':'Gujarat Day · Labour Day','08-15':'Independence Day','09-05':'Teachers’ Day','10-02':'Gandhi Jayanti',
 '10-31':'National Unity Day','11-14':'Children’s Day','12-24':'Christmas Eve','12-25':'Christmas','12-31':'New Year’s Eve'
}
// Each column is a local civil date, never a UTC timestamp.
const dates=[
 ['Uttarayan · Makar Sankranti','0114','0114','0114'],
 ['Pongal','0114','0115','0115'],['Vasant Panchami','0123','0211','0131'],
 ['Maha Shivratri','0215','0306','0223'],['Holika Dahan','0303','0322','0310'],
 ['Holi · Dhuleti','0304','0323','0311'],['Gudi Padwa · Ugadi · Cheti Chand','0319','0407','0327'],
 ['Eid al-Fitr*','0321','0310','0227'],['Ram Navami','0326','0415','0403'],
 ['Mahavir Jayanti','0331','0419','0407'],['Good Friday','0403','0326','0414'],
 ['Easter','0405','0328','0416'],['Vaisakhi · Vishu','0414','0414','0414'],
 ['Buddha Purnima','0501','0520','0508'],['Eid al-Adha*','0528','0517','0506'],
 ['Muharram*','0626','0616','0604'],['Rath Yatra','0716','0705','0624'],
 ['Parsi New Year','0815','0815','0815'],['Onam','0826','0912','0901'],
 ['Milad-un-Nabi*','0826','0815',''],['Raksha Bandhan','0828','0817','0805'],
 ['Janmashtami','0904','0825','0813'],['Ganesh Chaturthi','0914','0904','0823'],
 ['Navratri begins','1011','0930','0919'],['Durga Puja begins','1017','1005','0924'],
 ['Maha Ashtami','1019','1007','0926'],['Dussehra · Vijayadashami','1020','1009','0927'],
 ['Karwa Chauth','1029','1018','1007'],['Diwali','1108','1029','1017'],
 ['Govardhan Puja','1109','1030','1018'],['Gujarati New Year','1110','1030','1018'],
 ['Bhai Bij','1111','1031','1019'],['Chhath Puja','1115','1104','1023'],
 ['Guru Nanak Jayanti','1124','1114','1102'],['Dhanteras','1106','1027','1015']
]
export function festival(day:string){
 const index=Number(day.slice(0,4))-2025,md=day.slice(5),events=[annual[md]]
 if(index>=1&&index<=3){
 for(const row of dates)if(row[index]===md.replace('-',''))events.push(row[0])
 const start=dates.find(r=>r[0]==='Navratri begins')![index]
 const offset=(Date.parse(day)-Date.parse(day.slice(0,5)+start.slice(0,2)+'-'+start.slice(2)))/86400000
 if(offset>0&&offset<9)events.push('Navratri · Day '+(offset+1))
 }
 const label=events.filter(Boolean).join(' · ')
 return label+(label.includes('*')?' (subject to moon sighting)':'')+(label&&index===3?' · Provisional':'')
}
