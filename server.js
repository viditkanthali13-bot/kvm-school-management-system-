require('dotenv').config();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const express=require('express'),cors=require('cors'),bodyParser=require('body-parser'),path=require('path'),fs=require('fs'),http=require('http');
const app=express(),server=http.createServer(app),PORT=3000;
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy_key');
app.use(cors());app.use(bodyParser.json());app.use(express.static(path.join(__dirname,'public')));
const DATA_DIR=path.join(__dirname,'data');if(!fs.existsSync(DATA_DIR))fs.mkdirSync(DATA_DIR);
function readDB(n){const f=path.join(DATA_DIR,n+'.json');if(!fs.existsSync(f))return null;try{return JSON.parse(fs.readFileSync(f,'utf8'));}catch(e){return null;}}
function writeDB(n,d){fs.writeFileSync(path.join(DATA_DIR,n+'.json'),JSON.stringify(d,null,2));}
function initDB(n,d){if(!readDB(n))writeDB(n,d);}
const today=new Date().toISOString().split('T')[0];
initDB('users',[{id:'P001',username:'principal',password:'kvm@12345',role:'principal',name:'Mr. K.K. Shrivastava'},{id:'T001',username:'KV001',password:'kvm@12345',role:'teacher',name:'Dr. Sunita Sharma'},{id:'T002',username:'KV002',password:'kvm@12345',role:'teacher',name:'Mr. Rajesh Gupta'},{id:'T003',username:'KV003',password:'kvm@12345',role:'teacher',name:'Mrs. Priya Verma'},{id:'T004',username:'KV004',password:'kvm@12345',role:'teacher',name:'Mr. Anil Patel'},{id:'T005',username:'KV005',password:'kvm@12345',role:'teacher',name:'Mrs. Kavita Rao'},{id:'T006',username:'KV006',password:'kvm@12345',role:'teacher',name:'Mr. Suresh Chandra'},{id:'T007',username:'KV007',password:'kvm@12345',role:'teacher',name:'Mrs. Meera Singh'},{id:'T008',username:'KV008',password:'kvm@12345',role:'teacher',name:'Mr. Devendra Jain'},{id:'T009',username:'KV009',password:'kvm@12345',role:'teacher',name:'Mrs. Anjali Sharma'},{id:'T010',username:'KV010',password:'kvm@12345',role:'teacher',name:'Mr. Rakesh Malviya'},{id:'S001',username:'S001',password:'kvm@12345',role:'student',name:'Aarav Sharma',class:'10',section:'A'},{id:'S002',username:'S002',password:'kvm@12345',role:'student',name:'Priya Patel',class:'10',section:'A'},{id:'S003',username:'S003',password:'kvm@12345',role:'student',name:'Rohan Verma',class:'10',section:'A'},{id:'S004',username:'S004',password:'kvm@12345',role:'student',name:'Ananya Singh',class:'10',section:'A'},{id:'S005',username:'S005',password:'kvm@12345',role:'student',name:'Arjun Gupta',class:'10',section:'A'},{id:'S006',username:'S006',password:'kvm@12345',role:'student',name:'Kavya Joshi',class:'9',section:'B'},{id:'S007',username:'S007',password:'kvm@12345',role:'student',name:'Vivek Kumar',class:'9',section:'B'},{id:'S008',username:'S008',password:'kvm@12345',role:'student',name:'Sneha Yadav',class:'9',section:'B'},{id:'S009',username:'S009',password:'kvm@12345',role:'student',name:'Karan Tiwari',class:'8',section:'A'},{id:'S010',username:'S010',password:'kvm@12345',role:'student',name:'Riya Mishra',class:'8',section:'A'}]);
initDB('students',[{id:'S001',name:'Aarav Sharma',rollNo:'01',class:'10',section:'A',gender:'Male',parent:'Rajesh Sharma',contact:'9876543210',dob:'2009-05-12'},{id:'S002',name:'Priya Patel',rollNo:'02',class:'10',section:'A',gender:'Female',parent:'Mahesh Patel',contact:'9876543211',dob:'2009-08-22'},{id:'S003',name:'Rohan Verma',rollNo:'03',class:'10',section:'A',gender:'Male',parent:'Suresh Verma',contact:'9876543212',dob:'2009-03-15'},{id:'S004',name:'Ananya Singh',rollNo:'04',class:'10',section:'A',gender:'Female',parent:'Vikram Singh',contact:'9876543213',dob:'2009-11-30'},{id:'S005',name:'Arjun Gupta',rollNo:'05',class:'10',section:'A',gender:'Male',parent:'Dinesh Gupta',contact:'9876543214',dob:'2009-07-05'},{id:'S006',name:'Kavya Joshi',rollNo:'01',class:'9',section:'B',gender:'Female',parent:'Ramesh Joshi',contact:'9876543215',dob:'2010-02-18'},{id:'S007',name:'Vivek Kumar',rollNo:'02',class:'9',section:'B',gender:'Male',parent:'Anil Kumar',contact:'9876543216',dob:'2010-04-25'},{id:'S008',name:'Sneha Yadav',rollNo:'03',class:'9',section:'B',gender:'Female',parent:'Mohan Yadav',contact:'9876543217',dob:'2010-09-10'},{id:'S009',name:'Karan Tiwari',rollNo:'04',class:'8',section:'A',gender:'Male',parent:'Sanjay Tiwari',contact:'9876543218',dob:'2011-01-14'},{id:'S010',name:'Riya Mishra',rollNo:'05',class:'8',section:'A',gender:'Female',parent:'Rakesh Mishra',contact:'9876543219',dob:'2011-06-28'}]);
initDB('teachers',[{id:'T001',empCode:'KV001',name:'Dr. Sunita Sharma',subject:'Mathematics',qualification:'M.Sc, B.Ed, Ph.D',exp:'15 years',contact:'9876501001',classIncharge:'10-A',color:'#1A237E'},{id:'T002',empCode:'KV002',name:'Mr. Rajesh Gupta',subject:'Science',qualification:'M.Sc, B.Ed',exp:'12 years',contact:'9876501002',classIncharge:'9-B',color:'#2E7D32'},{id:'T003',empCode:'KV003',name:'Mrs. Priya Verma',subject:'English',qualification:'M.A, B.Ed',exp:'10 years',contact:'9876501003',classIncharge:'8-A',color:'#FF6F00'},{id:'T004',empCode:'KV004',name:'Mr. Anil Patel',subject:'Hindi',qualification:'M.A, B.Ed',exp:'18 years',contact:'9876501004',classIncharge:'6-B',color:'#0277BD'},{id:'T005',empCode:'KV005',name:'Mrs. Kavita Rao',subject:'Social Science',qualification:'M.A, B.Ed',exp:'8 years',contact:'9876501005',classIncharge:'12-A',color:'#6A1B9A'},{id:'T006',empCode:'KV006',name:'Mr. Suresh Chandra',subject:'Physics',qualification:'M.Sc, B.Ed',exp:'14 years',contact:'9876501006',classIncharge:'11-A',color:'#00838F'},{id:'T007',empCode:'KV007',name:'Mrs. Meera Singh',subject:'Chemistry',qualification:'M.Sc, B.Ed',exp:'11 years',contact:'9876501007',classIncharge:'11-B',color:'#4E342E'},{id:'T008',empCode:'KV008',name:'Mr. Devendra Jain',subject:'Biology',qualification:'M.Sc, B.Ed',exp:'9 years',contact:'9876501008',classIncharge:'10-B',color:'#558B2F'},{id:'T009',empCode:'KV009',name:'Mrs. Anjali Sharma',subject:'Computer Science',qualification:'MCA, B.Ed',exp:'7 years',contact:'9876501009',classIncharge:'12-B',color:'#4527A0'},{id:'T010',empCode:'KV010',name:'Mr. Rakesh Malviya',subject:'Physical Education',qualification:'M.P.Ed',exp:'16 years',contact:'9876501010',classIncharge:'',color:'#BF360C'}]);
initDB('attendance',{});
initDB('assignments',[{id:'A001',title:'Quadratic Equations Practice',subject:'Mathematics',class:'10',section:'A',dueDate:today,description:'Solve Ch-4 Ex 4.1 to 4.4',maxMarks:20,postedBy:'T001',marks:{}}]);
initDB('notices',[{id:'N001',title:'Annual Sports Day Registration Open',category:'general',target:'all',date:today,content:'All students must register by 15th.',pinned:false,postedBy:'principal'},{id:'N002',title:'Half-Yearly Examination Schedule',category:'exam',target:'all',date:today,content:'Half-yearly exams begin next Monday.',pinned:true,postedBy:'principal'}]);
initDB('examMarks',[{id:'E001',exam:'Half Yearly',class:'10',section:'A',subject:'Mathematics',maxMarks:80,marks:{S001:72,S002:68,S003:55,S004:78,S005:61},postedBy:'T001'},{id:'E002',exam:'Half Yearly',class:'10',section:'A',subject:'Science',maxMarks:80,marks:{S001:65,S002:70,S003:58,S004:75,S005:64},postedBy:'T002'},{id:'E003',exam:'Half Yearly',class:'10',section:'A',subject:'English',maxMarks:80,marks:{S001:70,S002:74,S003:62,S004:80,S005:69},postedBy:'T003'}]);
initDB('leaves',[]);
initDB('events',[{id:'EV001',title:'Annual Sports Day',date:today,type:'sports',color:'#2E7D32'}]);
initDB('groups',[]);
initDB('homework',[]);
initDB('chatmessages',[]);
initDB('achievements',[{id:'AC001',title:'CBSE National Level Science Exhibition',student:'Aarav Sharma',class:'10',category:'academic',date:today,description:'Gold Medal winner'}]);
initDB('gallery',[]);
app.post('/api/login',(req,res)=>{const{username,password,role}=req.body;const user=(readDB('users')||[]).find(u=>u.username===username&&u.password===password&&u.role===role);if(!user)return res.status(401).json({error:'Invalid credentials'});const{password:_,...safe}=user;res.json({success:true,user:safe});});
app.get('/api/students',(req,res)=>{let s=readDB('students')||[];const{class:cls,section,gender,q}=req.query;if(cls)s=s.filter(x=>x.class===cls);if(section)s=s.filter(x=>x.section===section);if(gender)s=s.filter(x=>x.gender===gender);if(q)s=s.filter(x=>x.name.toLowerCase().includes(q.toLowerCase())||x.rollNo.includes(q));res.json(s);});
app.post('/api/students',(req,res)=>{const s=readDB('students')||[];const n={id:'S'+Date.now(),...req.body};s.push(n);writeDB('students',s);res.json({success:true,student:n});});
app.delete('/api/students/:id',(req,res)=>{writeDB('students',(readDB('students')||[]).filter(s=>s.id!==req.params.id));res.json({success:true});});
app.get('/api/teachers',(req,res)=>res.json(readDB('teachers')||[]));
app.post('/api/teachers',(req,res)=>{const t=readDB('teachers')||[];const n={id:'T'+Date.now(),...req.body};t.push(n);writeDB('teachers',t);res.json({success:true,teacher:n});});
app.delete('/api/teachers/:id',(req,res)=>{writeDB('teachers',(readDB('teachers')||[]).filter(t=>t.id!==req.params.id));res.json({success:true});});
app.get('/api/attendance',(req,res)=>{const att=readDB('attendance')||{};if(req.query.date)return res.json(att[req.query.date]||{});res.json(att);});
app.post('/api/attendance',(req,res)=>{const att=readDB('attendance')||{};const{date,records,half}=req.body;if(half){att[date]=att[date]||{};Object.entries(records).forEach(([sid,status])=>{att[date][sid]=att[date][sid]||{};att[date][sid][half]=status;});}else{att[date]={...(att[date]||{}),...records};}writeDB('attendance',att);res.json({success:true});});
app.get('/api/attendance/:class/:section',(req,res)=>{const att=readDB('attendance')||{};const students=(readDB('students')||[]).filter(s=>s.class===req.params.class&&s.section===req.params.section);const classAtt={};Object.entries(att).forEach(([date,dayData])=>{classAtt[date]={};students.forEach(s=>{if(dayData[s.id])classAtt[date][s.id]=dayData[s.id];});});res.json(classAtt);});
app.get('/api/assignments',(req,res)=>{let a=readDB('assignments')||[];if(req.query.class)a=a.filter(x=>x.class===req.query.class);if(req.query.section)a=a.filter(x=>x.section===req.query.section);res.json(a);});
app.post('/api/assignments',(req,res)=>{const a=readDB('assignments')||[];const n={id:'A'+Date.now(),marks:{},...req.body};a.push(n);writeDB('assignments',a);res.json({success:true,assignment:n});});
app.put('/api/assignments/:id/marks',(req,res)=>{const a=readDB('assignments')||[];const idx=a.findIndex(x=>x.id===req.params.id);if(idx===-1)return res.status(404).json({error:'Not found'});a[idx].marks={...a[idx].marks,...req.body.marks};writeDB('assignments',a);res.json({success:true});});
app.delete('/api/assignments/:id',(req,res)=>{writeDB('assignments',(readDB('assignments')||[]).filter(a=>a.id!==req.params.id));res.json({success:true});});
app.get('/api/exammarks',(req,res)=>{let e=readDB('examMarks')||[];if(req.query.class)e=e.filter(x=>x.class===req.query.class);if(req.query.section)e=e.filter(x=>x.section===req.query.section);res.json(e);});
app.post('/api/exammarks',(req,res)=>{const e=readDB('examMarks')||[];const n={id:'E'+Date.now(),marks:{},...req.body};e.push(n);writeDB('examMarks',e);res.json({success:true,exam:n});});
app.put('/api/exammarks/:id/marks',(req,res)=>{const e=readDB('examMarks')||[];const idx=e.findIndex(x=>x.id===req.params.id);if(idx===-1)return res.status(404).json({error:'Not found'});e[idx].marks={...e[idx].marks,...req.body.marks};writeDB('examMarks',e);res.json({success:true});});
app.get('/api/notices',(req,res)=>{let n=readDB('notices')||[];if(req.query.category&&req.query.category!=='all')n=n.filter(x=>x.category===req.query.category);n.sort((a,b)=>(b.pinned?1:0)-(a.pinned?1:0)||b.date.localeCompare(a.date));res.json(n);});
app.post('/api/notices',(req,res)=>{const n=readDB('notices')||[];const x={id:'N'+Date.now(),date:today,...req.body};n.unshift(x);writeDB('notices',n);res.json({success:true,notice:x});});
app.delete('/api/notices/:id',(req,res)=>{writeDB('notices',(readDB('notices')||[]).filter(n=>n.id!==req.params.id));res.json({success:true});});
app.get('/api/leaves',(req,res)=>{let l=readDB('leaves')||[];if(req.query.type)l=l.filter(x=>x.type===req.query.type);if(req.query.status)l=l.filter(x=>x.status===req.query.status);if(req.query.applicant)l=l.filter(x=>x.applicant===req.query.applicant);res.json(l);});
app.post('/api/leaves',(req,res)=>{const l=readDB('leaves')||[];const n={id:'L'+Date.now(),status:'pending',teacherApproval:'pending',principalApproval:'pending',appliedOn:today,...req.body};l.push(n);writeDB('leaves',l);res.json({success:true,leave:n});});
app.put('/api/leaves/:id/action',(req,res)=>{const l=readDB('leaves')||[];const idx=l.findIndex(x=>x.id===req.params.id);if(idx===-1)return res.status(404).json({error:'Not found'});const{actor,action}=req.body;if(actor==='teacher'){l[idx].teacherApproval=action;if(action==='rejected')l[idx].status='rejected';}if(actor==='principal'){l[idx].principalApproval=action;l[idx].status=action;}if(l[idx].teacherApproval==='approved'&&l[idx].principalApproval==='approved')l[idx].status='approved';writeDB('leaves',l);res.json({success:true,leave:l[idx]});});
app.get('/api/events',(req,res)=>res.json(readDB('events')||[]));
app.post('/api/events',(req,res)=>{const e=readDB('events')||[];const n={id:'EV'+Date.now(),...req.body};e.push(n);writeDB('events',e);res.json({success:true,event:n});});
app.delete('/api/events/:id',(req,res)=>{writeDB('events',(readDB('events')||[]).filter(e=>e.id!==req.params.id));res.json({success:true});});
app.get('/api/groups',(req,res)=>{let g=readDB('groups')||[];if(req.query.class)g=g.filter(x=>x.class===req.query.class);res.json(g);});
app.post('/api/groups',(req,res)=>{const g=readDB('groups')||[];const n={id:'G'+Date.now(),createdBy:req.body.createdBy,createdAt:today,members:[],...req.body};g.push(n);writeDB('groups',g);res.json({success:true,group:n});});
app.put('/api/groups/:id',(req,res)=>{const g=readDB('groups')||[];const idx=g.findIndex(x=>x.id===req.params.id);if(idx===-1)return res.status(404).json({error:'Not found'});g[idx]={...g[idx],...req.body};writeDB('groups',g);res.json({success:true,group:g[idx]});});
app.delete('/api/groups/:id',(req,res)=>{writeDB('groups',(readDB('groups')||[]).filter(e=>e.id!==req.params.id));res.json({success:true});});
app.get('/api/homework',(req,res)=>{let h=readDB('homework')||[];if(req.query.class)h=h.filter(x=>x.class===req.query.class);res.json(h);});
app.post('/api/homework',(req,res)=>{const h=readDB('homework')||[];const n={id:'HW'+Date.now(),createdAt:today,submissions:{},aiResponses:[],...req.body};h.push(n);writeDB('homework',h);res.json({success:true,homework:n});});
app.put('/api/homework/:id',(req,res)=>{const h=readDB('homework')||[];const idx=h.findIndex(x=>x.id===req.params.id);if(idx===-1)return res.status(404).json({error:'Not found'});h[idx]={...h[idx],...req.body};writeDB('homework',h);res.json({success:true,homework:h[idx]});});
app.delete('/api/homework/:id',(req,res)=>{writeDB('homework',(readDB('homework')||[]).filter(e=>e.id!==req.params.id));res.json({success:true});});
app.get('/api/achievements',(req,res)=>res.json(readDB('achievements')||[]));
app.post('/api/achievements',(req,res)=>{const a=readDB('achievements')||[];const n={id:'AC'+Date.now(),...req.body};a.push(n);writeDB('achievements',a);res.json({success:true,achievement:n});});
app.delete('/api/achievements/:id',(req,res)=>{writeDB('achievements',(readDB('achievements')||[]).filter(e=>e.id!==req.params.id));res.json({success:true});});
app.get('/api/gallery',(req,res)=>res.json(readDB('gallery')||[]));
app.post('/api/gallery',(req,res)=>{const g=readDB('gallery')||[];const n={id:'GAL'+Date.now(),...req.body};g.push(n);writeDB('gallery',g);res.json({success:true,item:n});});
app.post('/api/ai-chat', async (req, res) => {
  try {
    const { hwId, query } = req.body;
    
    // General AI chat (no homework context needed)
    if (!hwId) {
      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY_HERE') {
        return res.status(400).json({ error: "AI Error: Server is missing GEMINI_API_KEY. Please set it in .env file." });
      }
      const model = genAI.getGenerativeModel({ model: "gemini-pro" });
      const prompt = `You are a helpful and friendly KV Mandsaur school assistant. You help teachers, students and principal.
You can answer in Hindi or English. Be concise and friendly. Use emojis when helpful.
School: Kendriya Vidyalaya Mandsaur, Mandsaur, Madhya Pradesh (CBSE Affiliated)
Motto: "तत् त्वं पूषन अपवृणु" (That Thou Art)
Answer this question: ${query}`;
      const result = await model.generateContent(prompt);
      let text = result.response.text();
      text = text.replace(/(?:\r\n|\r|\n)/g, '<br>');
      return res.json({ success: true, text });
    }
    
    // Homework-specific AI chat (existing code)
    const h = readDB('homework') || [];
    const hw = h.find(x => x.id === hwId);
    if (!hw) return res.status(404).json({ error: 'Homework not found' });
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'YOUR_GEMINI_API_KEY_HERE') {
      return res.status(400).json({ error: "AI Tutor Error: Server is missing a valid GEMINI_API_KEY. Please set it in the .env file and restart the server." });
    }
    
    const model = genAI.getGenerativeModel({ model: "gemini-pro" });
    const prompt = `You are a helpful and extremely smart KV school tutor. 
    The student is doing homework on ${hw.subject} titled "${hw.title}".
    The homework questions are: ${hw.description}.
    The student is asking: "${query}"
    Provide a helpful, educational response. Do not just blindly give the direct answer; instead, guide the student towards it and explain the concepts intuitively but keep it extremely clear and concise. Use plain text or very light markdown (use HTML <br> for newlines if necessary, and use * or ** to emphasize).`;
    
    const result = await model.generateContent(prompt);
    let text = result.response.text();
    text = text.replace(/(?:\r\n|\r|\n)/g, '<br>');
    if(!hw.aiResponses) hw.aiResponses = [];
    hw.aiResponses.push({ query, text, askedAt: new Date().toISOString() });
    const idx = h.findIndex(x => x.id === hwId);
    h[idx] = hw;
    writeDB('homework', h);
    res.json({ success: true, text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to generate AI response: ' + error.message });
  }
});
app.get('/api/dashboard',(req,res)=>{const att=readDB('attendance')||{};const ta=att[today]||{};const p=Object.values(ta).filter(v=>v==='present').length,t=Object.keys(ta).length;res.json({totalStudents:(readDB('students')||[]).length,totalTeachers:(readDB('teachers')||[]).length,totalNotices:(readDB('notices')||[]).length,pendingLeaves:(readDB('leaves')||[]).filter(l=>l.status==='pending').length,attendanceToday:t?Math.round(p/t*100):0});});
try{require('./excel-export')(app,readDB);}catch(e){console.log('Excel:',e.message);}
try{require('./chat-server')(app,server,readDB);}catch(e){console.log('Chat (npm install ws needed):',e.message);}
app.get('*',(req,res)=>res.sendFile(path.join(__dirname,'public','index.html')));
server.listen(PORT,()=>{console.log('\n✅ KV Mandsaur Portal Running!\n🌐 http://localhost:'+PORT+'\n📊 Excel Export Ready!\n💬 Chat Ready!\n');});
