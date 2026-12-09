// الحسابات المشتركة والملفات الشخصية والدردشة. تعمل فقط بعد وضع إعدادات Firebase
(async () => {
  if(typeof FIREBASE_CONFIG === "undefined" || !FIREBASE_CONFIG) return;
  const $ = id => document.getElementById(id);
  const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
  Object.assign(T, {"🏆 بطولة مجانية 1v1":["🏆 Free 1v1 tournament"],"إدارة البطولة":["Manage tournament"],"التسجيل مجاني، والفائز يحصل على حصة تدريب مجانية 🎁":["Free to join, and the winner gets a free training session 🎁"],"تفاصيل البطولة":["Tournament details"],"اسم الفائز":["Winner's name"],"🎉 الفائز بالبطولة:":["🎉 Tournament winner:"],"يحصل على حصة تدريب مجانية 🎁":["gets a free training session 🎁"],"الباقة":["Package"],"بدون باقة":["No package"],"اختر الباقة التي دفعها":["Choose the package he paid for"],"🎁 جرّب قبل أن تشتري":["🎁 Try before you buy"],"اطلب حصة تجريبية":["Request a trial session"],"⭐ آراء المتدربين":["⭐ Trainee reviews"],"إدارة العرض والآراء":["Manage offer and reviews"],"نص العرض":["Offer text"],"الأماكن المتبقية":["Spots left"],"إضافة رأي":["Add review"],"اسم المتدرب":["Trainee name"],"نص الرأي":["Review text"],"🏆 أفضل النتائج":["🏆 Leaderboard"],"تعذر حفظ النتيجة":["Could not save your score"],"لا توجد نتائج بعد. ابدأ التصويب!":["No scores yet. Start aiming!"],"اللوحة غير مفعّلة بعد":["Leaderboard is not enabled yet"],"🚫 محظور":["🚫 Banned"],"هذا الحساب محظور":["This account is banned"],"ابحث بالاسم":["Search by name"],"عدد الأعضاء:":["Members:"],"شات الإدارة":["Admin chat"],"أدمن":["Admin"],"الكتابة للإدارة فقط.":["Only admins can write."],"ملفي":["My profile"],"دردشة المشتركين":["Subscribers chat"],"الأعضاء":["Members"],"حفظ":["Save"],"إرسال":["Send"],"حذف":["Delete"],"نبذة عني":["About me"],"مشترك":["Subscribed"],"غير مشترك":["Not subscribed"],"👑 أونر":["👑 Owner"],"عضو":["Member"],"ابحث بالـ ID":["Search by ID"],"بحث":["Search"],"لا يوجد عضو بهذا الـ ID":["No member with this ID"],"الكتابة للمشتركين فقط. تواصل معنا للاشتراك.":["Only subscribers can write. Contact us to subscribe."],"تم الحفظ":["Saved"],"تعذر تنفيذ العملية":["That did not work"]});

  // أوقف الدخول المحلي واستبدله بالدخول عبر الخادم
  enter(null); $("myprof").remove();
  const old = $("login"), btn = old.cloneNode(true); old.replaceWith(btn);
  for(const id of ["user","pass"]){ const o = $(id); o.replaceWith(o.cloneNode(true)); }
  const out = $("logout"), outBtn = out.cloneNode(true); out.replaceWith(outBtn);
  document.querySelector("#auth .panel .note:last-child").textContent = "الاسم بالحروف الإنجليزية والأرقام (3 إلى 20). اسم جديد ينشئ حساباً.";
  const say = t => $("msg").textContent = t;
  btn.disabled = true;

  try {
    for(const part of ["app","auth","firestore"]) await new Promise((ok, no) => document.head.append(el("script", {src:`https://www.gstatic.com/firebasejs/12.0.0/firebase-${part}-compat.js`, onload:ok, onerror:no})));
    firebase.initializeApp(FIREBASE_CONFIG);
  } catch(e) { return say("تعذر الاتصال بالخادم، أعد تحميل الصفحة"); }
  const auth = firebase.auth(), db = firebase.firestore();
  // لا نحفظ الدخول: عند إعادة تحميل الصفحة يطلب الحساب من جديد
  try { await auth.setPersistence(firebase.auth.Auth.Persistence.NONE); await auth.signOut(); } catch(e) {}
  btn.disabled = false;

  async function sign(){
    const name = $("user").value.trim().toLowerCase(), pass = $("pass").value, mail = name + "@snowy.app";
    if(!/^[a-z0-9_]{3,20}$/.test(name)) return say("الاسم بالحروف الإنجليزية والأرقام (3 إلى 20)");
    if(pass.length < 6) return say("كلمة السر 6 خانات على الأقل");
    btn.disabled = true; say("لحظة...");
    try { await auth.signInWithEmailAndPassword(mail, pass); }
    catch(e) {
      try { await auth.createUserWithEmailAndPassword(mail, pass); }
      catch(e2) { say(e2.code === "auth/email-already-in-use" ? "كلمة السر خاطئة" : "تعذر الدخول، حاول لاحقاً"); }
    }
    btn.disabled = false;
  }
  btn.addEventListener("click", sign);
  for(const id of ["user","pass"]) $(id).addEventListener("keydown", e => { if(e.key === "Enter") sign(); });
  outBtn.addEventListener("click", () => auth.signOut());

  const box = el("div", {id:"social"});
  document.querySelector("#site .bar").after(box);
  let stops = [];
  // إخراج المحظور مع إظهار السبب في شاشة الدخول
  const kick = async () => { await auth.signOut(); setTimeout(() => { showForm(); say("هذا الحساب محظور"); }, 100); };
  auth.onAuthStateChanged(async user => {
    stops.forEach(f => f()); stops = []; box.replaceChildren();
    if(!user){ enter(null); return; }
    const owner = user.email === "snowy@snowy.app", login = user.email.split("@")[0];
    const ref = db.collection("users").doc(user.uid);
    try {
      const mine = await ref.get();
      if(!mine.exists) await ref.set({pid:"SN-" + user.uid.slice(0,8), name:login, bio:"", sub:false, adm:false});
      else if(!owner && mine.data().ban === true) return kick();
    }
    catch(e) { say("تعذر إنشاء الملف"); return; }
    const saved = accounts(); saved["u:" + login] = {...saved["u:" + login], name:login}; put("localStorage","snowy-users",JSON.stringify(saved));
    location.hash = ""; enter(login);

    // المتصلون الآن
    const online = el("p", {className:"online", textContent:"🟢 المتصلون الآن: …"});
    box.prepend(online);
    const pres = db.collection("presence").doc(user.uid);
    const beat = () => { if(!document.hidden) pres.set({at:firebase.firestore.FieldValue.serverTimestamp()}).catch(() => {}); };
    const count = async () => {
      try {
        const r = await db.collection("presence").where("at", ">", firebase.firestore.Timestamp.fromMillis(Date.now() - 150000)).get();
        online.textContent = "🟢 المتصلون الآن: " + Math.max(1, r.size);
      } catch(e) { online.hidden = true; }
    };
    const seen = () => { if(!document.hidden){ beat(); count(); } };
    beat(); setTimeout(count, 1500);
    const t1 = setInterval(beat, 60000), t2 = setInterval(() => { if(!document.hidden) count(); }, 60000);
    document.addEventListener("visibilitychange", seen);
    stops.push(() => { clearInterval(t1); clearInterval(t2); document.removeEventListener("visibilitychange", seen); pres.delete().catch(() => {}); });

    const status = el("p", {className:"note"});
    const run = async p => { try { await p; status.textContent = "تم الحفظ"; } catch(e) { status.textContent = "تعذر تنفيذ العملية"; } };
    const section = (title, ...kids) => el("details", {className:"panel soc"}, el("summary", {textContent:title}), ...kids);

    // ملفي
    const name = el("h3"), pid = el("p"), role = el("p"), bio = el("input", {maxLength:200});
    const pic = el("img", {className:"avatar", alt:"صورة الملف", src:blank});
    const file = el("input", {type:"file", accept:"image/*", className:"sr", onchange:async e => { try { await run(ref.update({av:await shrink(e.target.files[0])})); } catch(err) { status.textContent = "اختر ملف صورة صالحاً"; } e.target.value = ""; }});
    const mine = section("ملفي", pic, el("label", {className:"copy pick"}, el("span", {textContent:"تغيير الصورة"}), file), name, pid, role, el("label", {textContent:"نبذة عني"}), bio, el("button", {className:"copy", textContent:"حفظ", onclick:() => run(ref.update({bio:bio.value}))}), status);
    // التعرف على عضو
    const q = el("input", {placeholder:"SN-"}), found = el("p", {className:"note"});
    const find = el("button", {className:"copy", textContent:"بحث", onclick:async () => {
      try {
        const r = await db.collection("users").where("pid","==",q.value.trim()).limit(1).get();
        const d = r.empty ? null : r.docs[0].data();
        found.textContent = d ? `${d.name} · ${d.pid} · ${d.bio}` : "لا يوجد عضو بهذا الـ ID";
      } catch(e) { found.textContent = "تعذر تنفيذ العملية"; }
    }});
    mine.append(el("label", {textContent:"ابحث بالـ ID"}), q, find, found);

    // الدردشة
    const list = el("div", {className:"posts"}), text = el("input", {maxLength:300}), warn = el("p", {className:"note"});
    const send = el("button", {className:"copy", textContent:"إرسال", onclick:async () => {
      const v = text.value.trim(); if(!v) return;
      try { await db.collection("posts").add({uid:user.uid, text:v, at:firebase.firestore.FieldValue.serverTimestamp()}); text.value = ""; warn.textContent = ""; }
      catch(e) { warn.textContent = "تعذر تنفيذ العملية"; }
    }});
    box.append(mine, section("دردشة المشتركين", list, text, send, warn));

    // شات الإدارة
    const aList = el("div", {className:"posts"}), aText = el("input", {maxLength:300}), aWarn = el("p", {className:"note"});
    const aSend = el("button", {className:"copy", textContent:"إرسال", onclick:async () => {
      const v = aText.value.trim(); if(!v) return;
      try { await db.collection("adminchat").add({uid:user.uid, text:v, at:firebase.firestore.FieldValue.serverTimestamp()}); aText.value = ""; aWarn.textContent = ""; }
      catch(e) { aWarn.textContent = "تعذر تنفيذ العملية"; }
    }});
    box.append(section("شات الإدارة", aList, aText, aSend, aWarn));

    let people = {}, posts = [], notes = [];
    const draw = (target, docs) => target.replaceChildren(...docs.map(d => {
      const p = d.data(), who = people[p.uid];
      const row = el("div", {className:"post"}, el("img", {className:"avatar mini", alt:"", src:safePic(who && who.av)}), el("b", {textContent: who ? `${who.name} (${who.pid})` : "عضو"}), el("span", {textContent:p.text}));
      if(owner) row.append(el("button", {className:"copy", textContent:"حذف", onclick:() => d.ref.delete().catch(() => {})}));
      return row;
    }));
    // لوحة أفضل النتائج في تمرين التصويب
    const board = el("div", {id:"board"}), bList = el("ol"), bMsg = el("p", {className:"note"});
    board.append(el("h3", {textContent:"🏆 أفضل النتائج"}), bList, bMsg);
    $("astart").after(board);
    let scores = [];
    const drawBoard = () => {
      const top = scores.map(d => ({d, hits:d.data().hits, who:people[d.id]})).filter(r => r.who && r.who.ban !== true).sort((a,b) => b.hits - a.hits).slice(0,10);
      bList.replaceChildren(...top.map((r,i) => {
        const row = el("li", {className:"post"}, el("img", {className:"avatar mini", alt:"", src:safePic(r.who.av)}), el("b", {textContent:`${["🥇","🥈","🥉"][i] || i + 1 + "."} ${r.who.name}`}), el("span", {textContent:`🎯 ${r.hits}`}));
        if(owner) row.append(el("button", {className:"copy", textContent:"حذف", onclick:() => r.d.ref.delete().catch(() => {})}));
        return row;
      }));
    };
    const onAim = async e => {
      const hits = e.detail; if(!(hits >= 1 && hits <= 100)) return;
      try {
        const doc = db.collection("scores").doc(user.uid), cur = await doc.get();
        if(cur.exists && cur.data().hits >= hits) return;
        await doc.set({hits, at:firebase.firestore.FieldValue.serverTimestamp()});
        bMsg.textContent = "تم الحفظ";
      } catch(err) { bMsg.textContent = "تعذر حفظ النتيجة"; }
    };
    document.addEventListener("snowy-aim", onAim);
    stops.push(() => { document.removeEventListener("snowy-aim", onAim); board.remove(); });
    // العرض المحدود وآراء المتدربين
    const offer = $("offer"), rl = $("rlist");
    stops.push(db.collection("site").doc("info").onSnapshot(d => {
      const v = d.exists ? d.data() : null;
      offer.hidden = !(v && v.text);
      if(v && v.text) offer.textContent = `🔥 ${v.text}` + (v.left > 0 ? ` · بقي ${v.left} أماكن` : v.left === 0 ? " · اكتملت الأماكن" : "");
      $("cup").textContent = (v && v.cup && v.cup.trim()) || t("لم يُعلن بعد");
      $("cupwin").hidden = !(v && v.winner && v.winner.trim());
      if(v && v.winner && v.winner.trim()) $("cupwin").textContent = t("🎉 الفائز بالبطولة:") + " " + v.winner.trim() + " — " + t("يحصل على حصة تدريب مجانية 🎁");
    }, () => {}));
    stops.push(db.collection("reviews").orderBy("at","desc").limit(20).onSnapshot(s => {
      $("reviews").hidden = s.empty;
      rl.replaceChildren(...s.docs.map(d => { const r = d.data(), row = el("div", {className:"post"}, el("b", {textContent:r.name}), el("span", {textContent:`“${r.text}”`}));
        if(owner) row.append(el("button", {className:"copy", textContent:"حذف", onclick:() => d.ref.delete().catch(() => {})}));
        return row; }));
    }, () => {}));
    if(owner){
      const ct = el("textarea", {rows:3, maxLength:300}), cw = el("input", {maxLength:40}), cm = el("p", {className:"note"});
      const cgo = async p => { try { await p; cm.textContent = "تم الحفظ"; } catch(e) { cm.textContent = "تعذر تنفيذ العملية"; } };
      box.append(section("إدارة البطولة", el("label", {textContent:"تفاصيل البطولة"}), ct, el("label", {textContent:"اسم الفائز"}), cw,
        el("button", {className:"copy", textContent:"حفظ", onclick:() => cgo(db.collection("site").doc("info").set({cup:ct.value.trim(), winner:cw.value.trim()}, {merge:true}))}), cm));
      stops.push(db.collection("site").doc("info").onSnapshot(d => {
        const v = d.exists ? d.data() : {};
        if(document.activeElement !== ct) ct.value = v.cup || ""; if(document.activeElement !== cw) cw.value = v.winner || "";
      }, () => {}));
    }
    if(owner){
      const ot = el("input", {maxLength:80}), ol = el("input", {type:"number", min:0, max:999}), rn = el("input", {maxLength:24}), rt = el("input", {maxLength:200}), m = el("p", {className:"note"});
      const go = async p => { try { await p; m.textContent = "تم الحفظ"; } catch(e) { m.textContent = "تعذر تنفيذ العملية"; } };
      box.append(section("إدارة العرض والآراء", el("label", {textContent:"نص العرض"}), ot, el("label", {textContent:"الأماكن المتبقية"}), ol,
        el("button", {className:"copy", textContent:"حفظ", onclick:() => go(db.collection("site").doc("info").set({text:ot.value.trim(), left:ol.value === "" ? -1 : Math.max(0, Math.min(999, Math.floor(Number(ol.value))))}, {merge:true}))}),
        el("label", {textContent:"اسم المتدرب"}), rn, el("label", {textContent:"نص الرأي"}), rt,
        el("button", {className:"copy", textContent:"إضافة رأي", onclick:async () => { if(!rn.value.trim() || !rt.value.trim()) return; await go(db.collection("reviews").add({name:rn.value.trim(), text:rt.value.trim(), at:firebase.firestore.FieldValue.serverTimestamp()})); rn.value = rt.value = ""; }}), m));
    }
    const drawPosts = () => { draw(list, posts); draw(aList, notes); drawBoard(); };

    const members = el("div"), total = el("b"), filter = el("input", {placeholder:"ابحث بالاسم"});
    const applyFilter = () => { const v = filter.value.trim().toLowerCase(); for(const [id,c] of Object.entries(cards)){ const m = people[id]; c.hidden = !!v && !(m && (m.name + " " + m.pid).toLowerCase().includes(v)); } };
    filter.addEventListener("input", applyFilter);
    if(owner) box.append(section("الأعضاء", el("p", {}, el("span", {textContent:"عدد الأعضاء:"}), " ", total), filter, members));
    const cards = {};
    const fail = () => { status.textContent = "تعذر تنفيذ العملية"; };
    stops.push(db.collection("users").onSnapshot(snap => {
      people = {}; snap.docs.forEach(d => people[d.id] = d.data());
      const me = people[user.uid];
      if(me && me.ban === true && !owner) return kick();
      total.textContent = String(snap.docs.length);
      if(me){
        name.textContent = me.name; pic.src = safePic(me.av); pid.textContent = "ID: " + me.pid;
        role.textContent = owner ? "👑 أونر" : me.adm ? "أدمن" : me.sub ? "مشترك" + (me.pack ? " · " + me.pack : "") : "غير مشترك";
        if(document.activeElement !== bio) bio.value = me.bio;
        const boss = owner || me.adm === true; aText.disabled = aSend.disabled = !boss; aWarn.textContent = boss ? "" : "الكتابة للإدارة فقط.";
        const can = owner || me.sub; text.disabled = send.disabled = !can;
        warn.textContent = can ? "" : "الكتابة للمشتركين فقط. تواصل معنا للاشتراك.";
      }
      if(owner) for(const [id, m] of Object.entries(people)){
        if(cards[id]) continue; // لا نعيد رسم البطاقة حتى لا يضيع ما يكتبه الأونر
        const n = el("input", {value:m.name, maxLength:24}), b = el("input", {value:m.bio, maxLength:200}), s = el("input", {type:"checkbox", checked:m.sub}), pk = el("select", {}, ...["", "التدريب المكثف", "تدريب متوسط", "تدريب عادي"].map(v => el("option", {value:v, textContent:v || "بدون باقة", selected:v === (m.pack || "")}))), a = el("input", {type:"checkbox", checked:m.adm === true}), x = el("input", {type:"checkbox", checked:m.ban === true, disabled:id === user.uid}), res = el("span");
        cards[id] = el("div", {className:"post"}, el("img", {className:"avatar mini", alt:"", src:safePic(m.av)}), el("b", {textContent:`${m.name} · ${m.pid}`}), n, b, el("label", {className:"chk"}, s, el("span", {textContent:"مشترك"})), el("label", {textContent:"الباقة"}), pk, el("label", {className:"chk"}, a, el("span", {textContent:"أدمن"})), el("label", {className:"chk"}, x, el("span", {textContent:"🚫 محظور"})),
          el("button", {className:"copy", textContent:"حفظ", onclick:async () => { if(s.checked && !pk.value){ res.textContent = "اختر الباقة التي دفعها"; return; } try { await db.collection("users").doc(id).update({name:n.value.trim() || m.name, bio:b.value, sub:s.checked, pack:s.checked ? pk.value : "", adm:a.checked, ban:x.checked}); res.textContent = "تم الحفظ"; } catch(e) { res.textContent = "تعذر تنفيذ العملية"; } }}), res);
        members.append(cards[id]);
      }
      applyFilter(); drawPosts();
    }, fail));
    stops.push(db.collection("scores").orderBy("hits","desc").limit(30).onSnapshot(s => { scores = s.docs; bMsg.textContent = s.docs.length ? "" : "لا توجد نتائج بعد. ابدأ التصويب!"; drawBoard(); }, () => { bMsg.textContent = "اللوحة غير مفعّلة بعد"; }));
    stops.push(db.collection("adminchat").orderBy("at","desc").limit(50).onSnapshot(s => { notes = s.docs; drawPosts(); }, fail));
    stops.push(db.collection("posts").orderBy("at","desc").limit(50).onSnapshot(s => { posts = s.docs; drawPosts(); }, fail));
  });
})();
