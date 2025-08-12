// script.js - fetch recipes from TheMealDB and show details
const API_BASE = 'https://www.themealdb.com/api/json/v1/1';

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const results = document.getElementById('results');
const empty = document.getElementById('empty');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');
const closeModal = document.getElementById('closeModal');

let currentLang = 'en';
const translationCache = {}; // Cache translations by text

const translations = {
  en: {
    title: "Recipe Finder",
    subtitle: "Search recipes from TheMealDB (free API)",
    searchPlaceholder: "Search recipe by name... (e.g. Arrabiata)",
    searchBtn: "Search",
    emptyStart: "Search for a recipe to get started 🍳",
    emptySearch: "No recipes found. Try another name.",
    ingredients: "Ingredients",
    instructions: "Instructions",
    langBtn: "বাংলা",
    translateBtn: "বাংলায় অনুবাদ",
    showEnglish: "Show English"
  },
  bn: {
    title: "রেসিপি সন্ধানকারী",
    subtitle: "TheMealDB (ফ্রি API) থেকে রেসিপি খুঁজুন",
    searchPlaceholder: "নামের দ্বারা রেসিপি খুঁজুন... (যেমন আরাবিয়াটা)",
    searchBtn: "খুঁজুন",
    emptyStart: "শুরু করতে একটি রেসিপি খুঁজুন 🍳",
    emptySearch: "কোন রেসিপি পাওয়া যায়নি। অন্য নাম চেষ্টা করুন।",
    ingredients: "উপকরণ",
    instructions: "নির্দেশাবলী",
    langBtn: "English",
    translateBtn: "বাংলায় অনুবাদ",
    showEnglish: "ইংরেজিতে দেখুন"
  }
};

function updateLanguage() {
  const t = translations[currentLang];
  document.getElementById('title').textContent = t.title;
  document.getElementById('subtitle').textContent = t.subtitle;
  searchInput.placeholder = t.searchPlaceholder;
  document.getElementById('searchBtn').textContent = t.searchBtn;
  empty.textContent = t.emptyStart;
  document.getElementById('langToggle').textContent = t.langBtn;
}

document.getElementById('langToggle').addEventListener('click', () => {
  currentLang = currentLang === 'en' ? 'bn' : 'en';
  updateLanguage();
});

async function searchRecipes(q){
  results.innerHTML = '';
  empty.textContent = 'Searching...';
  try{
    const res = await fetch(`${API_BASE}/search.php?s=${encodeURIComponent(q)}`);
    const data = await res.json();
    if(!data.meals){
      empty.textContent = translations[currentLang].emptySearch;
      return;
    }
    empty.textContent = '';
    renderCards(data.meals);
  }catch(err){
    console.error(err);
    empty.textContent = 'Error fetching recipes.';
  }
}

function renderCards(meals){
  results.innerHTML = '';
  meals.forEach(meal => {
    const card = document.createElement('article');
    card.className = 'card';
    card.innerHTML = `
      <img src="${meal.strMealThumb}" alt="${escapeHtml(meal.strMeal)}" />
      <div class="card-body">
        <h3>${escapeHtml(meal.strMeal)}</h3>
        <div class="meta">${escapeHtml(meal.strCategory || '')} • ${escapeHtml(meal.strArea || '')}</div>
        <div class="actions">
          <button class="btn view-btn" data-id="${meal.idMeal}">View</button>
          <button class="btn fav-btn" data-id="${meal.idMeal}">Save</button>
        </div>
      </div>
    `;
    results.appendChild(card);
  });

  results.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => showDetails(btn.dataset.id));
  });

  results.querySelectorAll('.fav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      saveFavorite(id);
      btn.textContent = 'Saved ✓';
      setTimeout(()=> btn.textContent='Save', 1200);
    });
  });
}

async function showDetails(id){
  modalBody.innerHTML = '<p>Loading...</p>';
  modal.classList.remove('hidden');
  try{
    const res = await fetch(`${API_BASE}/lookup.php?i=${id}`);
    const data = await res.json();
    const meal = data.meals[0];
    modalBody.innerHTML = buildDetailHtml(meal);

    const translateBtn = document.getElementById('translateBtn');
    const instructionsText = document.getElementById('instructionsText');
    let originalText = instructionsText.textContent;
    let translatedText = '';
    let translated = false;

    translateBtn.addEventListener('click', async () => {
      if (!translated) {
        translateBtn.textContent = currentLang === 'en' ? "Translating..." : "অনুবাদ হচ্ছে...";
        if (!translationCache[originalText]) {
          translationCache[originalText] = await translateText(originalText);
        }
        translatedText = translationCache[originalText];
        instructionsText.textContent = translatedText;
        translateBtn.textContent = translations[currentLang].showEnglish;
        translated = true;
      } else {
        instructionsText.textContent = originalText;
        translateBtn.textContent = translations[currentLang].translateBtn;
        translated = false;
      }
    });

    const ytUrl = meal.strYoutube;
    if(ytUrl){
      const embed = document.createElement('iframe');
      embed.width = '100%';
      embed.height = '360';
      embed.src = ytUrl.replace('watch?v=', 'embed/');
      embed.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      embed.allowFullscreen = true;
      modalBody.appendChild(embed);
    }
  }catch(err){
    console.error(err);
    modalBody.innerHTML = '<p>Error loading details.</p>';
  }
}

function buildDetailHtml(meal){
  const ingredients = [];
  for(let i=1;i<=20;i++){
    const ing = meal['strIngredient'+i];
    const measure = meal['strMeasure'+i];
    if(ing && ing.trim()) ingredients.push({ing:ing.trim(), measure: measure?measure.trim():''});
  }
  return `
    <div class="modal-body">
      <div>
        <img src="${meal.strMealThumb}" alt="${escapeHtml(meal.strMeal)}" />
        <h2>${escapeHtml(meal.strMeal)}</h2>
        <div class="meta">${escapeHtml(meal.strCategory||'')} • ${escapeHtml(meal.strArea||'')}</div>
        <h4>${translations[currentLang].ingredients}</h4>
        <ul class="ing-list">
          ${ingredients.map(it => `<li><span>${escapeHtml(it.ing)}</span><strong>${escapeHtml(it.measure)}</strong></li>`).join('')}
        </ul>
      </div>
      <div>
        <h4>
          ${translations[currentLang].instructions}
          <button id="translateBtn" class="translate-btn">${translations[currentLang].translateBtn}</button>
        </h4>
        <p id="instructionsText" style="white-space:pre-wrap">${escapeHtml(meal.strInstructions||'')}</p>
      </div>
    </div>
  `;
}

function escapeHtml(s){
  if(!s) return '';
  return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('\"','&quot;');
}

function saveFavorite(id){
  const favKey = 'recipe_favs_v1';
  const cur = JSON.parse(localStorage.getItem(favKey) || '[]');
  if(cur.includes(id)) return;
  cur.push(id);
  localStorage.setItem(favKey, JSON.stringify(cur));
}

// MyMemory Translation API (free)
async function translateText(text) {
  try {
    const res = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|bn`);
    const data = await res.json();
    return data.responseData.translatedText;
  } catch (err) {
    console.error('Translation error', err);
    return text;
  }
}

closeModal.addEventListener('click', ()=> modal.classList.add('hidden'));
modal.addEventListener('click', (e)=> { if(e.target === modal) modal.classList.add('hidden') });

searchBtn.addEventListener('click', ()=> {
  const q = searchInput.value.trim();
  if(!q) return;
  searchRecipes(q);
});
searchInput.addEventListener('keyup', (e)=> { if(e.key === 'Enter') searchBtn.click(); });

searchRecipes('Arrabiata');

async function loadFilters(){
  try{
    const [cats, areas, ings] = await Promise.all([
      fetch(`${API_BASE}/list.php?c=list`).then(r=>r.json()),
      fetch(`${API_BASE}/list.php?a=list`).then(r=>r.json()),
      fetch(`${API_BASE}/list.php?i=list`).then(r=>r.json())
    ]);
    const catSel = document.getElementById('categoryFilter');
    cats.meals.forEach(c=>{
      const opt = document.createElement('option');
      opt.value = c.strCategory;
      opt.textContent = c.strCategory;
      catSel.appendChild(opt);
    });
    const areaSel = document.getElementById('areaFilter');
    areas.meals.forEach(a=>{
      const opt = document.createElement('option');
      opt.value = a.strArea;
      opt.textContent = a.strArea;
      areaSel.appendChild(opt);
    });
    const ingSel = document.getElementById('ingredientFilter');
    ings.meals.forEach(i=>{
      const opt = document.createElement('option');
      opt.value = i.strIngredient;
      opt.textContent = i.strIngredient;
      ingSel.appendChild(opt);
    });
  }catch(err){
    console.error('Error loading filters', err);
  }
}

document.getElementById('categoryFilter').addEventListener('change', ()=>{
  const val = document.getElementById('categoryFilter').value;
  if(!val){ empty.textContent=translations[currentLang].emptyStart; results.innerHTML=''; return;}
  fetch(`${API_BASE}/filter.php?c=${encodeURIComponent(val)}`).then(r=>r.json()).then(d=>{
    empty.textContent='';
    if(d.meals) renderCards(d.meals); else empty.textContent=translations[currentLang].emptySearch;
  });
});

document.getElementById('areaFilter').addEventListener('change', ()=>{
  const val = document.getElementById('areaFilter').value;
  if(!val){ empty.textContent=translations[currentLang].emptyStart; results.innerHTML=''; return;}
  fetch(`${API_BASE}/filter.php?a=${encodeURIComponent(val)}`).then(r=>r.json()).then(d=>{
    empty.textContent='';
    if(d.meals) renderCards(d.meals); else empty.textContent=translations[currentLang].emptySearch;
  });
});

document.getElementById('ingredientFilter').addEventListener('change', ()=>{
  const val = document.getElementById('ingredientFilter').value;
  if(!val){ empty.textContent=translations[currentLang].emptyStart; results.innerHTML=''; return;}
  fetch(`${API_BASE}/filter.php?i=${encodeURIComponent(val)}`).then(r=>r.json()).then(d=>{
    empty.textContent='';
    if(d.meals) renderCards(d.meals); else empty.textContent=translations[currentLang].emptySearch;
  });
});

loadFilters();
updateLanguage();
