/* مِداد PRO - طبقة التطوير الإضافية. تحفظ البيانات في قاعدة مِداد الحالية ولا تستبدلها. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const FIRST_INSTALL = !localStorage.getItem('smart_tutor_pro_v4') || (db.settings.adminPinHash === hashPin('1234') && db.settings.assistantPinHash === hashPin('0000'));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2,7);
  const money = (n) => `${Number(n || 0).toLocaleString('ar-EG')} ج.م`;
  const localDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
  const monthKey = () => localDate().slice(0,7);
  const safeArr = (key) => { db[key] = Array.isArray(db[key]) ? db[key] : []; return db[key]; };
  const addAudit = (action) => {
    db.auditLog = Array.isArray(db.auditLog) ? db.auditLog : [];
    db.auditLog.unshift({id:uid('LOG'),date:localDate(),time:new Date().toLocaleTimeString('ar-EG'),by:currentRole==='admin'?'المدرس':'المساعد',action});
    if (db.auditLog.length > 1500) db.auditLog.length = 1500;
  };
  const persist = (msg) => { try { saveDB(); if (msg && typeof toast === 'function') toast(msg); } catch (e) { console.error(e); if (typeof toast === 'function') toast('تعذر حفظ البيانات؛ صدّر نسخة احتياطية'); } };
  const adminOnly = () => { if (currentRole !== 'admin') { toast('الصلاحية غير متاحة لهذا الحساب'); return false; } return true; };

  function ensureSchema() {
    ['teachers','schedule','homework','branches','rooms','guardians','syncQueue','reversals'].forEach(k => safeArr(k));
    db.settings = db.settings || {};
    db.settings.storageMode = db.settings.storageMode || 'local-first';
    db.settings.cloudSyncEnabled = false; // لا يتم الادعاء بوجود خادم قبل ربط Backend حقيقي.
    db.settings.proVersion = '1.0.0';
    db.students.forEach(s => { if (!s.guardianName) s.guardianName=''; if (!s.guardianPhone) s.guardianPhone=''; });
  }

  const modules = [
    ['dashboard','الرئيسية','⌂'],['students','الطلاب وأولياء الأمور','♙'],['guardians','بيانات أولياء الأمور','☎'],['teachers','المدرسون والموظفون','♟'],
    ['groups','المجموعات والمراحل','▦'],['schedule','الجدول والحصص','◷'],['attendance','الحضور والانصراف','✓'],
    ['finance','التحصيل والحسابات','ج'],['treasury','الخزينة والتقارير المالية','▤'],['exams','الامتحانات والدرجات','✎'],
    ['homework','الواجبات والمذكرات','▧'],['branches','الفروع والقاعات','⌖'],['settings','الإعدادات والتخصيص','⚙']
  ];

  function addStyles() {
    const style = document.createElement('style');
    style.textContent = `
      #medad-pro-shell{display:grid;grid-template-columns:238px minmax(0,1fr);gap:14px;align-items:start;margin:12px 0 24px;direction:rtl}
      #medad-pro-side{position:sticky;top:12px;background:var(--surface);border:1px solid var(--border);border-radius:18px;padding:12px;max-height:calc(100vh - 24px);overflow:auto}
      #medad-pro-side .mp-brand{font-weight:900;color:var(--accent);font-size:1.12rem;padding:8px 10px 14px;border-bottom:1px solid var(--border);margin-bottom:8px}
      #medad-pro-side button{width:100%;display:flex;align-items:center;gap:10px;text-align:right;background:transparent;color:var(--text);border:0;border-radius:11px;padding:10px 12px;margin:3px 0;font:inherit;cursor:pointer}
      #medad-pro-side button.active,#medad-pro-side button:hover{background:var(--surface2);color:var(--accent)}
      #medad-pro-side .mp-ico{width:25px;text-align:center;font-weight:900}
      #medad-pro-content{min-width:0}
      .mp-panel{display:none}.mp-panel.active{display:block}
      .mp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px}
      .mp-card{background:var(--surface);border:1px solid var(--border);border-radius:16px;padding:14px;margin-bottom:12px;min-width:0}
      .mp-card h3{margin:0 0 12px;color:var(--accent);font-size:1rem}
      .mp-stat{font-size:1.4rem;font-weight:900;margin-top:6px}
      .mp-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:9px}
      .mp-form label{display:block;color:var(--muted);font-size:.8rem;margin-bottom:5px}
      .mp-form input,.mp-form select,.mp-form textarea{width:100%;min-width:0;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:10px;padding:10px;font:inherit}
      .mp-action{background:var(--accent);color:#17130a;border:0;border-radius:10px;padding:10px 14px;font-weight:800;cursor:pointer;margin-top:10px}
      .mp-table-wrap{overflow:auto}.mp-table{width:100%;border-collapse:collapse;font-size:.84rem}.mp-table th,.mp-table td{padding:9px 7px;border-bottom:1px solid var(--border);text-align:right;white-space:nowrap}.mp-table th{color:var(--accent)}
      .mp-muted{color:var(--muted);font-size:.82rem}.mp-pill{display:inline-block;border:1px solid var(--border);border-radius:20px;padding:3px 8px;font-size:.75rem}
      @media(max-width:760px){#medad-pro-shell{display:block}#medad-pro-side{position:relative;top:auto;max-height:none;display:flex;overflow:auto;gap:4px;padding:8px;margin-bottom:10px}#medad-pro-side .mp-brand{display:none}#medad-pro-side button{width:auto;min-width:max-content;padding:9px 11px}#medad-pro-side button span:last-child{font-size:.78rem}}
    `;
    document.head.appendChild(style);
  }

  function panel(id, title, content) { return `<section class="mp-panel" id="mp-${id}"><div class="mp-card"><h2 style="margin:0;color:var(--accent)">${title}</h2><p class="mp-muted">إدارة مِداد PRO — البيانات محفوظة على هذا الجهاز.</p></div>${content}</section>`; }

  function buildUI() {
    if ($('medad-pro-shell')) return;
    const main = $('app-main'); if (!main) return;
    const shell = document.createElement('div'); shell.id='medad-pro-shell';
    const side = document.createElement('aside'); side.id='medad-pro-side';
    side.innerHTML = `<div class="mp-brand">مِداد <small style="display:block;color:var(--muted);font-size:.7rem">PRO • نظام الإدارة التعليمية</small></div>` + modules.map(([id,label,ico])=>`<button type="button" data-mp="${id}" onclick="MedadPRO.go('${id}')"><span class="mp-ico">${ico}</span><span>${label}</span></button>`).join('');
    const content = document.createElement('div'); content.id='medad-pro-content';
    content.innerHTML = [
      panel('dashboard','لوحة تحكم مِداد PRO',`<div class="mp-grid"><div class="mp-card"><span class="mp-muted">الطلاب النشطون</span><div class="mp-stat" id="mp-students">0</div></div><div class="mp-card"><span class="mp-muted">المدرسون</span><div class="mp-stat" id="mp-teachers">0</div></div><div class="mp-card"><span class="mp-muted">المجموعات</span><div class="mp-stat" id="mp-groups">0</div></div><div class="mp-card"><span class="mp-muted">تحصيل الشهر</span><div class="mp-stat" id="mp-income">0</div></div></div><div class="mp-card"><h3>مركز حالة النظام</h3><p id="mp-storage-state" class="mp-muted">التخزين المحلي مفعّل. المزامنة السحابية تحتاج إعداد خادم وربط حساب.</p><button class="mp-action" onclick="MedadPRO.exportBackup()">تنزيل نسخة احتياطية</button></div>`),
      panel('guardians','بيانات أولياء الأمور',`<div class="mp-card"><h3>ربط ولي الأمر بالطالب</h3><div class="mp-form"><div><label>الطالب</label><select id="mp-parent-student"></select></div><div><label>اسم ولي الأمر</label><input id="mp-parent-name" maxlength="100"></div><div><label>هاتف ولي الأمر</label><input id="mp-parent-phone" inputmode="tel" maxlength="20"></div></div><button class="mp-action" onclick="MedadPRO.saveGuardian()">حفظ بيانات ولي الأمر</button></div><div class="mp-card"><h3>دليل أولياء الأمور</h3><div id="mp-parent-list" class="mp-table-wrap"></div></div>`),
      panel('teachers','المدرسون والموظفون',`<div class="mp-card"><h3>إضافة مدرس / موظف</h3><div class="mp-form"><div><label>الاسم</label><input id="mp-t-name" maxlength="100"></div><div><label>التخصص / الوظيفة</label><input id="mp-t-role" maxlength="80"></div><div><label>رقم الهاتف</label><input id="mp-t-phone" inputmode="tel" maxlength="20"></div><div><label>نظام الأجر</label><select id="mp-t-paytype"><option value="fixed">راتب ثابت</option><option value="percentage">نسبة</option><option value="session">بالحصة</option></select></div><div><label>قيمة الأجر</label><input id="mp-t-pay" type="number" min="0"></div></div><button class="mp-action" onclick="MedadPRO.addTeacher()">حفظ الموظف</button></div><div class="mp-card"><h3>قائمة الفريق</h3><div id="mp-teacher-list" class="mp-table-wrap"></div></div>`),
      panel('schedule','الجدول والحصص',`<div class="mp-card"><h3>إضافة موعد حصة</h3><div class="mp-form"><div><label>المجموعة</label><select id="mp-sch-group"></select></div><div><label>اليوم</label><select id="mp-sch-day"><option value="6">السبت</option><option value="0">الأحد</option><option value="1">الإثنين</option><option value="2">الثلاثاء</option><option value="3">الأربعاء</option><option value="4">الخميس</option><option value="5">الجمعة</option></select></div><div><label>من الساعة</label><input id="mp-sch-from" type="time"></div><div><label>إلى الساعة</label><input id="mp-sch-to" type="time"></div><div><label>القاعة</label><input id="mp-sch-room" maxlength="50"></div><div><label>المدرس</label><select id="mp-sch-teacher"></select></div></div><button class="mp-action" onclick="MedadPRO.addSchedule()">إضافة للجدول</button></div><div class="mp-card"><h3>جدول الحصص الأسبوعي</h3><div id="mp-schedule-list" class="mp-table-wrap"></div></div>`),
      panel('treasury','الخزينة والتقارير المالية',`<div class="mp-grid"><div class="mp-card"><span class="mp-muted">إجمالي التحصيل</span><div class="mp-stat" id="mp-total-pay">0</div></div><div class="mp-card"><span class="mp-muted">إجمالي المصروفات</span><div class="mp-stat" id="mp-total-exp">0</div></div><div class="mp-card"><span class="mp-muted">صافي الحركة</span><div class="mp-stat" id="mp-net">0</div></div></div><div class="mp-card"><h3>ملخص حسب الشهر</h3><div id="mp-month-report"></div></div>`),
      panel('homework','الواجبات والمذكرات',`<div class="mp-card"><h3>إضافة واجب أو مذكرة</h3><div class="mp-form"><div><label>المجموعة</label><select id="mp-hw-group"></select></div><div><label>التاريخ</label><input id="mp-hw-date" type="date" value="${localDate()}"></div><div><label>العنوان</label><input id="mp-hw-title" maxlength="120"></div><div><label>التفاصيل</label><input id="mp-hw-detail" maxlength="500"></div></div><button class="mp-action" onclick="MedadPRO.addHomework()">حفظ الواجب</button></div><div class="mp-card"><h3>الواجبات المسجلة</h3><div id="mp-homework-list"></div></div>`),
      panel('branches','الفروع والقاعات',`<div class="mp-card"><h3>إضافة فرع أو قاعة</h3><div class="mp-form"><div><label>الاسم</label><input id="mp-branch-name" maxlength="100"></div><div><label>النوع</label><select id="mp-branch-type"><option value="branch">فرع</option><option value="room">قاعة</option></select></div><div><label>السعة</label><input id="mp-branch-capacity" type="number" min="0"></div><div><label>العنوان / ملاحظات</label><input id="mp-branch-note" maxlength="200"></div></div><button class="mp-action" onclick="MedadPRO.addBranch()">حفظ</button></div><div class="mp-card"><h3>الفروع والقاعات</h3><div id="mp-branch-list"></div></div>`),
      panel('settings','الإعدادات والتخصيص',`<div class="mp-card"><h3>إعدادات التشغيل</h3><p>مِداد يعمل محليًا على الجهاز، ويستخدم قاعدة بياناته الحالية مع حفظ إضافي في IndexedDB إذا كانت طبقة V6 مفعلة.</p><p class="mp-muted">المزامنة السحابية غير مفعلة تلقائيًا؛ يلزم تحديد خادم آمن وتسجيل دخول ومزامنة تعارضات قبل إرسال بيانات الطلاب.</p><button class="mp-action" onclick="MedadPRO.exportBackup()">تصدير نسخة JSON كاملة</button><label style="display:block;margin-top:12px">استيراد نسخة احتياطية <input type="file" accept=".json,application/json" onchange="MedadPRO.importBackup(event)"></label></div><div class="mp-card"><h3>حول مِداد</h3><p>مِداد PRO — إدارة المدرسين والدروس الخصوصية والسناتر.</p><p class="mp-muted">تم التطوير بواسطة براند ستور.</p></div>`)
    ].join('');
    shell.append(side,content); main.prepend(shell);
    side.querySelector('[data-mp="dashboard"]').classList.add('active');
  }

  function table(headers, rows) { return `<table class="mp-table"><thead><tr>${headers.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.length?rows.join(''):`<tr><td colspan="${headers.length}" class="mp-muted">لا توجد بيانات مسجلة</td></tr>`}</tbody></table>`; }

  function render() {
    if (!$('medad-pro-shell')) return;
    $('mp-students').textContent = db.students.filter(s=>!s.archived).length;
    $('mp-teachers').textContent = db.teachers.length;
    $('mp-groups').textContent = db.groups.length;
    const currentMonth = monthKey();
    const incomeMonth = db.payments.filter(p=>String(p.date||'').startsWith(currentMonth)).reduce((a,p)=>a+Number(p.amount||0),0);
    $('mp-income').textContent = money(incomeMonth);
    $('mp-total-pay').textContent = money(db.payments.reduce((a,p)=>a+Number(p.amount||0),0));
    $('mp-total-exp').textContent = money(db.expenses.reduce((a,p)=>a+Number(p.amount||0),0));
    $('mp-net').textContent = money(db.payments.reduce((a,p)=>a+Number(p.amount||0),0)-db.expenses.reduce((a,p)=>a+Number(p.amount||0),0));
    const groups = db.groups.map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('');
    if ($('mp-parent-student')) { const old=$('mp-parent-student').value; $('mp-parent-student').innerHTML=db.students.map(s=>`<option value="${esc(s.id)}">${esc(s.name)}</option>`).join(''); $('mp-parent-student').value=old; }
    ['mp-sch-group','mp-hw-group'].forEach(id=>{if($(id)){const old=$(id).value;$(id).innerHTML=groups;if(old)$(id).value=old;}});
    if ($('mp-sch-teacher')) { const old=$('mp-sch-teacher').value; $('mp-sch-teacher').innerHTML='<option value="">غير محدد</option>'+db.teachers.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join(''); $('mp-sch-teacher').value=old; }
    $('mp-parent-list').innerHTML=table(['الطالب','ولي الأمر','الهاتف','المجموعة'],db.students.filter(s=>s.guardianName||s.guardianPhone).map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.guardianName)}</td><td>${esc(s.guardianPhone)}</td><td>${esc((db.groups.find(g=>g.id===s.groupId)||{}).name||'')}</td></tr>`));
    $('mp-teacher-list').innerHTML=table(['الاسم','الوظيفة','الهاتف','الأجر'],db.teachers.map(t=>`<tr><td>${esc(t.name)}</td><td>${esc(t.role)}</td><td>${esc(t.phone)}</td><td>${money(t.pay)}</td></tr>`));
    const days=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
    $('mp-schedule-list').innerHTML=table(['اليوم','المجموعة','الوقت','القاعة','المدرس'],db.schedule.slice().sort((a,b)=>a.day-b.day||a.from.localeCompare(b.from)).map(x=>`<tr><td>${days[x.day]}</td><td>${esc((db.groups.find(g=>g.id===x.groupId)||{}).name||'')}</td><td>${esc(x.from)} - ${esc(x.to)}</td><td>${esc(x.room)}</td><td>${esc((db.teachers.find(t=>t.id===x.teacherId)||{}).name||'')}</td></tr>`));
    $('mp-homework-list').innerHTML=table(['التاريخ','المجموعة','العنوان','التفاصيل'],db.homework.map(x=>`<tr><td>${esc(x.date)}</td><td>${esc((db.groups.find(g=>g.id===x.groupId)||{}).name||'')}</td><td>${esc(x.title)}</td><td>${esc(x.detail)}</td></tr>`));
    $('mp-branch-list').innerHTML=table(['النوع','الاسم','السعة','ملاحظات'],db.branches.map(x=>`<tr><td>${x.type==='room'?'قاعة':'فرع'}</td><td>${esc(x.name)}</td><td>${esc(x.capacity)}</td><td>${esc(x.note)}</td></tr>`));
    const monthly = {};
    db.payments.forEach(p=>{const k=String(p.date||'غير محدد').slice(0,7);monthly[k]=(monthly[k]||0)+Number(p.amount||0);});
    $('mp-month-report').innerHTML=table(['الشهر','التحصيل'],Object.entries(monthly).sort((a,b)=>b[0].localeCompare(a[0])).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${money(v)}</td></tr>`));
  }

  const api = {
    go(id) {
      const allowed = modules.some(m=>m[0]===id); if(!allowed)return;
      const legacyTabs={students:'students',groups:'students',attendance:'attendance',finance:'finance',exams:'exams'};
      if(legacyTabs[id]) { switchTab(legacyTabs[id]); document.querySelectorAll('#medad-pro-side button').forEach(b=>b.classList.toggle('active',b.dataset.mp===id)); return; }
      document.querySelectorAll('.mp-panel').forEach(p=>p.classList.toggle('active',p.id===`mp-${id}`));
      document.querySelectorAll('#medad-pro-side button').forEach(b=>b.classList.toggle('active',b.dataset.mp===id));
      document.querySelectorAll('#app-main > section[id^="tab-"]').forEach(s=>s.classList.add('hidden'));
      if ($('bottom-nav')) $('bottom-nav').classList.add('hidden');
      $('medad-pro-content').scrollIntoView({behavior:'smooth',block:'start'}); render();
    },
    saveGuardian() {
      const st=db.students.find(s=>s.id===$('mp-parent-student').value); if(!st)return toast('اختر الطالب');
      st.guardianName=$('mp-parent-name').value.trim(); st.guardianPhone=$('mp-parent-phone').value.trim();
      addAudit(`تحديث بيانات ولي أمر الطالب ${st.name}`); persist('تم حفظ بيانات ولي الأمر'); render();
    },
    addTeacher() {
      if(!adminOnly())return;
      const name=$('mp-t-name').value.trim(); if(!name)return toast('اكتب اسم المدرس');
      db.teachers.push({id:uid('T'),name,role:$('mp-t-role').value.trim(),phone:$('mp-t-phone').value.trim(),payType:$('mp-t-paytype').value,pay:Number($('mp-t-pay').value||0),createdAt:localDate()});
      addAudit(`إضافة مدرس/موظف: ${name}`); persist('تم حفظ بيانات الموظف'); render(); ['mp-t-name','mp-t-role','mp-t-phone','mp-t-pay'].forEach(id=>$(id).value='');
    },
    addSchedule() {
      if(!adminOnly())return;
      const groupId=$('mp-sch-group').value, from=$('mp-sch-from').value, to=$('mp-sch-to').value;
      if(!groupId||!from||!to||to<=from)return toast('راجع المجموعة ووقت بداية ونهاية الحصة');
      const item={id:uid('SCH'),groupId,day:Number($('mp-sch-day').value),from,to,room:$('mp-sch-room').value.trim(),teacherId:$('mp-sch-teacher').value};
      const clash=db.schedule.some(x=>x.day===item.day && x.room===item.room && item.room && from<x.to && to>x.from);
      if(clash)return toast('يوجد تعارض في حجز القاعة في نفس الموعد');
      db.schedule.push(item); addAudit(`إضافة موعد للمجموعة ${groupName(groupId)}`); persist('تمت إضافة الموعد'); render();
    },
    addHomework() {
      const title=$('mp-hw-title').value.trim(); if(!title)return toast('اكتب عنوان الواجب');
      db.homework.unshift({id:uid('HW'),groupId:$('mp-hw-group').value,date:$('mp-hw-date').value||localDate(),title,detail:$('mp-hw-detail').value.trim(),createdAt:Date.now()});
      addAudit(`إضافة واجب: ${title}`); persist('تم حفظ الواجب'); render(); $('mp-hw-title').value='';$('mp-hw-detail').value='';
    },
    addBranch() {
      if(!adminOnly())return;
      const name=$('mp-branch-name').value.trim(); if(!name)return toast('اكتب اسم الفرع أو القاعة');
      db.branches.push({id:uid('BR'),name,type:$('mp-branch-type').value,capacity:Number($('mp-branch-capacity').value||0),note:$('mp-branch-note').value.trim()});
      addAudit(`إضافة ${$('mp-branch-type').value==='room'?'قاعة':'فرع'}: ${name}`); persist('تم الحفظ'); render(); $('mp-branch-name').value='';$('mp-branch-capacity').value='';$('mp-branch-note').value='';
    },
    exportBackup() {
      const payload={app:'medad-pro',version:'1.0.0',exportedAt:new Date().toISOString(),data:db};
      const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`medad-pro-backup-${localDate()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('تم تجهيز النسخة الاحتياطية');
    },
    importBackup(event) {
      if(!adminOnly())return;
      const file=event.target.files?.[0];if(!file)return;
      const reader=new FileReader();reader.onload=()=>{try{const parsed=JSON.parse(reader.result);const incoming=parsed.data||parsed;if(!incoming||!Array.isArray(incoming.students)||!Array.isArray(incoming.groups))throw Error('invalid');if(!confirm('سيتم استبدال البيانات الحالية بالنسخة المختارة. هل صدّرت نسخة من بياناتك الحالية؟'))return;Object.assign(db,incoming);ensureSchema();addAudit('استعادة نسخة احتياطية');persist('تمت الاستعادة');render();}catch(e){toast('ملف النسخة غير صالح أو غير متوافق');}};reader.readAsText(file);event.target.value='';
    }
  };
  window.MedadPRO=api;

  // تصحيح التاريخ: استخدام تاريخ الجهاز المحلي بدل UTC لتجنب انتقال اليوم مبكرًا في مصر.
  if (typeof todayISO==='function') { window.__medadOldTodayISO=todayISO; todayISO=localDate; }

  // منع تجديد الاشتراك الشهري مرتين في الشهر نفسه.
  if (typeof startNewMonth==='function') {
    const previousRenewal=startNewMonth;
    startNewMonth=function(){
      if(!adminOnly())return;
      const key=monthKey();
      if(db.settings.lastRenewalMonth===key)return toast('تم تسجيل تجديد اشتراك هذا الشهر بالفعل. لن يتم تكرار المديونية.');
      previousRenewal();
      db.settings.lastRenewalMonth=key;
      db.monthlyRenewals=Array.isArray(db.monthlyRenewals)?db.monthlyRenewals:[];
      db.monthlyRenewals.push({id:uid('REN'),month:key,at:new Date().toISOString()});
      addAudit(`تسجيل تجديد اشتراكات شهر ${key}`); persist('تم تسجيل التجديد لهذا الشهر');
    };
  }

  // عكس حصة الباقة مرة واحدة فقط عند إلغاء الحضور.
  if (typeof toggleAtt==='function') {
    toggleAtt=function(sid,date,gid){
      const idx=db.attendance.findIndex(a=>a.date===date&&a.studentId===sid&&a.status==='present');
      if(idx>=0){const rec=db.attendance[idx];const st=db.students.find(s=>s.id===sid);const gr=groupObj((rec&&rec.groupId)||gid||(st&&st.groupId));db.attendance.splice(idx,1);if(st&&gr&&gr.billingType==='session')st.remainingSessions=Number(st.remainingSessions||0)+1;addAudit(`إلغاء حضور ${st?st.name:sid} بتاريخ ${date}`);persist('تم إلغاء الحضور وإرجاع الحصة إن وجدت');}
      else {const st=db.students.find(s=>s.id===sid);if(st)markStudentPresentWithSessionCheck(st,date||localDate());}
    };
  }

  function showFirstRunSetup(){
    if(!FIRST_INSTALL || $('medad-first-setup')) return;
    const layer=document.createElement('div'); layer.id='medad-first-setup';
    layer.style.cssText='position:fixed;inset:0;z-index:12000;background:#070b14;display:grid;place-items:center;padding:18px;direction:rtl';
    layer.innerHTML=`<div style="width:min(440px,100%);background:#0f1626;border:1px solid #24324f;border-radius:22px;padding:22px;color:#f1f5f9"><div style="font-size:1.5rem;font-weight:900;color:#f5b942;margin-bottom:8px">مرحبًا بك في مِداد PRO</div><p style="color:#94a3b8;font-size:.9rem">هذه أول مرة تشغّل فيها البرنامج. أنشئ رموز دخول خاصة بك بدل الرموز الافتراضية.</p><label style="display:block;margin:12px 0 5px">رمز المدرس (4 إلى 8 أرقام)</label><input id="mp-first-admin" type="password" inputmode="numeric" maxlength="8" style="width:100%;padding:12px;border-radius:10px;background:#070b14;color:white;border:1px solid #24324f"><label style="display:block;margin:12px 0 5px">رمز المساعد (4 إلى 8 أرقام)</label><input id="mp-first-assistant" type="password" inputmode="numeric" maxlength="8" style="width:100%;padding:12px;border-radius:10px;background:#070b14;color:white;border:1px solid #24324f"><p id="mp-first-error" style="color:#ef4444;min-height:22px"></p><button id="mp-first-save" style="width:100%;padding:12px;border:0;border-radius:10px;background:#f5b942;color:#17130a;font-weight:900">حفظ رموز الدخول والبدء</button></div>`;
    document.body.appendChild(layer); $('login-screen')?.classList.add('hidden');
    $('mp-first-save').onclick=()=>{const a=$('mp-first-admin').value.trim(),b=$('mp-first-assistant').value.trim();if(!/^\d{4,8}$/.test(a)||!/^\d{4,8}$/.test(b)||a===b){$('mp-first-error').textContent='استخدم رمزين مختلفين، كل منهما من 4 إلى 8 أرقام.';return;}db.settings.adminPinHash=hashPin(a);db.settings.assistantPinHash=hashPin(b);db.settings.firstSetupAt=new Date().toISOString();addAudit('إكمال إعداد أول تشغيل وتغيير رموز الدخول');saveDB();layer.remove();$('login-screen')?.classList.remove('hidden');toast('تم إعداد رموز الدخول. سجّل الدخول برمز المدرس.');};
  }

  function boot(){
    if(!window.db && typeof db==='undefined')return;
    ensureSchema(); addStyles(); buildUI(); render(); showFirstRunSetup();
    // بعد تسجيل الدخول أظهر واجهة النظام الإضافية دون كسر شاشة الدخول.
    const oldLogin=handleLogin;
    handleLogin=function(){oldLogin();if(currentRole){ensureSchema();buildUI();render();}};
    const oldRefresh=refreshAll;
    refreshAll=function(){oldRefresh();render();};
    const oldSwitchTab=switchTab;
    switchTab=function(id){
      if ($('bottom-nav')) $('bottom-nav').classList.remove('hidden');
      document.querySelectorAll('.mp-panel').forEach(p=>p.classList.remove('active'));
      document.querySelectorAll('#medad-pro-side button').forEach(b=>b.classList.remove('active'));
      document.querySelectorAll('#app-main > section[id^=\"tab-\"]').forEach(p=>p.classList.remove('hidden'));
      oldSwitchTab(id);
    };
    // تحديث اللوحة الافتراضية بعد نجاح تسجيل الدخول.
    if(currentRole){buildUI();render();}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
