/* Connects the main site's planner page to FMPlanner. Load both planner files BEFORE the big inline script in index.html. */
(function () {
  var lastPlan = FMPlanner.store.get('plan');
  var freeLeft = null; // the server is the judge; this only drives the label
  var pass = null;

  function bubble(m) {
    var body = FMPlanner.esc(m.content).replace(/\n/g, '<br>') + (m.plan && m.plan.days.length ? FMPlanner.daysHtml(m.plan.days, currentLang) : '');
    return '<div class="msg ' + (m.role === 'user' ? 'user-msg' : '') + '">' + (m.role === 'assistant' ? '<div class="msg-avatar">⚽</div>' : '') +
      '<div class="msg-bubble ' + m.role + '">' + body + '</div></div>';
  }
  window.renderChatMessages = function () {
    var box = document.getElementById('chatBox');
    if (!box) return;
    box.innerHTML = chatMessages.map(bubble).join('') +
      (chatLoading ? '<div class="msg" role="status" aria-label="Planning"><div class="msg-avatar">⚽</div><div class="typing"><span></span><span></span><span></span></div></div>' : '');
    box.scrollTop = box.scrollHeight;
  };
  window.updateMsgCounter = function () {
    var txt = document.getElementById('msgCountText'), badge = document.getElementById('plannerBadge');
    if (!txt || !badge) return;
    var pro = pass && pass.kind !== 'pdf';
    badge.textContent = pro ? 'Pro' : 'Free';
    badge.className = pro ? 'pro-badge' : 'free-badge';
    txt.textContent = pro ? 'Your pass is active' : freeLeft === 0 ? 'You have used today\'s free messages' : '2 free messages a day';
    document.getElementById('softWarning').style.display = 'none';
  };
  window.sendChat = async function () {
    var input = document.getElementById('chatInput'), btn = document.getElementById('sendBtn');
    var text = input.value.trim();
    if (!text || chatLoading) return;
    var history = chatMessages.slice(1).filter(function (m) { return !m.failed; }).map(function (m) {
      return { role: m.role, content: m.content + (m.plan && m.plan.days.length ? '\nPLAN: ' + JSON.stringify(m.plan.days) : '') };
    });
    input.value = '';
    chatLoading = true; btn.disabled = true;
    chatMessages.push({ role: 'user', content: text });
    document.getElementById('quick-prompts').innerHTML = '';
    renderChatMessages();
    try {
      var plan = await FMPlanner.plan({ message: text, history: history, lang: currentLang });
      chatMessages.push({ role: 'assistant', content: plan.reply, plan: plan });
      if (plan.days.length) { lastPlan = plan; FMPlanner.store.set('plan', plan); }
    } catch (e) {
      chatMessages[chatMessages.length - 1].failed = true;
      chatMessages.push({ role: 'assistant', content: e.message, failed: true });
      input.value = text; // keep what they typed
      if (e.code === 'free_limit') { freeLeft = 0; openUpgradeModal(); }
    }
    chatLoading = false; btn.disabled = false;
    renderChatMessages(); updateMsgCounter();
  };
  window.sendPrompt = function (text) { document.getElementById('chatInput').value = text; sendChat(); };
  window.handlePdfExport = async function () {
    if (!lastPlan) { say('Ask the planner for an itinerary first, then save it as a PDF.'); return; }
    if (pass) { try { FMPlanner.print(lastPlan, null, currentLang); } catch (e) { say(e.message); } return; }
    window.open(STRIPE_PDF_URL, '_blank', 'noopener');
  };
  window.shareTrip = async function () {
    if (!lastPlan) { say('Ask the planner for an itinerary first, then share it.'); return; }
    try {
      var url = await FMPlanner.share(lastPlan);
      try { await navigator.clipboard.writeText(url); say('Link copied: ' + url); } catch (e) { say('Your share link: ' + url); }
    } catch (e) { say(e.message); }
  };
  function say(text) { chatMessages.push({ role: 'assistant', content: text, failed: true }); renderChatMessages(); }

  /* Back from Stripe with ?session_id=cs_... */
  document.addEventListener('DOMContentLoaded', async function () {
    var q = new URLSearchParams(location.search), sid = q.get('session_id');
    if (sid) {
      showPage('planner');
      try {
        pass = await FMPlanner.unlock(sid);
        say('Payment received, thank you. ' + (pass.kind === 'pdf' ? 'Press Download PDF to save your itinerary.' : 'Your pass is active.'));
        q.delete('session_id');
        history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
      } catch (e) { say(e.message + ' If you were charged, email info@fifamap.org and we will fix it.'); }
    } else { pass = await FMPlanner.currentPass(); }
    updateMsgCounter();
  });
})();
