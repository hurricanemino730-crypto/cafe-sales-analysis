# -*- coding: utf-8 -*-
import pandas as pd
import numpy as np
import json
import statsmodels.api as sm
import statsmodels.formula.api as smf
from scipy import stats

pd.set_option('display.width', 200)

df = pd.read_csv('cafe_sales.csv')
df['日付'] = pd.to_datetime(df['日付'])

report = {}

# --- data quality ---
n_raw = len(df)
dup = df.duplicated(subset=['日付']).sum()
missing_sales = df['売上金額'].isna().sum()
df_dedup = df.drop_duplicates(subset=['日付']).copy()

# outlier check on sales (z-score based, using non-null)
vals = df_dedup['売上金額'].dropna()
z = np.abs(stats.zscore(vals))
outlier_idx = vals.index[z > 3]
outliers = df_dedup.loc[outlier_idx, ['日付','客数','売上金額']]

report['n_raw'] = int(n_raw)
report['n_duplicates_removed'] = int(dup)
report['n_missing_sales'] = int(missing_sales)
report['outliers'] = outliers.assign(日付=lambda d: d['日付'].dt.strftime('%Y-%m-%d')).to_dict('records')

# Fix known data issues:
# 1) drop exact duplicate date row (04-08)
# 2) outlier 435500 on 03-25 -> clear digit-entry error; exclude from modeling (treat as missing)
df_clean = df_dedup.copy()
for idx in outlier_idx:
    df_clean.loc[idx, '売上金額'] = np.nan

n_missing_total = df_clean['売上金額'].isna().sum()
df_model = df_clean.dropna(subset=['売上金額']).copy()

report['n_after_cleaning'] = int(len(df_clean))
report['n_missing_total_excluded'] = int(n_missing_total)
report['n_used_for_model'] = int(len(df_model))

# --- feature engineering ---
df_model['客単価'] = df_model['売上金額'] / df_model['客数']
weekday_order = ['月','火','水','木','金','土','日']
df_model['曜日'] = pd.Categorical(df_model['曜日'], categories=weekday_order, ordered=True)
df_model['is_weekend'] = df_model['曜日'].isin(['土','日'])
df_model['SNS'] = (df_model['SNSキャンペーン'] == 'あり').astype(int)

weather_order = ['雨','くもり','晴れ']
df_model['天気'] = pd.Categorical(df_model['天気'], categories=weather_order)

# --- descriptive stats ---
desc = df_model[['最高気温','客数','売上金額','客単価']].describe().round(2)
report['desc'] = json.loads(desc.to_json())

# by weekday
by_wd = df_model.groupby('曜日', observed=True)[['売上金額','客数','客単価']].mean().round(1)
by_wd = by_wd.reindex(weekday_order)
report['by_weekday'] = json.loads(by_wd.reset_index().to_json(orient='records'))

# by weather
by_w = df_model.groupby('天気', observed=True)[['売上金額','客数','客単価']].mean().round(1)
by_w = by_w.reindex(weather_order)
report['by_weather'] = json.loads(by_w.reset_index().to_json(orient='records'))

# by SNS
by_sns = df_model.groupby('SNSキャンペーン', observed=True)[['売上金額','客数','客単価']].mean().round(1)
report['by_sns'] = json.loads(by_sns.reset_index().to_json(orient='records'))

# correlations
corr_temp_sales = df_model['最高気温'].corr(df_model['売上金額'])
corr_temp_cust = df_model['最高気温'].corr(df_model['客数'])
corr_cust_sales = df_model['客数'].corr(df_model['売上金額'])
report['corr'] = {
    'temp_sales': round(float(corr_temp_sales), 3),
    'temp_customers': round(float(corr_temp_cust), 3),
    'customers_sales': round(float(corr_cust_sales), 3),
}

# --- Model 1: sales ~ customers + temp + weekend + weather + SNS ---
df_model['天気_str'] = df_model['天気'].astype(str)
model1 = smf.ols(
    '売上金額 ~ 客数 + 最高気温 + C(天気_str, Treatment(reference="晴れ")) + is_weekend + SNS',
    data=df_model
).fit()

report['model1_summary'] = model1.summary().as_text()
report['model1_r2'] = round(model1.rsquared, 4)
report['model1_r2_adj'] = round(model1.rsquared_adj, 4)
params1 = model1.params.round(2)
pvalues1 = model1.pvalues.round(4)
report['model1_coefs'] = [
    {'var': k, 'coef': float(params1[k]), 'p': float(pvalues1[k])}
    for k in params1.index
]

# --- Model 2: customers ~ temp + weekend + weather + SNS (what drives foot traffic) ---
model2 = smf.ols(
    '客数 ~ 最高気温 + C(天気_str, Treatment(reference="晴れ")) + is_weekend + SNS',
    data=df_model
).fit()
report['model2_r2'] = round(model2.rsquared, 4)
report['model2_r2_adj'] = round(model2.rsquared_adj, 4)
params2 = model2.params.round(2)
pvalues2 = model2.pvalues.round(4)
report['model2_coefs'] = [
    {'var': k, 'coef': float(params2[k]), 'p': float(pvalues2[k])}
    for k in params2.index
]
report['model2_summary'] = model2.summary().as_text()

# --- standardized coefficients for model1 (relative importance) ---
dfz = df_model.copy()
for c in ['売上金額','客数','最高気温']:
    dfz[c+'_z'] = (dfz[c] - dfz[c].mean()) / dfz[c].std()
dfz['is_weekend_z'] = dfz['is_weekend'].astype(int)
dfz['SNS_z'] = dfz['SNS']
model1z = smf.ols(
    '売上金額_z ~ 客数_z + 最高気温_z + C(天気_str, Treatment(reference="晴れ")) + is_weekend_z + SNS_z',
    data=dfz
).fit()
paramsz = model1z.params.round(3)
report['model1_std_coefs'] = [
    {'var': k, 'coef': float(paramsz[k])}
    for k in paramsz.index if k != 'Intercept'
]

# --- SNS effect controlling for customers (does SNS lift unit spend / sales beyond traffic?) ---
model3 = smf.ols('売上金額 ~ 客数 + SNS', data=df_model).fit()
report['model3_sns_coef'] = round(float(model3.params['SNS']), 1)
report['model3_sns_p'] = round(float(model3.pvalues['SNS']), 4)
report['model3_r2'] = round(model3.rsquared, 4)

with open('report_data.json', 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=2)

# also save cleaned data for charts
df_model_out = df_model.copy()
df_model_out['日付'] = df_model_out['日付'].dt.strftime('%Y-%m-%d')
df_model_out.to_csv('cafe_sales_clean.csv', index=False, encoding='utf-8')

print("=== SUMMARY ===")
print("n_raw", n_raw, "dup", dup, "missing", missing_sales, "outliers", len(outlier_idx))
print(outliers)
print()
print("Model1 R2:", model1.rsquared, "adjR2:", model1.rsquared_adj)
print(model1.summary())
print()
print("Model2 (customers) R2:", model2.rsquared_adj)
print(model2.summary())
print()
print("corr:", report['corr'])
print("SNS coef controlling for customers:", report['model3_sns_coef'], "p=", report['model3_sns_p'])
