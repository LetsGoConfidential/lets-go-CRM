import {reviewer} from '../delivery'
export function topics(a:any){
 const list:any[]=[],g=a.grants,write=[g.Tasks,g.Content,g['Follow-ups'],g.Operations].includes(2)
 function add(key:string,title:string,area:number,view:number,category:string,steps:string[],departments:string[]=[],tour=false){
 list.push({key,title,area,view,category,steps,departments,tour})
 }
 add('home','Start your day',0,0,'Getting started',[
 'Sign in with your invited account. Use the agency email and password assigned to you. On first setup choose at least 12 characters.',
 a.founder?'Open the bell at the top right for 11 AM assignments and 8 PM results. Copy an update to share it yourself.':'Check Your assignments at the top of Overview. Open a task to see the brief, client, owner and deadline.',
 'Use the top search within a section. The arrow takes you back to your previous view. On a phone, tap the menu to open the sidebar.',
 'Open the bell to test or mute the sound. Click anywhere once to enable audio. It keeps daily updates and review decisions. Select a notification to mark it read.'],[],true)
 if(g.Tasks)add('tasks','Find and update a task',2,0,'Operations',[
 'Open Workspace Overview. Choose Today, Weekly, Monthly, 6 Month, Yearly or All dates. Use the arrows to switch periods.',
 'Filter by department, client, project or assignee. The totals use all matches. The list starts with 20 items and can show 50 or 100.',
 'Switch to Board for colour-coded stages. Each board remembers your preference on this device.',
 g.Tasks===2?'Use Add task for new work. Confirm the client, project, owner, department, start, priority and deadline, then save. Open an existing card to set In progress. On desktop, drag editable cards to move them.':'Open a card to read the details. Ask a manager if the assignment looks incorrect.'
 ],[],true)
 if(g.Projects&&g.Tasks&&g.Clients)add('projects','Manage client projects',2,0,'Operations',[
 'Choose a client in Workspace Overview and use the project selector to view work for one event.',
 ...(g.Projects===2&&g.Tasks===2?['Select All projects and New project. Enter the event name, department, owner, start time and deadline.','Enter one deliverable per line, up to 50. Save once. For another batch choose that project and Batch tasks.','Check the calendar. Edit individual cards for different deadlines or owners.']:['Open Project details for the schedule and brief.'])
 ])
 add('calendar','Use both calendar views',2,2,'Operations',[
 'Choose a period and date, then narrow by employee or client. Select a day to see its full agenda. Use the date picker to jump to a date.',
 'Scheduled work and activity includes starts, deadlines and logged events. Task overview shows the full period.',
 'Choose List or Board separately for each section. To find a missing task, reset the filters and check the deadline.'
 ],[],true)
 if(write)add('upload','Submit a final file or link',2,g.Tasks?0:2,'Creative delivery',[
 'Open an existing task and check the deliverable and client. Save new tasks first.',
 'In Final file & approval choose Attach file or paste a client-accessible HTTPS link. For files over 500 MB use a Let’s Go Drive link.',
 'Add an optional note. Choose Submit for manager review and wait for the task to close. Keep the upload open until it finishes.',
 'After a change request, read the feedback, edit the original creative and submit a new version on the same task. History keeps earlier files.'
 ],a.scope,true)
 if(reviewer(a)&&write)add('review','Review files and record client approval',0,0,'Creative delivery',[
 'Open the bell or the review queue. Verify the sender, client, version, brief and deadline.',
 'Download the file. Enter feedback and choose Request changes to return it, or Approve for client to move it forward.',
 'Reopen the task and copy the client request. Send it through your client channel with the file or an accessible link. Internal file links require workspace access.',
 'Only after confirmation, record the response in notes and choose Client approved · Done. For a rejected version, request changes.'
 ],a.scope,true)
 const tips:Record<string,string[]>={
 Design:['Confirm aspect ratio and copy against the brief.','Check brand colour, spelling and export dimensions. Submit the approved-size graphic in Final file & approval.'],
 'Video Editing':['Check source footage and music rights with production.','Review captions, audio and export settings. Submit the final cut or a Drive link.'],
 Production:['Check the calendar for shoot start time, location and project.','Confirm equipment and shot list. Add the footage folder to the work link and notify the editor in Universe.'],
 'Social Media':['Check the publishing date and client brief.','Verify the latest approval before posting. Save the published URL in the work link.'],
 'Performance Marketing':['Confirm campaign dates and the approved creative.','Add performance notes to the assigned task. Escalate budget or delivery issues to the manager.'],
 Management:['Check every open deadline by team and client.','Review blocked work, clarify ownership and record decisions on the task.'],
 Automation:['Confirm the trigger, expected result and owner.','Test with a sample record. Add the result and documentation link without credentials.'],
 Sales:['Review calls due and prepare the client brief.','Confirm the next contact date and flag handoffs to the assigned manager.'],
 HR:['Check pending interviews and deadlines.','Keep employee documents out of group chats. Use the private joining file.']
 }
 if(g.Tasks)for(const d of a.scope)if(tips[d]&&(d!=='Sales'||g.CRM)&&(d!=='HR'||g.Hiring))add('dept-'+d,d+' daily checklist',2,0,'Department guide',['Filter Workspace Overview to '+d+' and choose your name.',...tips[d].map(t=>g.Tasks!==2?t.replace('Submit the approved-size graphic in Final file & approval.','Ask the task editor to submit the final graphic.').replace('Submit the final cut or a Drive link.','Share feedback with the task editor.'):t),g.Tasks===2?'Save changes before closing, then check the next deadline.':'Ask the owner to update the record.'],[d])
 if(g['Follow-ups'])add('follow','Track follow-ups',2,3,'Operations',['Open Follow-ups and select a client. Use List or Board.',g['Follow-ups']===2?'Record the outcome and set Next follow-up. Save and check the calendar.':'Read the latest notes and next contact date.'])
 if(g.Clients){
 add('clients','Client records & onboarding',6,0,'Clients',['Find a client under Work tracker. Choose View work and check deadlines.','Open Business details to check the contract window and contact information.',...(a.boarding?['Use Onboarding to add a client. Fill the required contact, scope, duration and start date.','Attach the signed MOU and proof with valid dates before confirming. Open Client projects & tasks to start delivery.']:[])])
 add('growth','Weekly growth',2,11,'Clients',['Select the client and reporting week. Review channel activity and ad results.',...(reviewer(a)?['Enter each contracted channel, complete the ads summary and confirm before submitting.']:[])])
 }
 if(g.Documents||g['Sales documents'])add('docs','Documents & work links',2,6,'Resources',['Choose the document type and client. Search by title or number.',...(g.Documents===2?['Create a team or client document, assign a department, add a file URL or notes and save.']:[]),'Review the details before printing or copying.'])
 if(g.Templates||g['Sales documents']===2)add('templates','Templates and sales resources',2,7,'Resources',['Open Templates and select the required format.',...(g['Sales documents']===2?['Start a quotation, proforma, MOU or draft. Check client, dates, service quantity and rate.','Preview before saving. A draft stays separate from final billing.']:['Review reusable content and placeholders.'])])
 add('chat','Send messages and attachments',8,0,'Universe',[
 'Choose Agency Chat for all staff.'+(a.desk?.ops?' Work Toks is for operations members.':'')+' Private groups appear when you are added.',
 'Open the smile button for recent emojis, search, skin tones and stickers. Use Ur Let’s Go. ID in the sidebar to make a personal sticker pack. One face photo automatically creates ten poses. Preview them and save your ID.',
 'Open Chat wallpaper in the group header to pick from 17 team wallpapers, upload your own, or reset this chat. Changes apply only to you.',
 'Check the group name before sending. Use @ to mention a teammate, Enter to send and Shift + Enter for a new line.',
 'Attach a photo, spreadsheet or file up to 500 MB, or paste a link. For larger files, upload separately to Let’s Go Drive and check sharing permissions.',
 'Select a file to download. Type @ for names. Open the group heading to see members. Messages stay visible through their first anniversary unless deleted.',
 'Use the trash icon on your own message, then confirm Delete for everyone. The file and caption disappear together. The primary founder retains a private copy.'
 ],[],true)
 if(a.founder)add('groups','Create and edit private groups',8,0,'Universe',['Choose New group, name the group and optionally upload a logo.','Search by department or employee. Select at least one other member and create.','Use the gear to edit membership. New members can see earlier messages. Removed members lose access to shared files here.'])
 add('idea','Share an idea',2,15,'Team',['Write the opportunity, expected benefit and suggested next step.','Choose Share idea. Only you, managers and founders can see it.'])
 add('complaint','Report a problem privately',2,12,'Team',['Describe the problem, affected task and support you need. Do not enter passwords.','Submit complaint sends your name and department to the primary founder. For routine coordination use a team group in Universe.'])
 if(g.CRM){
 add('sales','Sales pipeline & calling',1,0,'Sales',['Open Sales overview. Choose the period and queue. Calls due shows outstanding contacts.',...(a.role==='Sales'?['Check in each morning before noon. Use the leave control when away.']:[]),'Choose a lead group. Board shows stage totals. List supports 20, 50 or 100 leads per page.',...(g.CRM===2?['Open a lead. Log Call made, Meeting held or Follow-up done, update the outcome, stage and next contact date, then save.','Mark a confirmed deal Won to trigger onboarding. Lost closes the opportunity.']:[])],['Sales'],true)
 add('targets','Track sales targets',1,2,'Sales',['Open Targets. Choose the queue, teammate and reporting period.','Compare logged calls, meetings, wins and revenue with the plan.'+(a.head?' Save updated targets for the selection.':'')],['Sales'])
 if(a.head&&g.CRM===2)add('import','Import leads and route work',1,0,'Sales',['Create or choose a group. Select Import Excel, queue and group.','Choose a CSV or XLSX file with a name and phone or email. Check the preview before importing.','Review totals and duplicates. Use Team to check attendance and lead allocation.'],['Sales'])
 }
 if(a.self)add('joining','Submit your joining file',7,2,'HR',['Open My joining file and verify your name and department. Fill contact, role, appointment and emergency details.','Add a photo and one ID up to 10 MB each. Use masked Aadhaar if applicable. Submit the form privately.','After issue, open both letters, print or save PDFs and return the signed copies.'],[],true)
 if(a.admin)add('people','People and employee access',7,0,'HR',['Use Add employee with the invited email. Choose the role and home department.','Use Access & department to review module permissions and department scope. Changes lock existing sessions.',...(a.founder?['Open Employee file. Confirm the joining data, salary and term before issuing documents. Check returned signatures.']:[])],['HR'])
 if(g.Hiring)add('hiring','Hiring groups and interviews',7,4,'HR',['Choose a date, hiring group and stage. Switch between List and Board.',...(g.Hiring===2?['Choose All hiring groups to edit the default stages or add groups. Select a specific group to save its own funnel. Candidates stay visible in retired stages until reassigned.','Select a group before importing up to 500 CSV or XLSX rows. Check Name, Phone, Email, Group and Notes.','Open a candidate to update the interview stage and follow-up date.']:[])],['HR'])
 if(a.founder){
 add('preview','Review employee performance',7,3,'HR',['Choose period, department, role, team or employee.','Check permissions, completion counts and My workspace in the same selection. This view is read only.'])
 add('finance','Invoices, payments and expenses',3,0,'Finance',['Choose the billing period. Review unpaid, overdue and partially paid invoices separately.','Open a draft or create a final invoice. Verify the customer, tax details, dates and service amounts.','Record each payment once with date, mode and reference. Check the outstanding balance. Use Expense for costs.'])
 add('access','Control employee accounts',5,0,'System',['Search active and past employees. Open Edit access to set the unique OS number, team and agency login email.','Review role defaults and individual permissions. Limit access to assigned work or selected departments as needed.','Use a new password of 12 or more characters to reset login. Suspend leavers to preserve records. Site invitations are separate.'])
 }
 if(g.Reports)add('reports','Export KPI reports',4,0,'Reporting',['Choose a period and filter by employee, department, team or client.','Read completion, on-time and overdue figures against deadlines. Use Download PDF for the selection.',...(a.primary?['Open Scheduled PDFs for monthly, half-year and annual reports.']:[])])
 if(a.primary)add('archive','Check private backups',5,0,'System',['Open Backups & Google Drive. Check the weekly backup and last snapshot and download a private archive if needed.','Use Run archive & sync for a retry. Connect Drive from the founder backup panel. Check the last successful sync and keep backups private.'])
 add('settings','Appearance and sign-in',5,0,'System',['Choose Auto, Dark or Light and a colour palette. Use the language control for available navigation translations.',...(g.CRM===2?['Open sales settings to review stages, outcomes and next contact colours. Submit changes for approval.']:[]),'Sign out when leaving a shared device. For login trouble, contact your workspace administrator.'])
 add('support','Troubleshoot missing work',9,0,'Help',['Reset search, client, date and employee filters. Check the correct department and deadline.','If a record changed, reopen it before saving. For an upload error check the size and network, then submit again.','For access issues send your manager the screen name and error in Universe. Use Complaint box for private concerns.'])
 return list
}
