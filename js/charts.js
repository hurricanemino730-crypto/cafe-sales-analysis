(function () {
  const D = REPORT_DATA;

  const isDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const ink = isDark ? '#f1ede4' : '#23201b';
  const inkSoft = isDark ? '#b8b0a2' : '#55504a';
  const grid = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
  const accent = '#8a4b2a';
  const accentSoft = '#c98a52';
  const good = isDark ? '#6fbf94' : '#3d7a5c';
  const bad = isDark ? '#e08066' : '#b8503a';
  const neutral = '#9a9488';

  Chart.defaults.font.family = "'Hiragino Sans','Yu Gothic','Noto Sans JP',sans-serif";
  Chart.defaults.color = inkSoft;
  Chart.defaults.borderColor = grid;

  function fmtYen(v) {
    return '¥' + Math.round(v).toLocaleString('ja-JP');
  }

  // ---- fill text stats ----
  document.getElementById('n-raw').textContent = D.n_raw + ' 日分';
  document.getElementById('n-dup').textContent = D.n_duplicates_removed + ' 件（同一日付の完全重複行）';
  document.getElementById('n-missing').textContent = D.n_missing_sales + ' 件を除外';
  document.getElementById('n-outlier').textContent = D.outliers.length + ' 件（' + D.outliers.map(o => o.日付 + '：' + Number(o.売上金額).toLocaleString() + '円 → 除外）').join('');
  document.getElementById('n-used').textContent = D.n_used_for_model + ' 日分';

  document.getElementById('mean-sales').textContent = fmtYen(D.desc.売上金額.mean);
  document.getElementById('mean-cust').textContent = Math.round(D.desc.客数.mean) + ' 人';
  document.getElementById('mean-unit').textContent = fmtYen(D.desc.客単価.mean);
  document.getElementById('mean-temp').textContent = D.desc.最高気温.mean.toFixed(1) + ' ℃';

  // ---- timeseries ----
  new Chart(document.getElementById('chart-timeseries'), {
    type: 'line',
    data: {
      labels: D.timeseries.map(r => r.日付),
      datasets: [
        {
          label: '売上金額(円)',
          data: D.timeseries.map(r => r.売上金額),
          borderColor: accent,
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          pointRadius: 0,
          yAxisID: 'y',
          tension: 0.15,
        },
        {
          label: '客数(人)',
          data: D.timeseries.map(r => r.客数),
          borderColor: accentSoft,
          backgroundColor: 'transparent',
          borderWidth: 1.2,
          pointRadius: 0,
          yAxisID: 'y1',
          tension: 0.15,
        },
      ],
    },
    options: {
      responsive: true,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: { ticks: { maxTicksLimit: 8 }, grid: { display: false } },
        y: { position: 'left', title: { display: true, text: '売上金額(円)' } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: '客数(人)' } },
      },
      plugins: { legend: { position: 'top' } },
    },
  });

  // ---- scatter customers vs sales ----
  new Chart(document.getElementById('chart-scatter-cust-sales'), {
    type: 'scatter',
    data: {
      datasets: [{
        label: '日次データ (客数, 売上金額)',
        data: D.scatter_cust_sales.map(r => ({ x: r.客数, y: r.売上金額 })),
        backgroundColor: 'rgba(138,75,42,0.55)',
      }],
    },
    options: {
      responsive: true,
      scales: {
        x: { title: { display: true, text: '客数(人)' } },
        y: { title: { display: true, text: '売上金額(円)' } },
      },
      plugins: { legend: { display: false } },
    },
  });

  // ---- scatter temp vs customers ----
  new Chart(document.getElementById('chart-scatter-temp-cust'), {
    type: 'scatter',
    data: {
      datasets: [{
        label: '日次データ (最高気温, 客数)',
        data: D.scatter_temp_cust.map(r => ({ x: r.最高気温, y: r.客数 })),
        backgroundColor: 'rgba(201,138,82,0.55)',
      }],
    },
    options: {
      responsive: true,
      scales: {
        x: { title: { display: true, text: '最高気温(℃)' } },
        y: { title: { display: true, text: '客数(人)' } },
      },
      plugins: { legend: { display: false } },
    },
  });

  // ---- weekday bar ----
  new Chart(document.getElementById('chart-weekday'), {
    type: 'bar',
    data: {
      labels: D.by_weekday.map(r => r.曜日),
      datasets: [
        { label: '平均売上(円)', data: D.by_weekday.map(r => r.売上金額), backgroundColor: accent, yAxisID: 'y' },
        { label: '平均客数(人)', data: D.by_weekday.map(r => r.客数), backgroundColor: accentSoft, yAxisID: 'y1' },
      ],
    },
    options: {
      responsive: true,
      scales: {
        y: { position: 'left', title: { display: true, text: '平均売上(円)' } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: '平均客数(人)' } },
      },
      plugins: { legend: { position: 'top' } },
    },
  });

  // ---- weather bar ----
  new Chart(document.getElementById('chart-weather'), {
    type: 'bar',
    data: {
      labels: D.by_weather.map(r => r.天気),
      datasets: [
        { label: '平均売上(円)', data: D.by_weather.map(r => r.売上金額), backgroundColor: accent, yAxisID: 'y' },
        { label: '平均客数(人)', data: D.by_weather.map(r => r.客数), backgroundColor: accentSoft, yAxisID: 'y1' },
      ],
    },
    options: {
      responsive: true,
      scales: {
        y: { position: 'left', title: { display: true, text: '平均売上(円)' } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: '平均客数(人)' } },
      },
      plugins: { legend: { position: 'top' } },
    },
  });

  // ---- sns bar ----
  new Chart(document.getElementById('chart-sns'), {
    type: 'bar',
    data: {
      labels: D.by_sns.map(r => 'SNSキャンペーン ' + r.SNSキャンペーン),
      datasets: [
        { label: '平均売上(円)', data: D.by_sns.map(r => r.売上金額), backgroundColor: accent, yAxisID: 'y' },
        { label: '平均客数(人)', data: D.by_sns.map(r => r.客数), backgroundColor: accentSoft, yAxisID: 'y1' },
      ],
    },
    options: {
      responsive: true,
      scales: {
        y: { position: 'left', title: { display: true, text: '平均売上(円)' } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: '平均客数(人)' } },
      },
      plugins: { legend: { position: 'top' } },
    },
  });

  // ---- coefficient tables ----
  const labelMap = {
    'Intercept': '切片',
    '客数': '客数(人)',
    '最高気温': '最高気温(℃)',
    'is_weekend[T.True]': '週末フラグ(土日)',
    'SNS': 'SNSキャンペーン',
    'C(天気_str, Treatment(reference="晴れ"))[T.くもり]': '天気:くもり(晴れ比)',
    'C(天気_str, Treatment(reference="晴れ"))[T.雨]': '天気:雨(晴れ比)',
    '客数_z': '客数(人)',
    '最高気温_z': '最高気温(℃)',
    'is_weekend_z': '週末フラグ(土日)',
    'SNS_z': 'SNSキャンペーン',
  };

  function fillTable(id, coefs) {
    const tbody = document.querySelector('#' + id + ' tbody');
    coefs.forEach(row => {
      const tr = document.createElement('tr');
      const sig = row.p < 0.05;
      tr.innerHTML = `
        <td>${labelMap[row.var] || row.var}</td>
        <td>${row.coef.toLocaleString('ja-JP')}</td>
        <td>${row.p.toFixed(4)}</td>
        <td class="${sig ? 'sig-yes' : 'sig-no'}">${sig ? '有意 (p<0.05)' : '有意でない'}</td>
      `;
      tbody.appendChild(tr);
    });
  }
  fillTable('table-model1', D.model1_coefs);
  fillTable('table-model2', D.model2_coefs);

  // ---- standardized coefficient chart ----
  const stdLabels = D.model1_std_coefs.map(r => labelMap[r.var] || r.var);
  const stdVals = D.model1_std_coefs.map(r => r.coef);
  new Chart(document.getElementById('chart-stdcoef'), {
    type: 'bar',
    data: {
      labels: stdLabels,
      datasets: [{
        label: '標準化係数(売上への影響力)',
        data: stdVals,
        backgroundColor: stdVals.map(v => v >= 0 ? accent : bad),
      }],
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      scales: {
        x: { title: { display: true, text: '標準化係数' } },
      },
      plugins: { legend: { display: false } },
    },
  });
})();
