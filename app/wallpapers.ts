const teams=['production','editing','social','ads','sales','design','team','founders']
const labels=['Production','Video editing','Social media','Performance','Sales','Graphic design','Team','Founders']
export const wallpapers=[{id:'hq',label:'Universe HQ'},...['space','studio'].flatMap(style=>teams.map((team,i)=>({id:team+'-'+style,label:labels[i]+' · '+(style==='space'?'Space':'Studio')})))]
export function template(value:unknown){return wallpapers.some(w=>w.id===value)}
export function defaultPaper(id:string,name:string){
 if(id==='agency')return 'hq'
 if(id==='work')return 'team-space'
 const groups=[/production|shoot|cinema/,/edit|video/,/smm|social/,/performance|ads|paid/,/sales|bde|crm/,/graphic|design/,/hr|people|team/,/founder|leadership/]
 const idx=groups.findIndex(r=>r.test(name.toLowerCase()))
 return idx===-1?'sales-space':teams[idx]+'-studio'
}
export const wallpaperUrl=(key:string)=>template(key)?'/universe/'+key+'.webp':key.startsWith('data:image/')?key:''
