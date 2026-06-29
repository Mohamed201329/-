const API = 'https://api.frankfurter.dev/v2';
const currencies = [
  'USD','EUR','SAR','AED','GBP','JPY','CHF','CAD','AUD','TRY',
  'EGP','KWD','QAR','BHD','OMR','INR','CNY','MXN','NZD','SEK',
  'NOK','DKK','PLN','CZK','HUF','RON','SGD','HKD','ZAR','BRL',
  'RUB','KRW','IDR','MYR','THB','PHP','PKR','BDT','LKR','NPR',
  'VND'
];

const amountEl = document.getElementById('amount');
const fromEl = document.getElementById('fromCurrency');
const toEl = document.getElementById('toCurrency');
const searchEl = document.getElementById('searchCurrency');
const themeBtn = document.getElementById('themeBtn');
const convertBtn = document.getElementById('convertBtn');
const swapBtn = document.getElementById('swapBtn');
const copyBtn = document.getElementById('copyBtn');
const rateText = document.getElementById('rateText');
const rateMeta = document.getElementById('rateMeta');
const resultText = document.getElementById('resultText');
const resultMeta = document.getElementById('resultMeta');
const errorEl = document.getElementById('error');
const historyEl = document.getElementById('history');

let lastResult = '';

const countryMap = {
  SA:'SAR', US:'USD', AE:'AED', GB:'GBP', EU:'EUR', CH:'CHF',
  CA:'CAD', AU:'AUD', TR:'TRY', EG:'EGP', KW:'KWD', QA:'QAR',
  BH:'BHD', OM:'OMR', IN:'INR', CN:'CNY', JP:'JPY', KR:'KRW',
  ID:'IDR', MY:'MYR'
};

function showError(msg){
  errorEl.textContent = msg;
  errorEl.style.display = 'block';
}

function clearError(){
  errorEl.style.display = 'none';
  errorEl.textContent = '';
}

function setTheme(theme){
  document.body.setAttribute('data-theme', theme);
  localStorage.setItem('theme', theme);
  themeBtn.textContent = theme === 'dark' ? 'الوضع النهاري' : 'الوضع الليلي';
}

function initTheme(){
  const saved = localStorage.getItem('theme');
  if(saved){
    setTheme(saved);
  }else{
    setTheme(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  }
}

function saveHistory(text){
  const items = JSON.parse(localStorage.getItem('history') || '[]');
  items.unshift(text);
  localStorage.setItem('history', JSON.stringify(items.slice(0,2)));
  renderHistory();
}

function renderHistory(){
  const items = JSON.parse(localStorage.getItem('history') || '[]');
  historyEl.innerHTML = items.length
    ? items.map(x => `<div class="item">${x}</div>`).join('')
    : '<div class="small">لا توجد عمليات محفوظة.</div>';
}

function detectCurrency(){
  try{
    const lang = navigator.language || '';
    const cc = lang.split('-')[1]?.toUpperCase();
    return cc && countryMap[cc] ? countryMap[cc] : 'SAR';
  }catch{
    return 'SAR';
  }
}

function fillSelects(){
  fromEl.innerHTML = '';
  toEl.innerHTML = '';
  currencies.forEach(c => {
    const o1 = document.createElement('option');
    const o2 = document.createElement('option');
    o1.value = o2.value = c;
    o1.textContent = o2.textContent = c;
    fromEl.appendChild(o1);
    toEl.appendChild(o2);
  });

  const lastPair = JSON.parse(localStorage.getItem('lastPair') || 'null');
  if(lastPair && currencies.includes(lastPair.from) && currencies.includes(lastPair.to)){
    fromEl.value = lastPair.from;
    toEl.value = lastPair.to;
  }else{
    fromEl.value = detectCurrency();
    toEl.value = 'USD';
  }
}

async function convert(){
  try{
    clearError();
    const amount = parseFloat(amountEl.value);
    const from = fromEl.value;
    const to = toEl.value;

    if(!isFinite(amount) || amount < 0) throw new Error('أدخل مبلغًا صحيحًا');

    localStorage.setItem('lastPair', JSON.stringify({from, to}));

    if(from === to){
      rateText.textContent = `1 ${from} = 1 ${to}`;
      resultText.textContent = `${amount.toFixed(2)} ${to}`;
      rateMeta.textContent = 'العملة نفسها، لذلك السعر = 1.';
      resultMeta.textContent = `${amount.toFixed(2)} ${to}`;
      lastResult = `${amount.toFixed(2)} ${from} = ${amount.toFixed(2)} ${to}`;
      saveHistory(lastResult);
      localStorage.setItem('lastResult', lastResult);
      return;
    }

    const res = await fetch(`${API}/rate/${from}/${to}`);
    if(!res.ok) throw new Error('تعذر جلب السعر الحالي');

    const data = await res.json();
    const rate = data.rate;
    const converted = amount * rate;

    rateText.textContent = `1 ${from} = ${rate.toFixed(6)} ${to}`;
    resultText.textContent = `${converted.toFixed(2)} ${to}`;
    rateMeta.textContent = `السعر الحالي بتاريخ: ${data.date || '-'}`;
    resultMeta.textContent = `${amount.toFixed(2)} ${from} = ${converted.toFixed(2)} ${to}`;
    lastResult = resultMeta.textContent;

    saveHistory(lastResult);
    localStorage.setItem('lastResult', lastResult);
  }catch(err){
    showError(err.message || 'حدث خطأ');
  }
}

async function copyResult(){
  try{
    const text = localStorage.getItem('lastResult') || lastResult || resultMeta.textContent;
    if(!text || text === 'أدخل مبلغًا واضغط تحويل.') throw new Error('لا توجد نتيجة لنسخها');
    await navigator.clipboard.writeText(text);
  }catch{
    showError('تعذر نسخ النتيجة');
  }
}

function applySearch(){
  const q = searchEl.value.trim().toUpperCase();
  [...fromEl.options].forEach(o => { o.hidden = q ? !o.value.includes(q) : false; });
  [...toEl.options].forEach(o => { o.hidden = q ? !o.value.includes(q) : false; });
}

themeBtn.addEventListener('click', () => {
  const current = document.body.getAttribute('data-theme') || 'dark';
  setTheme(current === 'dark' ? 'light' : 'dark');
});

convertBtn.addEventListener('click', convert);
swapBtn.addEventListener('click', () => {
  const a = fromEl.value;
  fromEl.value = toEl.value;
  toEl.value = a;
  convert();
});
copyBtn.addEventListener('click', copyResult);

amountEl.addEventListener('input', () => { if(amountEl.value !== '') convert(); });
fromEl.addEventListener('change', convert);
toEl.addEventListener('change', convert);
searchEl.addEventListener('input', applySearch);

initTheme();
fillSelects();
renderHistory();
convert();