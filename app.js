const schoolListEl = document.getElementById('schoolList');
const detailPanelEl = document.getElementById('detailPanel');
const provinceEl = document.getElementById('province');
const cityEl = document.getElementById('city');
const scoreEl = document.getElementById('score');
const scoreValueEl = document.getElementById('scoreValue');
const searchEl = document.getElementById('search');
const favoritesOnlyEl = document.getElementById('favoritesOnly');
const resultCountEl = document.getElementById('resultCount');
const refreshDataBtn = document.getElementById('refreshData');
const compactToggleEl = document.getElementById('compactToggle');
const copyLinkBtnEl = document.getElementById('copyLinkBtn');
const shareHintEl = document.getElementById('shareHint');
const lastUpdatedEl = document.getElementById('lastUpdated');
const fetchStatusEl = document.getElementById('fetchStatus');
const wishlistEl = document.getElementById('wishlist');
const wishlistCountEl = document.getElementById('wishlistCount');
const compareAEl = document.getElementById('compareA');
const compareBEl = document.getElementById('compareB');
const compareResultEl = document.getElementById('compareResult');
const suggestionResultEl = document.getElementById('suggestionResult');
const templateResultEl = document.getElementById('templateResult');
const copyTextResultEl = document.getElementById('copyTextResult');
const scoreInputEl = document.getElementById('scoreInput');
const cityInputEl = document.getElementById('cityInput');
const majorInputEl = document.getElementById('majorInput');
const recommendResultEl = document.getElementById('recommendResult');

let schools = [];
let favorites = JSON.parse(localStorage.getItem('favorites') || '[]');
let selectedSchoolId = null;
let compactMode = localStorage.getItem('compactMode') === '1' || window.innerWidth <= 600;

function syncCompactMode() {
  document.body.classList.toggle('compact-mode', compactMode);
  if (compactToggleEl) {
    compactToggleEl.textContent = compactMode ? '切换完整版' : '切换极简版';
  }
}

function updateShareHint() {
  if (shareHintEl) {
    shareHintEl.textContent = `可分享访问：${window.location.href}`;
  }
}

async function copyShareLink() {
  try {
    await navigator.clipboard.writeText(window.location.href);
    if (shareHintEl) {
      shareHintEl.textContent = '链接已复制，可直接分享';
    }
  } catch (error) {
    if (shareHintEl) {
      shareHintEl.textContent = '复制失败，请手动复制地址';
    }
  }
}

async function loadSchools() {
  const response = await fetch('./data/schools.json');
  schools = await response.json();
  populateCities();
  populateMajors();
  populateCompareOptions();
  syncLastUpdated();
  render();
}

async function refreshSchools() {
  refreshDataBtn.disabled = true;
  refreshDataBtn.textContent = '更新中...';
  fetchStatusEl.textContent = '正在抓取学校官网页面并提取信息...';
  try {
    const refreshResponse = await fetch('/api/refresh');
    const refreshResult = await refreshResponse.json();
    if (!refreshResult.ok) {
      throw new Error(refreshResult.stderr || '刷新失败');
    }

    const response = await fetch('./data/schools.json');
    schools = await response.json();
    populateCities();
    populateMajors();
    populateCompareOptions();
    syncLastUpdated();
    render();
    fetchStatusEl.textContent = '抓取完成：已更新院校信息与分数线。';
  } catch (error) {
    console.error(error);
    lastUpdatedEl.textContent = `更新失败：${error.message}`;
    fetchStatusEl.textContent = '抓取失败，请检查官网可访问性。';
  } finally {
    refreshDataBtn.disabled = false;
    refreshDataBtn.textContent = '更新官网数据';
  }
}

function syncLastUpdated() {
  if (schools.length) {
    const latest = schools.reduce((latestItem, item) => {
      const latestTime = new Date(item.lastUpdated || 0).getTime();
      return latestTime > new Date(latestItem.lastUpdated || 0).getTime() ? item : latestItem;
    }, schools[0]);
    lastUpdatedEl.textContent = `最近更新：${latest.lastUpdated ? new Date(latest.lastUpdated).toLocaleString() : '未知'}`;
  }
}

function populateCities() {
  const cities = [...new Set(schools.map((item) => item.city))].sort();
  const current = cityEl.value;
  cityEl.innerHTML = '<option value="全部">全部</option>';
  cityInputEl.innerHTML = '<option value="全部">全部</option>';
  cities.forEach((city) => {
    const option = document.createElement('option');
    option.value = city;
    option.textContent = city;
    cityEl.appendChild(option);

    const inputOption = document.createElement('option');
    inputOption.value = city;
    inputOption.textContent = city;
    cityInputEl.appendChild(inputOption);
  });
  if (cities.includes(current)) {
    cityEl.value = current;
  }
}

function populateMajors() {
  const majors = [...new Set(schools.map((school) => school.specialty).filter(Boolean))].sort();
  majorInputEl.innerHTML = '<option value="全部">全部</option>';
  majors.forEach((major) => {
    const option = document.createElement('option');
    option.value = major;
    option.textContent = major;
    majorInputEl.appendChild(option);
  });
}

function populateCompareOptions() {
  const options = schools.map((school) => `<option value="${school.id}">${school.name}</option>`).join('');
  compareAEl.innerHTML = '<option value="">选择院校 A</option>' + options;
  compareBEl.innerHTML = '<option value="">选择院校 B</option>' + options;
}

function getRecommendationGroups(score, city, major) {
  const filteredSchools = schools.filter((school) => {
    const matchesCity = city === '全部' || school.city === city;
    const matchesMajor = major === '全部' || (school.specialty || '').includes(major);
    return matchesCity && matchesMajor;
  });

  const scoredSchools = filteredSchools.map((school) => {
    const latestScore = Math.max(...school.yearlyScores.map((item) => item.score));
    return {
      school,
      latestScore,
      distance: Math.abs(latestScore - score),
    };
  });

  const challenge = scoredSchools
    .filter((item) => item.latestScore > score + 20)
    .sort((a, b) => b.latestScore - a.latestScore || a.distance - b.distance)
    .slice(0, 3)
    .map((item) => item.school);

  const safe = scoredSchools
    .filter((item) => item.latestScore >= score - 20 && item.latestScore <= score + 20)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
    .map((item) => item.school);

  const backup = scoredSchools
    .filter((item) => item.latestScore < score - 20)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 3)
    .map((item) => item.school);

  return { challenge, safe, backup };
}

function renderTemplate() {
  const score = Number(scoreInputEl.value || 0);
  const city = cityInputEl.value;
  const major = majorInputEl.value;
  const { challenge, safe, backup } = getRecommendationGroups(score, city, major);
  const cityText = city === '全部' ? '相关城市' : city;
  const majorText = major === '全部' ? '相关专业方向' : major;
  const order = [safe[0], challenge[0], backup[0]].filter(Boolean).map((school) => school.name);

  templateResultEl.innerHTML = `
    <strong>志愿建议模板</strong><br/>
    1. 目标分数：${score} 分左右。<br/>
    2. 选择范围：${cityText}，专业方向以${majorText}为主。<br/>
    3. 稳妥选择：${safe.length ? safe.map((school) => school.name).join('、') : '暂无合适院校'}。<br/>
    4. 冲刺选择：${challenge.length ? challenge.map((school) => school.name).join('、') : '暂无冲刺院校'}。<br/>
    5. 保底选择：${backup.length ? backup.map((school) => school.name).join('、') : '暂无保底院校'}。<br/>
    6. 建议顺序：${order.join(' → ')}。<br/>
    7. 参考策略：以稳妥为主，冲刺作为提升空间，保底兜底。<br/>
  `;
}

function renderRecommendations() {
  const score = Number(scoreInputEl.value || 0);
  const city = cityInputEl.value;
  const major = majorInputEl.value;
  const { challenge, safe, backup } = getRecommendationGroups(score, city, major);
  const order = [safe[0], challenge[0], backup[0]].filter(Boolean).map((school) => school.name);

  recommendResultEl.innerHTML = `
    <div class="recommendation-bucket"><strong>冲刺：</strong>${challenge.length ? challenge.map((school) => school.name).join('、') : '暂无'}</div>
    <div class="recommendation-bucket"><strong>稳妥：</strong>${safe.length ? safe.map((school) => school.name).join('、') : '暂无'}</div>
    <div class="recommendation-bucket"><strong>保底：</strong>${backup.length ? backup.map((school) => school.name).join('、') : '暂无'}</div>
    <div class="recommendation-bucket"><strong>建议顺序：</strong>${order.length ? order.join(' → ') : '暂无'}</div>
    <div class="recommendation-bucket"><strong>说明：</strong>若分数接近 ${score}，优先考虑 ${city === '全部' ? '相关城市' : city} 下的 ${major === '全部' ? '相关专业方向' : major}。 </div>
  `;

  copyTextResultEl.innerHTML = `
    <strong>参考文案：</strong><br/>
    以${score}分左右为参考，优先考虑${city === '全部' ? '相关城市' : city}地区，专业方向以${major === '全部' ? '相关专业方向' : major}为主。<br/>
    稳妥选择：${safe.length ? safe.map((school) => school.name).join('、') : '暂无'}。<br/>
    冲刺选择：${challenge.length ? challenge.map((school) => school.name).join('、') : '暂无'}。<br/>
    保底选择：${backup.length ? backup.map((school) => school.name).join('、') : '暂无'}。<br/>
    建议顺序：${order.length ? order.join(' → ') : '暂无'}。<br/>
    这样可以兼顾“稳妥”和“提升空间”。
  `;
}

function renderCompare() {
  const aId = compareAEl.value;
  const bId = compareBEl.value;
  if (!aId || !bId) {
    compareResultEl.innerHTML = '<p class="empty-tip">请选择两所院校进行对比。</p>';
    return;
  }

  const schoolA = schools.find((school) => school.id === aId);
  const schoolB = schools.find((school) => school.id === bId);
  if (!schoolA || !schoolB) {
    compareResultEl.innerHTML = '<p class="empty-tip">对比数据加载失败。</p>';
    return;
  }

  const latestA = Math.max(...schoolA.yearlyScores.map((item) => item.score));
  const latestB = Math.max(...schoolB.yearlyScores.map((item) => item.score));
  const scoreGap = latestA - latestB;

  compareResultEl.innerHTML = `
    <strong>${schoolA.name}</strong> vs <strong>${schoolB.name}</strong><br/>
    • 省份：${schoolA.province} / ${schoolB.province}<br/>
    • 城市：${schoolA.city} / ${schoolB.city}<br/>
    • 近3年分数线：${schoolA.yearlyScores.map((item) => `${item.year}:${item.score}`).join(' / ')}<br/>
    • 近3年分数线：${schoolB.yearlyScores.map((item) => `${item.year}:${item.score}`).join(' / ')}<br/>
    • 录取门槛：${latestA} / ${latestB}，${scoreGap >= 0 ? 'A 更高' : 'B 更高'}<br/>
    • 专业方向：${schoolA.specialty || '暂无'} / ${schoolB.specialty || '暂无'}
  `;
}

function getFilteredSchools() {
  const province = provinceEl.value;
  const city = cityEl.value;
  const minScore = Number(scoreEl.value);
  const search = searchEl.value.trim();
  const favoritesOnly = favoritesOnlyEl.checked;

  return schools.filter((school) => {
    const latestScore = Math.max(...school.yearlyScores.map((item) => item.score));
    const matchesProvince = province === '全部' || school.province === province;
    const matchesCity = city === '全部' || school.city === city;
    const matchesScore = latestScore >= minScore;
    const matchesSearch = !search || school.name.includes(search);
    const matchesFavorites = !favoritesOnly || favorites.includes(school.id);

    return matchesProvince && matchesCity && matchesScore && matchesSearch && matchesFavorites;
  });
}

function renderWishlist() {
  const selectedSchools = schools.filter((school) => favorites.includes(school.id));
  wishlistCountEl.textContent = `${selectedSchools.length} 所`;
  wishlistEl.innerHTML = '';

  if (!selectedSchools.length) {
    wishlistEl.innerHTML = '<p class="empty-tip">还没有收藏院校，点击院校卡片右上角☆即可加入。</p>';
    return;
  }

  selectedSchools.forEach((school) => {
    const item = document.createElement('div');
    item.className = 'wishlist-item';
    item.innerHTML = `
      <span>${school.name}</span>
      <button class="favorite-btn" data-id="${school.id}">★</button>
    `;
    item.querySelector('.favorite-btn').addEventListener('click', () => {
      toggleFavorite(school.id);
    });
    wishlistEl.appendChild(item);
  });
}

function render() {
  const filtered = getFilteredSchools();
  resultCountEl.textContent = `${filtered.length} 所`;
  schoolListEl.innerHTML = '';

  if (!filtered.length) {
    schoolListEl.innerHTML = '<p class="empty-tip">没有找到符合条件的院校。</p>';
    return;
  }

  filtered.forEach((school) => {
    const item = document.createElement('article');
    item.className = `school-item ${selectedSchoolId === school.id ? 'active' : ''}`;
    item.innerHTML = `
      <div class="school-name-row">
        <div>
          <h3 class="school-name">${school.name}</h3>
          <div class="meta-row">
            <span>${school.province}</span>
            <span>${school.city}</span>
            <span>${school.type}</span>
          </div>
        </div>
        <button class="favorite-btn" data-id="${school.id}">${favorites.includes(school.id) ? '★' : '☆'}</button>
      </div>
      <div class="meta-row">
        <span class="score-pill">近3年分数线：${school.yearlyScores.map((item) => `${item.year}:${item.score}`).join(' / ')}</span>
      </div>
      <div class="meta-row">
        <span class="info-pill">${school.specialty || '专业信息待补充'}</span>
        <span class="info-pill">${school.fetchStatus === 'ok' ? '已抓取' : '待更新'}</span>
      </div>
      <p>${school.environment}</p>
    `;

    item.addEventListener('click', (event) => {
      if (event.target.classList.contains('favorite-btn')) {
        toggleFavorite(school.id);
        return;
      }
      selectedSchoolId = school.id;
      renderDetail(school);
      render();
    });

    schoolListEl.appendChild(item);
  });

  if (!filtered.some((school) => school.id === selectedSchoolId)) {
    selectedSchoolId = filtered[0]?.id || null;
  }

  if (selectedSchoolId) {
    const selectedSchool = filtered.find((school) => school.id === selectedSchoolId) || filtered[0];
    renderDetail(selectedSchool);
    renderSuggestion(selectedSchool);
  }

  renderWishlist();
  renderRecommendations();
  renderTemplate();
}

function renderSuggestion(school) {
  if (!school) {
    suggestionResultEl.innerHTML = '<p class="empty-tip">请选择一所院校查看建议。</p>';
    return;
  }

  const latestScore = Math.max(...school.yearlyScores.map((item) => item.score));
  let suggestion = '';

  if (latestScore >= 440) {
    suggestion = '该校录取门槛较高，适合成绩较稳定的考生。';
  } else if (latestScore >= 400) {
    suggestion = '该校属于中等录取难度，适合成绩中上水平的考生。';
  } else {
    suggestion = '该校录取门槛相对较低，适合冲刺稳妥的考生。';
  }

  if (school.specialty) {
    suggestion += ` 结合专业方向看，${school.specialty}方向值得重点关注。`;
  }

  suggestionResultEl.innerHTML = `<p>${suggestion}</p>`;
}

function renderDetail(school) {
  if (!school) {
    detailPanelEl.innerHTML = '<p class="empty-tip">请选择一所院校查看详情。</p>';
    return;
  }

  detailPanelEl.innerHTML = `
    <img src="${school.image}" alt="${school.name}" />
    <h2 class="detail-title">${school.name}</h2>
    <p class="detail-subtitle">${school.province} · ${school.city} · ${school.type}</p>
    <ul class="detail-list">
      <li><strong>专业方向：</strong>${school.specialty || '暂无信息'}</li>
      <li><strong>地理位置：</strong>${school.location}</li>
      <li><strong>周边情况：</strong>${school.surroundings}</li>
      <li><strong>校园环境：</strong>${school.environment}</li>
      <li><strong>近3年分数线：</strong>${school.yearlyScores.map((item) => `${item.year}:${item.score}`).join(' / ')}</li>
      <li><strong>更新状态：</strong>${school.fetchStatus === 'ok' ? '已抓取' : '待更新'}</li>
      <li><strong>官方信息：</strong><a href="${school.sourceUrl}" target="_blank" rel="noopener">查看官网</a></li>
    </ul>
  `;
}

function toggleFavorite(id) {
  if (favorites.includes(id)) {
    favorites = favorites.filter((item) => item !== id);
  } else {
    favorites.push(id);
  }
  localStorage.setItem('favorites', JSON.stringify(favorites));
  render();
}

[provinceEl, cityEl, scoreEl, searchEl, favoritesOnlyEl].forEach((element) => {
  element.addEventListener('input', render);
  element.addEventListener('change', render);
});

[compareAEl, compareBEl].forEach((element) => {
  element.addEventListener('change', renderCompare);
});

scoreInputEl.addEventListener('input', () => {
  renderRecommendations();
  renderTemplate();
});
cityInputEl.addEventListener('change', () => {
  renderRecommendations();
  renderTemplate();
});
majorInputEl.addEventListener('change', () => {
  renderRecommendations();
  renderTemplate();
});
refreshDataBtn.addEventListener('click', refreshSchools);

scoreEl.addEventListener('input', () => {
  scoreValueEl.textContent = `${scoreEl.value}+`;
});

if (compactToggleEl) {
  compactToggleEl.addEventListener('click', () => {
    compactMode = !compactMode;
    localStorage.setItem('compactMode', compactMode ? '1' : '0');
    syncCompactMode();
  });
}

if (copyLinkBtnEl) {
  copyLinkBtnEl.addEventListener('click', copyShareLink);
}

syncCompactMode();
updateShareHint();
loadSchools();
