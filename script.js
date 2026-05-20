/* ============================================================
   CONFIG
   ----------------------------------------------------------------
   ROTAS: para onde redirecionar o lead conforme o interesse.
   WEBHOOK_URL: endpoint opcional (n8n, Supabase, Apps Script,
   Zapier etc.) que recebe os dados do lead em background.
   Deixe vazio para apenas redirecionar.
============================================================ */
const ROTAS = {
  social:  'https://neoautomacoes.online/socialmedia/',
  landing: 'https://neoautomacoes.online/landingpage/',
  ia:      'https://neoautomacoes.online/',
  outro:   'https://neoautomacoes.online/'
};

const WEBHOOK_URL = 'https://n8n.neoautomacoes.online/webhook/dadoslinkbio';

/* ------------------------------------------------------------
   Depoimentos: a cada carregamento da página, um é sorteado.
------------------------------------------------------------ */
const TESTIMONIALS = [
  {
    text: 'Em 90 dias conseguimos triplicar o volume de leads qualificados sem aumentar o orçamento.',
    author: 'Cliente Neo Inteligência'
  },
  {
    text: 'A automação com IA reduziu o tempo de atendimento em 70% e o time virou outro.',
    author: 'Diretor Comercial — E-commerce'
  },
  {
    text: 'O diagnóstico foi cirúrgico. Em duas semanas já estávamos rodando com tráfego pago bem mais eficiente.',
    author: 'Fundador — SaaS B2B'
  },
  {
    text: 'A landing page entregou um ROAS que a gente nem imaginava ser possível para o nosso nicho.',
    author: 'CMO — Indústria'
  },
  {
    text: 'Bruno e Kaio entenderam o nosso negócio melhor do que nós mesmos. Resultado: faturamento dobrou em 4 meses.',
    author: 'Sócia — Clínica Estética'
  }
];

const TOTAL_STEPS = 5;

/* ============================================================
   ESTADO
============================================================ */
let currentStep = 1;
const data = {};

const steps      = document.querySelectorAll('.step');
const nextBtn    = document.getElementById('nextBtn');
const backBtn    = document.getElementById('backBtn');
const progress   = document.getElementById('progressBar');
const actionsRow = document.getElementById('actionsRow');

/* ============================================================
   NAVEGAÇÃO
============================================================ */
function showStep(n) {
  steps.forEach(s => s.classList.toggle('active', +s.dataset.step === n));
  progress.style.width = ((n - 1) / TOTAL_STEPS * 100) + '%';
  backBtn.disabled = n === 1 || n > TOTAL_STEPS;

  if (n > TOTAL_STEPS) {
    actionsRow.style.display = 'none';
    progress.style.width = '100%';
  } else {
    actionsRow.style.display = '';
    const input = steps[n - 1].querySelector('input:not([type=hidden]), select');
    if (input) setTimeout(() => input.focus(), 50);
  }
  currentStep = n;
}

function setError(name, on) {
  const field = document.querySelector(`[data-field="${name}"]`);
  if (field) field.classList.toggle('field--error', !!on);
}

/* ============================================================
   VALIDAÇÃO
============================================================ */
function validateStep(n) {
  if (n === 1) {
    const v = document.getElementById('nome').value.trim();
    const ok = v.length >= 3 && v.includes(' ');
    setError('nome', !ok);
    if (ok) data.nome = v;
    return ok;
  }
  if (n === 2) {
    const v = document.getElementById('email').value.trim();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
    setError('email', !ok);
    if (ok) data.email = v;
    return ok;
  }
  if (n === 3) {
    const v = document.getElementById('telefone').value.replace(/\D/g, '');
    const ok = v.length >= 10;
    setError('telefone', !ok);
    if (ok) data.telefone = document.getElementById('telefone').value.trim();
    return ok;
  }
  if (n === 4) {
    const v = document.getElementById('estado').value;
    const ok = !!v;
    setError('estado', !ok);
    if (ok) data.estado = v;
    return ok;
  }
  if (n === 5) {
    const v = document.getElementById('interesse').value;
    const ok = !!v;
    setError('interesse', !ok);
    if (ok) data.interesse = v;
    return ok;
  }
  return true;
}

/* ============================================================
   EVENTOS
============================================================ */
nextBtn.addEventListener('click', async () => {
  if (!validateStep(currentStep)) return;

  if (currentStep < TOTAL_STEPS) {
    showStep(currentStep + 1);
  } else {
    await submitLead();
  }
});

backBtn.addEventListener('click', () => {
  if (currentStep > 1) showStep(currentStep - 1);
});

document.getElementById('leadForm').addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    nextBtn.click();
  }
});

document.querySelectorAll('#optionsInteresse .option').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#optionsInteresse .option').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    document.getElementById('interesse').value = btn.dataset.value;
    setError('interesse', false);
  });
});

/* Máscara simples de telefone (formato brasileiro) */
document.getElementById('telefone').addEventListener('input', e => {
  let v = e.target.value.replace(/\D/g, '').slice(0, 11);
  if (v.length > 10)      v = v.replace(/(\d{2})(\d{5})(\d{0,4}).*/, '($1) $2-$3');
  else if (v.length > 6)  v = v.replace(/(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
  else if (v.length > 2)  v = v.replace(/(\d{2})(\d{0,5}).*/, '($1) $2');
  else if (v.length > 0)  v = v.replace(/(\d{0,2})/, '($1');
  e.target.value = v;
});

/* ============================================================
   ENVIO + REDIRECIONAMENTO
============================================================ */
async function submitLead() {
  data.timestamp = new Date().toISOString();
  data.origem    = location.href;

  if (WEBHOOK_URL) {
    try {
      fetch(WEBHOOK_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (err) { /* silencioso */ }
  }

  showStep(6);
  const destino = ROTAS[data.interesse] || ROTAS.outro;
  document.getElementById('manualLink').href = destino;
  setTimeout(() => { window.location.href = destino; }, 1500);
}

/* ============================================================
   DEPOIMENTOS — sorteia um a cada carregamento
============================================================ */
function pickTestimonial() {
  const t = TESTIMONIALS[Math.floor(Math.random() * TESTIMONIALS.length)];
  const textEl   = document.getElementById('testimonialText');
  const authorEl = document.getElementById('testimonialAuthor');
  if (textEl)   textEl.textContent   = t.text;
  if (authorEl) authorEl.textContent = t.author;
}

/* ============================================================
   INIT
============================================================ */
pickTestimonial();
showStep(1);
