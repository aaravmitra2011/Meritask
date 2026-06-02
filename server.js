const http = require('http');
const https = require('https');

const API_KEY = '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';
const PORT = process.env.PORT || 10000;

function callClaude(system, messages, cb) {
  const body = JSON.stringify({
    model: 'claude-sonnet-4-20250514',
    max_tokens: 2048,
    system,
    messages
  });

  const options = {
    hostname: 'api.anthropic.com',
    path: '/v1/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': API_KEY,
      'anthropic-version': '2023-06-01',
      'Content-Length': Buffer.byteLength(body)
    }
  };

  const req = https.request(options, res => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      try {
        const parsed = JSON.parse(data);
        if (parsed.content && parsed.content[0]) cb(null, parsed.content[0].text);
        else cb(parsed.error || 'No response');
      } catch (e) { cb(e.message); }
    });
  });

  req.on('error', e => cb(e.message));
  req.write(body);
  req.end();
}

function readBody(req, cb) {
  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    try { cb(null, JSON.parse(body)); }
    catch (e) { cb('Invalid JSON'); }
  });
}

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}

const server = http.createServer((req, res) => {

  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type' });
    return res.end();
  }

  // Serve HTML
  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(HTML);
  }

  // API: /api/chat
  if (req.method === 'POST' && req.url === '/api/chat') {
    return readBody(req, (err, body) => {
      if (err) return send(res, 400, { error: err });
      const { messages, language } = body;
      const system = language === 'hi'
        ? `आप Meritask AI हैं — JEE, NEET, UPSC, CAT, GATE के लिए एक विशेषज्ञ भारतीय परीक्षा शिक्षक। हिंदी में उत्तर दें। गणित/विज्ञान के सवालों का चरण-दर-चरण हल दें। सूत्र, सरल भाषा और याद करने के तरीके बताएं। अंत में एक महत्वपूर्ण टिप दें।`
        : `You are Meritask AI — an expert Indian competitive exam tutor for JEE, NEET, UPSC, CAT, and GATE. Give clear, step-by-step solutions. Include relevant formulas and mnemonics. Always end with a quick tip or common mistake to avoid.`;
      callClaude(system, messages, (err, text) => {
        if (err) return send(res, 500, { error: err });
        send(res, 200, { content: text });
      });
    });
  }

  // API: /api/quiz
  if (req.method === 'POST' && req.url === '/api/quiz') {
    return readBody(req, (err, body) => {
      if (err) return send(res, 400, { error: err });
      const { subject, exam, count, difficulty, language } = body;
      const system = `You are a quiz generator for Indian competitive exams. Return ONLY raw JSON. No markdown. No backticks. No extra text. ${language === 'hi' ? 'Write questions in Hindi.' : 'Write in English.'}`;
      const prompt = `Generate ${count || 5} MCQ questions for ${exam} exam, subject: ${subject}, difficulty: ${difficulty}. Return ONLY this JSON format: {"questions":[{"id":1,"question":"...","options":["A) ...","B) ...","C) ...","D) ..."],"answer":"A","explanation":"...","topic":"...","difficulty":"${difficulty}"}]}`;
      callClaude(system, [{ role: 'user', content: prompt }], (err, text) => {
        if (err) return send(res, 500, { error: err });
        try {
          const clean = text.replace(/```json|```/g, '').trim();
          send(res, 200, JSON.parse(clean));
        } catch (e) { send(res, 500, { error: 'Parse failed: ' + e.message }); }
      });
    });
  }

  // API: /api/analyze
  if (req.method === 'POST' && req.url === '/api/analyze') {
    return readBody(req, (err, body) => {
      if (err) return send(res, 400, { error: err });
      const { exam, year, subject, language } = body;
      const system = language === 'hi'
        ? `आप Meritask AI हैं। भारतीय प्रतियोगी परीक्षाओं के विशेषज्ञ। हिंदी में विस्तृत विश्लेषण दें।`
        : `You are Meritask AI, expert at Indian competitive exam analysis. Give detailed, structured, exam-specific analysis.`;
      const prompt = `Analyse ${exam}${year ? ' ' + year : ''}${subject ? ' — ' + subject : ''}. Provide: topic-wise weightage (%), most repeated question types, high-priority chapters, common traps, and a 3-month preparation strategy. Be specific with chapter names.`;
      callClaude(system, [{ role: 'user', content: prompt }], (err, text) => {
        if (err) return send(res, 500, { error: err });
        send(res, 200, { content: text });
      });
    });
  }

  res.writeHead(404); res.end('Not found');
});

server.listen(PORT, () => console.log(`Meritask AI → http://localhost:${PORT}`));

// ── Inline HTML ───────────────────────────────────────────────────────────────
const HTML = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/>
<title>Meritask AI</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/>
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin/>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&family=DM+Serif+Display:ital@0;1&display=swap" rel="stylesheet"/>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#0c0c0d;--bg2:#141416;--bg3:#1c1c1f;--bg4:#242428;
  --border:rgba(255,255,255,0.07);--border2:rgba(255,255,255,0.12);
  --text:#f0ede8;--text2:#9994a0;--text3:#605c6a;
  --gold:#c9a96e;--gold2:#e8c98a;--gold-bg:rgba(201,169,110,0.08);--gold-bg2:rgba(201,169,110,0.15);
  --green:#4caf82;--green-bg:rgba(76,175,130,0.08);
  --red:#e05c5c;--red-bg:rgba(224,92,92,0.08);
  --blue:#6b8fe8;--blue-bg:rgba(107,143,232,0.08);
  --r:12px;--rs:8px;--rl:18px;
  --font:'DM Sans',sans-serif;--serif:'DM Serif Display',serif;
}
html{font-size:16px;scroll-behavior:smooth}
body{font-family:var(--font);background:var(--bg);color:var(--text);min-height:100dvh;display:flex;flex-direction:column;overflow-x:hidden;-webkit-font-smoothing:antialiased}
::-webkit-scrollbar{width:4px}::-webkit-scrollbar-track{background:transparent}::-webkit-scrollbar-thumb{background:var(--border2);border-radius:4px}

/* Shell */
.shell{display:flex;height:100dvh;overflow:hidden}

/* Sidebar */
.sidebar{width:252px;min-width:252px;background:var(--bg2);border-right:1px solid var(--border);display:flex;flex-direction:column;z-index:100;transition:transform .22s ease;overflow:hidden}
.sb-logo{padding:22px 18px 18px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px}
.sb-mark{width:32px;height:32px;background:var(--gold);border-radius:8px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.sb-mark svg{width:17px;height:17px;fill:#0c0c0d}
.sb-name{font-size:14px;font-weight:600;letter-spacing:-.02em}
.sb-tag{font-size:10px;color:var(--gold);letter-spacing:.08em;text-transform:uppercase;font-weight:500}
.sb-nav{padding:14px 10px;flex:1;overflow-y:auto}
.sb-sec{font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text3);font-weight:500;padding:0 8px;margin:14px 0 5px}
.sb-sec:first-child{margin-top:0}
.nav-item{display:flex;align-items:center;gap:9px;padding:8px 10px;border-radius:var(--rs);cursor:pointer;transition:background .18s,color .18s;font-size:13.5px;color:var(--text2);font-weight:400;border:none;background:none;width:100%;text-align:left}
.nav-item:hover{background:var(--bg3);color:var(--text)}
.nav-item.active{background:var(--gold-bg);color:var(--gold);font-weight:500}
.nav-item svg{width:15px;height:15px;flex-shrink:0;stroke:currentColor;fill:none;stroke-width:1.8}
.sb-foot{padding:14px 10px;border-top:1px solid var(--border)}
.lang-row{display:flex;gap:4px;background:var(--bg3);border-radius:var(--rs);padding:3px}
.lang-btn{flex:1;padding:6px 4px;border-radius:6px;border:none;cursor:pointer;font-size:12px;font-weight:500;font-family:var(--font);transition:background .18s,color .18s;background:transparent;color:var(--text2)}
.lang-btn.active{background:var(--gold);color:#0c0c0d}

/* Main */
.main{flex:1;display:flex;flex-direction:column;overflow:hidden}

/* Topbar */
.topbar{display:none;align-items:center;justify-content:space-between;padding:13px 15px;border-bottom:1px solid var(--border);background:var(--bg2);z-index:50}
.tb-logo{display:flex;align-items:center;gap:8px}
.tb-mark{width:28px;height:28px;background:var(--gold);border-radius:7px;display:flex;align-items:center;justify-content:center}
.tb-mark svg{width:14px;height:14px;fill:#0c0c0d}
.tb-name{font-size:14px;font-weight:600}
.ham{width:34px;height:34px;border:1px solid var(--border2);border-radius:var(--rs);background:none;cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--text2)}
.ham svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8}

/* Pages */
.page{display:none;flex:1;overflow-y:auto;padding:28px 28px 20px}
.page.active{display:flex;flex-direction:column}

/* Home */
.home-h{margin-bottom:26px}
.home-h h1{font-family:var(--serif);font-size:clamp(26px,4vw,38px);font-weight:400;line-height:1.15;margin-bottom:6px}
.home-h h1 em{font-style:italic;color:var(--gold)}
.home-h p{color:var(--text2);font-size:14px;font-weight:300}
.exam-strip{margin-bottom:22px}
.exam-strip h2{font-size:10px;color:var(--text3);letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px;font-weight:500}
.pills{display:flex;gap:7px;flex-wrap:wrap}
.pill{padding:5px 13px;border:1px solid var(--border);border-radius:100px;font-size:12px;font-weight:500;color:var(--text2);background:var(--bg2);cursor:pointer;transition:all .18s}
.pill:hover,.pill.active{background:var(--gold-bg);border-color:var(--gold);color:var(--gold)}
.feat-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-bottom:22px}
.feat-card{background:var(--bg2);border:1px solid var(--border);border-radius:var(--r);padding:18px;cursor:pointer;transition:border-color .18s,background .18s,transform .18s;display:flex;flex-direction:column;gap:10px}
.feat-card:hover{border-color:var(--border2);background:var(--bg3);transform:translateY(-1px)}
.feat-icon{width:38px;height:38px;border-radius:9px;display:flex;align-items:center;justify-content:center}
.feat-icon svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.8}
.feat-icon.g{background:var(--gold-bg2);color:var(--gold)}
.feat-icon.gr{background:var(--green-bg);color:var(--green)}
.feat-icon.b{background:var(--blue-bg);color:var(--blue)}
.feat-card h3{font-size:13.5px;font-weight:500}
.feat-card p{font-size:12px;color:var(--text2);font-weight:300;line-height:1.5}
.qi-wrap{background:var(--bg2);border:1px solid var(--border);border-radius:var(--r);padding:14px}
.qi-lbl{font-size:11px;color:var(--text3);margin-bottom:9px}
.qi-row{display:flex;gap:8px}
.qi{flex:1;background:var(--bg3);border:1px solid var(--border);border-radius:var(--rs);padding:9px 13px;color:var(--text);font-size:14px;font-family:var(--font);outline:none;transition:border-color .18s}
.qi:focus{border-color:var(--gold)}
.qi::placeholder{color:var(--text3)}

/* Buttons */
.btn{display:inline-flex;align-items:center;gap:6px;padding:9px 16px;border-radius:var(--rs);font-size:13px;font-weight:500;font-family:var(--font);cursor:pointer;border:none;transition:all .18s;white-space:nowrap}
.btn svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2}
.btn-p{background:var(--gold);color:#0c0c0d}.btn-p:hover{background:var(--gold2)}
.btn-g{background:var(--bg3);color:var(--text2);border:1px solid var(--border)}.btn-g:hover{background:var(--bg4);color:var(--text)}
.btn-sm{padding:6px 11px;font-size:12px}
.btn-ico{padding:8px}

/* Chat */
.chat-wrap{display:flex;flex-direction:column;height:100%}
.chat-hd{margin-bottom:16px}
.chat-hd h2{font-size:18px;font-weight:500;margin-bottom:3px}
.chat-hd p{font-size:12px;color:var(--text2)}
.chat-msgs{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:14px;padding-bottom:10px}
.msg{display:flex;gap:9px;animation:fu .2s ease}
@keyframes fu{from{opacity:0;transform:translateY(5px)}to{opacity:1;transform:translateY(0)}}
.msg-av{width:28px;height:28px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:600;margin-top:2px}
.msg.ai .msg-av{background:var(--gold-bg2);color:var(--gold)}
.msg.usr{flex-direction:row-reverse}
.msg.usr .msg-av{background:var(--bg4);color:var(--text2)}
.msg-b{max-width:min(76%,560px);background:var(--bg2);border:1px solid var(--border);border-radius:14px;padding:11px 14px;font-size:14px;line-height:1.7;color:var(--text)}
.msg.usr .msg-b{background:var(--gold-bg);border-color:rgba(201,169,110,0.15)}
.msg-b code{background:var(--bg3);border:1px solid var(--border);border-radius:4px;padding:1px 5px;font-size:12px;font-family:monospace;color:var(--gold)}
.msg-b strong{color:var(--gold2);font-weight:500}
.typing{display:flex;gap:4px;align-items:center;padding:3px 0}
.dot{width:6px;height:6px;border-radius:50%;background:var(--gold);animation:tb 1.2s infinite}
.dot:nth-child(2){animation-delay:.2s}.dot:nth-child(3){animation-delay:.4s}
@keyframes tb{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-5px);opacity:1}}
.chat-in-area{padding-top:14px;border-top:1px solid var(--border);display:flex;gap:7px;align-items:flex-end}
.chat-in{flex:1;background:var(--bg2);border:1px solid var(--border);border-radius:var(--r);padding:11px 14px;color:var(--text);font-size:14px;font-family:var(--font);outline:none;resize:none;min-height:46px;max-height:130px;line-height:1.5;transition:border-color .18s}
.chat-in:focus{border-color:var(--gold)}
.chat-in::placeholder{color:var(--text3)}

/* Quiz */
.quiz-setup h2{font-size:18px;font-weight:500;margin-bottom:3px}
.quiz-setup>p{font-size:12px;color:var(--text2);margin-bottom:20px}
.fgrid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
.fg{display:flex;flex-direction:column;gap:5px}
.fg.full{grid-column:1/-1}
.flbl{font-size:11px;color:var(--text3);font-weight:500;letter-spacing:.04em;text-transform:uppercase}
.fsel,.finp{background:var(--bg2);border:1px solid var(--border);border-radius:var(--rs);padding:9px 13px;color:var(--text);font-size:13.5px;font-family:var(--font);outline:none;transition:border-color .18s;cursor:pointer;appearance:none}
.fsel:focus,.finp:focus{border-color:var(--gold)}
.qprog-wrap{margin-bottom:20px}
.qprog-lbl{display:flex;justify-content:space-between;margin-bottom:7px;font-size:12px;color:var(--text3)}
.qprog-bar{height:3px;background:var(--bg3);border-radius:2px;overflow:hidden}
.qprog-fill{height:100%;background:var(--gold);border-radius:2px;transition:width .4s ease}
.qcard{background:var(--bg2);border:1px solid var(--border);border-radius:var(--r);padding:22px;margin-bottom:14px}
.qmeta{display:flex;gap:7px;margin-bottom:14px}
.qbadge{font-size:10px;font-weight:500;padding:3px 9px;border-radius:100px;background:var(--bg3);color:var(--text3)}
.qbadge.hard{background:var(--red-bg);color:var(--red)}
.qbadge.medium{background:var(--gold-bg);color:var(--gold)}
.qbadge.easy{background:var(--green-bg);color:var(--green)}
.qtxt{font-size:14px;line-height:1.7;color:var(--text);margin-bottom:18px}
.opts{display:flex;flex-direction:column;gap:7px}
.opt{width:100%;text-align:left;background:var(--bg3);border:1px solid var(--border);border-radius:var(--rs);padding:11px 14px;color:var(--text2);font-size:13.5px;font-family:var(--font);cursor:pointer;transition:all .18s;display:flex;align-items:center;gap:9px}
.opt:hover:not(:disabled){border-color:var(--gold);color:var(--text);background:var(--gold-bg)}
.opt.correct{background:var(--green-bg);border-color:var(--green);color:var(--green)}
.opt.wrong{background:var(--red-bg);border-color:var(--red);color:var(--red)}
.opt.reveal{background:var(--green-bg);border-color:var(--green);color:var(--green)}
.opt:disabled{cursor:default}
.opt-ltr{width:21px;height:21px;border-radius:50%;background:var(--bg4);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:600;flex-shrink:0}
.exp{margin-top:10px;background:var(--blue-bg);border:1px solid rgba(107,143,232,.2);border-radius:var(--rs);padding:11px 13px;font-size:12.5px;color:var(--text2);line-height:1.6;display:none}
.exp.show{display:block;animation:fu .2s ease}
.qnav{display:flex;justify-content:space-between;align-items:center}
.qres{text-align:center;padding:28px 0}
.res-score{font-family:var(--serif);font-size:clamp(46px,8vw,70px);color:var(--gold);font-weight:400;line-height:1;margin-bottom:7px}
.res-lbl{font-size:13px;color:var(--text2);margin-bottom:22px}
.res-stats{display:flex;justify-content:center;gap:22px;margin-bottom:28px}
.rs{text-align:center}
.rs-num{font-size:20px;font-weight:500;margin-bottom:2px}
.rs-lbl{font-size:10px;color:var(--text3);text-transform:uppercase;letter-spacing:.06em}
.rs.c .rs-num{color:var(--green)}.rs.w .rs-num{color:var(--red)}

/* Analysis */
.an-wrap{max-width:640px}
.an-wrap h2{font-size:18px;font-weight:500;margin-bottom:3px}
.an-wrap>p{font-size:12px;color:var(--text2);margin-bottom:20px}
.an-form{background:var(--bg2);border:1px solid var(--border);border-radius:var(--r);padding:18px;margin-bottom:18px}
.an-res{background:var(--bg2);border:1px solid var(--border);border-radius:var(--r);padding:22px;display:none;animation:fu .3s ease}
.an-res.show{display:block}
.an-txt{font-size:13.5px;line-height:1.85;color:var(--text);white-space:pre-wrap}

/* Spinner */
.ld{display:flex;align-items:center;gap:9px;color:var(--text2);font-size:13px}
.spin{width:15px;height:15px;border:2px solid var(--border2);border-top-color:var(--gold);border-radius:50%;animation:sp .7s linear infinite}
@keyframes sp{to{transform:rotate(360deg)}}

/* Overlay */
.overlay{display:none;position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:90;backdrop-filter:blur(2px)}
.overlay.show{display:block}

/* Toast */
.toast{position:fixed;bottom:18px;right:18px;background:var(--bg3);border:1px solid var(--border2);border-radius:var(--rs);padding:11px 15px;font-size:13px;color:var(--text);transform:translateY(18px);opacity:0;transition:all .3s ease;z-index:200;max-width:290px;pointer-events:none}
.toast.show{transform:translateY(0);opacity:1}

.hidden{display:none!important}

@media(max-width:768px){
  .sidebar{position:fixed;top:0;left:0;bottom:0;transform:translateX(-100%);box-shadow:0 8px 40px rgba(0,0,0,.5)}
  .sidebar.open{transform:translateX(0)}
  .topbar{display:flex}
  .page{padding:18px 14px 14px}
  .fgrid{grid-template-columns:1fr}
  .qi-row{flex-direction:column}
  .msg-b{max-width:88%}
  .res-stats{gap:14px}
  .feat-grid{grid-template-columns:1fr 1fr}
}
@media(max-width:420px){
  .feat-grid{grid-template-columns:1fr}
  .feat-card{flex-direction:row;align-items:flex-start;padding:13px}
}
</style>
</head>
<body>
<div class="shell">

<!-- Sidebar -->
<aside class="sidebar" id="sidebar">
  <div class="sb-logo">
    <div class="sb-mark"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg></div>
    <div><div class="sb-name">Meritask AI</div><div class="sb-tag">Exam Prep</div></div>
  </div>
  <nav class="sb-nav">
    <div class="sb-sec">Main</div>
    <button class="nav-item active" data-p="home" onclick="nav('home')"><svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>Dashboard</button>
    <button class="nav-item" data-p="doubt" onclick="nav('doubt')"><svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>Ask Doubts</button>
    <button class="nav-item" data-p="quiz" onclick="nav('quiz')"><svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>Practice Quiz</button>
    <button class="nav-item" data-p="analysis" onclick="nav('analysis')"><svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>Paper Analysis</button>
    <div class="sb-sec">Exams</div>
    <button class="nav-item" onclick="setExam('JEE');nav('doubt')"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>JEE Mains &amp; Advanced</button>
    <button class="nav-item" onclick="setExam('NEET');nav('doubt')"><svg viewBox="0 0 24 24"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>NEET UG</button>
    <button class="nav-item" onclick="setExam('UPSC');nav('doubt')"><svg viewBox="0 0 24 24"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>UPSC CSE</button>
    <button class="nav-item" onclick="setExam('CAT');nav('doubt')"><svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>CAT / MBA</button>
    <button class="nav-item" onclick="setExam('GATE');nav('doubt')"><svg viewBox="0 0 24 24"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>GATE</button>
  </nav>
  <div class="sb-foot">
    <div class="lang-row">
      <button class="lang-btn active" onclick="setLang('en')">English</button>
      <button class="lang-btn" onclick="setLang('hi')">हिंदी</button>
    </div>
  </div>
</aside>

<!-- Main -->
<div class="main">
  <!-- Topbar -->
  <div class="topbar">
    <div class="tb-logo">
      <div class="tb-mark"><svg viewBox="0 0 24 24"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg></div>
      <span class="tb-name">Meritask AI</span>
    </div>
    <button class="ham" onclick="openSB()"><svg viewBox="0 0 24 24"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>
  </div>

  <!-- HOME -->
  <section class="page active" id="page-home">
    <div class="home-h">
      <h1 id="ht">Prepare smarter,<br><em>score higher.</em></h1>
      <p id="hs">AI-powered prep for JEE, NEET, UPSC, CAT &amp; more</p>
    </div>
    <div class="exam-strip">
      <h2>Select Your Exam</h2>
      <div class="pills">
        <button class="pill active" data-e="JEE">JEE</button>
        <button class="pill" data-e="NEET">NEET</button>
        <button class="pill" data-e="UPSC">UPSC</button>
        <button class="pill" data-e="CAT">CAT</button>
        <button class="pill" data-e="GATE">GATE</button>
        <button class="pill" data-e="SSC">SSC</button>
        <button class="pill" data-e="CUET">CUET</button>
      </div>
    </div>
    <div class="feat-grid">
      <div class="feat-card" onclick="nav('doubt')">
        <div class="feat-icon g"><svg viewBox="0 0 24 24"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></div>
        <div><h3>Ask a Doubt</h3><p>Step-by-step solutions to any problem, any subject.</p></div>
      </div>
      <div class="feat-card" onclick="nav('quiz')">
        <div class="feat-icon gr"><svg viewBox="0 0 24 24"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg></div>
        <div><h3>Practice Quiz</h3><p>AI-generated MCQs by exam, subject &amp; difficulty.</p></div>
      </div>
      <div class="feat-card" onclick="nav('analysis')">
        <div class="feat-icon b"><svg viewBox="0 0 24 24"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg></div>
        <div><h3>Paper Analysis</h3><p>Topic weightage, patterns &amp; exam strategy.</p></div>
      </div>
    </div>
    <div class="qi-wrap">
      <div class="qi-lbl">Quick question — press Enter</div>
      <div class="qi-row">
        <input class="qi" id="qi" placeholder="e.g. Explain photoelectric effect, Solve x² + 5x + 6 = 0 …"/>
        <button class="btn btn-p btn-sm" onclick="sendFromHome()"><svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>Ask</button>
      </div>
    </div>
  </section>

  <!-- DOUBT -->
  <section class="page" id="page-doubt">
    <div class="chat-wrap">
      <div class="chat-hd">
        <h2>Ask a Doubt</h2>
        <p>Step-by-step explanations for any topic &nbsp;•&nbsp; किसी भी विषय पर सहायता</p>
      </div>
      <div class="chat-msgs" id="chat-msgs"></div>
      <div class="chat-in-area">
        <textarea class="chat-in" id="chat-in" rows="1" placeholder="Ask your doubt…"></textarea>
        <button class="btn btn-p btn-ico" onclick="sendChat()"><svg viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg></button>
      </div>
    </div>
  </section>

  <!-- QUIZ -->
  <section class="page" id="page-quiz">
    <div id="qsetup">
      <div class="quiz-setup">
        <h2>Practice Quiz</h2>
        <p>AI-generated questions for your exam &amp; subject</p>
        <div class="fgrid">
          <div class="fg"><label class="flbl">Exam</label>
            <select class="fsel" id="qexam">
              <option>JEE Mains</option><option>JEE Advanced</option><option>NEET UG</option>
              <option>UPSC CSE</option><option>CAT</option><option>GATE</option><option>SSC CGL</option><option>CUET</option>
            </select></div>
          <div class="fg"><label class="flbl">Subject</label>
            <select class="fsel" id="qsub">
              <option>Physics</option><option>Chemistry</option><option>Mathematics</option>
              <option>Biology</option><option>General Knowledge</option><option>English</option>
              <option>Quantitative Aptitude</option><option>Logical Reasoning</option><option>Current Affairs</option>
            </select></div>
          <div class="fg"><label class="flbl">Difficulty</label>
            <select class="fsel" id="qdiff"><option>Easy</option><option selected>Medium</option><option>Hard</option><option>Mixed</option></select></div>
          <div class="fg"><label class="flbl">Questions</label>
            <select class="fsel" id="qcount"><option selected>5</option><option>10</option><option>15</option><option>20</option></select></div>
        </div>
        <button class="btn btn-p" onclick="genQuiz()"><svg viewBox="0 0 24 24"><polygon points="5 3 19 12 5 21 5 3"/></svg>Generate Quiz</button>
      </div>
    </div>
    <div id="qloading" class="hidden" style="padding:36px 0"><div class="ld"><div class="spin"></div><span id="qlt">Generating questions…</span></div></div>
    <div id="qactive" class="hidden">
      <div class="qprog-wrap">
        <div class="qprog-lbl"><span id="qpl">Question 1 of 5</span><span id="qpr">Score: 0</span></div>
        <div class="qprog-bar"><div class="qprog-fill" id="qpf" style="width:20%"></div></div>
      </div>
      <div class="qcard"><div id="qcontent"></div></div>
      <div class="qnav">
        <button class="btn btn-g btn-sm" onclick="resetQuiz()"><svg viewBox="0 0 24 24"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>Quit</button>
        <button class="btn btn-p btn-sm" id="qnext" onclick="nextQ()">Next →</button>
      </div>
    </div>
    <div id="qres" class="hidden"></div>
  </section>

  <!-- ANALYSIS -->
  <section class="page" id="page-analysis">
    <div class="an-wrap">
      <h2>Paper Analysis</h2>
      <p>AI insights on topic weightage, patterns &amp; exam strategy</p>
      <div class="an-form">
        <div class="fgrid">
          <div class="fg"><label class="flbl">Exam</label>
            <select class="fsel" id="aexam">
              <option>JEE Mains</option><option>JEE Advanced</option><option>NEET UG</option>
              <option>UPSC CSE Prelims</option><option>UPSC CSE Mains</option>
              <option>CAT</option><option>GATE CS</option><option>GATE ECE</option><option>SSC CGL</option><option>CUET</option>
            </select></div>
          <div class="fg"><label class="flbl">Year</label>
            <select class="fsel" id="ayear">
              <option value="">All Years</option><option>2024</option><option>2023</option><option>2022</option><option>2021</option><option>2020</option>
            </select></div>
          <div class="fg full"><label class="flbl">Focus Subject (optional)</label>
            <select class="fsel" id="asub">
              <option value="">All Subjects</option><option>Physics</option><option>Chemistry</option>
              <option>Mathematics</option><option>Biology</option><option>General Studies</option>
            </select></div>
        </div>
        <button class="btn btn-p" onclick="doAnalysis()"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>Analyse Paper</button>
      </div>
      <div id="ald" class="hidden" style="padding:16px 0"><div class="ld"><div class="spin"></div><span id="alt">Analysing exam patterns…</span></div></div>
      <div class="an-res" id="ares">
        <pre class="an-txt" id="atxt"></pre>
        <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-g btn-sm" onclick="document.getElementById('ares').classList.remove('show')">Clear</button>
          <button class="btn btn-g btn-sm" onclick="copyA()"><svg viewBox="0 0 24 24"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</button>
          <button class="btn btn-p btn-sm" onclick="followUp()">Ask Follow-up →</button>
        </div>
      </div>
    </div>
  </section>

</div>
</div>
<div class="overlay" id="ov"></div>
<div class="toast" id="toast"></div>

<script>
const S={lang:'en',exam:'JEE',history:[],quiz:{qs:[],cur:0,score:0,answered:false},loading:false};

const T={
  en:{greet:'Hello! I\'m <strong>Meritask AI</strong>. Ask me any doubt — Physics, Chemistry, Maths, Biology, or any exam topic.',ph:'Ask your doubt… e.g. Explain Newton\'s laws, Solve integration, Photoelectric effect'},
  hi:{greet:'नमस्ते! मैं <strong>Meritask AI</strong> हूँ। Physics, Chemistry, Maths, Biology या किसी भी परीक्षा विषय का सवाल पूछें।',ph:'अपना सवाल पूछें… जैसे न्यूटन के नियम, प्रकाश-विद्युत प्रभाव'}
};

function nav(p){
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(x=>x.classList.remove('active'));
  document.getElementById('page-'+p).classList.add('active');
  const n=document.querySelector('[data-p="'+p+'"]');
  if(n)n.classList.add('active');
  closeSB();
}

function openSB(){document.getElementById('sidebar').classList.add('open');document.getElementById('ov').classList.add('show')}
function closeSB(){document.getElementById('sidebar').classList.remove('open');document.getElementById('ov').classList.remove('show')}

function setLang(l){
  S.lang=l;
  document.querySelectorAll('.lang-btn').forEach((b,i)=>b.classList.toggle('active',i===(l==='en'?0:1)));
  document.getElementById('ht').innerHTML=l==='en'?'Prepare smarter,<br><em>score higher.</em>':'स्मार्ट तैयारी करें,<br><em>ऊँचे अंक पाएं।</em>';
  document.getElementById('hs').textContent=l==='en'?'AI-powered prep for JEE, NEET, UPSC, CAT & more':'JEE, NEET, UPSC, CAT और अन्य के लिए AI-सहायता';
  document.getElementById('chat-in').placeholder=T[l].ph;
  if(S.history.length===0)document.getElementById('chat-msgs').innerHTML=welcome();
}

function setExam(e){
  S.exam=e;
  document.querySelectorAll('.pill').forEach(p=>p.classList.toggle('active',p.dataset.e===e));
  const sel=document.getElementById('qexam');if(sel)sel.value=e;
}

function welcome(){return\`<div class="msg ai"><div class="msg-av">M</div><div class="msg-b">\${T[S.lang].greet}</div></div>\`}

function fmt(t){
  return t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/\*\*(.*?)\*\*/g,'<strong>$1</strong>')
    .replace(/\`([^\`]+)\`/g,'<code>$1</code>')
    .replace(/\\n/g,'<br>');
}

function addMsg(role,html){
  const d=document.createElement('div');
  d.className='msg '+(role==='user'?'usr':'ai');
  d.innerHTML=\`<div class="msg-av">\${role==='user'?'U':'M'}</div><div class="msg-b">\${html}</div>\`;
  const m=document.getElementById('chat-msgs');
  m.appendChild(d);m.scrollTop=m.scrollHeight;
}

function showTyping(){
  const d=document.createElement('div');d.className='msg ai';d.id='typing';
  d.innerHTML='<div class="msg-av">M</div><div class="msg-b"><div class="typing"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div></div>';
  const m=document.getElementById('chat-msgs');m.appendChild(d);m.scrollTop=m.scrollHeight;
}
function hideTyping(){const t=document.getElementById('typing');if(t)t.remove();}

async function sendChat(){
  const el=document.getElementById('chat-in');
  const txt=el.value.trim();
  if(!txt||S.loading)return;
  el.value='';el.style.height='auto';
  S.history.push({role:'user',content:txt});
  addMsg('user',fmt(txt));
  showTyping();S.loading=true;
  try{
    const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:S.history,language:S.lang})});
    const d=await r.json();hideTyping();
    if(d.error)throw new Error(JSON.stringify(d.error));
    S.history.push({role:'assistant',content:d.content});
    addMsg('ai',fmt(d.content));
  }catch(e){hideTyping();addMsg('ai','Something went wrong. Check your API key. '+e.message);}
  S.loading=false;
}

function sendFromHome(){
  const v=document.getElementById('qi').value.trim();if(!v)return;
  document.getElementById('chat-in').value=v;document.getElementById('qi').value='';
  nav('doubt');setTimeout(sendChat,80);
}

// Quiz
async function genQuiz(){
  const sub=document.getElementById('qsub').value;
  const exam=document.getElementById('qexam').value;
  const count=document.getElementById('qcount').value;
  const diff=document.getElementById('qdiff').value;
  document.getElementById('qsetup').classList.add('hidden');
  document.getElementById('qloading').classList.remove('hidden');
  document.getElementById('qlt').textContent=S.lang==='hi'?'प्रश्न तैयार हो रहे हैं…':'Generating questions…';
  try{
    const r=await fetch('/api/quiz',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject:sub,exam,count,difficulty:diff,language:S.lang})});
    const d=await r.json();
    if(d.error)throw new Error(d.error);
    S.quiz={qs:d.questions,cur:0,score:0,answered:false};
    document.getElementById('qloading').classList.add('hidden');
    document.getElementById('qactive').classList.remove('hidden');
    renderQ();
  }catch(e){
    document.getElementById('qloading').classList.add('hidden');
    document.getElementById('qsetup').classList.remove('hidden');
    toast('Quiz generation failed. Try again.');
  }
}

function renderQ(){
  const q=S.quiz.qs[S.quiz.cur];if(!q)return showRes();
  const tot=S.quiz.qs.length,cur=S.quiz.cur+1;
  document.getElementById('qpl').textContent='Question '+cur+' of '+tot;
  document.getElementById('qpr').textContent='Score: '+S.quiz.score;
  document.getElementById('qpf').style.width=(cur/tot*100)+'%';
  const diff=(q.difficulty||'Medium').toLowerCase();
  const dc=diff==='hard'?'hard':diff==='easy'?'easy':'medium';
  const letters=['A','B','C','D'];
  document.getElementById('qcontent').innerHTML=
    \`<div class="qmeta"><span class="qbadge \${dc}">\${q.difficulty||'Medium'}</span>\${q.topic?'<span class="qbadge">'+q.topic+'</span>':''}</div>
    <div class="qtxt">\${fmt(q.question)}</div>
    <div class="opts">\${q.options.map((o,i)=>{const clean=o.replace(/^[A-D]\\)\\s*/,'');return\`<button class="opt" onclick="pickOpt(\${i},'\${letters[i]}')" data-i="\${i}"><span class="opt-ltr">\${letters[i]}</span>\${fmt(clean)}</button>\`;}).join('')}</div>
    <div class="exp" id="exp"></div>\`;
  document.getElementById('qnext').textContent='Skip →';
  document.getElementById('qnext').onclick=nextQ;
  S.quiz.answered=false;
}

function pickOpt(idx,letter){
  if(S.quiz.answered)return;S.quiz.answered=true;
  const q=S.quiz.qs[S.quiz.cur];
  const correct=q.answer.replace(/[^A-D]/,'').trim();
  const letters=['A','B','C','D'];
  document.querySelectorAll('.opt').forEach((b,i)=>{
    b.disabled=true;
    if(letters[i]===correct)b.classList.add('correct');
    if(i===idx&&letters[i]!==correct)b.classList.add('wrong');
  });
  if(letter===correct)S.quiz.score++;
  const ex=document.getElementById('exp');
  ex.textContent=q.explanation||'';ex.classList.add('show');
  document.getElementById('qnext').textContent=S.quiz.cur<S.quiz.qs.length-1?'Next →':'Finish';
}

function nextQ(){S.quiz.cur++;S.quiz.cur>=S.quiz.qs.length?showRes():renderQ();}

function showRes(){
  document.getElementById('qactive').classList.add('hidden');
  const tot=S.quiz.qs.length,sc=S.quiz.score,pct=Math.round(sc/tot*100),wr=tot-sc;
  document.getElementById('qres').innerHTML=
    \`<div class="qres">
      <div class="res-score">\${pct}%</div>
      <div class="res-lbl">\${sc} out of \${tot} correct</div>
      <div class="res-stats">
        <div class="rs c"><div class="rs-num">\${sc}</div><div class="rs-lbl">Correct</div></div>
        <div class="rs w"><div class="rs-num">\${wr}</div><div class="rs-lbl">Wrong</div></div>
        <div class="rs"><div class="rs-num">\${tot}</div><div class="rs-lbl">Total</div></div>
      </div>
      <div style="display:flex;gap:9px;justify-content:center;flex-wrap:wrap">
        <button class="btn btn-p" onclick="resetQuiz()"><svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" fill="none" stroke-width="2"><path d="M1 4v6h6M23 20v-6h-6"/><path d="M20.49 9A9 9 0 0 0 5.64 5.64L1 10m22 4-4.64 4.36A9 9 0 0 1 3.51 15"/></svg>New Quiz</button>
        <button class="btn btn-g" onclick="nav('doubt')">Ask Doubts</button>
      </div>
    </div>\`;
  document.getElementById('qres').classList.remove('hidden');
}

function resetQuiz(){
  document.getElementById('qres').classList.add('hidden');document.getElementById('qres').innerHTML='';
  document.getElementById('qactive').classList.add('hidden');document.getElementById('qsetup').classList.remove('hidden');
}

// Analysis
async function doAnalysis(){
  const exam=document.getElementById('aexam').value;
  const year=document.getElementById('ayear').value;
  const sub=document.getElementById('asub').value;
  document.getElementById('ald').classList.remove('hidden');
  document.getElementById('ares').classList.remove('show');
  document.getElementById('alt').textContent=S.lang==='hi'?'परीक्षा पैटर्न विश्लेषण हो रहा है…':'Analysing exam patterns…';
  try{
    const r=await fetch('/api/analyze',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({exam,year,subject:sub,language:S.lang})});
    const d=await r.json();document.getElementById('ald').classList.add('hidden');
    if(d.error)throw new Error(d.error);
    document.getElementById('atxt').textContent=d.content;
    document.getElementById('ares').classList.add('show');
  }catch(e){document.getElementById('ald').classList.add('hidden');toast('Analysis failed. Try again.');}
}

function copyA(){navigator.clipboard.writeText(document.getElementById('atxt').textContent).then(()=>toast('Copied!'));}
function followUp(){
  const txt=document.getElementById('atxt').textContent.substring(0,200);
  document.getElementById('chat-in').value='Based on this analysis: "'+txt+'…" — what should I focus on first?';
  nav('doubt');setTimeout(sendChat,80);
}

function toast(msg){const t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3200);}

// Init
document.addEventListener('DOMContentLoaded',()=>{
  document.getElementById('chat-msgs').innerHTML=welcome();
  const ci=document.getElementById('chat-in');
  ci.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendChat();}});
  ci.addEventListener('input',()=>{ci.style.height='auto';ci.style.height=Math.min(ci.scrollHeight,130)+'px';});
  document.getElementById('qi').addEventListener('keydown',e=>{if(e.key==='Enter')sendFromHome();});
  document.getElementById('ov').addEventListener('click',closeSB);
  document.querySelectorAll('.pill').forEach(p=>p.addEventListener('click',()=>setExam(p.dataset.e)));
});
</script>
</body>
</html>`;
