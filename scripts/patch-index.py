"""One-time edit of index.html: removes the keyword planner and the old paywall, loads the new planner."""
p = 'index.html'
s = open(p, encoding='utf-8').read()

def cut(start, end):
    global s
    i = s.index(start); j = s.index(end, i)   # raises ValueError if the page has changed
    s = s[:i] + s[j:]

def swap(old, new):
    global s
    assert s.count(old) == 1, f'expected exactly one match: {old[:60]!r}'
    s = s.replace(old, new)

cut('const SYSTEM=', '\n')
cut('async function sendChat(){', 'function sendPrompt(text){')            # sendChat + generateFallback
cut('function sendPrompt(text){', 'function handleChatKey(e)')
cut('function renderChatMessages(){', 'function escHtml(s)')                # + formatAIResponse
cut('function updateMsgCounter()', '/* Override sendChat to enforce freemium gate */')
cut('/* Override sendChat to enforce freemium gate */', '/* Re-init planner page to add counter */')
cut('/* PDF Export */', '/* ── BLOG ARTICLES DATA ── */')
swap('var FREE_LIMIT = 2;\n', ''); swap('var freeUsed = 0;\n', ''); swap('var isPro = false;\n', '')
swap('const API_BASE="https://fifamap-ai.customercareblackaiser.workers.dev";\n', '')
swap('plannerUsed:freeUsed>0', 'plannerUsed:chatMessages.length>1')
swap('Print &amp; Share with your travel group\n</button>',
     'Print &amp; Share with your travel group\n</button>\n<button class="pdf-btn" onclick="shareTrip()">Copy share link</button>')
# Both files must load BEFORE the big inline script, which renders the page as soon as it runs.
i = s.rindex('<script>', 0, s.index('const TOURNAMENTS=['))
s = s[:i] + '<script src="planner-core.js"></script>\n<script src="planner-site.js"></script>\n' + s[i:]
open(p, 'w', encoding='utf-8').write(s)
print('index.html patched')
